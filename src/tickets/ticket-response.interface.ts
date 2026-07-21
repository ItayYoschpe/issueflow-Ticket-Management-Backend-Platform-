import { Priority, TicketStatus, TicketType } from '../common/enums';

export interface TicketResponse {
  id: number;
  title: string;
  description: string | null;
  status: TicketStatus;
  priority: Priority;
  type: TicketType;
  projectId: number;
  assigneeId: number | null;
  dueDate: Date | null;
  isOverdue: boolean;
}
