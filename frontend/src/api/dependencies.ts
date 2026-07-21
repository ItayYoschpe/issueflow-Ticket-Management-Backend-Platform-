import { apiClient } from '@/lib/api-client';
import type { BlockerTicket } from '@/types';

export const dependenciesApi = {
  list: (ticketId: number) =>
    apiClient
      .get<BlockerTicket[]>(`/tickets/${ticketId}/dependencies`)
      .then((r) => r.data),

  add: (ticketId: number, blockedBy: number) =>
    apiClient
      .post(`/tickets/${ticketId}/dependencies`, { blockedBy })
      .then((r) => r.data),

  remove: (ticketId: number, blockerId: number) =>
    apiClient
      .delete(`/tickets/${ticketId}/dependencies/${blockerId}`)
      .then((r) => r.data),
};
