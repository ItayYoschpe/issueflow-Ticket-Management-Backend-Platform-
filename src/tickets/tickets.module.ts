import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Ticket } from './ticket.entity';
import { TicketsService } from './tickets.service';
import { TicketsController } from './tickets.controller';
import { WorkloadController } from './workload.controller';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { ProjectsModule } from '../projects/projects.module';
import { UsersModule } from '../users/users.module';
import { DependenciesModule } from '../dependencies/dependencies.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Ticket]),
    AuditLogsModule,
    forwardRef(() => ProjectsModule),
    UsersModule,
    forwardRef(() => DependenciesModule),
  ],
  controllers: [TicketsController, WorkloadController],
  providers: [TicketsService],
  exports: [TicketsService],
})
export class TicketsModule {}
