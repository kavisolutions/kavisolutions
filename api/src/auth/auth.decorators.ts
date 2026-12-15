import { SetMetadata } from "@nestjs/common";

import {
  IS_ADMIN_ONLY,
  IS_OPTIONAL_AUTH,
  IS_PUBLIC,
  REQUIRE_PERMISSIONS,
} from "@/auth/auth.guard";

export const Public = () => SetMetadata(IS_PUBLIC, true);
export const OptionalAuth = () => SetMetadata(IS_OPTIONAL_AUTH, true);
export const AdminOnly = () => SetMetadata(IS_ADMIN_ONLY, true);
export const RequirePermission = (...permissions: string[]) =>
  SetMetadata(REQUIRE_PERMISSIONS, permissions);
