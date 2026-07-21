import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';
import { Exclude } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { Role } from '../common/enums';

@Entity('users')
export class User {
  @ApiProperty()
  @PrimaryGeneratedColumn()
  id: number;

  @ApiProperty()
  @Column({ unique: true })
  username: string;

  @ApiProperty()
  @Column()
  email: string;

  @ApiProperty()
  @Column()
  fullName: string;

  // select: false keeps it out of default query results; @Exclude keeps it
  // out of any JSON response even when explicitly selected (e.g. login).
  @Exclude()
  @Column({ select: false })
  passwordHash: string;

  @ApiProperty({ enum: Role })
  @Column({ type: 'enum', enum: Role })
  role: Role;

  @ApiProperty()
  @CreateDateColumn()
  createdAt: Date;
}
