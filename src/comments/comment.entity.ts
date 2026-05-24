import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  VersionColumn,
} from 'typeorm';

@Entity('comments')
export class Comment {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  ticketId: number;

  @Column()
  authorId: number;

  @Column('text')
  content: string;

  @VersionColumn()
  version: number;

  @CreateDateColumn()
  createdAt: Date;
}
