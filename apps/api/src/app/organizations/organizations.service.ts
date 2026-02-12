import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Organization } from '../entities/organization.entity';
import { RoleName } from '../common/enums';

@Injectable()
export class OrganizationService {
  constructor(
    @InjectRepository(Organization)
    private readonly orgRepo: Repository<Organization>,
  ) {}

  async getAccessibleOrgIds(orgId: string, roleName: RoleName | string) {
    if (roleName !== RoleName.Owner) {
      return [orgId];
    }

    const [parents, children] = await Promise.all([
      this.getParentOrgIds(orgId),
      this.getChildOrgIds(orgId),
    ]);

    return Array.from(new Set([orgId, ...parents, ...children]));
  }

  private async getParentOrgIds(orgId: string) {
    const ids: string[] = [];
    let current = await this.orgRepo.findOne({ where: { id: orgId } });

    while (current?.parentOrganizationId) {
      ids.push(current.parentOrganizationId);
      current = await this.orgRepo.findOne({
        where: { id: current.parentOrganizationId },
      });
    }

    return ids;
  }

  private async getChildOrgIds(orgId: string) {
    const ids: string[] = [];
    const queue = [orgId];

    while (queue.length > 0) {
      const current = queue.shift();
      if (!current) {
        continue;
      }

      const children = await this.orgRepo.find({
        where: { parentOrganizationId: current },
      });

      for (const child of children) {
        ids.push(child.id);
        queue.push(child.id);
      }
    }

    return ids;
  }
}
