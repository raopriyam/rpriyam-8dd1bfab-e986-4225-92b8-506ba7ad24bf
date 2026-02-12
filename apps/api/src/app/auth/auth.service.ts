import { Injectable, UnauthorizedException, BadRequestException, Inject } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compare, hash } from 'bcrypt';
import { UsersService } from '../users/users.service';
import { AuditService } from '../audit/audit.service';
import { AuditAction, RoleName } from '../common/enums';
import { RegisterDto } from './auth.dto';

@Injectable()
export class AuthService {
  constructor(
    @Inject(UsersService) private readonly usersService: UsersService,
    @Inject(JwtService) private readonly jwtService: JwtService,
    @Inject(AuditService) private readonly auditService: AuditService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new BadRequestException('Email already registered');
    }

    const organizationId =
      dto.organizationId ??
      (await this.usersService.findOrganizationIdByName('Acme Engineering'));
    const roleId =
      dto.roleId ?? (await this.usersService.findRoleIdByName(RoleName.Viewer));

    if (!organizationId || !roleId) {
      throw new BadRequestException('Unable to assign organization or role');
    }

    const hashed = await hash(dto.password, 10);
    const user = await this.usersService.createUser({
      email: dto.email,
      password: hashed,
      organizationId,
      roleId,
    });

    await this.auditService.log({
      userId: user.id,
      action: AuditAction.UserRegister,
      resource: 'auth',
      details: { email: user.email },
    });

    return {
      id: user.id,
      email: user.email,
      organizationId: user.organizationId,
      roleId: user.roleId,
    };
  }

  async validateUser(email: string, password: string) {
    const user = await this.usersService.findByEmail(email, true);
    if (!user) {
      return null;
    }

    const isValid = await compare(password, user.password);
    if (!isValid) {
      return null;
    }

    return user;
  }

  async login(email: string, password: string) {
    const user = await this.validateUser(email, password);
    if (!user) {
      await this.auditService.log({
        userId: null,
        action: AuditAction.LoginFailed,
        resource: 'auth',
        details: { email },
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = {
      sub: user.id,
      email: user.email,
      organizationId: user.organizationId,
      roleId: user.roleId,
      roleName: user.role.name,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    await this.auditService.log({
      userId: user.id,
      action: AuditAction.LoginSuccess,
      resource: 'auth',
      details: { email: user.email },
    });

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        organizationId: user.organizationId,
        roleName: user.role.name,
      },
    };
  }
}
