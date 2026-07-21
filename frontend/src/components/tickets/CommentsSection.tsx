import { useState } from 'react';
import { MessageSquare, Pencil, Trash2 } from 'lucide-react';
import {
  useComments,
  useCreateComment,
  useDeleteComment,
  useUpdateComment,
} from '@/hooks/useComments';
import { useUsers } from '@/hooks/useUsers';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { getApiErrorMessage } from '@/lib/api-client';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { Spinner } from '@/components/ui/Spinner';

export function CommentsSection({ ticketId }: { ticketId: number }) {
  const { user } = useAuth();
  const { data: comments, isLoading } = useComments(ticketId);
  const { data: users } = useUsers();
  const createComment = useCreateComment(ticketId);
  const updateComment = useUpdateComment(ticketId);
  const deleteComment = useDeleteComment(ticketId);
  const { showToast } = useToast();

  const [content, setContent] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editContent, setEditContent] = useState('');

  const usernameOf = (authorId: number) =>
    users?.find((u) => u.id === authorId)?.fullName ?? `User #${authorId}`;

  const handleCreate = () => {
    if (!content.trim()) return;
    createComment
      .mutateAsync(content)
      .then(() => setContent(''))
      .catch((err) => showToast(getApiErrorMessage(err), 'error'));
  };

  const startEdit = (id: number, current: string) => {
    setEditingId(id);
    setEditContent(current);
  };

  const saveEdit = () => {
    if (editingId == null) return;
    updateComment
      .mutateAsync({ commentId: editingId, content: editContent })
      .then(() => setEditingId(null))
      .catch((err) => showToast(getApiErrorMessage(err), 'error'));
  };

  const handleDelete = (id: number) => {
    deleteComment
      .mutateAsync(id)
      .then(() => showToast('Comment deleted'))
      .catch((err) => showToast(getApiErrorMessage(err), 'error'));
  };

  return (
    <Card className="p-5">
      <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-slate-900">
        <MessageSquare className="h-4 w-4" /> Comments
      </h2>

      {isLoading ? (
        <Spinner />
      ) : (
        <div className="mb-4 flex flex-col gap-3">
          {comments?.length === 0 && (
            <p className="text-sm text-slate-500">No comments yet.</p>
          )}
          {comments?.map((comment) => {
            const canModify = user?.id === comment.authorId || user?.role === 'ADMIN';
            return (
              <div
                key={comment.id}
                className="rounded-md border border-slate-200 px-3 py-2"
              >
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-800">
                    {usernameOf(comment.authorId)}
                  </span>
                  {canModify && editingId !== comment.id && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => startEdit(comment.id, comment.content)}
                        className="text-slate-400 hover:text-brand-600"
                        aria-label="Edit comment"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(comment.id)}
                        className="text-slate-400 hover:text-red-600"
                        aria-label="Delete comment"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {editingId === comment.id ? (
                  <div className="flex flex-col gap-2">
                    <Textarea
                      rows={2}
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        onClick={saveEdit}
                        isLoading={updateComment.isPending}
                      >
                        Save
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="whitespace-pre-wrap text-sm text-slate-600">
                    {comment.content}
                  </p>
                )}

                {comment.mentionedUsers.length > 0 && (
                  <p className="mt-1 text-xs text-slate-400">
                    Mentioned: {comment.mentionedUsers.map((m) => `@${m.username}`).join(', ')}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <Textarea
          rows={2}
          placeholder="Write a comment... use @username to mention a teammate"
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
        <Button
          className="self-end"
          onClick={handleCreate}
          isLoading={createComment.isPending}
          disabled={!content.trim()}
        >
          Comment
        </Button>
      </div>
    </Card>
  );
}
