import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { TicketsService } from './tickets.service';

@ApiTags('workload')
@ApiBearerAuth()
@Controller('projects')
export class WorkloadController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Get(':projectId/workload')
  @ApiOperation({
    summary: 'Open-ticket workload per developer for a project',
  })
  getWorkload(@Param('projectId', ParseIntPipe) projectId: number) {
    return this.ticketsService.getWorkload(projectId);
  }
}
