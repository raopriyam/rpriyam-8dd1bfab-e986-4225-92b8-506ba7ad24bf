import { SetMetadata } from '@nestjs/common';
import { RoleName } from '../common/enums';

export const Roles = (...roles: RoleName[]) => SetMetadata('roles', roles);
