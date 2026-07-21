import { useState } from 'react';
import { Link2, Plus, X } from 'lucide-react';
import {
  useAddDependency,
  useDependencies,
  useRemoveDependency,
} from '@/hooks/useDependencies';
import { useTickets } from '@/hooks/useTickets';
import { useToast } from '@/context/ToastContext';
import { getApiErrorMessage } from '@/lib/api-client';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Spinner } from '@/components/ui/Spinner';
import { StatusBadge } from '@/components/ui/Badge';

export function DependenciesSection({
  ticketId,
  projectId,
}: {
  ticketId: number;
  projectId: number;
}) {
  const { data: blockers, isLoading } = useDependencies(ticketId);
  const { data: projectTickets } = useTickets({ projectId, pageSize: 100 });
  const addDependency = useAddDependency(ticketId);
  const removeDependency = useRemoveDependency(ticketId);
  const { showToast } = useToast();
  const [selected, setSelected] = useState('');

  const candidateTickets = (projectTickets?.data ?? []).filter(
    (t) => t.id !== ticketId && !blockers?.some((b) => b.id === t.id),
  );

  const handleAdd = () => {
    if (!selected) return;
    addDependency
      .mutateAsync(Number(selected))
      .then(() => {
        showToast('Dependency added');
        setSelected('');
      })
      .catch((err) => showToast(getApiErrorMessage(err), 'error'));
  };

  const handleRemove = (blockerId: number) => {
    removeDependency
      .mutateAsync(blockerId)
      .then(() => showToast('Dependency removed'))
      .catch((err) => showToast(getApiErrorMessage(err), 'error'));
  };

  return (
    <Card className="p-5">
      <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-slate-900">
        <Link2 className="h-4 w-4" /> Blocked by
      </h2>

      {isLoading ? (
        <Spinner />
      ) : blockers && blockers.length > 0 ? (
        <ul className="mb-3 flex flex-col gap-2">
          {blockers.map((blocker) => (
            <li
              key={blocker.id}
              className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2 text-sm"
            >
              <span className="text-slate-700">
                #{blocker.id} {blocker.title}
              </span>
              <div className="flex items-center gap-2">
                <StatusBadge status={blocker.status} />
                <button
                  onClick={() => handleRemove(blocker.id)}
                  className="text-slate-400 hover:text-red-600"
                  aria-label="Remove dependency"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-3 text-sm text-slate-500">
          This ticket has no blockers. It can move to DONE freely.
        </p>
      )}

      <div className="flex gap-2">
        <Select
          className="flex-1"
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
        >
          <option value="">Select a ticket to block on...</option>
          {candidateTickets.map((t) => (
            <option key={t.id} value={t.id}>
              #{t.id} {t.title}
            </option>
          ))}
        </Select>
        <Button
          variant="secondary"
          disabled={!selected}
          isLoading={addDependency.isPending}
          onClick={handleAdd}
        >
          <Plus className="h-4 w-4" />
          Add
        </Button>
      </div>
    </Card>
  );
}
