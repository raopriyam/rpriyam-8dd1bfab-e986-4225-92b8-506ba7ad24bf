import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Inject,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task } from '../entities/task.entity';
import { OrganizationService } from '../organizations/organizations.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { ListTasksQuery } from './dto/list-tasks.query';
import { AuditService } from '../audit/audit.service';
import { AuditAction, RoleName } from '../common/enums';

interface RequestUser {
  sub: string;
  organizationId: string;
  roleName: RoleName;
}

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task) private readonly tasksRepo: Repository<Task>,
    @Inject(OrganizationService)
    private readonly organizationService: OrganizationService,
    @Inject(AuditService) private readonly auditService: AuditService,
  ) {}

  async createTask(dto: CreateTaskDto, user: RequestUser) {
    const task = this.tasksRepo.create({
      title: dto.title,
      description: dto.description ?? null,
      status: dto.status,
      category: dto.category,
      createdById: user.sub,
      organizationId: user.organizationId,
    });

    const saved = await this.tasksRepo.save(task);

    await this.auditService.log({
      userId: user.sub,
      action: AuditAction.TaskCreate,
      resource: 'task',
      details: { taskId: saved.id },
    });

    return saved;
  }

  async listTasks(query: ListTasksQuery, user: RequestUser) {
    const qb = this.tasksRepo.createQueryBuilder('task');

    if (query.status) {
      qb.andWhere('task.status = :status', { status: query.status });
    }

    if (query.category) {
      qb.andWhere('task.category = :category', { category: query.category });
    }

    const sortBy = query.sortBy ?? 'createdAt';
    const sortOrder = query.order ?? 'DESC';
    qb.orderBy(`task.${sortBy}`, sortOrder);

    const [tasks, total] = await qb.getManyAndCount();
    return { tasks, total };
  }

  async getTaskById(id: string, user: RequestUser) {
    const task = await this.tasksRepo.findOne({ where: { id } });
    if (!task) {
      throw new NotFoundException('Task not found');
    }

    // All roles can view tasks across organizations.

    return task;
  }

  async updateTask(id: string, dto: UpdateTaskDto, user: RequestUser) {
    const task = await this.tasksRepo.findOne({ where: { id } });
    if (!task) {
      throw new NotFoundException('Task not found');
    }

    if (task.organizationId !== user.organizationId) {
      throw new ForbiddenException('Task access denied');
    }

    const updated = this.tasksRepo.merge(task, {
      title: dto.title ?? task.title,
      description: dto.description ?? task.description,
      status: dto.status ?? task.status,
      category: dto.category ?? task.category,
      order: dto.order ?? task.order,
    });

    const saved = await this.tasksRepo.save(updated);

    await this.auditService.log({
      userId: user.sub,
      action: AuditAction.TaskUpdate,
      resource: 'task',
      details: { taskId: saved.id },
    });

    return saved;
  }

  async deleteTask(id: string, user: RequestUser) {
    const task = await this.tasksRepo.findOne({ where: { id } });
    if (!task) {
      throw new NotFoundException('Task not found');
    }

    if (task.organizationId !== user.organizationId) {
      throw new ForbiddenException('Task access denied');
    }

    await this.tasksRepo.remove(task);

    await this.auditService.log({
      userId: user.sub,
      action: AuditAction.TaskDelete,
      resource: 'task',
      details: { taskId: id },
    });
  }
}
