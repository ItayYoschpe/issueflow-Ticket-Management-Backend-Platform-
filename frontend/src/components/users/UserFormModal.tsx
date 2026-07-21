import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import type { User } from '@/types';

const schema = z.object({
  username: z.string().optional(),
  email: z.string().optional(),
  fullName: z.string().min(1, 'Full name is required'),
  role: z.enum(['ADMIN', 'DEVELOPER']),
  password: z.string().optional(),
});

export type UserFormValues = z.infer<typeof schema> & {
  username: string;
  email: string;
  password: string;
};

export function UserFormModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  error,
  user,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (values: UserFormValues) => void;
  isSubmitting?: boolean;
  error?: unknown;
  user?: User | null;
}) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<UserFormValues>({ resolver: zodResolver(schema) });

  const submitWithValidation = handleSubmit((values) => {
    if (!user) {
      let hasError = false;
      if (!values.username || values.username.length < 3) {
        setError('username', { message: 'At least 3 characters' });
        hasError = true;
      }
      if (!values.email || !/^\S+@\S+\.\S+$/.test(values.email)) {
        setError('email', { message: 'Invalid email' });
        hasError = true;
      }
      if (!values.password || values.password.length < 6) {
        setError('password', { message: 'At least 6 characters' });
        hasError = true;
      }
      if (hasError) return;
    }
    onSubmit(values);
  });

  useEffect(() => {
    if (isOpen) {
      reset({
        username: user?.username ?? '',
        email: user?.email ?? '',
        fullName: user?.fullName ?? '',
        role: user?.role ?? 'DEVELOPER',
        password: '',
      });
    }
  }, [isOpen, user, reset]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={user ? 'Edit user' : 'New user'}>
      <form onSubmit={submitWithValidation} className="flex flex-col gap-4">
        {error != null && <ErrorMessage error={error} />}

        {!user && (
          <>
            <Input
              label="Username"
              error={errors.username?.message}
              {...register('username')}
            />
            <Input
              label="Email"
              type="email"
              error={errors.email?.message}
              {...register('email')}
            />
            <Input
              label="Password"
              type="password"
              error={errors.password?.message}
              {...register('password')}
            />
          </>
        )}

        <Input
          label="Full name"
          error={errors.fullName?.message}
          {...register('fullName')}
        />
        <Select label="Role" {...register('role')}>
          <option value="DEVELOPER">DEVELOPER</option>
          <option value="ADMIN">ADMIN</option>
        </Select>

        <div className="mt-2 flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {user ? 'Save changes' : 'Create user'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
