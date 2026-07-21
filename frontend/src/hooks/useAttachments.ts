import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { attachmentsApi } from '@/api/attachments';

const attachmentsKey = (ticketId: number) => ['attachments', ticketId] as const;

export function useAttachments(ticketId: number) {
  return useQuery({
    queryKey: attachmentsKey(ticketId),
    queryFn: () => attachmentsApi.list(ticketId),
  });
}

export function useUploadAttachment(ticketId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => attachmentsApi.upload(ticketId, file),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: attachmentsKey(ticketId) }),
  });
}

export function useDeleteAttachment(ticketId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (attachmentId: number) =>
      attachmentsApi.remove(ticketId, attachmentId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: attachmentsKey(ticketId) }),
  });
}
