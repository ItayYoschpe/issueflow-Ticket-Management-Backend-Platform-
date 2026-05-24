import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DependenciesService } from './dependencies.service';
import { TicketDependency } from './ticket-dependency.entity';
import { TicketsService } from '../tickets/tickets.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { TicketStatus } from '../common/enums';

describe('DependenciesService', () => {
  let service: DependenciesService;

  const mockDepRepo = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    remove: jest.fn(),
  };

  const mockTicketsService = {
    findOne: jest.fn(),
    findOneRaw: jest.fn(),
  };

  const mockAuditLogsService = {
    log: jest.fn().mockResolvedValue({}),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DependenciesService,
        {
          provide: getRepositoryToken(TicketDependency),
          useValue: mockDepRepo,
        },
        { provide: TicketsService, useValue: mockTicketsService },
        { provide: AuditLogsService, useValue: mockAuditLogsService },
      ],
    }).compile();

    service = module.get<DependenciesService>(DependenciesService);
  });

  describe('addDependency', () => {
    it('should reject self-referencing dependency', async () => {
      await expect(service.addDependency(1, 1, 1)).rejects.toThrow(
        'A ticket cannot block itself',
      );
    });

    it('should reject direct cycle (A->B then B->A)', async () => {
      mockTicketsService.findOneRaw
        .mockResolvedValueOnce({ id: 2, projectId: 1 })
        .mockResolvedValueOnce({ id: 1, projectId: 1 });
      mockDepRepo.findOne.mockResolvedValue(null);
      mockDepRepo.find.mockResolvedValue([{ ticketId: 1, blockedById: 2 }]);

      await expect(service.addDependency(2, 1, 1)).rejects.toThrow(
        'circular dependency',
      );
    });
  });

  describe('hasUnresolvedBlockers', () => {
    it('should return true when blockers are not DONE', async () => {
      mockDepRepo.find.mockResolvedValue([{ ticketId: 1, blockedById: 2 }]);
      mockTicketsService.findOneRaw.mockResolvedValue({
        id: 2,
        status: TicketStatus.IN_PROGRESS,
      });

      const result = await service.hasUnresolvedBlockers(1);
      expect(result).toBe(true);
    });

    it('should return false when all blockers are DONE', async () => {
      mockDepRepo.find.mockResolvedValue([{ ticketId: 1, blockedById: 2 }]);
      mockTicketsService.findOneRaw.mockResolvedValue({
        id: 2,
        status: TicketStatus.DONE,
      });

      const result = await service.hasUnresolvedBlockers(1);
      expect(result).toBe(false);
    });
  });
});
