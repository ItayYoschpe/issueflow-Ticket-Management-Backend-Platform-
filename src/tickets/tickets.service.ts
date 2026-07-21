import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, Not } from 'typeorm';
import { Ticket } from './ticket.entity';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { TicketQueryDto } from './dto/ticket-query.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { ProjectsService } from '../projects/projects.service';
import { UsersService } from '../users/users.service';
import { DependenciesService } from '../dependencies/dependencies.service';
import { PaginatedResult } from '../common/dto/paginated-response.dto';
import { TicketResponse } from './ticket-response.interface';
import {
  AuditAction,
  EntityType,
  Actor,
  TicketStatus,
  STATUS_ORDER,
  Priority,
  PRIORITY_ORDER,
  Role,
} from '../common/enums';

interface CsvImportRow {
  title?: string;
  description?: string;
  status?: string;
  priority?: string;
  type?: string;
  assigneeId?: string;
}

export interface CsvImportResult {
  created: number;
  failed: number;
  errors: string[];
}

@Injectable()
export class TicketsService {
  constructor(
    @InjectRepository(Ticket)
    private readonly ticketRepo: Repository<Ticket>,
    private readonly auditLogsService: AuditLogsService,
    @Inject(forwardRef(() => ProjectsService))
    private readonly projectsService: ProjectsService,
    private readonly usersService: UsersService,
    @Inject(forwardRef(() => DependenciesService))
    private readonly dependenciesService: DependenciesService,
  ) {}

  async create(
    dto: CreateTicketDto,
    performedBy: number,
  ): Promise<TicketResponse> {
    await this.projectsService.findOne(dto.projectId);

    if (dto.assigneeId) {
      await this.usersService.findOne(dto.assigneeId);
    }

    const ticket = this.ticketRepo.create({
      title: dto.title,
      description: dto.description,
      status: dto.status,
      priority: dto.priority,
      type: dto.type,
      projectId: dto.projectId,
      assigneeId: dto.assigneeId || null,
      dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
    });

    let autoAssigned = false;

    if (!ticket.assigneeId) {
      const assignee = await this.findLeastLoadedDeveloper(dto.projectId);
      if (assignee) {
        ticket.assigneeId = assignee.id;
        autoAssigned = true;
      }
    }

    const saved = await this.ticketRepo.save(ticket);

    await this.auditLogsService.log(
      AuditAction.CREATE,
      EntityType.TICKET,
      saved.id,
      performedBy,
      Actor.USER,
    );

    if (autoAssigned) {
      await this.auditLogsService.log(
        AuditAction.AUTO_ASSIGN,
        EntityType.TICKET,
        saved.id,
        null,
        Actor.SYSTEM,
      );
    }

    return this.toResponse(saved);
  }

