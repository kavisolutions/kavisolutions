import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { desc, eq } from "drizzle-orm";

import { DATABASE } from "@/db/drizzle/drizzle.module";
import type { Database } from "@/db/drizzle/drizzle.client";
import { teamRoles } from "@/db/drizzle/schema";
import { sanitizeText } from "@/_shared/text";
import { isUniqueViolation, readOrgOptions } from "@/_shared/team-helpers";
import { TeamRepository } from "@/modules/team/team.repository";

@Injectable()
export class RolesService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly teamRepo: TeamRepository,
  ) {}

  async list() {
    const { roles: list } = await readOrgOptions(this.db);
    return { roles: list };
  }

  /* Role ids are serial numbers in the DB; the admin UI uses string ids. */
  private async findRole(id: string) {
    const numeric = Number(id);
    if (!Number.isInteger(numeric) || String(numeric) !== id) return null;

    const [row] = await this.db
      .select({ id: teamRoles.id, name: teamRoles.name })
      .from(teamRoles)
      .where(eq(teamRoles.id, numeric))
      .limit(1);
    return row ?? null;
  }

  async create(nameInput: unknown) {
    const name = sanitizeText(nameInput, 60);
    if (!name) throw new BadRequestException("Role name is required");

    const [maxRow] = await this.db
      .select({ sortOrder: teamRoles.sortOrder })
      .from(teamRoles)
      .orderBy(desc(teamRoles.sortOrder))
      .limit(1);

    const sortOrder = (maxRow?.sortOrder ?? 0) + 1;

    try {
      const [row] = await this.db
        .insert(teamRoles)
        .values({ name, sortOrder })
        .returning({ id: teamRoles.id });

      return { ok: true, id: String(row.id), name };
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new BadRequestException("That role already exists");
      }
      throw error;
    }
  }

  async rename(id: string, nameInput: unknown) {
    const name = sanitizeText(nameInput, 60);
    if (!name) throw new BadRequestException("Role name is required");

    const existing = await this.findRole(id);
    if (!existing) throw new NotFoundException("Role not found");

    try {
      await this.db.update(teamRoles).set({ name }).where(eq(teamRoles.id, existing.id));
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new BadRequestException("That role already exists");
      }
      throw error;
    }

    if (existing.name !== name) {
      await this.teamRepo.renameRole(existing.name, name);
    }

    return { ok: true };
  }

  async remove(id: string) {
    const existing = await this.findRole(id);
    if (!existing) throw new NotFoundException("Role not found");

    await this.db.delete(teamRoles).where(eq(teamRoles.id, existing.id));
    await this.teamRepo.clearRoleByName(existing.name);

    return { ok: true };
  }
}
