import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditService } from './audit.service';
import { AuditController } from './audit.controller';
import { AuditLog } from '../entities/audit-log.entity';
import { OrganizationsModule } from '../organizations/organizations.module';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { OrganizationAccessGuard } from '../auth/org-access.guard';

@Module({
  imports: [TypeOrmModule.forFeature([AuditLog]), OrganizationsModule],
  providers: [AuditService, JwtAuthGuard, RolesGuard, OrganizationAccessGuard],
  controllers: [AuditController],
  exports: [AuditService],
})
export class AuditModule {}
