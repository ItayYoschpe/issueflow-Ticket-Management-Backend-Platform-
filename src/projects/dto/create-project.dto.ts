import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsInt, IsOptional, IsNotEmpty } from 'class-validator';

export class CreateProjectDto {
  @ApiProperty({ example: 'Website Redesign' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ example: 'Revamp the marketing site' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'User id of the project owner' })
  @IsInt()
  ownerId: number;
}
