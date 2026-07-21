import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  Res,
  ParseIntPipe,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  HttpCode,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { TicketsService } from './tickets.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { TicketQueryDto } from './dto/ticket-query.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '../common/enums';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';

@ApiTags('tickets')
@ApiBearerAuth()
@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Get()
  @ApiOperation({
    summary: 'List tickets for a project (paginated, filterable)',
  })
  findByProject(@Query() query: TicketQueryDto) {
    return this.ticketsService.findByProject(query);
  }

  @Get('deleted')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'List soft-deleted tickets (ADMIN only)' })
  findDeleted(@Query('projectId') projectId: string) {
    if (!projectId) {
      throw new BadRequestException('projectId query parameter is required');
    }
    return this.ticketsService.findDeleted(Number(projectId));
  }

  @Get('export')
  @ApiOperation({ summary: "Export a project's tickets as CSV" })
  async exportCsv(@Query('projectId') projectId: string, @Res() res: Response) {
    if (!projectId) {
      throw new BadRequestException('projectId query parameter is required');
    }
    const csv = await this.ticketsService.exportCsv(Number(projectId));
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="tickets-project-${projectId}.csv"`,
    );
    res.send(csv);
  }

  @Post('import')
  @HttpCode(200)
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Bulk import tickets from a CSV file' })
  @UseInterceptors(FileInterceptor('file'))
  async importCsv(
    @UploadedFile() file: Express.Multer.File,
    @Body('projectId') projectId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!file) {
      throw new BadRequestException('file is required');
    }
    if (!projectId) {
      throw new BadRequestException('projectId is required');
    }
    const csvContent = file.buffer.toString('utf-8');
    return this.ticketsService.importCsv(
      Number(projectId),
      csvContent,
      user.id,
    );
  }

  @Get(':ticketId')
  @ApiOperation({ summary: 'Get a ticket by id' })
  findOne(@Param('ticketId', ParseIntPipe) ticketId: number) {
    return this.ticketsService.findOne(ticketId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a ticket' })
  create(@Body() dto: CreateTicketDto, @CurrentUser() user: AuthenticatedUser) {
    return this.ticketsService.create(dto, user.id);
  }

  @Patch(':ticketId')
  @ApiOperation({ summary: 'Update a ticket' })
  update(
    @Param('ticketId', ParseIntPipe) ticketId: number,
    @Body() dto: UpdateTicketDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ticketsService.update(ticketId, dto, user.id);
  }

  @Delete(':ticketId')
  @ApiOperation({ summary: 'Soft-delete a ticket' })
  softDelete(
    @Param('ticketId', ParseIntPipe) ticketId: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ticketsService.softDelete(ticketId, user.id);
  }

  @Post(':ticketId/restore')
  @HttpCode(200)
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Restore a soft-deleted ticket (ADMIN only)' })
  restore(
    @Param('ticketId', ParseIntPipe) ticketId: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ticketsService.restore(ticketId, user.id);
  }
}
