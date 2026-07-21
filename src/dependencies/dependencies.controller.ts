import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { DependenciesService } from './dependencies.service';
import { AddDependencyDto } from './dto/add-dependency.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';

@ApiTags('dependencies')
@ApiBearerAuth()
@Controller('tickets/:ticketId/dependencies')
export class DependenciesController {
  constructor(private readonly dependenciesService: DependenciesService) {}

  @Post()
  @ApiOperation({ summary: 'Add a blocking dependency to a ticket' })
  addDependency(
    @Param('ticketId', ParseIntPipe) ticketId: number,
    @Body() dto: AddDependencyDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.dependenciesService.addDependency(
      ticketId,
      dto.blockedBy,
      user.id,
    );
  }

  @Get()
  @ApiOperation({ summary: "List a ticket's blocking dependencies" })
  listDependencies(@Param('ticketId', ParseIntPipe) ticketId: number) {
    return this.dependenciesService.listDependencies(ticketId);
  }

  @Delete(':blockerId')
  @ApiOperation({ summary: 'Remove a blocking dependency' })
  removeDependency(
    @Param('ticketId', ParseIntPipe) ticketId: number,
    @Param('blockerId', ParseIntPipe) blockerId: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.dependenciesService.removeDependency(
      ticketId,
      blockerId,
      user.id,
    );
  }
}
