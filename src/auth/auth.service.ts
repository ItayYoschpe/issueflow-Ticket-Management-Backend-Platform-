import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { UsersService } from '../users/users.service';
import { BlacklistedToken } from './blacklisted-token.entity';
import { LoginResponseDto } from './dto/login-response.dto';
import { AppConfig } from '../config/configuration';

/** Parses simple durations like "1h", "30m", "45s" into seconds. */
function durationToSeconds(duration: string): number {
  const match = /^(\d+)([hms])$/.exec(duration.trim());
  if (!match) return 3600;
  const value = Number(match[1]);
  const unit = match[2];
  if (unit === 'h') return value * 3600;
  if (unit === 'm') return value * 60;
  return value;
}

@Injectable()
export class AuthService {
  private readonly expiresInSeconds: number;

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @InjectRepository(BlacklistedToken)
    private readonly blacklistRepo: Repository<BlacklistedToken>,
  ) {
    this.expiresInSeconds = durationToSeconds(
      this.configService.get<AppConfig>('app').jwt.expiresIn,
    );
  }

  async login(username: string, password: string): Promise<LoginResponseDto> {
    const user = await this.usersService.findByUsernameWithPassword(username);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const jti = crypto.randomUUID();
    const payload = {
      sub: user.id,
      username: user.username,
      role: user.role,
      jti,
    };

    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: this.expiresInSeconds,
    };
  }

  async logout(jti: string): Promise<void> {
    const expiresAt = new Date(Date.now() + this.expiresInSeconds * 1000);
    await this.blacklistRepo.save(
      this.blacklistRepo.create({ jti, expiresAt }),
    );
  }

  async isBlacklisted(jti: string): Promise<boolean> {
    const entry = await this.blacklistRepo.findOne({ where: { jti } });
    return !!entry;
  }

  async cleanupExpiredTokens(): Promise<void> {
    await this.blacklistRepo.delete({ expiresAt: LessThan(new Date()) });
  }
}
