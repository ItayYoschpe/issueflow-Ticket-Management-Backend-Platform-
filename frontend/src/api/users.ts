import { apiClient } from '@/lib/api-client';
import type { PaginatedResult, Comment, Role, User } from '@/types';

export interface CreateUserPayload {
  username: string;
  email: string;
  fullName: string;
  role: Role;
  password?: string;
}

export interface UpdateUserPayload {
  fullName?: string;
  role?: Role;
}

export const usersApi = {
  list: () => apiClient.get<User[]>('/users').then((r) => r.data),

  get: (id: number) => apiClient.get<User>(`/users/${id}`).then((r) => r.data),

  create: (payload: CreateUserPayload) =>
    apiClient.post<User>('/users', payload).then((r) => r.data),

  update: (id: number, payload: UpdateUserPayload) =>
    apiClient.patch<User>(`/users/${id}`, payload).then((r) => r.data),

  remove: (id: number) => apiClient.delete(`/users/${id}`).then((r) => r.data),

  mentions: (userId: number, page = 1, pageSize = 10) =>
    apiClient
      .get<PaginatedResult<Comment>>(`/users/${userId}/mentions`, {
        params: { page, pageSize },
      })
      .then((r) => r.data),
};
