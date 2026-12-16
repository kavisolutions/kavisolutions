import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";

import { AdminOnly, RequirePermission } from "@/auth/auth.decorators";
import { TalentService } from "@/modules/talent/talent.service";

@ApiTags("talent")
@AdminOnly()
@RequirePermission("workspace.team")
@ApiBearerAuth()
@Controller("talent")
export class TalentController {
  constructor(private readonly service: TalentService) {}

  @Get("overview")
  overview() {
    return this.service.overview();
  }

  @Post("people")
  createPerson(@Body() body: unknown) {
    return this.service.createPerson(body);
  }

  @Patch("people/:id")
  updatePerson(@Param("id") id: string, @Body() body: unknown) {
    return this.service.updatePerson(id, body);
  }

  @Delete("people/:id")
  removePerson(@Param("id") id: string) {
    return this.service.removePerson(id);
  }

  @Post("initiatives")
  createInitiative(@Body() body: unknown) {
    return this.service.createInitiative(body);
  }

  @Patch("initiatives/:id")
  updateInitiative(@Param("id") id: string, @Body() body: unknown) {
    return this.service.updateInitiative(id, body);
  }

  @Delete("initiatives/:id")
  removeInitiative(@Param("id") id: string) {
    return this.service.removeInitiative(id);
  }

  @Post("assignments")
  createAssignment(@Body() body: unknown) {
    return this.service.createAssignment(body);
  }

  @Patch("assignments/:id")
  updateAssignment(@Param("id") id: string, @Body() body: unknown) {
    return this.service.updateAssignment(id, body);
  }

  @Delete("assignments/:id")
  removeAssignment(@Param("id") id: string) {
    return this.service.removeAssignment(id);
  }

  @Get("match")
  match(@Query("initiativeId") initiativeId: string) {
    return this.service.match(initiativeId);
  }
}
