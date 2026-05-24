import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { EscalationService } from './escalation.service';
import { TokenCleanupService } from './token-cleanup.service';
import { TicketsModule } from '../tickets/tickets.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [ScheduleModule.forRoot(), TicketsModule, AuthModule],
  providers: [EscalationService, TokenCleanupService],
})
export class SchedulerModule {}
