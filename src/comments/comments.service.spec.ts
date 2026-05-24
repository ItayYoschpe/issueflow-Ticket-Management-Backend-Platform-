import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CommentsService } from './comments.service';
import { Comment } from './comment.entity';
import { CommentMention } from './comment-mention.entity';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { UsersService } from '../users/users.service';
import { TicketsService } from '../tickets/tickets.service';

describe('CommentsService', () => {
  let service: CommentsService;

  const mockCommentRepo = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    remove: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockMentionRepo = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    delete: jest.fn(),
  };

  const mockAuditLogsService = {
    log: jest.fn().mockResolvedValue({}),
  };

  const mockUsersService = {
    findOne: jest
      .fn()
      .mockResolvedValue({ id: 1, username: 'jdoe', fullName: 'John Doe' }),
    findByUsername: jest.fn(),
    findByIds: jest.fn().mockResolvedValue([]),
  };

  const mockTicketsService = {
    findOne: jest.fn().mockResolvedValue({ id: 1 }),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommentsService,
        { provide: getRepositoryToken(Comment), useValue: mockCommentRepo },
        {
          provide: getRepositoryToken(CommentMention),
          useValue: mockMentionRepo,
        },
        { provide: AuditLogsService, useValue: mockAuditLogsService },
        { provide: UsersService, useValue: mockUsersService },
        { provide: TicketsService, useValue: mockTicketsService },
      ],
    }).compile();

    service = module.get<CommentsService>(CommentsService);
    module.get(getRepositoryToken(Comment));
    module.get(getRepositoryToken(CommentMention));
    module.get(UsersService);
  });

  describe('mention parsing', () => {
    it('should parse @username mentions from content', async () => {
      const jdoe = { id: 1, username: 'jdoe', fullName: 'John Doe' };
      mockUsersService.findByUsername.mockResolvedValue(jdoe);
      mockMentionRepo.findOne.mockResolvedValue(null);
      mockMentionRepo.create.mockReturnValue({ commentId: 1, userId: 1 });
      mockMentionRepo.save.mockResolvedValue({
        id: 1,
        commentId: 1,
        userId: 1,
      });
      mockMentionRepo.find.mockResolvedValue([{ commentId: 1, userId: 1 }]);
      mockUsersService.findByIds.mockResolvedValue([jdoe]);

      mockCommentRepo.create.mockReturnValue({
        ticketId: 1,
        authorId: 2,
        content: 'Hello @jdoe!',
      });
      mockCommentRepo.save.mockResolvedValue({
        id: 1,
        ticketId: 1,
        authorId: 2,
        content: 'Hello @jdoe!',
      });

      const result = await service.create(
        1,
        { authorId: 2, content: 'Hello @jdoe!' },
        2,
      );

      expect(result.mentionedUsers).toHaveLength(1);
      expect(result.mentionedUsers[0].username).toBe('jdoe');
    });

    it('should match mentions case-insensitively', async () => {
      const jdoe = { id: 1, username: 'jdoe', fullName: 'John Doe' };
      mockUsersService.findByUsername.mockImplementation(async (username) => {
        if (username === 'jdoe') return jdoe;
        return null;
      });
      mockMentionRepo.findOne.mockResolvedValue(null);
      mockMentionRepo.create.mockReturnValue({ commentId: 1, userId: 1 });
      mockMentionRepo.save.mockResolvedValue({
        id: 1,
        commentId: 1,
        userId: 1,
      });
      mockMentionRepo.find.mockResolvedValue([{ commentId: 1, userId: 1 }]);
      mockUsersService.findByIds.mockResolvedValue([jdoe]);

      mockCommentRepo.create.mockReturnValue({
        ticketId: 1,
        authorId: 2,
        content: 'Hello @JDOE!',
      });
      mockCommentRepo.save.mockResolvedValue({
        id: 1,
        ticketId: 1,
        authorId: 2,
        content: 'Hello @JDOE!',
      });

      const result = await service.create(
        1,
        { authorId: 2, content: 'Hello @JDOE!' },
        2,
      );

      // The findByUsername should have been called with lowercase 'jdoe'
      expect(mockUsersService.findByUsername).toHaveBeenCalledWith('jdoe');
      expect(result.mentionedUsers).toHaveLength(1);
    });

    it('should re-evaluate mentions on comment update', async () => {
      mockCommentRepo.findOne.mockResolvedValue({
        id: 1,
        ticketId: 1,
        authorId: 2,
        content: 'old @jdoe',
      });

      const newUser = { id: 5, username: 'newuser', fullName: 'New User' };
      mockUsersService.findByUsername.mockImplementation(async (username) => {
        if (username === 'newuser') return newUser;
        return null;
      });
      mockMentionRepo.findOne.mockResolvedValue(null);
      mockMentionRepo.create.mockImplementation((data) => data);
      mockMentionRepo.save.mockImplementation((data) =>
        Promise.resolve({ id: 1, ...data }),
      );
      mockMentionRepo.find.mockResolvedValue([{ commentId: 1, userId: 5 }]);
      mockUsersService.findByIds.mockResolvedValue([newUser]);

      mockCommentRepo.save.mockResolvedValue({
        id: 1,
        ticketId: 1,
        authorId: 2,
        content: 'now @newuser only',
      });

      const result = await service.update(
        1,
        1,
        { content: 'now @newuser only' },
        2,
      );

      // Old mentions should be deleted
      expect(mockMentionRepo.delete).toHaveBeenCalledWith({ commentId: 1 });
      expect(result.mentionedUsers).toHaveLength(1);
      expect(result.mentionedUsers[0].username).toBe('newuser');
    });
  });
});
