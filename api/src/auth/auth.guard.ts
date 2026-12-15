import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
  createParamDecorator,
} from "@nestjs/common";
import type { Request } from "express";

import { authDecision, resolveRouteAuthMode } from "@/_shared/route-auth";
import { AccessService } from "@/modules/access/access.service";
import { AuthService } from "@/auth/auth.service";
import type { SessionUser } from "@/auth/auth.types";

export const IS_PUBLIC = "kavi:is-public";
export const IS_OPTIONAL_AUTH = "kavi:is-optional-auth";
export const IS_ADMIN_ONLY = "kavi:is-admin-only";
export const REQUIRE_PERMISSIONS = "kavi:require-permissions";

export type AuthedRequest = Request & {
  user?: SessionUser | null;
  isAdmin?: boolean;
};

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly authService: AuthService,
    private readonly accessService: AccessService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const mode = resolveRouteAuthMode({
      isPublic: this.hasMetadata(context, IS_PUBLIC),
      isOptional: this.hasMetadata(context, IS_OPTIONAL_AUTH),
      isAdminOnly: this.hasMetadata(context, IS_ADMIN_ONLY),
    });

    const request = context.switchToHttp().getRequest<AuthedRequest>();
    const user = await this.authService.getSession(request.headers);
    request.user = user;
    request.isAdmin = await this.authService.isAdmin(user);

    const decision = authDecision(mode, {
      hasUser: Boolean(user),
      isAdmin: request.isAdmin === true,
    });

    if (decision === "unauthorized") throw new UnauthorizedException("Sign in required");
    if (decision === "forbidden") throw new ForbiddenException("Admins only");

    const required = this.getMetadata<string[]>(context, REQUIRE_PERMISSIONS) ?? [];
    if (required.length > 0) {
      if (!user) throw new UnauthorizedException("Sign in required");
      const access = await this.accessService.accessForUser(
        user,
        await this.authService.isAllowlistedAdmin(user),
      );
      const missing = required.filter((permission) => !access.permissions.includes(permission));
      if (missing.length > 0) {
        throw new ForbiddenException(`Missing permission: ${missing.join(", ")}`);
      }
    }

    return true;
  }

  private getMetadata<T>(context: ExecutionContext, key: string): T | undefined {
    const handler = Reflect.getMetadata(key, context.getHandler()) as T | undefined;
    if (handler !== undefined) return handler;
    return Reflect.getMetadata(key, context.getClass()) as T | undefined;
  }

  private hasMetadata(context: ExecutionContext, key: string): boolean {
    return this.getMetadata<boolean>(context, key) === true;
  }
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): SessionUser | null => {
    const request = context.switchToHttp().getRequest<AuthedRequest>();
    return request.user ?? null;
  },
);

export const CurrentIsAdmin = createParamDecorator(
  (_data: unknown, context: ExecutionContext): boolean => {
    const request = context.switchToHttp().getRequest<AuthedRequest>();
    return request.isAdmin === true;
  },
);
