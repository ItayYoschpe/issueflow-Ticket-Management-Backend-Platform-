import {
  Injectable,
  NotFoundException,
  BadRequestException,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as fs from 'fs';
import * as path from 'path';
import { Attachment } from './attachment.entity';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { TicketsService } from '../tickets/tickets.service';
import { AuditAction, EntityType, Actor } from '../common/enums';

const ALLOWED_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'application/pdf',
  'text/plain',
];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

@Injectable()
export class AttachmentsService {
  private readonly uploadDir = path.join(process.cwd(), 'uploads');

  constructor(
    @InjectRepository(Attachment)
    private readonly attachmentRepo: Repository<Attachment>,
    private readonly auditLogsService: AuditLogsService,
    private readonly ticketsService: TicketsService,
  ) {
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  async upload(
    ticketId: number,
    file: Express.Multer.File,
    performedBy: number,
  ): Promise<any> {
    const ticket =
      await this.ticketsService.findOneRawIncludingDeleted(ticketId);
    if (ticket.deletedAt) {
      throw new BadRequestException(
        'Cannot upload attachment to a deleted ticket',
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      throw new PayloadTooLargeException('File size exceeds 10 MB limit');
    }

    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      throw new UnsupportedMediaTypeException(
        `MIME type ${file.mimetype} is not allowed. Allowed: ${ALLOWED_MIME_TYPES.join(', ')}`,
      );
    }

    const uniqueName = `${Date.now()}-${file.originalname}`;
    const filePath = path.join(this.uploadDir, uniqueName);
    fs.writeFileSync(filePath, file.buffer);

    const attachment = this.attachmentRepo.create({
      ticketId,
      filename: file.originalname,
      contentType: file.mimetype,
      filePath: uniqueName,
    });
    const saved = await this.attachmentRepo.save(attachment);

    await this.auditLogsService.log(
      AuditAction.CREATE,
      EntityType.ATTACHMENT,
      saved.id,
      performedBy,
      Actor.USER,
    );

    return {
      id: saved.id,
      ticketId: saved.ticketId,
      filename: saved.filename,
      contentType: saved.contentType,
    };
  }

  async remove(
    ticketId: number,
    attachmentId: number,
    performedBy: number,
  ): Promise<void> {
    const attachment = await this.attachmentRepo.findOne({
      where: { id: attachmentId, ticketId },
    });
    if (!attachment) {
      throw new NotFoundException(`Attachment ${attachmentId} not found`);
    }

    const filePath = path.join(this.uploadDir, attachment.filePath);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await this.attachmentRepo.remove(attachment);

    await this.auditLogsService.log(
      AuditAction.DELETE,
      EntityType.ATTACHMENT,
      attachmentId,
      performedBy,
      Actor.USER,
    );
  }
}
