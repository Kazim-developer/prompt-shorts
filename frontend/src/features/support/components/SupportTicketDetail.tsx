"use client";

import Link from "next/link";

import { useMySupportTicket } from "../hooks/useSupportTickets";
import type { SupportTicketStatus } from "../types/support.type";
import SupportConversation from "./SupportConversation";

const statusStyles: Record<SupportTicketStatus, string> = {
  OPEN: "bg-blue-100 text-blue-700",
  IN_PROGRESS: "bg-amber-100 text-amber-700",
  RESOLVED: "bg-green-100 text-green-700",
  CLOSED: "bg-gray-100 text-gray-700",
};

const statusLabels: Record<SupportTicketStatus, string> = {
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

type Props = {
  ticketId: string;
};

export default function SupportTicketDetail({ ticketId }: Props) {
  const {
    data: ticket,
    isLoading,
    isError,
    refetch,
  } = useMySupportTicket(ticketId);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl rounded-xl border border-gray-200 p-6 text-sm text-gray-500">
        Loading support conversation...
      </div>
    );
  }

  if (isError || !ticket) {
    return (
      <div className="mx-auto max-w-4xl rounded-xl border border-red-200 p-6">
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
        <div className="mt-4">
          <Link
            href="/support"
            className="text-sm text-gray-600 hover:text-[#6a4dff]"
          >
            Back to support tickets
          </Link>
        </div>
      </div>
    );
  }

  return (
    <section className="center-section">
      <Link
        href="/support"
        className="mb-5 inline-block text-sm text-gray-500 transition hover:text-[#6a4dff]"
      >
        ← Back to my tickets
      </Link>

      <div className="mb-6 rounded-xl border border-gray-200 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs text-gray-500">Ticket #{ticket.id}</p>
            <h1 className="mt-2 text-2xl font-semibold">{ticket.subject}</h1>
            <p className="mt-2 text-sm text-gray-500">
              {ticket.category.replaceAll("_", " ")} · Submitted{" "}
              {new Date(ticket.createdAt).toLocaleString()}
            </p>
          </div>

          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyles[ticket.status]}`}
          >
            {statusLabels[ticket.status]}
          </span>
        </div>

        <div className="mt-6 whitespace-pre-wrap border-t border-gray-100 pt-5 text-sm leading-7 text-gray-700">
          {ticket.message}
        </div>
      </div>

      <SupportConversation ticket={ticket} viewer="customer" />
    </section>
  );
}
