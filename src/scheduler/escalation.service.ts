import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { TicketsService } from '../tickets/tickets.service';

@Injectable()
export class EscalationService {
  constructor(private readonly ticketsService: TicketsService) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async handleEscalation() {
    await this.ticketsService.escalateOverdueTickets();
  }
}
