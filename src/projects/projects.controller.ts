import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  ParseIntPipe,
  UseGuards,
  HttpCode,
} from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '../common/enums';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  findAll() {
    return this.projectsService.findAll();
  }

  @Get('deleted')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  findDeleted() {
    return this.projectsService.findDeleted();
  }

  @Get(':projectId')
  findOne(@Param('projectId', ParseIntPipe) projectId: number) {
    return this.projectsService.findOne(projectId);
  }

  @Post()
  @HttpCode(200)
  create(@Body() dto: CreateProjectDto, @CurrentUser() user: any) {
    return this.projectsService.create(dto, user.id);
  }

  @Patch(':projectId')
  update(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Body() dto: UpdateProjectDto,
    @CurrentUser() user: any,
  ) {
    return this.projectsService.update(projectId, dto, user.id);
  }

  @Delete(':projectId')
  softDelete(
    @Param('projectId', ParseIntPipe) projectId: number,
    @CurrentUser() user: any,
  ) {
    return this.projectsService.softDelete(projectId, user.id);
  }

  @Post(':projectId/restore')
  @HttpCode(200)
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  restore(
    @Param('projectId', ParseIntPipe) projectId: number,
    @CurrentUser() user: any,
  ) {
    return this.projectsService.restore(projectId, user.id);
  }
}
