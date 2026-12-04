"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  createSupportTicket,
  replyToMySupportTicket,
  replyToSupportTicket,
  updateSupportTicketStatus,
} from "../api/support.api";
import type {
  CreateSupportTicketInput,
  CreateSupportTicketReplyInput,
  UpdateSupportTicketStatusInput,
} from "../types/support.type";
import { supportTicketKeys } from "./useSupportTickets";

export function useSupportActions() {
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: (data: CreateSupportTicketInput) => createSupportTicket(data),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: supportTicketKeys.customerList(),
      });
      await queryClient.invalidateQueries({
        queryKey: supportTicketKeys.adminList(),
      });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({
      ticketId,
      data,
    }: {
      ticketId: string;
      data: UpdateSupportTicketStatusInput;
    }) => updateSupportTicketStatus(ticketId, data),
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({
        queryKey: supportTicketKeys.adminList(),
      });
      await queryClient.invalidateQueries({
        queryKey: supportTicketKeys.adminDetail(variables.ticketId),
      });
      await queryClient.invalidateQueries({
        queryKey: supportTicketKeys.customerList(),
      });
      await queryClient.invalidateQueries({
        queryKey: supportTicketKeys.customerDetail(variables.ticketId),
      });
    },
  });

  const replyMutation = useMutation({
    mutationFn: ({
      ticketId,
      data,
    }: {
      ticketId: string;
      data: CreateSupportTicketReplyInput;
    }) => replyToSupportTicket(ticketId, data),
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({
        queryKey: supportTicketKeys.adminDetail(variables.ticketId),
      });
      await queryClient.invalidateQueries({
        queryKey: supportTicketKeys.customerDetail(variables.ticketId),
      });
    },
  });

  const customerReplyMutation = useMutation({
    mutationFn: ({
      ticketId,
      data,
    }: {
      ticketId: string;
      data: CreateSupportTicketReplyInput;
    }) => replyToMySupportTicket(ticketId, data),
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({
        queryKey: supportTicketKeys.customerDetail(variables.ticketId),
      });
      await queryClient.invalidateQueries({
        queryKey: supportTicketKeys.customerList(),
      });
    },
  });

  return {
    createTicket: createMutation.mutate,
    isCreating: createMutation.isPending,

    updateStatus: statusMutation.mutate,
    isUpdatingStatus: statusMutation.isPending,

    reply: replyMutation.mutate,
    isReplying: replyMutation.isPending,

    customerReply: customerReplyMutation.mutate,
    isCustomerReplying: customerReplyMutation.isPending,
  };
}
