import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

export class CreateCommentDto {
  @ApiProperty({ example: 'Great work! @jdoe can you take a look?' })
  @IsString()
  @IsNotEmpty()
  content: string;
}
