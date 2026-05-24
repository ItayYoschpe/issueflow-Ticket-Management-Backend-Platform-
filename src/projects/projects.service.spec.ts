import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ProjectsService } from './projects.service';
import { Project } from './project.entity';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { UsersService } from '../users/users.service';

describe('ProjectsService', () => {
  let service: ProjectsService;

  const mockProjectRepo = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    softRemove: jest.fn(),
    recover: jest.fn(),
  };

  const mockAuditLogsService = {
    log: jest.fn().mockResolvedValue({}),
  };

  const mockUsersService = {
    findOne: jest.fn().mockResolvedValue({ id: 1, username: 'owner' }),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProjectsService,
        { provide: getRepositoryToken(Project), useValue: mockProjectRepo },
        { provide: AuditLogsService, useValue: mockAuditLogsService },
        { provide: UsersService, useValue: mockUsersService },
      ],
    }).compile();

    service = module.get<ProjectsService>(ProjectsService);
  });

  describe('soft delete', () => {
    it('should soft-delete a project', async () => {
      mockProjectRepo.findOne.mockResolvedValue({
        id: 1,
        name: 'Test',
        deletedAt: null,
      });
      mockProjectRepo.softRemove.mockResolvedValue({});

      await service.softDelete(1, 1);
      expect(mockProjectRepo.softRemove).toHaveBeenCalled();
    });
  });

  describe('restore', () => {
    it('should restore a soft-deleted project', async () => {
      mockProjectRepo.findOne.mockResolvedValue({
        id: 1,
        name: 'Test',
        deletedAt: new Date(),
      });
      mockProjectRepo.recover.mockResolvedValue({});

      await service.restore(1, 1);
      expect(mockProjectRepo.recover).toHaveBeenCalled();
    });
  });
});
