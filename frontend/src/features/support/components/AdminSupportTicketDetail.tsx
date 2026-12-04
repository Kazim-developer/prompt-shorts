"use client";

import { useState } from "react";
import { toast } from "react-toastify";

import { useAdminSupportTicket } from "../hooks/useSupportTickets";
import { useSupportActions } from "../hooks/useSupportActions";
import type { SupportTicketStatus } from "../types/support.type";
import SupportConversation from "./SupportConversation";

type Props = {
  ticketId: string;
};

const statusLabels: Record<SupportTicketStatus, string> = {
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

export default function AdminSupportTicketDetail({ ticketId }: Props) {
  const {
    data: ticket,
    isLoading,
    isError,
    refetch,
  } = useAdminSupportTicket(ticketId);

  const { updateStatus, isUpdatingStatus, reply, isReplying } =
    useSupportActions();

  const [status, setStatus] = useState<SupportTicketStatus | null>(null);

  const selectedStatus = status ?? ticket?.status ?? "OPEN";

  const [message, setMessage] = useState("");

  if (isLoading) {
    return (
      <p className="rounded-xl border border-gray-200 p-6 text-sm text-gray-500">
        Loading support conversation...
      </p>
    );
  }

  if (isError || !ticket) {
    return (
      <div className="rounded-xl border border-red-200 p-6">
        <p className="text-sm text-red-600">
          Unable to load this support ticket.
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-3 text-sm font-medium text-[#6a4dff]"
        >
          Try again
        </button>
      </div>
    );
  }

  const handleStatusUpdate = () => {
    if (selectedStatus === ticket.status || isUpdatingStatus) return;

    updateStatus(
      { ticketId, data: { status: selectedStatus } },
      {
        onSuccess: () => toast.success("Ticket status updated."),
        onError: () => {
          setStatus(ticket.status);
          toast.error("Unable to update ticket status.");
        },
      },
    );
  };

  const handleReply = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedMessage = message.trim();

    if (!trimmedMessage || isReplying) return;

    reply(
      { ticketId, data: { message: trimmedMessage } },
      {
        onSuccess: () => {
          setMessage("");
          toast.success("Reply sent successfully.");
        },
        onError: () => toast.error("Unable to send your reply."),
      },
    );
  };

  return (
    <section className="center-section">
      <a
        href="/admin/support"
        className="mb-5 inline-block text-sm text-gray-500 transition hover:text-[#6a4dff]"
      >
        ← Back to support dashboard
      </a>

      <div className="mb-6 rounded-xl border border-gray-200 p-6">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="text-xs text-gray-500">Ticket #{ticket.id}</p>
            <h1 className="mt-2 text-2xl font-semibold">{ticket.subject}</h1>
            <p className="mt-2 text-sm text-gray-500">
              {ticket.category.replaceAll("_", " ")} · Submitted{" "}
              {new Date(ticket.createdAt).toLocaleString()}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedStatus}
              onChange={(event) =>
                setStatus(event.target.value as SupportTicketStatus)
              }
              disabled={isUpdatingStatus}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#6a4dff] focus:outline-none disabled:opacity-60"
            >
              {Object.entries(statusLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleStatusUpdate}
              disabled={status === ticket.status || isUpdatingStatus}
              className="rounded-lg bg-[#6a4dff] px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isUpdatingStatus ? "Updating..." : "Update status"}
            </button>
          </div>
        </div>
      </div>

      <SupportConversation ticket={ticket} viewer="admin" />
    </section>
  );
}
