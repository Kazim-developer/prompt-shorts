"use client";

import { useState } from "react";
import { toast } from "react-toastify";

import { useSupportActions } from "../hooks/useSupportActions";
import type { SupportTicket } from "../types/support.type";

type Props = {
  ticket: SupportTicket;
  viewer: "customer" | "admin";
};

export default function SupportConversation({ ticket, viewer }: Props) {
  const [message, setMessage] = useState("");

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

  return (
    <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
      <div className="border-b border-gray-200 px-5 py-4">
        <h2 className="font-semibold text-gray-900">Conversation</h2>
        <p className="mt-1 text-xs text-gray-500">
          Messages about this support ticket
        </p>
      </div>

      <div className="flex flex-col gap-5 bg-gray-50/70 p-4 sm:p-6">
        {/* Original ticket message */}
        <div className="flex justify-start">
          <article className="max-w-[90%] rounded-2xl rounded-tl-sm border border-gray-200 bg-white px-4 py-3 shadow-sm sm:max-w-[80%]">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-gray-900">
                {isAdmin ? ticket.account?.name || "Customer" : "You"}
              </span>
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-600">
                Original message
              </span>
            </div>

            <p className="whitespace-pre-wrap break-words text-sm leading-6 text-gray-700">
              {ticket.message}
            </p>

            <time className="mt-2 block text-right text-[11px] text-gray-400">
              {new Date(ticket.createdAt).toLocaleString()}
            </time>
          </article>
        </div>

        {/* Replies */}
        {ticket.replies?.map((item) => {
          const fromAdmin = item.account.role === "ADMIN";

          return (
            <div
              key={item.id}
              className={`flex ${fromAdmin ? "justify-end" : "justify-start"}`}
            >
              <article
                className={`max-w-[90%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[80%] ${
                  fromAdmin
                    ? "rounded-tl-sm border border-[#e3dcff] bg-[#f2efff]"
                    : "rounded-tr-sm border border-gray-200 bg-white"
                }`}
              >
                <div className="mb-2">
                  <span className="text-sm font-semibold text-gray-900">
                    {fromAdmin
                      ? "PromptShorts Support"
                      : isAdmin
                        ? item.account.name || "Customer"
                        : "You"}
                  </span>

                  {fromAdmin && (
                    <span className="ml-2 rounded-full bg-[#e5deff] px-2 py-0.5 text-[10px] font-medium text-[#6a4dff]">
                      Support
                    </span>
                  )}
                </div>

                <p className="whitespace-pre-wrap break-words text-sm leading-6 text-gray-700">
                  {item.message}
                </p>

                <time className="mt-2 block text-right text-[11px] text-gray-400">
                  {new Date(item.createdAt).toLocaleString()}
                </time>
              </article>
            </div>
          );
        })}

        {!ticket.replies?.length && (
          <p className="py-2 text-center text-xs text-gray-400">
            No replies yet. This is the beginning of the conversation.
          </p>
        )}
      </div>

      <div className="border-t border-gray-200 bg-white p-4 sm:p-5">
        {canReply ? (
          <form onSubmit={handleSubmit}>
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              rows={3}
              maxLength={5000}
              placeholder="Write a message..."
              required
              className="w-full resize-y rounded-xl border border-gray-300 p-3 text-sm leading-6 outline-none transition placeholder:text-gray-400 focus:border-[#6a4dff] focus:ring-2 focus:ring-[#6a4dff]/10"
            />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <p className="max-w-md text-xs leading-5 text-gray-500">
                {isAdmin
                  ? "Your reply will appear in this conversation. The customer will not receive an email notification."
                  : "Our support team will respond here in this app conversation. Please return to this page to read their response and send any follow-up messages. Do not reply to emails for support."}
              </p>

              <button
                type="submit"
                disabled={!message.trim() || isSending}
                className="rounded-lg bg-[#6a4dff] px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSending ? "Sending..." : "Send reply"}
              </button>
            </div>
          </form>
        ) : (
          <div className="rounded-xl bg-gray-100 px-4 py-3 text-center">
            <p className="text-sm font-medium text-gray-700">
              This ticket is closed.
            </p>
            <p className="mt-1 text-xs text-gray-500">
              You can still read this conversation, but cannot send new replies.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
