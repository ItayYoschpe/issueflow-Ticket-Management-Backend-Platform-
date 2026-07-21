import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TicketDependency } from './ticket-dependency.entity';
import { TicketsService } from '../tickets/tickets.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditAction, EntityType, Actor, TicketStatus } from '../common/enums';
import { BlockerTicketResponse } from './dependency-response.interface';

@Injectable()
export class DependenciesService {
  constructor(
    @InjectRepository(TicketDependency)
    private readonly depRepo: Repository<TicketDependency>,
    @Inject(forwardRef(() => TicketsService))
    private readonly ticketsService: TicketsService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async addDependency(
    ticketId: number,
    blockedById: number,
    performedBy: number,
  ): Promise<void> {
    if (ticketId === blockedById) {
      throw new BadRequestException('A ticket cannot block itself');
    }

    const ticket = await this.ticketsService.findOneRaw(ticketId);
    const blocker = await this.ticketsService.findOneRaw(blockedById);

    if (ticket.projectId !== blocker.projectId) {
      throw new BadRequestException(
        'Both tickets must belong to the same project',
      );
    }

    const existing = await this.depRepo.findOne({
      where: { ticketId, blockedById },
    });
    if (existing) {
      throw new ConflictException('Dependency already exists');
    }

    const wouldCycle = await this.wouldCreateCycle(ticketId, blockedById);
    if (wouldCycle) {
      throw new BadRequestException(
        'Adding this dependency would create a circular dependency',
      );
    }

    await this.depRepo.save(this.depRepo.create({ ticketId, blockedById }));

    await this.auditLogsService.log(
      AuditAction.CREATE,
      EntityType.DEPENDENCY,
      ticketId,
      performedBy,
      Actor.USER,
    );
  }

  async listDependencies(ticketId: number): Promise<BlockerTicketResponse[]> {
    await this.ticketsService.findOne(ticketId);

    const deps = await this.depRepo.find({ where: { ticketId } });
    const blockers = await Promise.all(
      deps.map(async (d) => {
        const t = await this.ticketsService.findOneRaw(d.blockedById);
        return {
          id: t.id,
          title: t.title,
          status: t.status,
        };
      }),
    );

    return blockers;
  }

  async removeDependency(
    ticketId: number,
    blockerId: number,
    performedBy: number,
  ): Promise<void> {
    const dep = await this.depRepo.findOne({
      where: { ticketId, blockedById: blockerId },
    });
    if (!dep) {
      throw new NotFoundException('Dependency not found');
    }

    await this.depRepo.remove(dep);

    await this.auditLogsService.log(
      AuditAction.DELETE,
      EntityType.DEPENDENCY,
      ticketId,
      performedBy,
      Actor.USER,
    );
  }

  private async wouldCreateCycle(
    ticketId: number,
    blockedById: number,
  ): Promise<boolean> {
    const visited = new Set<number>();
    const stack = [blockedById];

    while (stack.length > 0) {
      const current = stack.pop()!;
      if (current === ticketId) return true;
      if (visited.has(current)) continue;
      visited.add(current);

      const deps = await this.depRepo.find({ where: { ticketId: current } });
      for (const dep of deps) {
        stack.push(dep.blockedById);
      }
    }

    return false;
  }

  async hasUnresolvedBlockers(ticketId: number): Promise<boolean> {
    const deps = await this.depRepo.find({ where: { ticketId } });

    for (const dep of deps) {
      const blocker = await this.ticketsService.findOneRaw(dep.blockedById);
      if (blocker.status !== TicketStatus.DONE) {
        return true;
      }
    }

    return false;
  }
}
