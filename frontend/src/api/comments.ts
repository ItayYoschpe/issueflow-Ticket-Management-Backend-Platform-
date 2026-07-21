import { apiClient } from '@/lib/api-client';
import type { Comment } from '@/types';

export const commentsApi = {
  list: (ticketId: number) =>
    apiClient
      .get<Comment[]>(`/tickets/${ticketId}/comments`)
      .then((r) => r.data),

  create: (ticketId: number, content: string) =>
    apiClient
      .post<Comment>(`/tickets/${ticketId}/comments`, { content })
      .then((r) => r.data),

  update: (ticketId: number, commentId: number, content: string) =>
    apiClient
      .patch<Comment>(`/tickets/${ticketId}/comments/${commentId}`, {
        content,
      })
      .then((r) => r.data),

  remove: (ticketId: number, commentId: number) =>
    apiClient
      .delete(`/tickets/${ticketId}/comments/${commentId}`)
      .then((r) => r.data),
};
