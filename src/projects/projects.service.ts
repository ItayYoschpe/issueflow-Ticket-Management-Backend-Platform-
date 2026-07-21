import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, Not } from 'typeorm';
import { Project } from './project.entity';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditAction, EntityType, Actor } from '../common/enums';
import { UsersService } from '../users/users.service';
import { ProjectResponse } from './project-response.interface';

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project)
    private readonly projectRepo: Repository<Project>,
    private readonly auditLogsService: AuditLogsService,
    private readonly usersService: UsersService,
  ) {}

  async create(
    dto: CreateProjectDto,
    performedBy: number,
  ): Promise<ProjectResponse> {
    await this.usersService.findOne(dto.ownerId);

    const project = this.projectRepo.create(dto);
    const saved = await this.projectRepo.save(project);

    await this.auditLogsService.log(
      AuditAction.CREATE,
      EntityType.PROJECT,
      saved.id,
      performedBy,
      Actor.USER,
    );

    return this.toResponse(saved);
  }

  async findAll(): Promise<ProjectResponse[]> {
    const projects = await this.projectRepo.find();
    return projects.map((p) => this.toResponse(p));
  }

  async findOne(id: number): Promise<ProjectResponse> {
    const project = await this.projectRepo.findOne({ where: { id } });
    if (!project) throw new NotFoundException(`Project ${id} not found`);
    return this.toResponse(project);
  }

  async findOneRaw(id: number): Promise<Project> {
    const project = await this.projectRepo.findOne({ where: { id } });
    if (!project) throw new NotFoundException(`Project ${id} not found`);
    return project;
  }

  async findOneIncludingDeleted(id: number): Promise<Project> {
    const project = await this.projectRepo.findOne({
      where: { id },
      withDeleted: true,
    });
    if (!project) throw new NotFoundException(`Project ${id} not found`);
    return project;
  }

  async update(
    id: number,
    dto: UpdateProjectDto,
    performedBy: number,
  ): Promise<ProjectResponse> {
    const project = await this.projectRepo.findOne({ where: { id } });
    if (!project) throw new NotFoundException(`Project ${id} not found`);

    if (dto.name !== undefined) project.name = dto.name;
    if (dto.description !== undefined) project.description = dto.description;

    const saved = await this.projectRepo.save(project);

    await this.auditLogsService.log(
      AuditAction.UPDATE,
      EntityType.PROJECT,
      id,
      performedBy,
      Actor.USER,
    );

    return this.toResponse(saved);
  }

  async softDelete(id: number, performedBy: number): Promise<void> {
    const project = await this.projectRepo.findOne({ where: { id } });
    if (!project) throw new NotFoundException(`Project ${id} not found`);

    await this.projectRepo.softRemove(project);

    await this.auditLogsService.log(
      AuditAction.DELETE,
      EntityType.PROJECT,
      id,
      performedBy,
      Actor.USER,
    );
  }

  async findDeleted(): Promise<ProjectResponse[]> {
    const projects = await this.projectRepo.find({
      withDeleted: true,
      where: { deletedAt: Not(IsNull()) },
    });
    return projects.map((p) => this.toResponse(p));
  }

  async restore(id: number, performedBy: number): Promise<void> {
    const project = await this.projectRepo.findOne({
      where: { id },
      withDeleted: true,
    });
    if (!project) throw new NotFoundException(`Project ${id} not found`);
    if (!project.deletedAt) {
      throw new BadRequestException(`Project ${id} is not deleted`);
    }

    await this.projectRepo.recover(project);

    await this.auditLogsService.log(
      AuditAction.RESTORE,
      EntityType.PROJECT,
      id,
      performedBy,
      Actor.USER,
    );
  }

  private toResponse(project: Project): ProjectResponse {
    return {
      id: project.id,
      name: project.name,
      description: project.description,
      ownerId: project.ownerId,
    };
  }
}
