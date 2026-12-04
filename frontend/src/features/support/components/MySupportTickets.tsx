"use client";

import Link from "next/link";
import { useMySupportTickets } from "../hooks/useSupportTickets";
import type { SupportTicketStatus } from "../types/support.type";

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

export default function MySupportTickets() {
  const { data: tickets, isLoading, isError, refetch } = useMySupportTickets();

  return (
    <section className="center-section">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">My Support Tickets</h1>
          <p className="mt-1 text-sm text-gray-600">
            View your submitted requests and support conversations.
          </p>
        </div>

        <Link
          href="/support/new"
          className="rounded-lg bg-[#6a4dff] px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90"
        >
          Create Ticket
        </Link>
      </div>

      {isLoading ? (
        <div className="rounded-xl border border-gray-200 p-6 text-sm text-gray-500">
          Loading your tickets...
        </div>
      ) : isError ? (
        <div className="rounded-xl border border-red-200 p-6">
          <p className="text-sm text-red-600">
            Unable to load your support tickets.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-3 text-sm font-medium text-[#6a4dff]"
          >
            Try again
          </button>
        </div>
      ) : tickets?.length ? (
        <div className="overflow-hidden rounded-xl border border-gray-200">
          {tickets.map((ticket) => (
            <Link
              key={ticket.id}
              href={`/support/${ticket.id}`}
              className="flex flex-col gap-3 border-b border-gray-200 p-5 transition last:border-b-0 hover:bg-gray-50 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <h2 className="truncate font-medium">{ticket.subject}</h2>
                <p className="mt-1 text-sm text-gray-500">
                  {ticket.category.replaceAll("_", " ")}
                </p>
                <p className="mt-1 text-xs text-gray-400">
                  Submitted {new Date(ticket.createdAt).toLocaleDateString()}
                </p>
              </div>

              <span
                className={`w-fit shrink-0 rounded-full px-3 py-1 text-xs font-medium ${statusStyles[ticket.status]}`}
              >
                {statusLabels[ticket.status]}
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-gray-300 p-10 text-center">
          <h2 className="font-medium">No support tickets yet</h2>
          <p className="mt-2 text-sm text-gray-500">
            If you need help, create a support ticket and we will assist you.
          </p>
        </div>
      )}
    </section>
  );
}
