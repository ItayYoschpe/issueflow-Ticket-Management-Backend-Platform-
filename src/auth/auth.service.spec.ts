import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UnauthorizedException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { BlacklistedToken } from './blacklisted-token.entity';
import * as bcrypt from 'bcrypt';

describe('AuthService', () => {
  let service: AuthService;

  const mockUsersService = {
    findByUsernameWithPassword: jest.fn(),
  };

  const mockJwtService = {
    sign: jest.fn().mockReturnValue('mock-jwt-token'),
  };

  const mockBlacklistRepo = {
    create: jest.fn().mockImplementation((data) => data),
    save: jest.fn().mockImplementation((data) => Promise.resolve(data)),
    findOne: jest.fn(),
    delete: jest.fn().mockResolvedValue({}),
  };

  const mockConfigService = {
    get: jest.fn().mockReturnValue({
      jwt: { secret: 'test-secret', expiresIn: '1h' },
    }),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: mockUsersService },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
        {
          provide: getRepositoryToken(BlacklistedToken),
          useValue: mockBlacklistRepo,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('login', () => {
    it('should return accessToken on valid credentials', async () => {
      const hash = await bcrypt.hash('secret', 10);
      mockUsersService.findByUsernameWithPassword.mockResolvedValue({
        id: 1,
        username: 'jdoe',
        role: 'DEVELOPER',
        passwordHash: hash,
      });

      const result = await service.login('jdoe', 'secret');

      expect(result.accessToken).toBe('mock-jwt-token');
      expect(result.tokenType).toBe('Bearer');
      expect(result.expiresIn).toBe(3600);
    });

    it('should throw on invalid username', async () => {
      mockUsersService.findByUsernameWithPassword.mockResolvedValue(null);

      await expect(service.login('unknown', 'pass')).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('logout', () => {
    it('should blacklist token jti in database', async () => {
      await service.logout('test-jti-123');

      expect(mockBlacklistRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ jti: 'test-jti-123' }),
      );
    });

    it('should detect blacklisted token', async () => {
      mockBlacklistRepo.findOne.mockResolvedValue({ jti: 'test-jti-123' });

      expect(await service.isBlacklisted('test-jti-123')).toBe(true);
    });
  });
});
