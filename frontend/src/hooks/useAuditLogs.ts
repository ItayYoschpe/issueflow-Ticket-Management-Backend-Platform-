import { useQuery } from '@tanstack/react-query';
import { auditLogsApi, type AuditLogQuery } from '@/api/audit-logs';

export function useAuditLogs(query: AuditLogQuery) {
  return useQuery({
    queryKey: ['audit-logs', query],
    queryFn: () => auditLogsApi.list(query),
  });
}
