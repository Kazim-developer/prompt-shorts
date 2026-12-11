"use client";

import Link from "next/link";
import {
  AlertCircle,
  CalendarDays,
  ChevronRight,
  Inbox,
  LifeBuoy,
  LoaderCircle,
  MessageSquareText,
  Plus,
  RefreshCw,
  Tag,
} from "lucide-react";
import { useMySupportTickets } from "../hooks/useSupportTickets";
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

export default function MySupportTickets() {
  const { data: tickets, isLoading, isError, refetch } = useMySupportTickets();

  return (
    <section className="center-section">
      {/* Header */}
      <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#6a4dff] text-white shadow-lg shadow-[#6a4dff]/25">
            <LifeBuoy size={22} />
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight heading-color">
              My support tickets
            </h1>
            <p className="mt-1 text-sm secondary-text-color">
              Your requests and conversations with our team.
            </p>
          </div>
        </div>

        <Link
          href="/support/new"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#6a4dff] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#6a4dff]/20 transition hover:bg-[#5638e8] hover:shadow-[#6a4dff]/30"
        >
          <Plus size={16} />
          New ticket
        </Link>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-color surface-background p-10 text-sm secondary-text-color">
          <LoaderCircle size={18} className="animate-spin text-[#6a4dff]" />
          Loading your tickets...
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center rounded-2xl border border-red-500/20 bg-red-500/[0.04] p-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-red-500/10">
            <AlertCircle size={22} className="text-red-500" />
          </span>
          <p className="mt-4 text-sm font-medium text-red-600">
            Unable to load your support tickets.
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
      ) : tickets?.length ? (
        <div className="overflow-hidden rounded-2xl border border-color surface-background shadow-xl shadow-[#6a4dff]/[0.05]">
          {tickets.map((ticket) => (
            <Link
              key={ticket.id}
              href={`/support/${ticket.id}`}
              className="group flex items-center gap-4 border-b border-color p-5 transition last:border-b-0 hover:bg-[#6a4dff]/[0.03] sm:px-6"
            >
              <span className="hidden size-10 shrink-0 items-center justify-center rounded-xl bg-[#6a4dff]/10 text-[#6a4dff] transition group-hover:bg-[#6a4dff] group-hover:text-white sm:flex">
                <MessageSquareText size={18} />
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

                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs secondary-text-color">
                  <span className="inline-flex items-center gap-1.5 capitalize">
                    <Tag size={12} className="text-[#6a4dff]" />
                    {ticket.category.replaceAll("_", " ").toLowerCase()}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays size={12} className="text-[#6a4dff]" />
                    Submitted {new Date(ticket.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <ChevronRight
                size={18}
                className="shrink-0 secondary-text-color transition group-hover:translate-x-0.5 group-hover:text-[#6a4dff]"
              />
            </Link>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-color surface-background px-6 py-14 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-[#6a4dff]/10 text-[#6a4dff]">
            <Inbox size={26} />
          </span>
          <h2 className="mt-5 font-semibold heading-color">
            No support tickets yet
          </h2>
          <p className="mt-2 max-w-sm text-sm secondary-text-color">
            If you need help, create a ticket and our team will assist you.
          </p>
          <Link
            href="/support/new"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#6a4dff] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#6a4dff]/20 transition hover:bg-[#5638e8]"
          >
            <Plus size={16} />
            Create your first ticket
          </Link>
        </div>
      )}
    </section>
  );
}
