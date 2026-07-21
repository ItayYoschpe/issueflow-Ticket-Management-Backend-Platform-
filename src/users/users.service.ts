import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from './user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditAction, EntityType, Actor, Role } from '../common/enums';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';

const BCRYPT_SALT_ROUNDS = 10;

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

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS);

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

    return saved;
  }

  async findAll(): Promise<User[]> {
    return this.userRepo.find();
  }

  async findOne(id: number): Promise<User> {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException(`User ${id} not found`);
    return user;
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
    currentUser: AuthenticatedUser,
  ): Promise<User> {
    this.assertCanModify(id, dto, currentUser);

    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException(`User ${id} not found`);

    if (dto.fullName !== undefined) user.fullName = dto.fullName;
    if (dto.role !== undefined) user.role = dto.role;

    const saved = await this.userRepo.save(user);

    await this.auditLogsService.log(
      AuditAction.UPDATE,
      EntityType.USER,
      id,
      currentUser.id,
      Actor.USER,
    );

    return saved;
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

  /**
   * Users may update their own `fullName`. Changing a `role`, or updating
   * a different user's profile at all, requires the ADMIN role.
   */
  private assertCanModify(
    targetId: number,
    dto: UpdateUserDto,
    currentUser: AuthenticatedUser,
  ): void {
    const isAdmin = currentUser.role === Role.ADMIN;
    const isSelf = currentUser.id === targetId;

    if (!isAdmin && !isSelf) {
      throw new ForbiddenException('You can only update your own profile');
    }
    if (!isAdmin && dto.role !== undefined) {
      throw new ForbiddenException('Only an ADMIN can change a user role');
    }
  }
}
