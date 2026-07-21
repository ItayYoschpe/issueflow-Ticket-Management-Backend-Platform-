import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { dependenciesApi } from '@/api/dependencies';

const dependenciesKey = (ticketId: number) => ['dependencies', ticketId] as const;

export function useDependencies(ticketId: number) {
  return useQuery({
    queryKey: dependenciesKey(ticketId),
    queryFn: () => dependenciesApi.list(ticketId),
  });
}

export function useAddDependency(ticketId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (blockedBy: number) => dependenciesApi.add(ticketId, blockedBy),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: dependenciesKey(ticketId) }),
  });
}

export function useRemoveDependency(ticketId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (blockerId: number) => dependenciesApi.remove(ticketId, blockerId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: dependenciesKey(ticketId) }),
  });
}
