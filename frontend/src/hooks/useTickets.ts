import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ticketsApi,
  type CreateTicketPayload,
  type TicketQuery,
  type UpdateTicketPayload,
} from '@/api/tickets';

const ticketsListKey = (query: TicketQuery) => ['tickets', query] as const;
const ticketKey = (id: number) => ['tickets', 'detail', id] as const;
const deletedTicketsKey = (projectId: number) =>
  ['tickets', 'deleted', projectId] as const;
const workloadKey = (projectId: number) => ['tickets', 'workload', projectId] as const;

export function useTickets(query: TicketQuery) {
  return useQuery({
    queryKey: ticketsListKey(query),
    queryFn: () => ticketsApi.list(query),
  });
}

export function useTicket(id: number | undefined) {
  return useQuery({
    queryKey: ticketKey(id as number),
    queryFn: () => ticketsApi.get(id as number),
    enabled: id != null,
  });
}

export function useDeletedTickets(projectId: number, enabled: boolean) {
  return useQuery({
    queryKey: deletedTicketsKey(projectId),
    queryFn: () => ticketsApi.listDeleted(projectId),
    enabled,
  });
}

export function useWorkload(projectId: number | undefined) {
  return useQuery({
    queryKey: workloadKey(projectId as number),
    queryFn: () => ticketsApi.workload(projectId as number),
    enabled: projectId != null,
  });
}

function useInvalidateTickets() {
  const queryClient = useQueryClient();
  return (projectId?: number) => {
    queryClient.invalidateQueries({ queryKey: ['tickets'] });
    if (projectId != null) {
      queryClient.invalidateQueries({ queryKey: workloadKey(projectId) });
    }
  };
}

export function useCreateTicket() {
  const invalidate = useInvalidateTickets();
  return useMutation({
    mutationFn: (payload: CreateTicketPayload) => ticketsApi.create(payload),
    onSuccess: (ticket) => invalidate(ticket.projectId),
  });
}

export function useUpdateTicket() {
  const invalidate = useInvalidateTickets();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateTicketPayload }) =>
      ticketsApi.update(id, payload),
    onSuccess: (ticket) => invalidate(ticket.projectId),
  });
}

export function useDeleteTicket() {
  const invalidate = useInvalidateTickets();
  return useMutation({
    mutationFn: ({ id }: { id: number; projectId: number }) => ticketsApi.remove(id),
    onSuccess: (_data, variables) => invalidate(variables.projectId),
  });
}

export function useRestoreTicket() {
  const invalidate = useInvalidateTickets();
  return useMutation({
    mutationFn: ({ id }: { id: number; projectId: number }) => ticketsApi.restore(id),
    onSuccess: (_data, variables) => invalidate(variables.projectId),
  });
}

export function useImportCsv() {
  const invalidate = useInvalidateTickets();
  return useMutation({
    mutationFn: ({ projectId, file }: { projectId: number; file: File }) =>
      ticketsApi.importCsv(projectId, file),
    onSuccess: (_data, variables) => invalidate(variables.projectId),
  });
}
