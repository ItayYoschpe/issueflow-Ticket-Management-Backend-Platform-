import {
  Injectable,
  NotFoundException,
  BadRequestException,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as fs from 'fs';
import * as path from 'path';
import { Attachment } from './attachment.entity';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { TicketsService } from '../tickets/tickets.service';
import { AuditAction, EntityType, Actor } from '../common/enums';
import { AppConfig } from '../config/configuration';
import { AttachmentResponse } from './attachment-response.interface';

const ALLOWED_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'application/pdf',
  'text/plain',
];

@Injectable()
export class AttachmentsService {
  private readonly uploadDir: string;
  private readonly maxFileSizeBytes: number;

  constructor(
    @InjectRepository(Attachment)
    private readonly attachmentRepo: Repository<Attachment>,
    private readonly auditLogsService: AuditLogsService,
    private readonly ticketsService: TicketsService,
    configService: ConfigService,
  ) {
    const { uploads } = configService.get<AppConfig>('app');
    this.uploadDir = path.join(process.cwd(), uploads.dir);
    this.maxFileSizeBytes = uploads.maxSizeMb * 1024 * 1024;

    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  async upload(
    ticketId: number,
    file: Express.Multer.File,
    performedBy: number,
  ): Promise<AttachmentResponse> {
    const ticket =
      await this.ticketsService.findOneRawIncludingDeleted(ticketId);
    if (ticket.deletedAt) {
      throw new BadRequestException(
        'Cannot upload attachment to a deleted ticket',
      );
    }

    if (file.size > this.maxFileSizeBytes) {
      throw new PayloadTooLargeException(
        `File size exceeds ${this.maxFileSizeBytes / (1024 * 1024)} MB limit`,
      );
    }

    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      throw new UnsupportedMediaTypeException(
        `MIME type ${file.mimetype} is not allowed. Allowed: ${ALLOWED_MIME_TYPES.join(', ')}`,
      );
    }

    const safeName = this.sanitizeFilename(file.originalname);
    const uniqueName = `${Date.now()}-${safeName}`;
    const filePath = path.join(this.uploadDir, uniqueName);
    fs.writeFileSync(filePath, file.buffer);

    const attachment = this.attachmentRepo.create({
      ticketId,
      filename: safeName,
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

    return this.toResponse(saved);
  }

  async findByTicket(ticketId: number): Promise<AttachmentResponse[]> {
    const attachments = await this.attachmentRepo.find({
      where: { ticketId },
      order: { id: 'ASC' },
    });
    return attachments.map((a) => this.toResponse(a));
  }

  async findOne(ticketId: number, attachmentId: number): Promise<Attachment> {
    const attachment = await this.attachmentRepo.findOne({
      where: { id: attachmentId, ticketId },
    });
    if (!attachment) {
      throw new NotFoundException(`Attachment ${attachmentId} not found`);
    }
    return attachment;
  }

  resolveFilePath(attachment: Attachment): string {
    return path.join(this.uploadDir, attachment.filePath);
  }

  async remove(
    ticketId: number,
    attachmentId: number,
    performedBy: number,
  ): Promise<void> {
    const attachment = await this.findOne(ticketId, attachmentId);

    const filePath = this.resolveFilePath(attachment);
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

  /**
   * Strips directory components and any character that isn't safe in a
   * filename, preventing path traversal (e.g. `../../etc/passwd`) via a
   * crafted `originalname`.
   */
  private sanitizeFilename(originalName: string): string {
    const baseName = path.basename(originalName);
    const cleaned = baseName.replace(/[^a-zA-Z0-9._-]/g, '_');
    return cleaned || 'file';
  }

  private toResponse(attachment: Attachment): AttachmentResponse {
    return {
      id: attachment.id,
      ticketId: attachment.ticketId,
      filename: attachment.filename,
      contentType: attachment.contentType,
    };
  }
}
