import { IsString, IsInt } from 'class-validator';

export class CreateCommentDto {
  @IsInt()
  authorId: number;

  @IsString()
  content: string;
}
