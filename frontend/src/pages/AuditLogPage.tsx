import { useState } from 'react';
import { ScrollText } from 'lucide-react';
import { useAuditLogs } from '@/hooks/useAuditLogs';
import type { AuditLogQuery } from '@/api/audit-logs';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { EmptyState } from '@/components/ui/EmptyState';
import { Badge } from '@/components/ui/Badge';

const ACTIONS = ['CREATE', 'UPDATE', 'DELETE', 'RESTORE', 'AUTO_ASSIGN', 'AUTO_ESCALATE'];
const ENTITY_TYPES = [
  'USER',
  'PROJECT',
  'TICKET',
  'COMMENT',
  'ATTACHMENT',
  'TICKET_DEPENDENCY',
];
const ACTORS = ['USER', 'SYSTEM'];

export function AuditLogPage() {
  const [query, setQuery] = useState<AuditLogQuery>({});
  const { data: logs, isLoading, error } = useAuditLogs(query);

  const updateFilter = (key: keyof AuditLogQuery, value: string) => {
    setQuery((prev) => ({ ...prev, [key]: value || undefined }));
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Audit Log</h1>
        <p className="text-sm text-slate-500">
          A complete, append-only history of every state-changing action.
        </p>
      </div>

      <Card className="flex flex-wrap gap-3 p-4">
        <Select className="w-44" onChange={(e) => updateFilter('action', e.target.value)}>
          <option value="">All actions</option>
          {ACTIONS.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </Select>
        <Select
          className="w-44"
          onChange={(e) => updateFilter('entityType', e.target.value)}
        >
          <option value="">All entity types</option>
          {ENTITY_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </Select>
        <Select className="w-40" onChange={(e) => updateFilter('actor', e.target.value)}>
          <option value="">Any actor</option>
          {ACTORS.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </Select>
      </Card>

      <Card className="overflow-hidden">
        {isLoading && <Spinner />}
        {error && <ErrorMessage error={error} />}
        {logs && logs.length === 0 && (
          <EmptyState icon={ScrollText} title="No audit log entries found" />
        )}

        {logs && logs.length > 0 && (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Performed by</th>
                <th className="px-4 py-3">Actor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-slate-600">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <Badge className="bg-slate-100 text-slate-700">{log.action}</Badge>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {log.entityType} #{log.entityId}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {log.performedBy ? `User #${log.performedBy}` : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      className={
                        log.actor === 'SYSTEM'
                          ? 'bg-purple-100 text-purple-700'
                          : 'bg-blue-100 text-blue-700'
                      }
                    >
                      {log.actor}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
