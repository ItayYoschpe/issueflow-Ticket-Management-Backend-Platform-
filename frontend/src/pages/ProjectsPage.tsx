import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderKanban, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  useCreateProject,
  useDeletedProjects,
  useDeleteProject,
  useProjects,
  useRestoreProject,
  useUpdateProject,
} from '@/hooks/useProjects';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  ProjectFormModal,
  type ProjectFormValues,
} from '@/components/projects/ProjectFormModal';
import { getApiErrorMessage } from '@/lib/api-client';
import type { Project } from '@/types';

export function ProjectsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isAdmin = user?.role === 'ADMIN';

  const [showDeleted, setShowDeleted] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [deletingProject, setDeletingProject] = useState<Project | null>(null);
  const [formError, setFormError] = useState<unknown>(null);

  const { data: projects, isLoading, error } = useProjects();
  const { data: deletedProjects, isLoading: isLoadingDeleted } = useDeletedProjects(
    showDeleted,
  );

  const createProject = useCreateProject();
  const updateProject = useUpdateProject();
  const deleteProject = useDeleteProject();
  const restoreProject = useRestoreProject();

  const closeForm = () => {
    setFormOpen(false);
    setEditingProject(null);
    setFormError(null);
  };

  const handleSubmit = (values: ProjectFormValues) => {
    setFormError(null);
    const mutation = editingProject
      ? updateProject.mutateAsync({
          id: editingProject.id,
          payload: { name: values.name, description: values.description },
        })
      : createProject.mutateAsync(values);

    mutation
      .then(() => {
        showToast(editingProject ? 'Project updated' : 'Project created');
        closeForm();
      })
      .catch((err) => setFormError(err));
  };

  const handleDelete = () => {
    if (!deletingProject) return;
    deleteProject
      .mutateAsync(deletingProject.id)
      .then(() => {
        showToast('Project deleted');
        setDeletingProject(null);
      })
      .catch((err) => showToast(getApiErrorMessage(err), 'error'));
  };

  const handleRestore = (project: Project) => {
    restoreProject
      .mutateAsync(project.id)
      .then(() => showToast('Project restored'))
      .catch((err) => showToast(getApiErrorMessage(err), 'error'));
  };

  const list = showDeleted ? deletedProjects : projects;
  const listLoading = showDeleted ? isLoadingDeleted : isLoading;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Projects</h1>
          <p className="text-sm text-slate-500">
            Organize tickets into projects your team owns.
          </p>
        </div>
        <Button onClick={() => setFormOpen(true)}>
          <Plus className="h-4 w-4" />
          New project
        </Button>
      </div>

      {isAdmin && (
        <div className="flex gap-2">
          <Button
            variant={!showDeleted ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setShowDeleted(false)}
          >
            Active
          </Button>
          <Button
            variant={showDeleted ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setShowDeleted(true)}
          >
            Deleted
          </Button>
        </div>
      )}

      {listLoading && <Spinner />}
      {error && !showDeleted && <ErrorMessage error={error} />}

      {list && list.length === 0 && (
        <EmptyState
          icon={FolderKanban}
          title={showDeleted ? 'No deleted projects' : 'No projects yet'}
          description={
            showDeleted ? undefined : 'Create your first project to get started.'
          }
        />
      )}

      {list && list.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((project) => (
            <Card key={project.id} className="flex flex-col gap-3 p-5">
              <div className="flex items-start justify-between">
                <Link
                  to={showDeleted ? '#' : `/projects/${project.id}`}
                  className="font-semibold text-slate-900 hover:text-brand-600"
                >
                  {project.name}
                </Link>
              </div>
              <p className="line-clamp-2 text-sm text-slate-500">
                {project.description || 'No description provided.'}
              </p>
              <div className="mt-auto flex justify-end gap-2 pt-2">
                {showDeleted ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleRestore(project)}
                    isLoading={restoreProject.isPending}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Restore
                  </Button>
                ) : (
                  <>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setEditingProject(project);
                        setFormOpen(true);
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => setDeletingProject(project)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  </>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <ProjectFormModal
        isOpen={formOpen}
        onClose={closeForm}
        onSubmit={handleSubmit}
        isSubmitting={createProject.isPending || updateProject.isPending}
        error={formError}
        project={editingProject}
      />

      <ConfirmDialog
        isOpen={!!deletingProject}
        onClose={() => setDeletingProject(null)}
        onConfirm={handleDelete}
        title="Delete project"
        message={`Delete "${deletingProject?.name}"? It can be restored later by an admin.`}
        confirmLabel="Delete"
        danger
        isLoading={deleteProject.isPending}
      />
    </div>
  );
}
