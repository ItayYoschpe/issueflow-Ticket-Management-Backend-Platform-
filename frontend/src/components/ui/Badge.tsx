import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import type { Priority, TicketStatus } from '@/types';

const STATUS_STYLES: Record<TicketStatus, string> = {
  TODO: 'bg-slate-100 text-slate-700',
  IN_PROGRESS: 'bg-blue-100 text-blue-700',
  IN_REVIEW: 'bg-amber-100 text-amber-700',
  DONE: 'bg-emerald-100 text-emerald-700',
};

const PRIORITY_STYLES: Record<Priority, string> = {
  LOW: 'bg-slate-100 text-slate-600',
  MEDIUM: 'bg-blue-100 text-blue-700',
  HIGH: 'bg-orange-100 text-orange-700',
  CRITICAL: 'bg-red-100 text-red-700',
};

export function Badge({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: TicketStatus }) {
  return (
    <Badge className={STATUS_STYLES[status]}>{status.replace('_', ' ')}</Badge>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <Badge className={PRIORITY_STYLES[priority]}>{priority}</Badge>;
}

export function RoleBadge({ role }: { role: string }) {
  return (
    <Badge
      className={
        role === 'ADMIN'
          ? 'bg-purple-100 text-purple-700'
          : 'bg-slate-100 text-slate-700'
      }
    >
      {role}
    </Badge>
  );
}
