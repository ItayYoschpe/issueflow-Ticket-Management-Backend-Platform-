import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Comment } from './comment.entity';
import { CommentMention } from './comment-mention.entity';
import { CommentsService } from './comments.service';
import { CommentsController } from './comments.controller';
import { MentionsController } from './mentions.controller';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { UsersModule } from '../users/users.module';
import { TicketsModule } from '../tickets/tickets.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Comment, CommentMention]),
    AuditLogsModule,
    UsersModule,
    forwardRef(() => TicketsModule),
  ],
  controllers: [CommentsController, MentionsController],
  providers: [CommentsService],
  exports: [CommentsService],
})
export class CommentsModule {}
