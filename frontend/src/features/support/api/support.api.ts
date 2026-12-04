import { getData } from "@/lib/api/getData";
import { postData } from "@/lib/api/postData";
import { patchData } from "@/lib/api/patchData";

import type {
  CreateSupportTicketInput,
  CreateSupportTicketResponse,
  CreateSupportTicketReplyInput,
  SupportTicket,
  SupportTicketReply,
  UpdateSupportTicketStatusInput,
} from "../types/support.type";

export function createSupportTicket(data: CreateSupportTicketInput) {
  return postData<CreateSupportTicketInput, CreateSupportTicketResponse>(
    "support-tickets",
    data,
  );
}

export function getMySupportTickets() {
  return getData<SupportTicket[]>("support-tickets");
}

export function getMySupportTicket(ticketId: string) {
  return getData<SupportTicket>(`support-tickets/${ticketId}`);
}

export function getAllSupportTickets() {
  return getData<SupportTicket[]>("support-tickets/admin");
}

export function getAdminSupportTicket(ticketId: string) {
  return getData<SupportTicket>(`support-tickets/admin/${ticketId}`);
}

export function updateSupportTicketStatus(
  ticketId: string,
  data: UpdateSupportTicketStatusInput,
) {
  return patchData<
    UpdateSupportTicketStatusInput,
    {
      id: string;
      status: SupportTicket["status"];
      updatedAt: string;
    }
  >(`support-tickets/admin/${ticketId}/status`, data);
}

export function replyToSupportTicket(
  ticketId: string,
  data: CreateSupportTicketReplyInput,
) {
  return postData<CreateSupportTicketReplyInput, SupportTicketReply>(
    `support-tickets/admin/${ticketId}/replies`,
    data,
  );
}

export function replyToMySupportTicket(
  ticketId: string,
  data: CreateSupportTicketReplyInput,
) {
  return postData<CreateSupportTicketReplyInput, SupportTicketReply>(
    `support-tickets/${ticketId}/replies`,
    data,
  );
}
