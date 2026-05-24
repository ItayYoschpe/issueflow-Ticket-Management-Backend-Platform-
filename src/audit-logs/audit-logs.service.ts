import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from './audit-log.entity';
import { AuditAction, EntityType, Actor } from '../common/enums';

@Injectable()
export class AuditLogsService {
  constructor(
    @InjectRepository(AuditLog)
    private readonly auditLogRepo: Repository<AuditLog>,
  ) {}

  async log(
    action: AuditAction,
    entityType: EntityType,
    entityId: number,
    performedBy: number | null,
    actor: Actor,
  ): Promise<AuditLog> {
    const entry = this.auditLogRepo.create({
      action,
      entityType,
      entityId,
      performedBy,
      actor,
    });
    return this.auditLogRepo.save(entry);
  }

  async findAll(filters: {
    entityType?: string;
    entityId?: number;
    action?: string;
    actor?: string;
  }): Promise<AuditLog[]> {
    const qb = this.auditLogRepo.createQueryBuilder('log');

    if (filters.entityType) {
      qb.andWhere('log.entityType = :entityType', {
        entityType: filters.entityType,
      });
    }
    if (filters.entityId) {
      qb.andWhere('log.entityId = :entityId', {
        entityId: filters.entityId,
      });
    }
    if (filters.action) {
      qb.andWhere('log.action = :action', { action: filters.action });
    }
    if (filters.actor) {
      qb.andWhere('log.actor = :actor', { actor: filters.actor });
    }

    qb.orderBy('log.timestamp', 'DESC');
    return qb.getMany();
  }
}
