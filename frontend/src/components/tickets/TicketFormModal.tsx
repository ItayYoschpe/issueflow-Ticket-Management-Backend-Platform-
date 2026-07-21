import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { useUsers } from '@/hooks/useUsers';
import { PRIORITIES, TICKET_TYPES, type Ticket } from '@/types';

const schema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  description: z.string().min(1, 'Description is required'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  type: z.enum(['BUG', 'FEATURE', 'TECHNICAL']),
  assigneeId: z.union([z.coerce.number().int().positive(), z.literal('')]),
  dueDate: z.string().optional(),
});

export type TicketFormValues = z.infer<typeof schema>;

export function TicketFormModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  error,
  ticket,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (values: TicketFormValues) => void;
  isSubmitting?: boolean;
  error?: unknown;
  ticket?: Ticket | null;
}) {
  const { data: users } = useUsers();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TicketFormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (isOpen) {
      reset({
        title: ticket?.title ?? '',
        description: ticket?.description ?? '',
        priority: ticket?.priority ?? 'MEDIUM',
        type: ticket?.type ?? 'FEATURE',
        assigneeId: ticket?.assigneeId ?? '',
        dueDate: ticket?.dueDate ? ticket.dueDate.slice(0, 10) : '',
      });
    }
  }, [isOpen, ticket, reset]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={ticket ? 'Edit ticket' : 'New ticket'}
      size="lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        {error != null && <ErrorMessage error={error} />}

        <Input label="Title" error={errors.title?.message} {...register('title')} />
        <Textarea
          label="Description"
          rows={4}
          error={errors.description?.message}
          {...register('description')}
        />

        <div className="grid grid-cols-2 gap-4">
          <Select label="Priority" {...register('priority')}>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </Select>
          <Select label="Type" {...register('type')}>
            {TICKET_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Select label="Assignee" {...register('assigneeId')}>
            <option value="">Auto-assign (least loaded developer)</option>
            {users?.map((u) => (
              <option key={u.id} value={u.id}>
                {u.fullName} (@{u.username})
              </option>
            ))}
          </Select>
          <Input
            label="Due date"
            type="date"
            error={errors.dueDate?.message}
            {...register('dueDate')}
          />
        </div>

        <div className="mt-2 flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {ticket ? 'Save changes' : 'Create ticket'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
