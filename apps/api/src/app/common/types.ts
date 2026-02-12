import { RoleName } from './enums';

export interface JwtPayload {
  sub: string;
  email: string;
  organizationId: string;
  roleId: string;
  roleName: RoleName;
}

export interface RequestUser extends JwtPayload {
  iat?: number;
  exp?: number;
}
