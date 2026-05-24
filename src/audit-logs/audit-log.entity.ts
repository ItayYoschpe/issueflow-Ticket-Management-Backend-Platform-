import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';
import { AuditAction, EntityType, Actor } from '../common/enums';

@Entity('audit_logs')
export class AuditLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'enum', enum: AuditAction })
  action: AuditAction;

  @Column({ type: 'enum', enum: EntityType })
  entityType: EntityType;

  @Column()
  entityId: number;

  @Column({ nullable: true })
  performedBy: number;

  @Column({ type: 'enum', enum: Actor })
  actor: Actor;

  @CreateDateColumn()
  timestamp: Date;
}
