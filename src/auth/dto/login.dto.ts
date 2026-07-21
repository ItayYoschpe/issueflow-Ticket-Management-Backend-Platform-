import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'jdoe' })
  @IsString()
  username: string;

  @ApiProperty({ example: 'secret123' })
  @IsString()
  @MinLength(1)
  password: string;
}
