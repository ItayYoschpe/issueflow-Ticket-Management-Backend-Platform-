import { Link } from 'react-router-dom';
import { FolderKanban, ArrowRight, AtSign } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useProjects } from '@/hooks/useProjects';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { EmptyState } from '@/components/ui/EmptyState';

export function DashboardPage() {
  const { user } = useAuth();
  const { data: projects, isLoading, error } = useProjects();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Welcome back, {user?.fullName}
        </h1>
        <p className="text-sm text-slate-500">
          Here&apos;s an overview of your projects.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link to="/projects">
          <Card className="flex items-center justify-between p-5 transition-shadow hover:shadow-md">
            <div>
              <p className="text-sm font-medium text-slate-500">Projects</p>
              <p className="text-2xl font-semibold text-slate-900">
                {projects?.length ?? '—'}
              </p>
            </div>
            <FolderKanban className="h-8 w-8 text-brand-500" />
          </Card>
        </Link>
        <Link to="/mentions">
          <Card className="flex items-center justify-between p-5 transition-shadow hover:shadow-md">
            <div>
              <p className="text-sm font-medium text-slate-500">Mentions</p>
              <p className="text-sm text-slate-600">View comments mentioning you</p>
            </div>
            <AtSign className="h-8 w-8 text-brand-500" />
          </Card>
        </Link>
      </div>

      <Card className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Your projects</h2>
          <Link
            to="/projects"
            className="flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700"
          >
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {isLoading && <Spinner />}
        {error && <ErrorMessage error={error} />}
        {projects && projects.length === 0 && (
          <EmptyState
            icon={FolderKanban}
            title="No projects yet"
            description="Create a project to start tracking tickets."
          />
        )}
        {projects && projects.length > 0 && (
          <ul className="divide-y divide-slate-100">
            {projects.slice(0, 5).map((project) => (
              <li key={project.id}>
                <Link
                  to={`/projects/${project.id}`}
                  className="flex items-center justify-between py-3 text-sm hover:text-brand-600"
                >
                  <span className="font-medium text-slate-800">{project.name}</span>
                  <ArrowRight className="h-4 w-4 text-slate-400" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
