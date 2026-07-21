import { apiClient } from '@/lib/api-client';
import type { Project } from '@/types';

export interface CreateProjectPayload {
  name: string;
  description?: string;
  ownerId: number;
}

export type UpdateProjectPayload = Partial<Omit<CreateProjectPayload, 'ownerId'>>;

export const projectsApi = {
  list: () => apiClient.get<Project[]>('/projects').then((r) => r.data),

  get: (id: number) =>
    apiClient.get<Project>(`/projects/${id}`).then((r) => r.data),

  create: (payload: CreateProjectPayload) =>
    apiClient.post<Project>('/projects', payload).then((r) => r.data),

  update: (id: number, payload: UpdateProjectPayload) =>
    apiClient.patch<Project>(`/projects/${id}`, payload).then((r) => r.data),

  remove: (id: number) =>
    apiClient.delete(`/projects/${id}`).then((r) => r.data),

  listDeleted: () =>
    apiClient.get<Project[]>('/projects/deleted').then((r) => r.data),

  restore: (id: number) =>
    apiClient.post(`/projects/${id}/restore`).then((r) => r.data),
};
