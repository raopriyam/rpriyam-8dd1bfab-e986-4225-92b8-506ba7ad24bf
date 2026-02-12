import { Controller, Delete, Get, Param, Query, UseGuards, Inject } from '@nestjs/common';
import { AuditService } from './audit.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { RoleName } from '../common/enums';
import { OrganizationAccessGuard } from '../auth/org-access.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { OrganizationService } from '../organizations/organizations.service';

@Controller('audit-log')
@UseGuards(JwtAuthGuard, RolesGuard, OrganizationAccessGuard)
export class AuditController {
  constructor(
    @Inject(AuditService) private readonly auditService: AuditService,
    @Inject(OrganizationService)
    private readonly organizationService: OrganizationService,
  ) {}

  @Get()
  @Roles(RoleName.Owner, RoleName.Admin)
  async list(
    @CurrentUser() user: { organizationId: string; roleName: RoleName },
    @Query('action') action?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('limit') limit?: string,
  ) {
    const orgIds = await this.organizationService.getAccessibleOrgIds(
      user.organizationId,
      user.roleName,
    );

    return this.auditService.findLogs({
      orgIds,
      action,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Delete(':id')
  @Roles(RoleName.Owner)
  async remove(
    @Param('id') id: string,
    @CurrentUser() user: { organizationId: string; roleName: RoleName },
  ) {
    const orgIds = await this.organizationService.getAccessibleOrgIds(
      user.organizationId,
      user.roleName,
    );

    await this.auditService.deleteLog(id, orgIds);
    return { success: true };
  }
}
