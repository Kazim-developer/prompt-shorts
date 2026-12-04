"use client";

import { useQuery } from "@tanstack/react-query";

import {
  getAdminSupportTicket,
  getAllSupportTickets,
  getMySupportTicket,
  getMySupportTickets,
} from "../api/support.api";

export const supportTicketKeys = {
  all: ["support-tickets"] as const,
  customer: () => [...supportTicketKeys.all, "customer"] as const,
  customerList: () => [...supportTicketKeys.customer(), "list"] as const,
  customerDetail: (ticketId: string) =>
    [...supportTicketKeys.customer(), "detail", ticketId] as const,
  admin: () => [...supportTicketKeys.all, "admin"] as const,
  adminList: () => [...supportTicketKeys.admin(), "list"] as const,
  adminDetail: (ticketId: string) =>
    [...supportTicketKeys.admin(), "detail", ticketId] as const,
};

export function useMySupportTickets() {
  return useQuery({
    queryKey: supportTicketKeys.customerList(),
    queryFn: getMySupportTickets,
    staleTime: 30 * 1000,
  });
}

export function useMySupportTicket(ticketId: string) {
  return useQuery({
    queryKey: supportTicketKeys.customerDetail(ticketId),
    queryFn: () => getMySupportTicket(ticketId),
    enabled: !!ticketId,
    staleTime: 30 * 1000,
  });
}

export function useAllSupportTickets() {
  return useQuery({
    queryKey: supportTicketKeys.adminList(),
    queryFn: getAllSupportTickets,
    staleTime: 30 * 1000,
  });
}

export function useAdminSupportTicket(ticketId: string) {
  return useQuery({
    queryKey: supportTicketKeys.adminDetail(ticketId),
    queryFn: () => getAdminSupportTicket(ticketId),
    enabled: !!ticketId,
    staleTime: 30 * 1000,
  });
}
