import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { asc, desc, eq, isNotNull, sql } from "drizzle-orm";

import { env } from "@/config/env";
import { DATABASE } from "@/db/drizzle/drizzle.module";
import type { Database } from "@/db/drizzle/drizzle.client";
import {
  admins,
  extraPermissions,
  permissions,
  rolePermissions,
  roles,
  user,
} from "@/db/drizzle/schema";
import type { SessionUser } from "@/auth/auth.types";
import { parseAdminEmails, sanitizeText } from "@/_shared/text";
import { isUniqueViolation } from "@/_shared/team-helpers";

export type AccessRoleDto = {
  id: number;
  code: string;
  name: string;
  parentId: number | null;
  parentCode: string | null;
  sortOrder: number;
  permissions: string[];
  effectivePermissions: string[];
};

export type AccessPermissionDto = {
  id: number;
  code: string;
  name: string;
  description: string;
  sortOrder: number;
};

export type ExtraPermissionDto = {
  code: string;
  effect: "grant" | "revoke";
};

export type UserAccessDto = {
  user: { id: string; email: string; name: string | null } | null;
  roleCodes: string[];
  roles: Array<{ code: string; name: string }>;
  permissions: string[];
  extras: ExtraPermissionDto[];
  isAdmin: boolean;
};

type Catalog = {
  roleRows: Array<{
    id: number;
    code: string;
    name: string;
    parentId: number | null;
    sortOrder: number;
  }>;
  permissionRows: AccessPermissionDto[];
  rolePermissionRows: Array<{ roleId: number; permissionId: number }>;
};

const parseRoleCodes = (value: string | null | undefined): string[] =>
  Array.from(
    new Set(
      (value ?? "")
        .split(",")
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean),
    ),
  );

@Injectable()
export class AccessService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  private async catalog(): Promise<Catalog> {
    const [roleRows, permissionRows, rolePermissionRows] = await Promise.all([
      this.db
        .select({
          id: roles.id,
          code: roles.code,
          name: roles.name,
          parentId: roles.parentId,
          sortOrder: roles.sortOrder,
        })
        .from(roles)
        .orderBy(asc(roles.sortOrder), asc(roles.id)),
      this.db
        .select({
          id: permissions.id,
          code: permissions.code,
          name: permissions.name,
          description: permissions.description,
          sortOrder: permissions.sortOrder,
        })
        .from(permissions)
        .orderBy(asc(permissions.sortOrder), asc(permissions.id)),
      this.db
        .select({
          roleId: rolePermissions.roleId,
          permissionId: rolePermissions.permissionId,
        })
        .from(rolePermissions),
    ]);

