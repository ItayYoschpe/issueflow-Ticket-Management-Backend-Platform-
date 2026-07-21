import { TicketStatus } from '../common/enums';

export interface BlockerTicketResponse {
  id: number;
  title: string;
  status: TicketStatus;
}
