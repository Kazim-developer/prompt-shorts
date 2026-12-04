"use client";

import Link from "next/link";

import { useAllSupportTickets } from "../hooks/useSupportTickets";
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

export default function AdminSupportTickets() {
  const { data: tickets, isLoading, isError, refetch } = useAllSupportTickets();

  if (isLoading) {
    return (
      <p className="rounded-xl border border-gray-200 p-6 text-sm text-gray-500">
        Loading support tickets...
      </p>
    );
  }

  if (isError) {
    return (
      <div className="rounded-xl border border-red-200 p-6">
        <p className="text-sm text-red-600">Unable to load support tickets.</p>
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

  return (
    <section className="center-section">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">Support Dashboard</h1>
        <p className="mt-1 text-sm text-gray-600">
          Review and manage customer support requests.
        </p>
      </div>

      {tickets?.length ? (
        <div className="overflow-hidden rounded-xl border border-gray-200">
          {tickets.map((ticket) => (
            <Link
              key={ticket.id}
              href={`/admin/support/${ticket.id}`}
              className="flex flex-col gap-3 border-b border-gray-200 p-5 transition last:border-b-0 hover:bg-gray-50 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                <h2 className="truncate font-medium">{ticket.subject}</h2>

                <p className="mt-1 text-sm text-gray-600">
                  {ticket.account?.name || "Unknown customer"} ·{" "}
                  {ticket.account?.email || "No email"}
                </p>

                <p className="mt-1 text-xs text-gray-400">
                  {ticket.category.replaceAll("_", " ")} · Submitted{" "}
                  {new Date(ticket.createdAt).toLocaleString()}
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
          <h2 className="font-medium">No support tickets</h2>
          <p className="mt-2 text-sm text-gray-500">
            Customer support requests will appear here.
          </p>
        </div>
      )}
    </section>
  );
}
