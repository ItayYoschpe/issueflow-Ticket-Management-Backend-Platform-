import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Pencil, Trash2 } from 'lucide-react';
import { useTicket, useDeleteTicket, useUpdateTicket } from '@/hooks/useTickets';
import { useUsers } from '@/hooks/useUsers';
import { useToast } from '@/context/ToastContext';
import { getApiErrorMessage } from '@/lib/api-client';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { PriorityBadge, StatusBadge } from '@/components/ui/Badge';
import {
  TicketFormModal,
  type TicketFormValues,
} from '@/components/tickets/TicketFormModal';
import { DependenciesSection } from '@/components/tickets/DependenciesSection';
import { AttachmentsSection } from '@/components/tickets/AttachmentsSection';
import { CommentsSection } from '@/components/tickets/CommentsSection';
import { TICKET_STATUSES, type TicketStatus } from '@/types';

function nextStatus(status: TicketStatus): TicketStatus | null {
  const idx = TICKET_STATUSES.indexOf(status);
  return idx >= 0 && idx < TICKET_STATUSES.length - 1
    ? TICKET_STATUSES[idx + 1]
    : null;
}

export function TicketDetailPage() {
  const { ticketId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const id = Number(ticketId);

  const { data: ticket, isLoading, error } = useTicket(id);
  const { data: users } = useUsers();
  const updateTicket = useUpdateTicket();
  const deleteTicket = useDeleteTicket();

  const [editOpen, setEditOpen] = useState(false);
  const [editError, setEditError] = useState<unknown>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  if (isLoading) return <Spinner />;
  if (error) return <ErrorMessage error={error} />;
  if (!ticket) return null;

  const assignee = users?.find((u) => u.id === ticket.assigneeId);
  const upcoming = nextStatus(ticket.status);

  const handleAdvanceStatus = () => {
    if (!upcoming) return;
    updateTicket
      .mutateAsync({ id: ticket.id, payload: { status: upcoming } })
      .then(() => showToast(`Ticket moved to ${upcoming.replace('_', ' ')}`))
      .catch((err) => showToast(getApiErrorMessage(err), 'error'));
  };

  const handleEdit = (values: TicketFormValues) => {
    setEditError(null);
    updateTicket
      .mutateAsync({
        id: ticket.id,
        payload: {
          title: values.title,
          description: values.description,
          priority: values.priority,
          type: values.type,
          assigneeId: values.assigneeId === '' ? null : Number(values.assigneeId),
          dueDate: values.dueDate || null,
        },
      })
      .then(() => {
        showToast('Ticket updated');
        setEditOpen(false);
      })
      .catch((err) => setEditError(err));
  };

  const handleDelete = () => {
    deleteTicket
      .mutateAsync({ id: ticket.id, projectId: ticket.projectId })
      .then(() => {
        showToast('Ticket deleted');
        navigate(`/projects/${ticket.projectId}`);
      })
      .catch((err) => showToast(getApiErrorMessage(err), 'error'));
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          to={`/projects/${ticket.projectId}`}
          className="mb-2 flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to project
        </Link>

        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="mb-1 flex items-center gap-2">
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
              <span className="text-xs font-medium uppercase text-slate-400">
                {ticket.type}
              </span>
            </div>
            <h1 className="text-2xl font-semibold text-slate-900">{ticket.title}</h1>
          </div>

          <div className="flex flex-shrink-0 gap-2">
            {upcoming && (
              <Button onClick={handleAdvanceStatus} isLoading={updateTicket.isPending}>
                Move to {upcoming.replace('_', ' ')}
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
            <Button variant="secondary" onClick={() => setEditOpen(true)}>
              <Pencil className="h-4 w-4" />
              Edit
            </Button>
            <Button variant="danger" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <Card className="p-5">
        <p className="whitespace-pre-wrap text-sm text-slate-700">
          {ticket.description || 'No description provided.'}
        </p>
        <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-slate-500">Assignee</dt>
            <dd className="font-medium text-slate-800">
              {assignee ? assignee.fullName : 'Unassigned'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Due date</dt>
            <dd
              className={`font-medium ${ticket.isOverdue ? 'text-red-600' : 'text-slate-800'}`}
            >
              {ticket.dueDate
                ? new Date(ticket.dueDate).toLocaleDateString()
                : 'None'}
              {ticket.isOverdue && ' (overdue)'}
            </dd>
          </div>
        </dl>
      </Card>

      <DependenciesSection ticketId={ticket.id} projectId={ticket.projectId} />
      <AttachmentsSection ticketId={ticket.id} />
      <CommentsSection ticketId={ticket.id} />

      <TicketFormModal
        isOpen={editOpen}
        onClose={() => {
          setEditOpen(false);
          setEditError(null);
        }}
        onSubmit={handleEdit}
        isSubmitting={updateTicket.isPending}
        error={editError}
        ticket={ticket}
      />

      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete ticket"
        message={`Delete "${ticket.title}"? It can be restored later by an admin.`}
        confirmLabel="Delete"
        danger
        isLoading={deleteTicket.isPending}
      />
    </div>
  );
}