    return { roleRows, permissionRows, rolePermissionRows };
  }

  private directPermissionIds(
    roleIds: number[],
    rows: Array<{ roleId: number; permissionId: number }>,
  ): Set<number> {
    const wanted = new Set(roleIds);
    return new Set(
      rows.filter((row) => wanted.has(row.roleId)).map((row) => row.permissionId),
    );
  }

  private descendantRoleIds(roleIds: number[], allRoles: Catalog["roleRows"]): number[] {
    const children = new Map<number, number[]>();
    for (const role of allRoles) {
      if (role.parentId === null) continue;
      const list = children.get(role.parentId) ?? [];
      list.push(role.id);
      children.set(role.parentId, list);
    }

    const seen = new Set<number>();
    const visit = (id: number) => {
      if (seen.has(id)) return;
      seen.add(id);
      for (const child of children.get(id) ?? []) visit(child);
    };

    for (const id of roleIds) visit(id);
    return Array.from(seen);
  }

  private permissionCodes(
    ids: Set<number>,
    permissionRows: AccessPermissionDto[],
  ): string[] {
    return permissionRows
      .filter((permission) => ids.has(permission.id))
      .map((permission) => permission.code);
  }

  private roleIdsForCodes(codes: string[], allRoles: Catalog["roleRows"]): number[] {
    const wanted = new Set(codes);
    return allRoles.filter((role) => wanted.has(role.code)).map((role) => role.id);
  }

  private async userExtras(userId: string): Promise<ExtraPermissionDto[]> {
    const rows = await this.db
      .select({ code: permissions.code, effect: extraPermissions.effect })
      .from(extraPermissions)
      .innerJoin(permissions, eq(permissions.id, extraPermissions.permissionId))
      .where(eq(extraPermissions.userId, userId));

    return rows.map((row) => ({
      code: row.code,
      effect: row.effect === "revoke" ? "revoke" : "grant",
    }));
  }

  async rolesWithPermissions(): Promise<AccessRoleDto[]> {
    const { roleRows, permissionRows, rolePermissionRows } = await this.catalog();
    const roleById = new Map(roleRows.map((role) => [role.id, role]));

    return roleRows.map((role) => {
      const effectiveIds = new Set(
        this.directPermissionIds(
          this.descendantRoleIds([role.id], roleRows),
          rolePermissionRows,
        ),
      );
      return {
        ...role,
        parentCode: role.parentId ? roleById.get(role.parentId)?.code ?? null : null,
        permissions: this.permissionCodes(
          this.directPermissionIds([role.id], rolePermissionRows),
          permissionRows,
        ),
        effectivePermissions: this.permissionCodes(effectiveIds, permissionRows),
      };
    });
  }

  async permissionCatalog(): Promise<AccessPermissionDto[]> {
    const { permissionRows } = await this.catalog();
    return permissionRows;
  }

  async createRole(input: {
    name?: unknown;
    code?: unknown;
    parentCode?: unknown;
  }): Promise<{ role: AccessRoleDto }> {
    const name = sanitizeText(input.name, 80);
    if (!name) throw new BadRequestException("Role name is required");

    const derived = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
    const code = (sanitizeText(input.code, 50) || derived).toLowerCase();
    if (!/^[a-z][a-z0-9_]{1,48}$/.test(code)) {
      throw new BadRequestException(
        "Role code must start with a letter and contain only lowercase letters, numbers, and underscores",
      );
    }

    const parentCode = sanitizeText(input.parentCode, 50).toLowerCase();
    let parentId: number | null = null;
    if (parentCode) {
      const [parent] = await this.db
        .select({ id: roles.id })
        .from(roles)
        .where(eq(roles.code, parentCode))
        .limit(1);
      if (!parent) throw new BadRequestException("Parent role was not found");
      parentId = parent.id;
    }

    const [maxRow] = await this.db
      .select({ sortOrder: roles.sortOrder })
      .from(roles)
      .orderBy(desc(roles.sortOrder))
      .limit(1);
    const sortOrder = (maxRow?.sortOrder ?? 0) + 1;

    try {
      await this.db.insert(roles).values({ code, name, parentId, sortOrder });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new BadRequestException("A role with that code or name already exists");
      }
      throw error;
    }

    const created = (await this.rolesWithPermissions()).find((role) => role.code === code);
    if (!created) throw new NotFoundException("Role was not created");
    return { role: created };
  }

  async hasPortalAccess(user: SessionUser): Promise<boolean> {
    const access = await this.accessForUser(user, false);
    return access.permissions.includes("admin.portal");
  }

  async accessForUser(user: SessionUser, allowAll: boolean): Promise<UserAccessDto> {
    const { roleRows, permissionRows, rolePermissionRows } = await this.catalog();
    const roleCodes = parseRoleCodes(user.role);
    const roleIds = this.roleIdsForCodes(roleCodes, roleRows);
    const extras = await this.userExtras(user.id);

    const ids = allowAll
      ? new Set(permissionRows.map((permission) => permission.id))
      : this.directPermissionIds(
          this.descendantRoleIds(roleIds, roleRows),
          rolePermissionRows,
        );

    for (const extra of extras) {
      const permission = permissionRows.find((item) => item.code === extra.code);
      if (!permission) continue;
      if (extra.effect === "grant") ids.add(permission.id);
      else ids.delete(permission.id);
    }

    const effectiveCodes = this.permissionCodes(ids, permissionRows);
    const matchedRoles = roleRows.filter((role) => roleCodes.includes(role.code));

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name ?? null,
      },
      roleCodes,
      roles: matchedRoles.map((role) => ({ code: role.code, name: role.name })),
      permissions: effectiveCodes,
      extras,
      isAdmin: effectiveCodes.includes("admin.portal"),
    };
  }

  async updateRolePermission(
    roleCode: string,
    permissionCode: string,
    enabled: boolean,
  ): Promise<{ ok: true }> {
    const [role] = await this.db
      .select({ id: roles.id })
      .from(roles)
      .where(eq(roles.code, roleCode))
      .limit(1);
    if (!role) throw new NotFoundException("Role not found");

    const [permission] = await this.db
      .select({ id: permissions.id })
      .from(permissions)
      .where(eq(permissions.code, permissionCode))
      .limit(1);
    if (!permission) throw new NotFoundException("Permission not found");

    if (enabled) {
      await this.db
        .insert(rolePermissions)
        .values({ roleId: role.id, permissionId: permission.id })
        .onConflictDoNothing();
    } else {
      await this.db
        .delete(rolePermissions)
        .where(
          sql`${rolePermissions.roleId} = ${role.id} and ${rolePermissions.permissionId} = ${permission.id}`,
        );
    }

    return { ok: true };
  }

  async adminAccessList() {
    const envEmails = parseAdminEmails(env.ADMIN_EMAILS);
    const [adminRows, roleRows, userRows] = await Promise.all([
      this.db
        .select({
          email: admins.email,
          userId: user.id,
          name: user.name,
          role: user.role,
        })
        .from(admins)
        .leftJoin(user, eq(sql`lower(${user.email})`, admins.email))
        .orderBy(asc(admins.email)),
      this.rolesWithPermissions(),
      this.db
        .select({
          email: user.email,
          id: user.id,
          name: user.name,
          role: user.role,
        })
        .from(user)
        .where(isNotNull(user.role))
        .orderBy(asc(user.email)),
    ]);

    const accessRoleCodes = new Set(
      roleRows
        .filter((role) => role.effectivePermissions.includes("admin.portal"))
        .map((role) => role.code),
    );
    const adminEmails = new Set(adminRows.map((row) => row.email));
    const roleUsers = userRows.filter((row) =>
      parseRoleCodes(row.role).some((code) => accessRoleCodes.has(code)),
    );

    const entries = [
      ...envEmails.map((email) => ({
        email,
        source: "env" as const,
        userId: null as string | null,
        name: null as string | null,
        roleCodes: [] as string[],
      })),
      ...adminRows.map((row) => ({
        email: row.email,
        source: "db" as const,
        userId: row.userId,
        name: row.name,
        roleCodes: parseRoleCodes(row.role),
      })),
      ...roleUsers
        .filter(
          (row) =>
            !envEmails.includes(row.email.toLowerCase()) &&
            !adminEmails.has(row.email.toLowerCase()),
        )
        .map((row) => ({
          email: row.email,
          source: "role" as const,
          userId: row.id,
          name: row.name,
          roleCodes: parseRoleCodes(row.role),
        })),
    ].filter(
      (entry) =>
        entry.source !== "env" ||
        !roleUsers.some((row) => row.email.toLowerCase() === entry.email),
    );

    return Promise.all(
      entries.map(async (entry) => {
        if (!entry.userId) {
          return {
            ...entry,
            permissions: [] as string[],
            extras: [] as ExtraPermissionDto[],
          };
        }
        const access = await this.accessForUser(
          {
            id: entry.userId,
            email: entry.email,
            name: entry.name ?? undefined,
            role: entry.roleCodes.join(","),
          },
          entry.source === "env",
        );
        return {
          ...entry,
          permissions: access.permissions,
          extras: access.extras,
        };
      }),
    );
  }

  async setUserRole(
    email: string,
    roleCode: string,
  ): Promise<{ ok: true; userId: string }> {
    const normalized = email.trim().toLowerCase();
    const [role] = await this.db
      .select({ id: roles.id })
      .from(roles)
      .where(eq(roles.code, roleCode))
      .limit(1);
    if (!role) throw new NotFoundException("Role not found");

    const [existing] = await this.db
      .select({ id: user.id })
      .from(user)
      .where(eq(sql`lower(${user.email})`, normalized))
      .limit(1);

    if (!existing) {
      throw new NotFoundException(
        "No login account exists for this email yet. Create the team member login first, then assign the role.",
      );
    }

    await this.db.update(user).set({ role: roleCode }).where(eq(user.id, existing.id));
    return { ok: true, userId: existing.id };
  }

  async setExtraPermission(
    userId: string,
    permissionCode: string,
    effect: "grant" | "revoke" | null,
  ): Promise<{ ok: true }> {
    const [permission] = await this.db
      .select({ id: permissions.id })
      .from(permissions)
      .where(eq(permissions.code, permissionCode))
      .limit(1);
    if (!permission) throw new NotFoundException("Permission not found");

    if (effect === null) {
      await this.db
        .delete(extraPermissions)
        .where(
          sql`${extraPermissions.userId} = ${userId} and ${extraPermissions.permissionId} = ${permission.id}`,
        );
      return { ok: true };
    }

    await this.db
      .insert(extraPermissions)
      .values({
        userId,
        permissionId: permission.id,
        effect,
      })
      .onConflictDoUpdate({
        target: [extraPermissions.userId, extraPermissions.permissionId],
        set: { effect, updatedAt: new Date() },
      });

    return { ok: true };
  }

  async userAccessByEmail(email: string): Promise<UserAccessDto> {
    const normalized = email.trim().toLowerCase();
    const [row] = await this.db
      .select({ id: user.id, email: user.email, name: user.name, role: user.role })
      .from(user)
      .where(eq(sql`lower(${user.email})`, normalized))
      .limit(1);

    if (!row) throw new NotFoundException("No login account exists for this email");
    return this.accessForUser(
      { id: row.id, email: row.email, name: row.name, role: row.role },
      false,
    );
  }
}
