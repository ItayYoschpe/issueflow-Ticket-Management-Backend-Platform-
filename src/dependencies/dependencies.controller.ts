import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  ParseIntPipe,
  HttpCode,
} from '@nestjs/common';
import { DependenciesService } from './dependencies.service';
import { AddDependencyDto } from './dto/add-dependency.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('tickets/:ticketId/dependencies')
export class DependenciesController {
  constructor(private readonly dependenciesService: DependenciesService) {}

  @Post()
  @HttpCode(200)
  addDependency(
    @Param('ticketId', ParseIntPipe) ticketId: number,
    @Body() dto: AddDependencyDto,
    @CurrentUser() user: any,
  ) {
    return this.dependenciesService.addDependency(
      ticketId,
      dto.blockedBy,
      user.id,
    );
  }

  @Get()
  listDependencies(@Param('ticketId', ParseIntPipe) ticketId: number) {
    return this.dependenciesService.listDependencies(ticketId);
  }

  @Delete(':blockerId')
  removeDependency(
    @Param('ticketId', ParseIntPipe) ticketId: number,
    @Param('blockerId', ParseIntPipe) blockerId: number,
    @CurrentUser() user: any,
  ) {
    return this.dependenciesService.removeDependency(
      ticketId,
      blockerId,
      user.id,
    );
  }
}
