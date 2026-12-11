"use client";

import Link from "next/link";
import {
  AlertCircle,
  CalendarDays,
  ChevronRight,
  Inbox,
  LifeBuoy,
  LoaderCircle,
  RefreshCw,
  Tag,
} from "lucide-react";

import { useAllSupportTickets } from "../hooks/useSupportTickets";
import type { SupportTicketStatus } from "../types/support.type";

const statusStyles: Record<SupportTicketStatus, string> = {
  OPEN: "bg-[#6a4dff]/10 text-[#6a4dff]",
  IN_PROGRESS: "bg-amber-500/10 text-amber-600",
  RESOLVED: "bg-emerald-500/10 text-emerald-600",
  CLOSED: "bg-gray-500/10 text-gray-500",
};

const statusDots: Record<SupportTicketStatus, string> = {
  OPEN: "bg-[#6a4dff]",
  IN_PROGRESS: "bg-amber-500",
  RESOLVED: "bg-emerald-500",
  CLOSED: "bg-gray-400",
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
      <section className="center-section">
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-color surface-background p-10 text-sm secondary-text-color">
          <LoaderCircle size={18} className="animate-spin text-[#6a4dff]" />
          Loading support tickets...
        </div>
      </section>
    );
  }

  if (isError) {
    return (
      <section className="center-section">
        <div className="flex flex-col items-center rounded-2xl border border-red-500/20 bg-red-500/[0.04] p-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-red-500/10">
            <AlertCircle size={22} className="text-red-500" />
          </span>
          <p className="mt-4 text-sm font-medium text-red-600">
            Unable to load support tickets.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#6a4dff] hover:underline"
          >
            <RefreshCw size={14} />
            Try again
          </button>
        </div>
      </section>
    );
  }

  // Display-only: ticket counts per status
  const statusCounts = (Object.keys(statusLabels) as SupportTicketStatus[]).map(
    (key) => ({
      key,
      count: tickets?.filter((ticket) => ticket.status === key).length ?? 0,
    }),
  );

  return (
    <section className="center-section">
      {/* Header */}
      <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div className="flex items-center gap-4">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-[#6a4dff] text-white shadow-lg shadow-[#6a4dff]/25">
            <LifeBuoy size={22} />
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight heading-color">
              Support dashboard
            </h1>
            <p className="mt-1 text-sm secondary-text-color">
              Review and manage customer support requests.
            </p>
          </div>
        </div>

        {tickets?.length ? (
          <span className="w-fit rounded-full bg-[#6a4dff]/10 px-3 py-1 text-xs font-semibold text-[#6a4dff]">
            {tickets.length} {tickets.length === 1 ? "ticket" : "tickets"}
          </span>
        ) : null}
      </div>

      {/* Status summary */}
      {tickets?.length ? (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {statusCounts.map(({ key, count }) => (
            <div
              key={key}
              className="rounded-2xl border border-color surface-background p-4"
            >
              <div className="flex items-center gap-2 text-xs font-medium secondary-text-color">
                <span className={`size-2 rounded-full ${statusDots[key]}`} />
                {statusLabels[key]}
              </div>
              <p className="mt-2 text-2xl font-semibold tabular-nums heading-color">
                {count}
              </p>
            </div>
          ))}
        </div>
      ) : null}

      {tickets?.length ? (
        <div className="overflow-hidden rounded-2xl border border-color surface-background shadow-xl shadow-[#6a4dff]/[0.05]">
          {tickets.map((ticket) => {
            const customerName = ticket.account?.name || "Unknown customer";

            return (
              <Link
                key={ticket.id}
                href={`/admin/support/${ticket.id}`}
                className="group flex items-center gap-4 border-b border-color p-5 transition last:border-b-0 hover:bg-[#6a4dff]/[0.03] sm:px-6"
              >
                <span className="hidden size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#6a4dff] to-[#9b85ff] text-sm font-semibold text-white sm:flex">
                  {customerName.charAt(0).toUpperCase()}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <h2 className="truncate font-semibold heading-color transition group-hover:text-[#6a4dff]">
                      {ticket.subject}
                    </h2>

                    <span
                      className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[ticket.status]}`}
                    >
                      <span
                        className={`size-1.5 rounded-full ${statusDots[ticket.status]}`}
                      />
                      {statusLabels[ticket.status]}
                    </span>
                  </div>

                  <p className="mt-1 truncate text-sm secondary-text-color">
                    <span className="font-medium heading-color">
                      {customerName}
                    </span>{" "}
                    · {ticket.account?.email || "No email"}
                  </p>

                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs secondary-text-color">
                    <span className="inline-flex items-center gap-1.5 capitalize">
                      <Tag size={12} className="text-[#6a4dff]" />
                      {ticket.category.replaceAll("_", " ").toLowerCase()}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays size={12} className="text-[#6a4dff]" />
                      Submitted {new Date(ticket.createdAt).toLocaleString()}
                    </span>
                  </div>
                </div>

                <ChevronRight
                  size={18}
                  className="shrink-0 secondary-text-color transition group-hover:translate-x-0.5 group-hover:text-[#6a4dff]"
                />
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-color surface-background px-6 py-14 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-[#6a4dff]/10 text-[#6a4dff]">
            <Inbox size={26} />
          </span>
          <h2 className="mt-5 font-semibold heading-color">
            No support tickets
          </h2>
          <p className="mt-2 text-sm secondary-text-color">
            Customer support requests will appear here.
          </p>
        </div>
      )}
    </section>
  );
}
