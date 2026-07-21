export type Role = 'ADMIN' | 'DEVELOPER';

export type TicketStatus = 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type TicketType = 'BUG' | 'FEATURE' | 'TECHNICAL';

export const TICKET_STATUSES: TicketStatus[] = [
  'TODO',
  'IN_PROGRESS',
  'IN_REVIEW',
  'DONE',
];
export const PRIORITIES: Priority[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
export const TICKET_TYPES: TicketType[] = ['BUG', 'FEATURE', 'TECHNICAL'];

export interface User {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: Role;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
}

export interface Project {
  id: number;
  name: string;
  description: string | null;
  ownerId: number;
}

export interface Ticket {
  id: number;
  title: string;
  description: string | null;
  status: TicketStatus;
  priority: Priority;
  type: TicketType;
  projectId: number;
  assigneeId: number | null;
  dueDate: string | null;
  isOverdue: boolean;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface MentionedUser {
  id: number;
  username: string;
  fullName: string;
}

export interface Comment {
  id: number;
  ticketId: number;
  authorId: number;
  content: string;
  mentionedUsers: MentionedUser[];
}

export interface BlockerTicket {
  id: number;
  title: string;
  status: TicketStatus;
}

export interface Attachment {
  id: number;
  ticketId: number;
  filename: string;
  contentType: string;
}

export type AuditAction =
  | 'CREATE'
  | 'UPDATE'
  | 'DELETE'
  | 'RESTORE'
  | 'AUTO_ASSIGN'
  | 'AUTO_ESCALATE';
export type EntityType =
  | 'USER'
  | 'PROJECT'
  | 'TICKET'
  | 'COMMENT'
  | 'ATTACHMENT'
  | 'TICKET_DEPENDENCY';
export type Actor = 'USER' | 'SYSTEM';

export interface AuditLog {
  id: number;
  action: AuditAction;
  entityType: EntityType;
  entityId: number;
  performedBy: number | null;
  actor: Actor;
  timestamp: string;
}

export interface WorkloadEntry {
  userId: number;
  username: string;
  openTicketCount: number;
}

export interface CsvImportResult {
  created: number;
  failed: number;
  errors: string[];
}

export interface ApiErrorBody {
  statusCode: number;
  message: string | string[];
  error?: string;
  path?: string;
  timestamp?: string;
}
