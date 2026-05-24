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
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { TicketsService } from './tickets.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '../common/enums';

@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Get()
  findByProject(@Query('projectId') projectId: string) {
    if (!projectId) {
      throw new BadRequestException('projectId query parameter is required');
    }
    return this.ticketsService.findByProject(Number(projectId));
  }

  @Get('deleted')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  findDeleted(@Query('projectId') projectId: string) {
    if (!projectId) {
      throw new BadRequestException('projectId query parameter is required');
    }
    return this.ticketsService.findDeleted(Number(projectId));
  }

  @Get('export')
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
  @UseInterceptors(FileInterceptor('file'))
  async importCsv(
    @UploadedFile() file: Express.Multer.File,
    @Body('projectId') projectId: string,
    @CurrentUser() user: any,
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
  findOne(@Param('ticketId', ParseIntPipe) ticketId: number) {
    return this.ticketsService.findOne(ticketId);
  }

  @Post()
  @HttpCode(200)
  create(@Body() dto: CreateTicketDto, @CurrentUser() user: any) {
    return this.ticketsService.create(dto, user.id);
  }

  @Patch(':ticketId')
  update(
    @Param('ticketId', ParseIntPipe) ticketId: number,
    @Body() dto: UpdateTicketDto,
    @CurrentUser() user: any,
  ) {
    return this.ticketsService.update(ticketId, dto, user.id);
  }

  @Delete(':ticketId')
  softDelete(
    @Param('ticketId', ParseIntPipe) ticketId: number,
    @CurrentUser() user: any,
  ) {
    return this.ticketsService.softDelete(ticketId, user.id);
  }

  @Post(':ticketId/restore')
  @HttpCode(200)
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  restore(
    @Param('ticketId', ParseIntPipe) ticketId: number,
    @CurrentUser() user: any,
  ) {
    return this.ticketsService.restore(ticketId, user.id);
  }
}
