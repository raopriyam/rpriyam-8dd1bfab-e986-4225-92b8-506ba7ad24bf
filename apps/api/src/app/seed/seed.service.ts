import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Organization } from '../entities/organization.entity';
import { Role } from '../entities/role.entity';
import { Permission } from '../entities/permission.entity';
import { User } from '../entities/user.entity';
import { Task } from '../entities/task.entity';
import { RoleName, TaskStatus } from '../common/enums';
import { hash } from 'bcrypt';

@Injectable()
export class SeedService implements OnModuleInit {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectRepository(Organization)
    private readonly orgRepo: Repository<Organization>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    @InjectRepository(Permission)
    private readonly permissionRepo: Repository<Permission>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Task)
    private readonly taskRepo: Repository<Task>,
  ) {}

  async onModuleInit() {
    const orgCount = await this.orgRepo.count();
    if (orgCount > 0) {
      return;
    }

    this.logger.log('Seeding initial data');

    const org1 = await this.orgRepo.save(
      this.orgRepo.create({ name: 'Acme Corp', parentOrganizationId: null }),
    );
    const org2 = await this.orgRepo.save(
      this.orgRepo.create({
        name: 'Acme Engineering',
        parentOrganizationId: org1.id,
      }),
    );

    const ownerRole = await this.roleRepo.save(
      this.roleRepo.create({ name: RoleName.Owner }),
    );
    const adminRole = await this.roleRepo.save(
      this.roleRepo.create({ name: RoleName.Admin }),
    );
    const viewerRole = await this.roleRepo.save(
      this.roleRepo.create({ name: RoleName.Viewer }),
    );

    const permissions = [
      { roleId: ownerRole.id, resource: 'task', action: 'create' },
      { roleId: ownerRole.id, resource: 'task', action: 'read' },
      { roleId: ownerRole.id, resource: 'task', action: 'update' },
      { roleId: ownerRole.id, resource: 'task', action: 'delete' },
      { roleId: ownerRole.id, resource: 'audit-log', action: 'read' },
      { roleId: adminRole.id, resource: 'task', action: 'create' },
      { roleId: adminRole.id, resource: 'task', action: 'read' },
      { roleId: adminRole.id, resource: 'task', action: 'update' },
      { roleId: adminRole.id, resource: 'task', action: 'delete' },
      { roleId: adminRole.id, resource: 'audit-log', action: 'read' },
      { roleId: viewerRole.id, resource: 'task', action: 'read' },
    ];

    await this.permissionRepo.save(
      permissions.map((p) => this.permissionRepo.create(p)),
    );

    const passwordHash = await hash('password123', 10);

    const owner = await this.userRepo.save(
      this.userRepo.create({
        email: 'owner@acme.com',
        password: passwordHash,
        organizationId: org1.id,
        roleId: ownerRole.id,
      }),
    );

    const admin = await this.userRepo.save(
      this.userRepo.create({
        email: 'admin@acme.com',
        password: passwordHash,
        organizationId: org1.id,
        roleId: adminRole.id,
      }),
    );

    const viewer = await this.userRepo.save(
      this.userRepo.create({
        email: 'viewer@acme.com',
        password: passwordHash,
        organizationId: org2.id,
        roleId: viewerRole.id,
      }),
    );

    await this.taskRepo.save([
      this.taskRepo.create({
        title: 'Setup CI/CD pipeline',
        status: TaskStatus.InProgress,
        category: 'Work',
        organizationId: org1.id,
        createdById: owner.id,
      }),
      this.taskRepo.create({
        title: 'Review pull request',
        status: TaskStatus.Todo,
        category: 'Work',
        organizationId: org2.id,
        createdById: admin.id,
      }),
      this.taskRepo.create({
        title: 'Prepare roadmap',
        status: TaskStatus.Todo,
        category: 'Work',
        organizationId: org1.id,
        createdById: owner.id,
      }),
      this.taskRepo.create({
        title: 'Customer follow-up',
        status: TaskStatus.Done,
        category: 'Personal',
        organizationId: org2.id,
        createdById: viewer.id,
      }),
    ]);
  }
}
