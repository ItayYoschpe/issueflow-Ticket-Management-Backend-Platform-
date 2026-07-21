import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  ParseIntPipe,
  Res,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { AttachmentsService } from './attachments.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';

// Hard ceiling enforced at the multer layer so an oversized upload is
// rejected before being buffered into memory. AttachmentsService enforces
// the precise, configurable limit (default 10 MB) on top of this.
const UPLOAD_HARD_CAP_BYTES = 25 * 1024 * 1024;

@ApiTags('attachments')
@ApiBearerAuth()
@Controller('tickets/:ticketId/attachments')
export class AttachmentsController {
  constructor(private readonly attachmentsService: AttachmentsService) {}

  @Post()
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload a file attachment to a ticket' })
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: UPLOAD_HARD_CAP_BYTES } }),
  )
  upload(
    @Param('ticketId', ParseIntPipe) ticketId: number,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!file) {
      throw new BadRequestException('File is required');
    }
    return this.attachmentsService.upload(ticketId, file, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'List attachments for a ticket' })
  findByTicket(@Param('ticketId', ParseIntPipe) ticketId: number) {
    return this.attachmentsService.findByTicket(ticketId);
  }

  @Get(':attachmentId/download')
  @ApiOperation({ summary: 'Download an attachment file' })
  async download(
    @Param('ticketId', ParseIntPipe) ticketId: number,
    @Param('attachmentId', ParseIntPipe) attachmentId: number,
    @Res() res: Response,
  ) {
    const attachment = await this.attachmentsService.findOne(
      ticketId,
      attachmentId,
    );
    const filePath = this.attachmentsService.resolveFilePath(attachment);

    res.setHeader('Content-Type', attachment.contentType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${attachment.filename}"`,
    );
    res.sendFile(filePath);
  }

  @Delete(':attachmentId')
  @ApiOperation({ summary: 'Delete an attachment' })
  remove(
    @Param('ticketId', ParseIntPipe) ticketId: number,
    @Param('attachmentId', ParseIntPipe) attachmentId: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.attachmentsService.remove(ticketId, attachmentId, user.id);
  }
}
