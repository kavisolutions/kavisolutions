import { Body, Controller, Get, Post } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { ApiTags } from "@nestjs/swagger";

import { OptionalAuth, Public } from "@/auth/auth.decorators";
import { CurrentIsAdmin, CurrentUser } from "@/auth/auth.guard";
import type { SessionUser } from "@/auth/auth.types";
import { CareerAuthService } from "@/modules/career/career-auth.service";
import {
  ForgotPasswordDto,
  RegisterCandidateDto,
  ResendOtpDto,
  ResetPasswordDto,
  VerifyOtpDto,
} from "@/modules/career/dto/career.dto";

@ApiTags("career-auth")
@Controller("career/auth")
export class CareerAuthController {
  constructor(private readonly service: CareerAuthService) {}

  @Post("register")
  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  register(@Body() body: RegisterCandidateDto) {
    return this.service.register(body);
  }

  @Post("resend-otp")
  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  resendOtp(@Body() body: ResendOtpDto) {
    return this.service.resendOtp(body);
  }

  @Post("verify-otp")
  @Public()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  verifyOtp(@Body() body: VerifyOtpDto) {
    return this.service.verifyOtp(body);
  }

  @Post("forgot-password")
  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  forgotPassword(@Body() body: ForgotPasswordDto) {
    return this.service.forgotPassword(body);
  }

  @Post("reset-password")
  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  resetPassword(@Body() body: ResetPasswordDto) {
    return this.service.resetPassword(body);
  }

  @Get("me")
  @OptionalAuth()
  me(@CurrentUser() user: SessionUser | null, @CurrentIsAdmin() isAdmin: boolean) {
    return this.service.me(user, isAdmin);
  }
}
