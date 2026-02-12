import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from '../entities/audit-log.entity';
import { AuditAction } from '../common/enums';

interface AuditLogInput {
  userId: string | null;
  action: AuditAction;
  resource: string;
  details?: Record<string, unknown>;
}

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog) private readonly auditRepo: Repository<AuditLog>,
  ) {}

  async log(input: AuditLogInput) {
    const log = this.auditRepo.create({
      userId: input.userId ?? null,
      action: input.action,
      resource: input.resource,
      details: input.details ?? null,
    });

    await this.auditRepo.save(log);
  }

  async findLogs(params: {
    orgIds: string[];
    action?: string;
    startDate?: Date;
    endDate?: Date;
    limit?: number;
  }) {
    const limit = params.limit ?? 100;
    const qb = this.auditRepo
      .createQueryBuilder('log')
      .leftJoinAndSelect('log.user', 'user')
      .where('user.organizationId IN (:...orgIds)', { orgIds: params.orgIds })
      .orderBy('log.timestamp', 'DESC')
      .take(limit);

    if (params.action) {
      qb.andWhere('log.action = :action', { action: params.action });
    }

    if (params.startDate) {
      qb.andWhere('log.timestamp >= :start', { start: params.startDate });
    }

    if (params.endDate) {
      qb.andWhere('log.timestamp <= :end', { end: params.endDate });
    }

    const [logs, total] = await qb.getManyAndCount();

    return { logs, total };
  }

  async deleteLog(id: string, orgIds: string[]) {
    const log = await this.auditRepo.findOne({
      where: { id },
      relations: ['user'],
    });

    if (!log) {
      throw new NotFoundException('Audit log not found');
    }

    if (log.user && !orgIds.includes(log.user.organizationId)) {
      throw new ForbiddenException('Audit log access denied');
    }

    await this.auditRepo.remove(log);
  }
}
