import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  ListTodo,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { useProject } from '@/hooks/useProjects';
import {
  useCreateTicket,
  useDeletedTickets,
  useDeleteTicket,
  useImportCsv,
  useRestoreTicket,
  useTickets,
  useWorkload,
} from '@/hooks/useTickets';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { ticketsApi, type TicketQuery } from '@/api/tickets';
import { getApiErrorMessage } from '@/lib/api-client';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Pagination } from '@/components/ui/Pagination';
import { PriorityBadge, StatusBadge } from '@/components/ui/Badge';
import {
  TicketFormModal,
  type TicketFormValues,
} from '@/components/tickets/TicketFormModal';
import { PRIORITIES, TICKET_STATUSES, TICKET_TYPES, type Ticket } from '@/types';

const PAGE_SIZE = 10;

export function ProjectDetailPage() {
  const { projectId } = useParams();
  const id = Number(projectId);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const isAdmin = user?.role === 'ADMIN';

  const { data: project, isLoading: isLoadingProject, error: projectError } =
    useProject(id);

  const [filters, setFilters] = useState<{
    status?: Ticket['status'];
    priority?: Ticket['priority'];
    type?: Ticket['type'];
  }>({});
  const [page, setPage] = useState(1);
  const [showDeleted, setShowDeleted] = useState(false);
  const [showWorkload, setShowWorkload] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [formError, setFormError] = useState<unknown>(null);
  const [deletingTicket, setDeletingTicket] = useState<Ticket | null>(null);
  const [importResult, setImportResult] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const query: TicketQuery = { projectId: id, page, pageSize: PAGE_SIZE, ...filters };
  const { data: ticketsPage, isLoading, error } = useTickets(query);
  const { data: deletedTickets, isLoading: isLoadingDeleted } = useDeletedTickets(
    id,
    showDeleted,
  );
  const { data: workload } = useWorkload(showWorkload ? id : undefined);

  const createTicket = useCreateTicket();
  const deleteTicket = useDeleteTicket();
  const restoreTicket = useRestoreTicket();
  const importCsv = useImportCsv();

  const updateFilter = (key: keyof typeof filters, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value || undefined }));
    setPage(1);
  };

  const handleCreate = (values: TicketFormValues) => {
    setFormError(null);
    createTicket
      .mutateAsync({
        title: values.title,
        description: values.description,
        status: 'TODO',
        priority: values.priority,
        type: values.type,
        projectId: id,
        assigneeId: values.assigneeId === '' ? undefined : Number(values.assigneeId),
        dueDate: values.dueDate || undefined,
      })
      .then(() => {
        showToast('Ticket created');
        setFormOpen(false);
      })
      .catch((err) => setFormError(err));
  };

  const handleDelete = () => {
    if (!deletingTicket) return;
    deleteTicket
      .mutateAsync({ id: deletingTicket.id, projectId: id })
      .then(() => {
        showToast('Ticket deleted');
        setDeletingTicket(null);
      })
      .catch((err) => showToast(getApiErrorMessage(err), 'error'));
  };

  const handleRestore = (ticket: Ticket) => {
    restoreTicket
      .mutateAsync({ id: ticket.id, projectId: id })
      .then(() => showToast('Ticket restored'))
      .catch((err) => showToast(getApiErrorMessage(err), 'error'));
  };

  const handleExport = () => {
    ticketsApi
      .exportCsv(id)
      .then((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `tickets-project-${id}.csv`;
        a.click();
        URL.revokeObjectURL(url);
      })
      .catch((err) => showToast(getApiErrorMessage(err), 'error'));
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    importCsv
      .mutateAsync({ projectId: id, file })
      .then((result) => {
        setImportResult(
          `Imported ${result.created} tickets, ${result.failed} failed.`,
        );
        showToast('CSV import finished');
      })
      .catch((err) => showToast(getApiErrorMessage(err), 'error'))
      .finally(() => {
        if (fileInputRef.current) fileInputRef.current.value = '';
      });
  };

  if (isLoadingProject) return <Spinner />;
  if (projectError) return <ErrorMessage error={projectError} />;
  if (!project) return null;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          to="/projects"
          className="mb-2 flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Projects
        </Link>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">{project.name}</h1>
            <p className="text-sm text-slate-500">
              {project.description || 'No description provided.'}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setShowWorkload((v) => !v)}>
              <Users className="h-4 w-4" />
              Workload
            </Button>
            <Button variant="secondary" onClick={handleExport}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
            <Button
              variant="secondary"
              onClick={() => fileInputRef.current?.click()}
              isLoading={importCsv.isPending}
            >
              <Upload className="h-4 w-4" />
              Import CSV
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleImport}
            />
            <Button onClick={() => setFormOpen(true)}>
              <Plus className="h-4 w-4" />
              New ticket
            </Button>
          </div>
        </div>
      </div>

      {importResult && (
        <div className="rounded-md border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-800">
          {importResult}
        </div>
      )}

      {showWorkload && (
        <Card className="p-5">
          <h2 className="mb-3 text-base font-semibold text-slate-900">
            Developer workload
          </h2>
          {!workload ? (
            <Spinner />
          ) : workload.length === 0 ? (
            <p className="text-sm text-slate-500">No developers found.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {workload.map((w) => (
                <li
                  key={w.userId}
                  className="flex items-center justify-between py-2 text-sm"
                >
                  <span className="text-slate-700">{w.username}</span>
                  <span className="font-medium text-slate-900">
                    {w.openTicketCount} open
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {isAdmin && (
        <div className="flex gap-2">
          <Button
            variant={!showDeleted ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setShowDeleted(false)}
          >
            Tickets
          </Button>
          <Button
            variant={showDeleted ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setShowDeleted(true)}
          >
            Deleted tickets
          </Button>
        </div>
      )}

      {!showDeleted && (
        <Card className="flex flex-wrap gap-3 p-4">
          <Select
            className="w-40"
            value={filters.status ?? ''}
            onChange={(e) => updateFilter('status', e.target.value)}
          >
            <option value="">All statuses</option>
            {TICKET_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replace('_', ' ')}
              </option>
            ))}
          </Select>
          <Select
            className="w-40"
            value={filters.priority ?? ''}
            onChange={(e) => updateFilter('priority', e.target.value)}
          >
            <option value="">All priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </Select>
          <Select
            className="w-40"
            value={filters.type ?? ''}
            onChange={(e) => updateFilter('type', e.target.value)}
          >
            <option value="">All types</option>
            {TICKET_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </Card>
      )}

      <Card className="overflow-hidden">
        {(showDeleted ? isLoadingDeleted : isLoading) && <Spinner />}
        {error && !showDeleted && <ErrorMessage error={error} />}

        {!showDeleted && ticketsPage && ticketsPage.data.length === 0 && (
          <EmptyState
            icon={ListTodo}
            title="No tickets match these filters"
            description="Try adjusting the filters or create a new ticket."
          />
        )}
        {showDeleted && deletedTickets && deletedTickets.length === 0 && (
          <EmptyState icon={Trash2} title="No deleted tickets" />
        )}

        {((!showDeleted && ticketsPage && ticketsPage.data.length > 0) ||
          (showDeleted && deletedTickets && deletedTickets.length > 0)) && (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Due date</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(showDeleted ? deletedTickets! : ticketsPage!.data).map((ticket) => (
                <tr key={ticket.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <button
                      onClick={() => navigate(`/tickets/${ticket.id}`)}
                      className="font-medium text-slate-800 hover:text-brand-600"
                      disabled={showDeleted}
                    >
                      {ticket.title}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={ticket.status} />
                  </td>
                  <td className="px-4 py-3">
                    <PriorityBadge priority={ticket.priority} />
                  </td>
                  <td className="px-4 py-3 text-slate-600">{ticket.type}</td>
                  <td className="px-4 py-3">
                    {ticket.dueDate ? (
                      <span
                        className={ticket.isOverdue ? 'font-medium text-red-600' : ''}
                      >
                        {new Date(ticket.dueDate).toLocaleDateString()}
                        {ticket.isOverdue && ' (overdue)'}
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {showDeleted ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleRestore(ticket)}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Restore
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => setDeletingTicket(ticket)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {!showDeleted && ticketsPage && (
          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            total={ticketsPage.total}
            onPageChange={setPage}
          />
        )}
      </Card>

      <TicketFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setFormError(null);
        }}
        onSubmit={handleCreate}
        isSubmitting={createTicket.isPending}
        error={formError}
      />

      <ConfirmDialog
        isOpen={!!deletingTicket}
        onClose={() => setDeletingTicket(null)}
        onConfirm={handleDelete}
        title="Delete ticket"
        message={`Delete "${deletingTicket?.title}"? It can be restored later by an admin.`}
        confirmLabel="Delete"
        danger
        isLoading={deleteTicket.isPending}
      />
    </div>
  );
}
