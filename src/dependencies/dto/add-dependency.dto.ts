import { ApiProperty } from '@nestjs/swagger';
import { IsInt } from 'class-validator';

export class AddDependencyDto {
  @ApiProperty({ description: 'Id of the ticket that must be resolved first' })
  @IsInt()
  blockedBy: number;
}
