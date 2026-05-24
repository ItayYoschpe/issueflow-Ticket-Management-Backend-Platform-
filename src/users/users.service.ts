import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from './user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditAction, EntityType, Actor } from '../common/enums';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async create(dto: CreateUserDto, performedBy?: number): Promise<User> {
    const existing = await this.userRepo.findOne({
      where: [{ username: dto.username }, { email: dto.email }],
    });
    if (existing) {
      throw new ConflictException('Username or email already exists');
    }

    const password = dto.password || 'changeme';
    const passwordHash = await bcrypt.hash(password, 10);

    const user = this.userRepo.create({
      username: dto.username,
      email: dto.email,
      fullName: dto.fullName,
      role: dto.role,
      passwordHash,
    });
    const saved = await this.userRepo.save(user);

    await this.auditLogsService.log(
      AuditAction.CREATE,
      EntityType.USER,
      saved.id,
      performedBy ?? saved.id,
      Actor.USER,
    );

    return this.sanitize(saved);
  }

  async findAll(): Promise<User[]> {
    const users = await this.userRepo.find();
    return users.map((u) => this.sanitize(u));
  }

  async findOne(id: number): Promise<User> {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException(`User ${id} not found`);
    return this.sanitize(user);
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.userRepo
      .createQueryBuilder('user')
      .where('LOWER(user.username) = LOWER(:username)', { username })
      .getOne();
  }

  async findByUsernameWithPassword(username: string): Promise<User | null> {
    return this.userRepo
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.username = :username', { username })
      .getOne();
  }

  async update(
    id: number,
    dto: UpdateUserDto,
    performedBy?: number,
  ): Promise<User> {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException(`User ${id} not found`);

    if (dto.fullName !== undefined) user.fullName = dto.fullName;
    if (dto.role !== undefined) user.role = dto.role;

    const saved = await this.userRepo.save(user);

    await this.auditLogsService.log(
      AuditAction.UPDATE,
      EntityType.USER,
      id,
      performedBy ?? id,
      Actor.USER,
    );

    return this.sanitize(saved);
  }

  async remove(id: number, performedBy?: number): Promise<void> {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException(`User ${id} not found`);

    await this.userRepo.remove(user);

    await this.auditLogsService.log(
      AuditAction.DELETE,
      EntityType.USER,
      id,
      performedBy ?? id,
      Actor.USER,
    );
  }

  async findByIds(ids: number[]): Promise<User[]> {
    if (ids.length === 0) return [];
    return this.userRepo.createQueryBuilder('user').whereInIds(ids).getMany();
  }

  private sanitize(user: User): User {
    delete (user as any).passwordHash;
    return user;
  }
}