  async findByProject(
    query: TicketQueryDto,
  ): Promise<PaginatedResult<TicketResponse>> {
    await this.projectsService.findOne(query.projectId);

    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;

    const [tickets, total] = await this.ticketRepo.findAndCount({
      where: {
        projectId: query.projectId,
        ...(query.status && { status: query.status }),
        ...(query.priority && { priority: query.priority }),
        ...(query.type && { type: query.type }),
        ...(query.assigneeId && { assigneeId: query.assigneeId }),
      },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    return {
      data: tickets.map((t) => this.toResponse(t)),
      total,
      page,
      pageSize,
    };
  }

  async findOne(id: number): Promise<TicketResponse> {
    const ticket = await this.ticketRepo.findOne({ where: { id } });
    if (!ticket) throw new NotFoundException(`Ticket ${id} not found`);
    return this.toResponse(ticket);
  }

  async findOneRaw(id: number): Promise<Ticket> {
    const ticket = await this.ticketRepo.findOne({ where: { id } });
    if (!ticket) throw new NotFoundException(`Ticket ${id} not found`);
    return ticket;
  }

  async findOneRawIncludingDeleted(id: number): Promise<Ticket> {
    const ticket = await this.ticketRepo.findOne({
      where: { id },
      withDeleted: true,
    });
    if (!ticket) throw new NotFoundException(`Ticket ${id} not found`);
    return ticket;
  }

  async update(
    id: number,
    dto: UpdateTicketDto,
    performedBy: number,
  ): Promise<TicketResponse> {
    const ticket = await this.ticketRepo.findOne({ where: { id } });
    if (!ticket) throw new NotFoundException(`Ticket ${id} not found`);

    if (ticket.status === TicketStatus.DONE) {
      throw new BadRequestException('Cannot update a ticket that is DONE');
    }

    if (dto.status && dto.status !== ticket.status) {
      this.validateStatusTransition(ticket.status, dto.status);

      if (dto.status === TicketStatus.DONE) {
        const hasUnresolved =
          await this.dependenciesService.hasUnresolvedBlockers(id);
        if (hasUnresolved) {
          throw new BadRequestException(
            'Cannot move to DONE with unresolved blockers',
          );
        }
      }
    }

    if (dto.assigneeId !== undefined) {
      if (dto.assigneeId !== null) {
        await this.usersService.findOne(dto.assigneeId);
      }
      ticket.assigneeId = dto.assigneeId;
    }

    const manualPriorityChange =
      dto.priority !== undefined && dto.priority !== ticket.priority;

    if (dto.title !== undefined) ticket.title = dto.title;
    if (dto.description !== undefined) ticket.description = dto.description;
    if (dto.status !== undefined) ticket.status = dto.status;
    if (dto.priority !== undefined) ticket.priority = dto.priority;
    if (dto.dueDate !== undefined)
      ticket.dueDate = dto.dueDate ? new Date(dto.dueDate) : null;

    if (manualPriorityChange) {
      ticket.isOverdue = false;
    }

    try {
      const saved = await this.ticketRepo.save(ticket);

      await this.auditLogsService.log(
        AuditAction.UPDATE,
        EntityType.TICKET,
        id,
        performedBy,
        Actor.USER,
      );

      return this.toResponse(saved);
    } catch (err) {
      if (this.isOptimisticLockError(err)) {
        throw new ConflictException(
          'Ticket was modified by another user. Please retry.',
        );
      }
      throw err;
    }
  }

  async softDelete(id: number, performedBy: number): Promise<void> {
    const ticket = await this.ticketRepo.findOne({ where: { id } });
    if (!ticket) throw new NotFoundException(`Ticket ${id} not found`);

    await this.ticketRepo.softRemove(ticket);

    await this.auditLogsService.log(
      AuditAction.DELETE,
      EntityType.TICKET,
      id,
      performedBy,
      Actor.USER,
    );
  }

  async findDeleted(projectId: number): Promise<TicketResponse[]> {
    const tickets = await this.ticketRepo.find({
      withDeleted: true,
      where: { projectId, deletedAt: Not(IsNull()) },
    });
    return tickets.map((t) => this.toResponse(t));
  }

  async restore(id: number, performedBy: number): Promise<void> {
    const ticket = await this.ticketRepo.findOne({
      where: { id },
      withDeleted: true,
    });
    if (!ticket) throw new NotFoundException(`Ticket ${id} not found`);
    if (!ticket.deletedAt) {
      throw new BadRequestException(`Ticket ${id} is not deleted`);
    }

    await this.ticketRepo.recover(ticket);

    await this.auditLogsService.log(
      AuditAction.RESTORE,
      EntityType.TICKET,
      id,
      performedBy,
      Actor.USER,
    );
  }

  async getWorkload(
    projectId: number,
  ): Promise<{ userId: number; username: string; openTicketCount: number }[]> {
    await this.projectsService.findOne(projectId);

    const allUsers = await this.usersService.findAll();
    const developers = allUsers.filter((u) => u.role === Role.DEVELOPER);

    const workloads = await Promise.all(
      developers.map(async (dev) => {
        const count = await this.ticketRepo.count({
          where: {
            projectId,
            assigneeId: dev.id,
            status: Not(TicketStatus.DONE),
          },
        });
        return {
          userId: dev.id,
          username: dev.username,
          openTicketCount: count,
        };
      }),
    );

    workloads.sort((a, b) => a.openTicketCount - b.openTicketCount);

    return workloads;
  }

  async findLeastLoadedDeveloper(
    projectId: number,
  ): Promise<{ id: number } | null> {
    const allDevs = await this.usersService.findAll();
    const developers = allDevs.filter((u) => u.role === Role.DEVELOPER);

    if (developers.length === 0) return null;

    const workloads = await Promise.all(
      developers.map(async (dev) => {
        const count = await this.ticketRepo.count({
          where: {
            projectId,
            assigneeId: dev.id,
            status: Not(TicketStatus.DONE),
          },
        });
        return { id: dev.id, count, createdAt: dev.createdAt };
      }),
    );

    workloads.sort((a, b) => {
      if (a.count !== b.count) return a.count - b.count;
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });

    return { id: workloads[0].id };
  }

  async escalateOverdueTickets(): Promise<void> {
    const now = new Date();
    const tickets = await this.ticketRepo.find({
      where: [
        { dueDate: Not(IsNull()), status: TicketStatus.TODO },
        { dueDate: Not(IsNull()), status: TicketStatus.IN_PROGRESS },
        { dueDate: Not(IsNull()), status: TicketStatus.IN_REVIEW },
      ],
    });

    for (const ticket of tickets) {
      if (!ticket.dueDate || new Date(ticket.dueDate) >= now) continue;

      const currentOrder = PRIORITY_ORDER[ticket.priority];

      if (ticket.priority === Priority.CRITICAL) {
        if (!ticket.isOverdue) {
          ticket.isOverdue = true;
          await this.ticketRepo.save(ticket);
        }
        continue;
      }

      const priorities = Object.entries(PRIORITY_ORDER);
      const nextPriority = priorities.find(
        ([, order]) => order === currentOrder + 1,
      );
      if (nextPriority) {
        ticket.priority = nextPriority[0] as Priority;

        if (ticket.priority === Priority.CRITICAL) {
          ticket.isOverdue = true;
        }

        await this.ticketRepo.save(ticket);

        await this.auditLogsService.log(
          AuditAction.AUTO_ESCALATE,
          EntityType.TICKET,
          ticket.id,
          null,
          Actor.SYSTEM,
        );
      }
    }
  }

  async exportCsv(projectId: number): Promise<string> {
    await this.projectsService.findOne(projectId);

    const tickets = await this.ticketRepo.find({ where: { projectId } });

    const { stringify } = await import('csv-stringify/sync');
    return stringify(
      tickets.map((t) => ({
        id: t.id,
        title: t.title,
        description: t.description || '',
        status: t.status,
        priority: t.priority,
        type: t.type,
        assigneeId: t.assigneeId ?? '',
      })),
      { header: true },
    );
  }

  async importCsv(
    projectId: number,
    csvContent: string,
    performedBy: number,
  ): Promise<CsvImportResult> {
    await this.projectsService.findOne(projectId);

    const { parse } = await import('csv-parse/sync');
    let records: CsvImportRow[];
    try {
      records = parse(csvContent, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      });
    } catch {
      throw new BadRequestException('Invalid CSV format');
    }

    let created = 0;
    let failed = 0;
    const errors: string[] = [];

    for (let i = 0; i < records.length; i++) {
      const row = records[i];
      try {
        const validStatuses = Object.values(TicketStatus);
        const validPriorities = Object.values(Priority);
        const validTypes = ['BUG', 'FEATURE', 'TECHNICAL'];

        if (!row.title || !row.title.trim()) {
          throw new Error('title is required');
        }
        if (row.status && !validStatuses.includes(row.status as TicketStatus)) {
          throw new Error(`Invalid status: ${row.status}`);
        }
        if (
          row.priority &&
          !validPriorities.includes(row.priority as Priority)
        ) {
          throw new Error(`Invalid priority: ${row.priority}`);
        }
        if (!row.type || !validTypes.includes(row.type)) {
          throw new Error(`Invalid type: ${row.type}`);
        }

        if (row.assigneeId && row.assigneeId !== '') {
          await this.usersService.findOne(Number(row.assigneeId));
        }

        const ticket = this.ticketRepo.create({
          title: row.title,
          description: row.description || null,
          status: (row.status as TicketStatus) || TicketStatus.TODO,
          priority: (row.priority as Priority) || Priority.MEDIUM,
          type: row.type as CreateTicketDto['type'],
          projectId,
          assigneeId:
            row.assigneeId && row.assigneeId !== ''
              ? Number(row.assigneeId)
              : null,
        });
        const saved = await this.ticketRepo.save(ticket);

        await this.auditLogsService.log(
          AuditAction.CREATE,
          EntityType.TICKET,
          saved.id,
          performedBy,
          Actor.USER,
        );

        created++;
      } catch (err) {
        failed++;
        const message = err instanceof Error ? err.message : 'Unknown error';
        errors.push(`Row ${i + 1}: ${message}`);
      }
    }

    return { created, failed, errors };
  }

  private isOptimisticLockError(err: unknown): boolean {
    if (!(err instanceof Error)) return false;
    return (
      err.name === 'OptimisticLockVersionMismatchError' ||
      err.message.includes('version')
    );
  }

  private validateStatusTransition(
    current: TicketStatus,
    next: TicketStatus,
  ): void {
    const currentOrder = STATUS_ORDER[current];
    const nextOrder = STATUS_ORDER[next];

    if (nextOrder !== currentOrder + 1) {
      throw new BadRequestException(
        `Invalid status transition from ${current} to ${next}. Status can only move to the next step.`,
      );
    }
  }

  private toResponse(ticket: Ticket): TicketResponse {
    return {
      id: ticket.id,
      title: ticket.title,
      description: ticket.description,
      status: ticket.status,
      priority: ticket.priority,
      type: ticket.type,
      projectId: ticket.projectId,
      assigneeId: ticket.assigneeId,
      dueDate: ticket.dueDate,
      isOverdue: ticket.isOverdue,
    };
  }
}
