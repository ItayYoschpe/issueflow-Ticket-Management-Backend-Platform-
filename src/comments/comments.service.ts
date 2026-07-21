import {
  Injectable,
  NotFoundException,
  ConflictException,
  Inject,
  forwardRef,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Comment } from './comment.entity';
import { CommentMention } from './comment-mention.entity';
import { CreateCommentDto } from './dto/create-comment.dto';
import { UpdateCommentDto } from './dto/update-comment.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { UsersService } from '../users/users.service';
import { TicketsService } from '../tickets/tickets.service';
import { AuditAction, EntityType, Actor } from '../common/enums';
import { PaginatedResult } from '../common/dto/paginated-response.dto';
import { CommentResponse } from './comment-response.interface';

@Injectable()
export class CommentsService {
  constructor(
    @InjectRepository(Comment)
    private readonly commentRepo: Repository<Comment>,
    @InjectRepository(CommentMention)
    private readonly mentionRepo: Repository<CommentMention>,
    private readonly auditLogsService: AuditLogsService,
    private readonly usersService: UsersService,
    @Inject(forwardRef(() => TicketsService))
    private readonly ticketsService: TicketsService,
  ) {}

  async create(
    ticketId: number,
    dto: CreateCommentDto,
    performedBy: number,
  ): Promise<CommentResponse> {
    await this.ticketsService.findOne(ticketId);

    const comment = this.commentRepo.create({
      ticketId,
      authorId: performedBy,
      content: dto.content,
    });
    const saved = await this.commentRepo.save(comment);

    await this.processMentions(saved.id, dto.content);

    await this.auditLogsService.log(
      AuditAction.CREATE,
      EntityType.COMMENT,
      saved.id,
      performedBy,
      Actor.USER,
    );

    return this.toResponseWithMentions(saved);
  }

  async findByTicket(ticketId: number): Promise<CommentResponse[]> {
    await this.ticketsService.findOne(ticketId);

    const comments = await this.commentRepo.find({
      where: { ticketId },
      order: { createdAt: 'ASC' },
    });

    return Promise.all(comments.map((c) => this.toResponseWithMentions(c)));
  }

  async update(
    ticketId: number,
    commentId: number,
    dto: UpdateCommentDto,
    performedBy: number,
  ): Promise<CommentResponse> {
    const comment = await this.commentRepo.findOne({
      where: { id: commentId, ticketId },
    });
    if (!comment) {
      throw new NotFoundException(`Comment ${commentId} not found`);
    }

    comment.content = dto.content;

    try {
      const saved = await this.commentRepo.save(comment);

      await this.mentionRepo.delete({ commentId });
      await this.processMentions(saved.id, dto.content);

      await this.auditLogsService.log(
        AuditAction.UPDATE,
        EntityType.COMMENT,
        commentId,
        performedBy,
        Actor.USER,
      );

      return this.toResponseWithMentions(saved);
    } catch (err) {
      if (this.isOptimisticLockError(err)) {
        throw new ConflictException(
          'Comment was modified by another user. Please retry.',
        );
      }
      throw err;
    }
  }

  async remove(
    ticketId: number,
    commentId: number,
    performedBy: number,
  ): Promise<void> {
    const comment = await this.commentRepo.findOne({
      where: { id: commentId, ticketId },
    });
    if (!comment) {
      throw new NotFoundException(`Comment ${commentId} not found`);
    }

    await this.mentionRepo.delete({ commentId });
    await this.commentRepo.remove(comment);

    await this.auditLogsService.log(
      AuditAction.DELETE,
      EntityType.COMMENT,
      commentId,
      performedBy,
      Actor.USER,
    );
  }

  async getMentionsForUser(
    userId: number,
    page: number,
    pageSize: number,
  ): Promise<PaginatedResult<CommentResponse>> {
    await this.usersService.findOne(userId);

    const offset = (page - 1) * pageSize;

    const mentions = await this.mentionRepo.find({ where: { userId } });

    const commentIds = mentions.map((m) => m.commentId);
    if (commentIds.length === 0) {
      return { data: [], total: 0, page, pageSize };
    }

    const qb = this.commentRepo
      .createQueryBuilder('c')
      .where('c.id IN (:...commentIds)', { commentIds })
      .orderBy('c.createdAt', 'DESC');

    const total = await qb.getCount();
    const comments = await qb.skip(offset).take(pageSize).getMany();

    const data = await Promise.all(
      comments.map((c) => this.toResponseWithMentions(c)),
    );

    return { data, total, page, pageSize };
  }

  private async processMentions(
    commentId: number,
    content: string,
  ): Promise<void> {
    const mentionRegex = /@(\w+)/gi;
    const matches = content.matchAll(mentionRegex);
    const usernames = new Set<string>();

    for (const match of matches) {
      usernames.add(match[1].toLowerCase());
    }

    for (const username of usernames) {
      const user = await this.usersService.findByUsername(username);
      if (user) {
        const exists = await this.mentionRepo.findOne({
          where: { commentId, userId: user.id },
        });
        if (!exists) {
          await this.mentionRepo.save(
            this.mentionRepo.create({ commentId, userId: user.id }),
          );
        }
      }
    }
  }

  private isOptimisticLockError(err: unknown): boolean {
    if (!(err instanceof Error)) return false;
    return (
      err.name === 'OptimisticLockVersionMismatchError' ||
      err.message.includes('version')
    );
  }

  private async toResponseWithMentions(
    comment: Comment,
  ): Promise<CommentResponse> {
    const mentions = await this.mentionRepo.find({
      where: { commentId: comment.id },
    });
    const userIds = mentions.map((m) => m.userId);
    const users = await this.usersService.findByIds(userIds);

    return {
      id: comment.id,
      ticketId: comment.ticketId,
      authorId: comment.authorId,
      content: comment.content,
      mentionedUsers: users.map((u) => ({
        id: u.id,
        username: u.username,
        fullName: u.fullName,
      })),
    };
  }
}
