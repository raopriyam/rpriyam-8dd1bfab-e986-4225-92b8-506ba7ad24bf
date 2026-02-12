import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
  Inject,
} from '@nestjs/common';
import { OrganizationService } from '../organizations/organizations.service';
import { AuditService } from '../audit/audit.service';
import { AuditAction } from '../common/enums';

@Injectable()
export class OrganizationAccessGuard implements CanActivate {
  constructor(
    @Inject(OrganizationService)
    private readonly organizationService: OrganizationService,
    @Inject(AuditService) private readonly auditService: AuditService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user as {
      sub: string;
      organizationId: string;
      roleName: string;
    };

    const requestedOrgId =
      (request.params?.organizationId as string | undefined) ??
      (request.query?.organizationId as string | undefined) ??
      (request.body?.organizationId as string | undefined);

    if (!requestedOrgId) {
      return true;
    }

    const accessibleOrgIds = await this.organizationService.getAccessibleOrgIds(
      user.organizationId,
      user.roleName,
    );

    if (!accessibleOrgIds.includes(requestedOrgId)) {
      await this.auditService.log({
        userId: user.sub,
        action: AuditAction.PermissionDenied,
        resource: request.originalUrl ?? 'unknown',
        details: { requestedOrgId },
      });
      throw new ForbiddenException('Organization access denied');
    }

    return true;
  }
}
