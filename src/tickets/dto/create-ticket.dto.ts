import {
  IsString,
  IsEnum,
  IsInt,
  IsOptional,
  IsDateString,
} from 'class-validator';
import { TicketStatus, Priority, TicketType } from '../../common/enums';

export class CreateTicketDto {
  @IsString()
  title: string;

  @IsString()
  description: string;

  @IsEnum(TicketStatus)
  status: TicketStatus;

  @IsEnum(Priority)
  priority: Priority;

  @IsEnum(TicketType)
  type: TicketType;

  @IsInt()
  projectId: number;

  @IsOptional()
  @IsInt()
  assigneeId?: number;

  @IsOptional()
  @IsDateString()
  dueDate?: string;
}
