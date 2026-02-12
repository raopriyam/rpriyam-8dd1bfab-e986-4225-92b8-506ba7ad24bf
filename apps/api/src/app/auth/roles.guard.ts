import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
  Inject,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RoleName, AuditAction } from '../common/enums';
import { AuditService } from '../audit/audit.service';

const roleRank: Record<RoleName, number> = {
  [RoleName.Owner]: 3,
  [RoleName.Admin]: 2,
  [RoleName.Viewer]: 1,
};

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(AuditService) private readonly auditService: AuditService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<RoleName[]>('roles', [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user as { roleName?: RoleName; sub?: string } | null;

    if (!user?.roleName) {
      await this.auditService.log({
        userId: user?.sub ?? null,
        action: AuditAction.PermissionDenied,
        resource: request.originalUrl ?? 'unknown',
        details: { reason: 'missing-role' },
      });
      throw new ForbiddenException('Insufficient permissions');
    }

    const userRank = roleRank[user.roleName] ?? 0;
    const isAllowed = requiredRoles.some((role) => userRank >= roleRank[role]);

    if (!isAllowed) {
      await this.auditService.log({
        userId: user.sub ?? null,
        action: AuditAction.PermissionDenied,
        resource: request.originalUrl ?? 'unknown',
        details: { role: user.roleName, required: requiredRoles },
      });
      throw new ForbiddenException('Insufficient permissions');
    }

    return true;
  }
}
