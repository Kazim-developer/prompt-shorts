"use client";

import { useEffect } from "react";

type CancelSubscriptionModalProps = {
  planName: string;
  isOpen: boolean;
  isCanceling: boolean;
  message: string | null;
  effectiveAt: string | null;
  error: string | null;
  onClose: () => void;
  onConfirm: () => void;
};

export default function CancelSubscriptionModal({
  planName,
  isOpen,
  isCanceling,
  message,
  effectiveAt,
  error,
  onClose,
  onConfirm,
}: CancelSubscriptionModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";
    document.body.style.paddingRight = `${scrollbarWidth}px`;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isCanceling) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = "";
      document.body.style.paddingRight = "";
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, isCanceling, onClose]);

  if (!isOpen) return null;

  const isSuccessful = Boolean(message);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      onClick={() => {
        if (!isCanceling) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-subscription-title"
        className="surface-background w-full max-w-md rounded-2xl border border-color p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-6">
          <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-red-50">
            {isSuccessful ? (
              <span className="text-xl text-green-600">✓</span>
            ) : (
              <span className="text-xl text-red-600">!</span>
            )}
          </div>

          <h2
            id="cancel-subscription-title"
            className="heading-color text-xl font-semibold"
          >
            {isSuccessful
              ? "Cancellation scheduled"
              : `Cancel your ${planName} plan?`}
          </h2>

          {isSuccessful ? (
            <>
              <p className="secondary-text-color mt-3 text-sm leading-relaxed">
                {message}
              </p>

              {effectiveAt && (
                <p className="heading-color mt-3 text-sm font-medium">
                  Your paid access continues until{" "}
                  {new Intl.DateTimeFormat("en-US", {
                    dateStyle: "long",
                  }).format(new Date(effectiveAt))}
                  .
                </p>
              )}
            </>
          ) : (
            <p className="secondary-text-color mt-3 text-sm leading-relaxed">
              Your subscription will remain active until the current billing
              period ends. After that, your account will move to the Free plan.
              Are you sure you want to continue?
            </p>
          )}
        </div>

        {error && (
          <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3">
          {isSuccessful ? (
            <button
              type="button"
              onClick={onClose}
              className="button-color button-hover-color rounded-lg px-5 py-2.5 font-medium"
            >
              Done
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={isCanceling}
                onClick={onClose}
                className="rounded-lg border border-color px-4 py-2.5 font-medium disabled:opacity-50"
              >
                Keep Plan
              </button>

              <button
                type="button"
                disabled={isCanceling}
                onClick={onConfirm}
                className="rounded-lg bg-red-600 px-4 py-2.5 font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isCanceling ? "Processing..." : "Confirm Cancellation"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
