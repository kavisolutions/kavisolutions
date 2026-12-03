import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";

import { AdminOnly, OptionalAuth, RequirePermission } from "@/auth/auth.decorators";
import { CurrentUser } from "@/auth/auth.guard";
import { AuthService } from "@/auth/auth.service";
import type { SessionUser } from "@/auth/auth.types";
import { AccessService } from "@/modules/access/access.service";

@ApiTags("access")
@Controller("access")
@ApiBearerAuth()
export class AccessController {
  constructor(
    private readonly access: AccessService,
    private readonly authService: AuthService,
  ) {}

  @Get("me")
  @OptionalAuth()
  async me(@CurrentUser() user: SessionUser | null) {
    if (!user) {
      return {
        user: null,
        roleCodes: [],
        roles: [],
        permissions: [],
        extras: [],
        isAdmin: false,
      };
    }

    return this.access.accessForUser(user, await this.authService.isAllowlistedAdmin(user));
  }

  @Get("roles")
  @AdminOnly()
  @RequirePermission("access.roles.manage")
  async roles() {
    const [roles, permissions] = await Promise.all([
      this.access.rolesWithPermissions(),
      this.access.permissionCatalog(),
    ]);
    return { roles, permissions };
  }

  @Post("roles")
  @AdminOnly()
  @RequirePermission("access.roles.manage")
  async createRole(
    @Body() body: { name?: string; code?: string; parentCode?: string | null },
  ) {
    return this.access.createRole(body ?? {});
  }

  @Put("roles/:code/permissions")
  @AdminOnly()
  @RequirePermission("access.roles.manage")
  async updateRolePermission(
    @Param("code") code: string,
    @Body() body: { permissionCode?: string; enabled?: boolean },
  ) {
    return this.access.updateRolePermission(
      code,
      String(body?.permissionCode ?? ""),
      body?.enabled === true,
    );
  }

  @Get("users")
  @AdminOnly()
  @RequirePermission("access.users.manage")
  async users() {
    return { users: await this.access.userAccessList() };
  }

  @Get("admins")
  @AdminOnly()
  @RequirePermission("access.admins.manage")
  async admins() {
    return { admins: await this.access.adminAccessList() };
  }

  @Put("admins/:email/role")
  @AdminOnly()
  @RequirePermission("access.admins.manage")
  async setAdminRole(
    @Param("email") email: string,
    @Body() body: { roleCode?: string },
  ) {
    return this.access.setUserRole(email, String(body?.roleCode ?? ""));
  }

  @Get("admins/:email")
  @AdminOnly()
  @RequirePermission("access.admins.manage")
  async adminAccess(@Param("email") email: string) {
    return this.access.userAccessByEmail(email);
  }

  @Put("users/by-email/:email/role")
  @AdminOnly()
  @RequirePermission("access.users.manage")
  async setUserRoleByEmail(
    @Param("email") email: string,
    @Body() body: { roleCode?: string },
  ) {
    return this.access.setUserRole(email, String(body?.roleCode ?? ""));
  }

  @Put("users/:userId/permissions")
  @AdminOnly()
  @RequirePermission("access.users.manage")
  async setExtraPermission(
    @Param("userId") userId: string,
    @Body() body: { permissionCode?: string; effect?: string | null },
  ) {
    const effect =
      body?.effect === "grant" || body?.effect === "revoke" || body?.effect === null
        ? body.effect
        : undefined;
    if (effect === undefined) {
      return { ok: false, error: "effect must be grant, revoke, or null" };
    }

    return this.access.setExtraPermission(
      userId,
      String(body?.permissionCode ?? ""),
      effect,
    );
  }

  @Delete("users/:userId/permissions/:code")
  @AdminOnly()
  @RequirePermission("access.users.manage")
  async clearExtraPermission(
    @Param("userId") userId: string,
    @Param("code") code: string,
  ) {
    return this.access.setExtraPermission(userId, code, null);
  }
}
