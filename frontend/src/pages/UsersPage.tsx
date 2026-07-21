import { useState } from 'react';
import { Pencil, Plus, Trash2, Users as UsersIcon } from 'lucide-react';
import {
  useCreateUser,
  useDeleteUser,
  useUpdateUser,
  useUsers,
} from '@/hooks/useUsers';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { getApiErrorMessage } from '@/lib/api-client';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { RoleBadge } from '@/components/ui/Badge';
import {
  UserFormModal,
  type UserFormValues,
} from '@/components/users/UserFormModal';
import type { User } from '@/types';

export function UsersPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const { data: users, isLoading, error } = useUsers();

  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();

  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [deletingUser, setDeletingUser] = useState<User | null>(null);
  const [formError, setFormError] = useState<unknown>(null);

  const closeForm = () => {
    setFormOpen(false);
    setEditingUser(null);
    setFormError(null);
  };

  const handleSubmit = (values: UserFormValues) => {
    setFormError(null);
    const mutation = editingUser
      ? updateUser.mutateAsync({
          id: editingUser.id,
          payload: { fullName: values.fullName, role: values.role },
        })
      : createUser.mutateAsync(values);

    mutation
      .then(() => {
        showToast(editingUser ? 'User updated' : 'User created');
        closeForm();
      })
      .catch((err) => setFormError(err));
  };

  const handleDelete = () => {
    if (!deletingUser) return;
    deleteUser
      .mutateAsync(deletingUser.id)
      .then(() => {
        showToast('User deleted');
        setDeletingUser(null);
      })
      .catch((err) => showToast(getApiErrorMessage(err), 'error'));
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Users</h1>
          <p className="text-sm text-slate-500">Manage team members and roles.</p>
        </div>
        <Button onClick={() => setFormOpen(true)}>
          <Plus className="h-4 w-4" />
          New user
        </Button>
      </div>

      <Card className="overflow-hidden">
        {isLoading && <Spinner />}
        {error && <ErrorMessage error={error} />}
        {users && users.length === 0 && (
          <EmptyState icon={UsersIcon} title="No users yet" />
        )}

        {users && users.length > 0 && (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Username</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-800">
                    {user.fullName}
                  </td>
                  <td className="px-4 py-3 text-slate-600">@{user.username}</td>
                  <td className="px-4 py-3 text-slate-600">{user.email}</td>
                  <td className="px-4 py-3">
                    <RoleBadge role={user.role} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setEditingUser(user);
                          setFormOpen(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={user.id === currentUser?.id}
                        onClick={() => setDeletingUser(user)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <UserFormModal
        isOpen={formOpen}
        onClose={closeForm}
        onSubmit={handleSubmit}
        isSubmitting={createUser.isPending || updateUser.isPending}
        error={formError}
        user={editingUser}
      />

      <ConfirmDialog
        isOpen={!!deletingUser}
        onClose={() => setDeletingUser(null)}
        onConfirm={handleDelete}
        title="Delete user"
        message={`Delete ${deletingUser?.fullName}? This cannot be undone.`}
        confirmLabel="Delete"
        danger
        isLoading={deleteUser.isPending}
      />
    </div>
  );
}
