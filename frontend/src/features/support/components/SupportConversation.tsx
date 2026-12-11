"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import {
  Headset,
  Info,
  LoaderCircle,
  Lock,
  MessagesSquare,
  SendHorizontal,
} from "lucide-react";

import { useSupportActions } from "../hooks/useSupportActions";
import type { SupportTicket } from "../types/support.type";

type Props = {
  ticket: SupportTicket;
  viewer: "customer" | "admin";
};

type ChatMessage = {
  id: string;
  name: string;
  body: string;
  createdAt: string;
  fromSupport: boolean;
  isOriginal?: boolean;
};

function formatTime(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(date));
}

export default function SupportConversation({ ticket, viewer }: Props) {
  const [message, setMessage] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const { reply, isReplying, customerReply, isCustomerReplying } =
    useSupportActions();

  const isAdmin = viewer === "admin";
  const isSending = isAdmin ? isReplying : isCustomerReplying;
  const canReply = isAdmin || ticket.status !== "CLOSED";

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedMessage = message.trim();

    if (!trimmedMessage || isSending || !canReply) return;

    const onSuccess = () => {
      setMessage("");
      toast.success("Reply sent successfully.");
    };

    const onError = () => {
      toast.error("Unable to send your reply. Please try again.");
    };

    if (isAdmin) {
      reply(
        { ticketId: ticket.id, data: { message: trimmedMessage } },
        { onSuccess, onError },
      );
    } else {
      customerReply(
        { ticketId: ticket.id, data: { message: trimmedMessage } },
        { onSuccess, onError },
      );
    }
  };

  // Display-only: one ordered list of messages (original + replies)
  const customerName = ticket.account?.name || "Customer";

  const messages: ChatMessage[] = [
    {
      id: "original",
      name: isAdmin ? customerName : "You",
      body: ticket.message,
      createdAt: ticket.createdAt,
      fromSupport: false,
      isOriginal: true,
    },
    ...(ticket.replies ?? []).map((item) => {
      const fromSupport = item.account.role === "ADMIN";
      return {
        id: item.id,
        name: fromSupport
          ? "PromptShorts Support"
          : isAdmin
            ? item.account.name || "Customer"
            : "You",
        body: item.message,
        createdAt: item.createdAt,
        fromSupport,
      };
    }),
  ];

  const replyCount = ticket.replies?.length ?? 0;

  // Keep the newest message in view
  useEffect(() => {
    const container = scrollRef.current;
    if (container) {
      container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
    }
  }, [replyCount]);

  return (
    <section className="flex flex-col overflow-hidden rounded-2xl border border-color surface-background shadow-xl shadow-[#6a4dff]/[0.05]">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-color px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-[#6a4dff]/10 text-[#6a4dff]">
            <MessagesSquare size={19} />
          </span>
          <div>
            <h2 className="font-semibold heading-color">
              {isAdmin ? customerName : "PromptShorts Support"}
            </h2>
            <p className="text-xs secondary-text-color">
              {isAdmin
                ? (ticket.account?.email ?? "Support conversation")
                : "Support conversation"}
            </p>
          </div>
        </div>

        <span className="rounded-full bg-[#6a4dff]/10 px-2.5 py-1 text-xs font-semibold text-[#6a4dff]">
          {messages.length} {messages.length === 1 ? "message" : "messages"}
        </span>
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        className="flex max-h-[60vh] min-h-[320px] flex-col gap-4 overflow-y-auto bg-[#6a4dff]/[0.025] px-4 py-6 sm:px-6"
      >
        {messages.map((item) => {
          // "Mine" = sent by the person viewing this page
          const isMine = isAdmin ? item.fromSupport : !item.fromSupport;
          const initial = item.fromSupport
            ? null
            : item.name.charAt(0).toUpperCase();

          return (
            <div
              key={item.id}
              className={`flex items-end gap-2.5 ${isMine ? "flex-row-reverse" : ""}`}
            >
              {/* Avatar */}
              <span
                className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  item.fromSupport
                    ? "bg-[#6a4dff] text-white shadow-md shadow-[#6a4dff]/25"
                    : "bg-gradient-to-br from-gray-200 to-gray-300 text-gray-700"
                }`}
              >
                {item.fromSupport ? <Headset size={15} /> : initial}
              </span>

              <div
                className={`flex max-w-[85%] flex-col sm:max-w-[70%] ${
                  isMine ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`mb-1 flex items-center gap-2 px-1 text-xs ${
                    isMine ? "flex-row-reverse" : ""
                  }`}
                >
                  <span className="font-semibold heading-color">
                    {isMine ? "You" : item.name}
                  </span>
                  {item.isOriginal && (
                    <span className="rounded-full border border-color px-2 py-0.5 text-[10px] font-medium secondary-text-color">
                      Original message
                    </span>
                  )}
                </div>

                <article
                  className={`rounded-2xl px-4 py-3 shadow-sm ${
                    isMine
                      ? "rounded-br-md bg-[#6a4dff] text-white shadow-[#6a4dff]/20"
                      : "rounded-bl-md border border-color surface-background"
                  }`}
                >
                  <p
                    className={`whitespace-pre-wrap break-words text-sm leading-6 ${
                      isMine ? "text-white" : "heading-color"
                    }`}
                  >
                    {item.body}
                  </p>
                </article>

                <time
                  dateTime={item.createdAt}
                  className="mt-1 px-1 text-[11px] secondary-text-color"
                >
                  {formatTime(item.createdAt)}
                </time>
              </div>
            </div>
          );
        })}

        {!replyCount && (
          <p className="mx-auto mt-2 rounded-full border border-color surface-background px-3 py-1 text-center text-xs secondary-text-color">
            {isAdmin
              ? "No replies yet. Start the conversation below."
              : "No replies yet. Our team will respond here."}
          </p>
        )}
      </div>

      {/* Composer */}
      <div className="border-t border-color surface-background p-3 sm:p-4">
        {canReply ? (
          <form ref={formRef} onSubmit={handleSubmit}>
            <div className="flex items-end gap-2 rounded-2xl border border-color surface-background p-2 transition focus-within:border-[#6a4dff] focus-within:ring-4 focus-within:ring-[#6a4dff]/10">
              <textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                onKeyDown={(event) => {
                  // Enter sends, Shift+Enter adds a new line
                  if (
                    event.key === "Enter" &&
                    !event.shiftKey &&
                    !event.nativeEvent.isComposing
                  ) {
                    event.preventDefault();
                    formRef.current?.requestSubmit();
                  }
                }}
                rows={2}
                maxLength={5000}
                placeholder={
                  isAdmin ? `Reply to ${customerName}...` : "Write a message..."
                }
                required
                className="max-h-48 min-h-[44px] flex-1 resize-y bg-transparent px-2 py-1.5 text-sm leading-6 heading-color outline-none placeholder:text-gray-400"
              />

              <button
                type="submit"
                disabled={!message.trim() || isSending}
                aria-label="Send reply"
                className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#6a4dff] text-white shadow-md shadow-[#6a4dff]/25 transition hover:bg-[#5638e8] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
              >
                {isSending ? (
                  <LoaderCircle size={18} className="animate-spin" />
                ) : (
                  <SendHorizontal size={18} />
                )}
              </button>
            </div>

            <div className="mt-2 flex flex-wrap items-start justify-between gap-2 px-1 text-[11px] leading-5 secondary-text-color">
              <p className="flex max-w-xl items-start gap-1.5">
                <Info size={12} className="mt-1 shrink-0" />
                {isAdmin
                  ? "Your reply will appear in this conversation. The customer will not receive an email notification."
                  : "Our team replies here, not by email. Check back on this page to read responses and send follow-ups."}
              </p>
              <span className="hidden sm:inline">
                <kbd className="font-sans font-semibold">Enter</kbd> to send ·{" "}
                <kbd className="font-sans font-semibold">Shift + Enter</kbd> for
                new line
              </span>
            </div>
          </form>
        ) : (
          <div className="flex items-center justify-center gap-3 rounded-xl bg-gray-500/[0.06] px-4 py-3 text-center">
            <Lock size={16} className="shrink-0 secondary-text-color" />
            <div className="text-left">
              <p className="text-sm font-medium heading-color">
                This ticket is closed.
              </p>
              <p className="text-xs secondary-text-color">
                You can still read this conversation, but cannot send new
                replies.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
