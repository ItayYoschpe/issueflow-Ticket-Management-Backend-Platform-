import { apiClient } from '@/lib/api-client';
import type { Attachment } from '@/types';

export const attachmentsApi = {
  list: (ticketId: number) =>
    apiClient
      .get<Attachment[]>(`/tickets/${ticketId}/attachments`)
      .then((r) => r.data),

  upload: (ticketId: number, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return apiClient
      .post<Attachment>(`/tickets/${ticketId}/attachments`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },

  downloadUrl: (ticketId: number, attachmentId: number) =>
    `${apiClient.defaults.baseURL}/tickets/${ticketId}/attachments/${attachmentId}/download`,

  download: (ticketId: number, attachmentId: number) =>
    apiClient
      .get<Blob>(`/tickets/${ticketId}/attachments/${attachmentId}/download`, {
        responseType: 'blob',
      })
      .then((r) => r.data),

  remove: (ticketId: number, attachmentId: number) =>
    apiClient
      .delete(`/tickets/${ticketId}/attachments/${attachmentId}`)
      .then((r) => r.data),
};
