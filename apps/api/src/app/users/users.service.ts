import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { Organization } from '../entities/organization.entity';
import { Role } from '../entities/role.entity';
import { RoleName } from '../common/enums';

interface CreateUserInput {
  email: string;
  password: string;
  organizationId: string;
  roleId: string;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly usersRepo: Repository<User>,
    @InjectRepository(Organization)
    private readonly orgRepo: Repository<Organization>,
    @InjectRepository(Role) private readonly roleRepo: Repository<Role>,
  ) {}

  async findByEmail(email: string, withPassword = false) {
    if (!withPassword) {
      return this.usersRepo.findOne({
        where: { email },
        relations: ['role'],
      });
    }

    return this.usersRepo
      .createQueryBuilder('user')
      .addSelect('user.password')
      .leftJoinAndSelect('user.role', 'role')
      .where('user.email = :email', { email })
      .getOne();
  }

  async createUser(input: CreateUserInput) {
    const org = await this.orgRepo.findOne({ where: { id: input.organizationId } });
    if (!org) {
      throw new NotFoundException('Organization not found');
    }

    const role = await this.roleRepo.findOne({ where: { id: input.roleId } });
    if (!role) {
      throw new NotFoundException('Role not found');
    }

    const user = this.usersRepo.create({
      email: input.email,
      password: input.password,
      organizationId: input.organizationId,
      roleId: input.roleId,
    });

    return this.usersRepo.save(user);
  }

  findById(id: string) {
    return this.usersRepo.findOne({ where: { id }, relations: ['role'] });
  }

  async findOrganizationIdByName(name: string) {
    const org = await this.orgRepo.findOne({ where: { name } });
    return org?.id ?? null;
  }

  async findRoleIdByName(name: RoleName) {
    const role = await this.roleRepo.findOne({ where: { name } });
    return role?.id ?? null;
  }

  async listUsers() {
    const users = await this.usersRepo
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.role', 'role')
      .leftJoinAndSelect('user.organization', 'organization')
      .orderBy('user.createdAt', 'DESC')
      .getMany();

    return users.map(({ password, ...rest }) => rest);
  }
}
