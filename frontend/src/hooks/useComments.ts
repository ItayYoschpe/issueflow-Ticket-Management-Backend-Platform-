import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { commentsApi } from '@/api/comments';

const commentsKey = (ticketId: number) => ['comments', ticketId] as const;

export function useComments(ticketId: number) {
  return useQuery({
    queryKey: commentsKey(ticketId),
    queryFn: () => commentsApi.list(ticketId),
  });
}

export function useCreateComment(ticketId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (content: string) => commentsApi.create(ticketId, content),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: commentsKey(ticketId) }),
  });
}

export function useUpdateComment(ticketId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ commentId, content }: { commentId: number; content: string }) =>
      commentsApi.update(ticketId, commentId, content),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: commentsKey(ticketId) }),
  });
}

export function useDeleteComment(ticketId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (commentId: number) => commentsApi.remove(ticketId, commentId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: commentsKey(ticketId) }),
  });
}
