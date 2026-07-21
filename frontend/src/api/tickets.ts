import { apiClient } from '@/lib/api-client';
import type {
  CsvImportResult,
  PaginatedResult,
  Priority,
  Ticket,
  TicketStatus,
  TicketType,
  WorkloadEntry,
} from '@/types';

export interface TicketQuery {
  projectId: number;
  status?: TicketStatus;
  priority?: Priority;
  type?: TicketType;
  assigneeId?: number;
  page?: number;
  pageSize?: number;
}

export interface CreateTicketPayload {
  title: string;
  description: string;
  status: TicketStatus;
  priority: Priority;
  type: TicketType;
  projectId: number;
  assigneeId?: number | null;
  dueDate?: string | null;
}

export type UpdateTicketPayload = Partial<Omit<CreateTicketPayload, 'projectId'>>;

export const ticketsApi = {
  list: (query: TicketQuery) =>
    apiClient
      .get<PaginatedResult<Ticket>>('/tickets', { params: query })
      .then((r) => r.data),

  get: (id: number) =>
    apiClient.get<Ticket>(`/tickets/${id}`).then((r) => r.data),

  create: (payload: CreateTicketPayload) =>
    apiClient.post<Ticket>('/tickets', payload).then((r) => r.data),

  update: (id: number, payload: UpdateTicketPayload) =>
    apiClient.patch<Ticket>(`/tickets/${id}`, payload).then((r) => r.data),

  remove: (id: number) => apiClient.delete(`/tickets/${id}`).then((r) => r.data),

  listDeleted: (projectId: number) =>
    apiClient
      .get<Ticket[]>('/tickets/deleted', { params: { projectId } })
      .then((r) => r.data),

  restore: (id: number) =>
    apiClient.post(`/tickets/${id}/restore`).then((r) => r.data),

  workload: (projectId: number) =>
    apiClient
      .get<WorkloadEntry[]>(`/projects/${projectId}/workload`)
      .then((r) => r.data),

  exportCsv: (projectId: number) =>
    apiClient
      .get<Blob>('/tickets/export', {
        params: { projectId },
        responseType: 'blob',
      })
      .then((r) => r.data),

  importCsv: (projectId: number, file: File) => {
    const form = new FormData();
    form.append('file', file);
    form.append('projectId', String(projectId));
    return apiClient
      .post<CsvImportResult>('/tickets/import', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
};
