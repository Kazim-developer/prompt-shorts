"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  LoaderCircle,
  RefreshCw,
  Tag,
} from "lucide-react";

import { useAdminSupportTicket } from "../hooks/useSupportTickets";
import { useSupportActions } from "../hooks/useSupportActions";
import type { SupportTicketStatus } from "../types/support.type";
import SupportConversation from "./SupportConversation";
import { toast } from "react-toastify";

type Props = {
  ticketId: string;
};

const statusLabels: Record<SupportTicketStatus, string> = {
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

// Display-only: badge colors per status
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

export default function AdminSupportTicketDetail({ ticketId }: Props) {
  const {
    data: ticket,
    isLoading,
    isError,
    refetch,
  } = useAdminSupportTicket(ticketId);

  const { updateStatus, isUpdatingStatus } = useSupportActions();

  const [status, setStatus] = useState<SupportTicketStatus | null>(null);

  const selectedStatus = status ?? ticket?.status ?? "OPEN";

  if (isLoading) {
    return (
      <section className="center-section">
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-color surface-background p-10 text-sm secondary-text-color">
          <LoaderCircle size={18} className="animate-spin text-[#6a4dff]" />
          Loading support conversation...
        </div>
      </section>
    );
  }

  if (isError || !ticket) {
    return (
      <section className="center-section">
        <div className="flex flex-col items-center rounded-2xl border border-red-500/20 bg-red-500/[0.04] p-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-red-500/10">
            <AlertCircle size={22} className="text-red-500" />
          </span>
          <p className="mt-4 text-sm font-medium text-red-600">
            Unable to load this support ticket.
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

  return (
    <section className="center-section">
      <Link
        href="/admin/support"
        className="group mb-6 inline-flex items-center gap-1.5 text-sm font-medium secondary-text-color transition hover:text-[#6a4dff]"
      >
        <ArrowLeft
          size={15}
          className="transition group-hover:-translate-x-0.5"
        />
        Back to support dashboard
      </Link>

      <div className="mb-6 overflow-hidden rounded-2xl border border-color surface-background shadow-xl shadow-[#6a4dff]/[0.06]">
        <div className="h-[3px] bg-gradient-to-r from-transparent via-[#6a4dff] to-transparent" />

        <div className="flex flex-col gap-6 p-6 sm:p-7 lg:flex-row lg:items-start lg:justify-between">
          {/* Ticket info */}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[ticket.status]}`}
              >
                <span
                  className={`size-1.5 rounded-full ${statusDots[ticket.status]}`}
                />
                {statusLabels[ticket.status]}
              </span>
              <span className="truncate rounded-full border border-color px-2.5 py-1 font-mono text-[11px] secondary-text-color">
                #{ticket.id}
              </span>
            </div>

            <h1 className="mt-4 break-words text-2xl font-semibold tracking-tight heading-color">
              {ticket.subject}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm secondary-text-color">
              <span className="inline-flex items-center gap-1.5 capitalize">
                <Tag size={14} className="text-[#6a4dff]" />
                {ticket.category.replaceAll("_", " ").toLowerCase()}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays size={14} className="text-[#6a4dff]" />
                Submitted {new Date(ticket.createdAt).toLocaleString()}
              </span>
            </div>
          </div>

          {/* Status control */}
          <div className="w-full shrink-0 rounded-xl bg-[#6a4dff]/[0.04] p-4 lg:w-72">
            <label
              htmlFor="ticket-status"
              className="mb-2 block text-xs font-semibold uppercase tracking-wider secondary-text-color"
            >
              Ticket status
            </label>

            <div className="flex gap-2">
              <select
                id="ticket-status"
                value={selectedStatus}
                onChange={(event) =>
                  setStatus(event.target.value as SupportTicketStatus)
                }
                disabled={isUpdatingStatus}
                className="min-w-0 flex-1 cursor-pointer rounded-lg border border-color surface-background px-3 py-2 text-sm heading-color outline-none transition focus:border-[#6a4dff] focus:ring-4 focus:ring-[#6a4dff]/10 disabled:opacity-60"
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
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#6a4dff] px-4 py-2 text-sm font-semibold text-white shadow-md shadow-[#6a4dff]/20 transition hover:bg-[#5638e8] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
              >
                {isUpdatingStatus ? (
                  <>
                    <LoaderCircle size={14} className="animate-spin" />
                    Updating
                  </>
                ) : (
                  "Update"
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      <SupportConversation ticket={ticket} viewer="admin" />
    </section>
  );
}
