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
import type { Project } from '@/types';

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(120),
  description: z.string().optional(),
  ownerId: z.coerce.number().int().positive('Owner is required'),
});

export type ProjectFormValues = z.infer<typeof schema>;

export function ProjectFormModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  error,
  project,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (values: ProjectFormValues) => void;
  isSubmitting?: boolean;
  error?: unknown;
  project?: Project | null;
}) {
  const { data: users } = useUsers();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProjectFormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (isOpen) {
      reset({
        name: project?.name ?? '',
        description: project?.description ?? '',
        ownerId: project?.ownerId,
      });
    }
  }, [isOpen, project, reset]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={project ? 'Edit project' : 'New project'}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        {error != null && <ErrorMessage error={error} />}

        <Input
          label="Name"
          error={errors.name?.message}
          {...register('name')}
        />
        <Textarea
          label="Description"
          rows={3}
          error={errors.description?.message}
          {...register('description')}
        />
        {!project && (
          <Select
            label="Owner"
            error={errors.ownerId?.message}
            {...register('ownerId')}
            defaultValue=""
          >
            <option value="" disabled>
              Select an owner
            </option>
            {users?.map((u) => (
              <option key={u.id} value={u.id}>
                {u.fullName} (@{u.username})
              </option>
            ))}
          </Select>
        )}

        <div className="mt-2 flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {project ? 'Save changes' : 'Create project'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
