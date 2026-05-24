import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity('attachments')
export class Attachment {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  ticketId: number;

  @Column()
  filename: string;

  @Column()
  contentType: string;

  @Column()
  filePath: string;

  @CreateDateColumn()
  createdAt: Date;
}
