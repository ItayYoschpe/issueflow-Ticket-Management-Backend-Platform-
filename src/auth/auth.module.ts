import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './jwt.strategy';
import { UsersModule } from '../users/users.module';
import { BlacklistedToken } from './blacklisted-token.entity';
import { AppConfig } from '../config/configuration';

@Module({
  imports: [
    UsersModule,
    PassportModule,
    TypeOrmModule.forFeature([BlacklistedToken]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const { jwt } = configService.get<AppConfig>('app');
        return {
          secret: jwt.secret,
          // `expiresIn` accepts a duration string (e.g. "1h") at runtime;
          // @nestjs/jwt's types are stricter than the runtime contract.
          signOptions: { expiresIn: jwt.expiresIn as unknown as number },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  exports: [AuthService],
})
export class AuthModule {}
