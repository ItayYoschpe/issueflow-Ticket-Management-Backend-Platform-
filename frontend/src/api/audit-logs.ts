import { apiClient } from '@/lib/api-client';
import type { Actor, AuditAction, AuditLog, EntityType } from '@/types';

export interface AuditLogQuery {
  entityType?: EntityType;
  entityId?: number;
  action?: AuditAction;
  actor?: Actor;
}

export const auditLogsApi = {
  list: (query: AuditLogQuery = {}) =>
    apiClient
      .get<AuditLog[]>('/audit-logs', { params: query })
      .then((r) => r.data),
};
