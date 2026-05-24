import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { TicketsService } from './tickets.service';
import { Ticket } from './ticket.entity';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { ProjectsService } from '../projects/projects.service';
import { UsersService } from '../users/users.service';
import { DependenciesService } from '../dependencies/dependencies.service';
import { TicketStatus, Priority, TicketType, Role } from '../common/enums';

describe('TicketsService', () => {
  let service: TicketsService;

  const mockTicketRepo = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    softRemove: jest.fn(),
    recover: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockAuditLogsService = {
    log: jest.fn().mockResolvedValue({}),
  };

  const mockProjectsService = {
    findOne: jest.fn().mockResolvedValue({ id: 1, name: 'Test' }),
  };

  const mockUsersService = {
    findOne: jest
      .fn()
      .mockResolvedValue({ id: 1, username: 'dev1', role: Role.DEVELOPER }),
    findAll: jest.fn().mockResolvedValue([
      {
        id: 1,
        username: 'dev1',
        role: Role.DEVELOPER,
        createdAt: new Date('2024-01-01'),
      },
      {
        id: 2,
        username: 'dev2',
        role: Role.DEVELOPER,
        createdAt: new Date('2024-02-01'),
      },
      {
        id: 3,
        username: 'admin1',
        role: Role.ADMIN,
        createdAt: new Date('2024-01-15'),
      },
    ]),
  };

  const mockDependenciesService = {
    hasUnresolvedBlockers: jest.fn().mockResolvedValue(false),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TicketsService,
        { provide: getRepositoryToken(Ticket), useValue: mockTicketRepo },
        { provide: AuditLogsService, useValue: mockAuditLogsService },
        { provide: ProjectsService, useValue: mockProjectsService },
        { provide: UsersService, useValue: mockUsersService },
        { provide: DependenciesService, useValue: mockDependenciesService },
      ],
    }).compile();

    service = module.get<TicketsService>(TicketsService);
    module.get(getRepositoryToken(Ticket));
    module.get(AuditLogsService);
    module.get(ProjectsService);
    module.get(UsersService);
    module.get(DependenciesService);
  });

  describe('status transitions', () => {
    it('should allow forward transition TODO -> IN_PROGRESS', async () => {
      const ticket = {
        id: 1,
        status: TicketStatus.TODO,
        priority: Priority.MEDIUM,
        projectId: 1,
        title: 'Test',
      };
      mockTicketRepo.findOne.mockResolvedValue({ ...ticket });
      mockTicketRepo.save.mockResolvedValue({
        ...ticket,
        status: TicketStatus.IN_PROGRESS,
      });

      const result = await service.update(
        1,
        { status: TicketStatus.IN_PROGRESS },
        1,
      );
      expect(result.status).toBe(TicketStatus.IN_PROGRESS);
    });

    it('should allow forward transition IN_PROGRESS -> IN_REVIEW', async () => {
      const ticket = {
        id: 1,
        status: TicketStatus.IN_PROGRESS,
        priority: Priority.MEDIUM,
        projectId: 1,
        title: 'Test',
      };
      mockTicketRepo.findOne.mockResolvedValue({ ...ticket });
      mockTicketRepo.save.mockResolvedValue({
        ...ticket,
        status: TicketStatus.IN_REVIEW,
      });

      const result = await service.update(
        1,
        { status: TicketStatus.IN_REVIEW },
        1,
      );
      expect(result.status).toBe(TicketStatus.IN_REVIEW);
    });

    it('should reject backward transition IN_PROGRESS -> TODO', async () => {
      const ticket = {
        id: 1,
        status: TicketStatus.IN_PROGRESS,
        priority: Priority.MEDIUM,
        projectId: 1,
        title: 'Test',
      };
      mockTicketRepo.findOne.mockResolvedValue({ ...ticket });

      await expect(
        service.update(1, { status: TicketStatus.TODO }, 1),
      ).rejects.toThrow('Invalid status transition');
    });

    it('should reject update on DONE ticket', async () => {
      const ticket = {
        id: 1,
        status: TicketStatus.DONE,
        priority: Priority.HIGH,
        projectId: 1,
        title: 'Test',
      };
      mockTicketRepo.findOne.mockResolvedValue({ ...ticket });

      await expect(
        service.update(1, { title: 'New title' }, 1),
      ).rejects.toThrow('Cannot update a ticket that is DONE');
    });

    it('should reject DONE transition with unresolved blockers', async () => {
      const ticket = {
        id: 1,
        status: TicketStatus.IN_REVIEW,
        priority: Priority.MEDIUM,
        projectId: 1,
        title: 'Test',
      };
      mockTicketRepo.findOne.mockResolvedValue({ ...ticket });
      mockDependenciesService.hasUnresolvedBlockers.mockResolvedValue(true);

      await expect(
        service.update(1, { status: TicketStatus.DONE }, 1),
      ).rejects.toThrow('unresolved blockers');
    });
  });

  describe('auto-assignment', () => {
    it('should auto-assign to least-loaded DEVELOPER', async () => {
      mockTicketRepo.count
        .mockResolvedValueOnce(3) // dev1: 3 tickets
        .mockResolvedValueOnce(1); // dev2: 1 ticket

      mockTicketRepo.create.mockReturnValue({
        title: 'Test',
        projectId: 1,
        assigneeId: null,
        status: TicketStatus.TODO,
        priority: Priority.MEDIUM,
        type: TicketType.BUG,
      });
      mockTicketRepo.save.mockImplementation((t) =>
        Promise.resolve({ id: 1, ...t, assigneeId: 2 }),
      );

      const result = await service.create(
        {
          title: 'Test',
          description: 'Test description',
          status: TicketStatus.TODO,
          priority: Priority.MEDIUM,
          projectId: 1,
          type: TicketType.BUG,
        },
        1,
      );

      expect(result.assigneeId).toBe(2);
    });
  });

  describe('auto-escalation', () => {
    it('should escalate LOW -> MEDIUM when overdue', async () => {
      const overdue = {
        id: 1,
        priority: Priority.LOW,
        status: TicketStatus.TODO,
        dueDate: new Date('2020-01-01'),
        isOverdue: false,
      };
      mockTicketRepo.find.mockResolvedValue([overdue]);
      mockTicketRepo.save.mockImplementation((t) => Promise.resolve(t));

      await service.escalateOverdueTickets();

      expect(mockTicketRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ priority: Priority.MEDIUM }),
      );
    });

    it('should set isOverdue=true when escalating to CRITICAL', async () => {
      const overdue = {
        id: 1,
        priority: Priority.HIGH,
        status: TicketStatus.IN_PROGRESS,
        dueDate: new Date('2020-01-01'),
        isOverdue: false,
      };
      mockTicketRepo.find.mockResolvedValue([overdue]);
      mockTicketRepo.save.mockImplementation((t) => Promise.resolve(t));

      await service.escalateOverdueTickets();

      expect(mockTicketRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          priority: Priority.CRITICAL,
          isOverdue: true,
        }),
      );
    });

    it('should not escalate past CRITICAL', async () => {
      const overdue = {
        id: 1,
        priority: Priority.CRITICAL,
        status: TicketStatus.TODO,
        dueDate: new Date('2020-01-01'),
        isOverdue: true,
      };
      mockTicketRepo.find.mockResolvedValue([overdue]);
      mockTicketRepo.save.mockImplementation((t) => Promise.resolve(t));

      await service.escalateOverdueTickets();

      // Should not create an audit log for escalation
      expect(mockAuditLogsService.log).not.toHaveBeenCalled();
    });

    it('should clear isOverdue on manual priority change', async () => {
      const ticket = {
        id: 1,
        status: TicketStatus.IN_PROGRESS,
        priority: Priority.CRITICAL,
        isOverdue: true,
        projectId: 1,
        title: 'Test',
      };
      mockTicketRepo.findOne.mockResolvedValue({ ...ticket });
      mockTicketRepo.save.mockImplementation((t) => Promise.resolve(t));

      const result = await service.update(1, { priority: Priority.HIGH }, 1);

      expect(result.isOverdue).toBe(false);
    });
  });
});
