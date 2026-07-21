import { Controller, Get, Param, Query, ParseIntPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CommentsService } from './comments.service';

@ApiTags('mentions')
@ApiBearerAuth()
@Controller('users')
export class MentionsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Get(':userId/mentions')
  @ApiOperation({ summary: 'Paginated comments that mention a user' })
  getMentions(
    @Param('userId', ParseIntPipe) userId: number,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.commentsService.getMentionsForUser(
      userId,
      page ? Number(page) : 1,
      pageSize ? Number(pageSize) : 20,
    );
  }
}
