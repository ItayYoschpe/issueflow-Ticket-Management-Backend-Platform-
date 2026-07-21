import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UsersService } from './users.service';
import { User } from './user.entity';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { Role } from '../common/enums';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';

describe('UsersService', () => {
  let service: UsersService;

  const mockUserRepo = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    remove: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockAuditLogsService = {
    log: jest.fn().mockResolvedValue({}),
  };

  const adminUser: AuthenticatedUser = {
    id: 1,
    username: 'admin',
    role: Role.ADMIN,
    jti: 'test-jti',
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getRepositoryToken(User), useValue: mockUserRepo },
        { provide: AuditLogsService, useValue: mockAuditLogsService },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    module.get(getRepositoryToken(User));
  });

  describe('create', () => {
    it('should create a user with hashed password', async () => {
      mockUserRepo.findOne.mockResolvedValue(null);
      mockUserRepo.create.mockImplementation((data) => ({ id: 1, ...data }));
      mockUserRepo.save.mockImplementation((data) => Promise.resolve(data));

      const result = await service.create({
        username: 'jdoe',
        email: 'jdoe@example.com',
        fullName: 'John Doe',
        role: Role.DEVELOPER,
        password: 'secret',
      });

      expect(result.username).toBe('jdoe');
      expect(result.email).toBe('jdoe@example.com');
      expect(result.passwordHash).not.toBe('secret');
      expect(result.passwordHash.length).toBeGreaterThan(0);
    });
  });

  describe('findOne', () => {
    it('should return user by id', async () => {
      mockUserRepo.findOne.mockResolvedValue({
        id: 1,
        username: 'jdoe',
        email: 'jdoe@example.com',
        fullName: 'John Doe',
        role: Role.DEVELOPER,
      });

      const result = await service.findOne(1);
      expect(result.id).toBe(1);
    });
  });

  describe('update', () => {
    it('should update fullName and role', async () => {
      const user = {
        id: 1,
        username: 'jdoe',
        email: 'jdoe@example.com',
        fullName: 'John Doe',
        role: Role.DEVELOPER,
      };
      mockUserRepo.findOne.mockResolvedValue({ ...user });
      mockUserRepo.save.mockImplementation((u) => Promise.resolve(u));

      const result = await service.update(
        1,
        { fullName: 'Jane Doe', role: Role.ADMIN },
        adminUser,
      );

      expect(result.fullName).toBe('Jane Doe');
      expect(result.role).toBe(Role.ADMIN);
    });
  });
});
