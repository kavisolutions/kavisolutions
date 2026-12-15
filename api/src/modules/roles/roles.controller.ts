import { Body, Controller, Delete, Get, Param, Patch, Post } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";

import { AdminOnly, RequirePermission } from "@/auth/auth.decorators";
import { RolesService } from "@/modules/roles/roles.service";

/* Team role-title catalog. Access-control roles live in the separate `roles`
   table and are not exposed through this admin endpoint. */
@ApiTags("roles")
@Controller("roles")
@AdminOnly()
@RequirePermission("workspace.role_titles")
@ApiBearerAuth()
export class RolesController {
  constructor(private readonly service: RolesService) {}

  @Get()
  async list() {
    return this.service.list();
  }

  @Post()
  async create(@Body() body: { name?: string }) {
    return this.service.create(body?.name);
  }

  @Patch(":id")
  async rename(@Param("id") id: string, @Body() body: { name?: string }) {
    return this.service.rename(id, body?.name);
  }

  @Delete(":id")
  async remove(@Param("id") id: string) {
    return this.service.remove(id);
  }
}
