import { Injectable } from "@nestjs/common";
import { fromNodeHeaders } from "better-auth/node";
import { eq } from "drizzle-orm";
import type { IncomingHttpHeaders } from "node:http";

import { matchesAdminEmail } from "@/_shared/admin-check";
import { env } from "@/config/env";
import { db } from "@/db/drizzle/drizzle.client";
import { admins } from "@/db/drizzle/schema";
import { auth } from "@/auth/auth.config";
import type { SessionUser } from "@/auth/auth.types";
import { AccessService } from "@/modules/access/access.service";

@Injectable()
export class AuthService {
  readonly instance = auth;

  constructor(private readonly accessService: AccessService) {}

  async getSession(headers: IncomingHttpHeaders): Promise<SessionUser | null> {
    const result = await auth.api.getSession({ headers: fromNodeHeaders(headers) });
    return (result?.user as SessionUser | undefined) ?? null;
  }

  /** Admins listed through env or the `admins` table bypass role grants. */
  async isAllowlistedAdmin(user: SessionUser | null): Promise<boolean> {
    if (!user?.email) return false;

    if (matchesAdminEmail(user.email, env.adminEmails)) return true;

    const email = user.email.trim().toLowerCase();
    const [row] = await db
      .select({ email: admins.email })
      .from(admins)
      .where(eq(admins.email, email))
      .limit(1);

    if (!row) return false;

    /* Legacy DB allowlist entries are full admins only while they do not
       have a role-based admin account. Once a role grants admin.portal, the
       role permissions govern the account instead. */
    return !(await this.accessService.hasPortalAccess(user));
  }

  async isAdmin(user: SessionUser | null): Promise<boolean> {
    if (!user?.email) return false;

    // Env/database allowlists bypass role grants. Everyone else qualifies
    // through the `admin.portal` permission on their assigned access role.
    if (await this.isAllowlistedAdmin(user)) return true;
    return this.accessService.hasPortalAccess(user);
  }
}
