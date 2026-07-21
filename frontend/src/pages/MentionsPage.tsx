import { useState } from 'react';
import { AtSign } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMentions } from '@/hooks/useUsers';
import { useAuth } from '@/context/AuthContext';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';

const PAGE_SIZE = 10;

export function MentionsPage() {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const { data, isLoading, error } = useMentions(user?.id, page);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">My Mentions</h1>
        <p className="text-sm text-slate-500">
          Comments across the workspace where someone mentioned you.
        </p>
      </div>

      <Card className="overflow-hidden">
        {isLoading && <Spinner />}
        {error && <ErrorMessage error={error} />}

        {data && data.data.length === 0 && (
          <EmptyState
            icon={AtSign}
            title="No mentions yet"
            description="You'll see comments here when a teammate mentions you with @username."
          />
        )}

        {data && data.data.length > 0 && (
          <ul className="divide-y divide-slate-100">
            {data.data.map((comment) => (
              <li key={comment.id} className="px-5 py-4">
                <p className="whitespace-pre-wrap text-sm text-slate-700">
                  {comment.content}
                </p>
                <Link
                  to={`/tickets/${comment.ticketId}`}
                  className="mt-1 inline-block text-xs font-medium text-brand-600 hover:text-brand-700"
                >
                  View ticket #{comment.ticketId}
                </Link>
              </li>
            ))}
          </ul>
        )}

        {data && (
          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            total={data.total}
            onPageChange={setPage}
          />
        )}
      </Card>
    </div>
  );
}
