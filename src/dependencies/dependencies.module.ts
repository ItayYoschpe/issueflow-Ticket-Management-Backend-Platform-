import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TicketDependency } from './ticket-dependency.entity';
import { DependenciesService } from './dependencies.service';
import { DependenciesController } from './dependencies.controller';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { TicketsModule } from '../tickets/tickets.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([TicketDependency]),
    AuditLogsModule,
    forwardRef(() => TicketsModule),
  ],
  controllers: [DependenciesController],
  providers: [DependenciesService],
  exports: [DependenciesService],
})
export class DependenciesModule {}
