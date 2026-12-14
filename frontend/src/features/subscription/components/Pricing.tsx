"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CalendarClock,
  Check,
  CheckCircle2,
  Crown,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

import {
  useMySubscription,
  useSubscriptionPlans,
} from "../hooks/useSubscription";
import { useSubscriptionActions } from "../hooks/useSubscriptionActions";
import CancelSubscriptionModal from "./CancelSubscriptionModal";
import type { SubscriptionPlan } from "../types/subscription.type";

const PLAN_ICONS: Record<string, { icon: LucideIcon; className: string }> = {
  STARTER: { icon: Zap, className: "bg-sky-500 text-white" },
  PRO: { icon: Crown, className: "bg-amber-400 text-black" },
};

function getErrorMessage(error: unknown): string | null {
  if (typeof error === "object" && error !== null && "message" in error) {
    const message = (error as { message: unknown }).message;

    if (typeof message === "string") return message;

    if (
      Array.isArray(message) &&
      message.every((item) => typeof item === "string")
    ) {
      return message.join(" ");
    }
  }

  return null;
}

function formatPrice(plan: SubscriptionPlan) {
  if (plan.monthlyPriceCents === 0) return "Free";

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: plan.currency,
    maximumFractionDigits: 0,
  }).format(plan.monthlyPriceCents / 100);
}

function formatUploadSize(bytes: number) {
  if (bytes >= 1024 ** 3) {
    return `${bytes / 1024 ** 3} GB`;
  }

  return `${Math.round(bytes / 1024 ** 2)} MB`;
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "long",
  }).format(new Date(date));
}

const PRIMARY_BUTTON =
  "w-full rounded-lg bg-[#6a4dff] px-4 py-3 font-medium text-white shadow-lg shadow-[#6a4dff]/20 transition hover:bg-[#5638e8] hover:shadow-[#6a4dff]/30 disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none";

export default function Pricing() {
  const router = useRouter();

  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  // Display-only: lets the user dismiss the current error banner
  const [dismissedError, setDismissedError] = useState<string | null>(null);

  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();

  const {
    data: plans,
    isLoading: isPlansLoading,
    isError: isPlansError,
  } = useSubscriptionPlans();

  const {
    data: accountSubscription,
    isLoading: isSubscriptionLoading,
    isError: isSubscriptionError,
  } = useMySubscription(isAuthenticated);

  const {
    checkout,
    isCheckingOut,
    checkoutPlanCode,
    checkoutError,

    upgrade,
    isUpgrading,
    upgradeError,

    cancel,
    isCanceling,
    cancelError,
    cancelData,
    resetCancel,

    downgrade,
    isDowngrading,
    downgradeError,

    undoCancellation,
    isUndoingCancellation,
    undoCancellationError,
  } = useSubscriptionActions();

  const currentPlanCode = accountSubscription?.plan.code;
  const subscription = accountSubscription?.subscription;

  const handleCloseCancelModal = useCallback(() => {
    if (isCanceling) return;

    setIsCancelModalOpen(false);
    resetCancel();
  }, [isCanceling, resetCancel]);

  const handleOpenCancelModal = () => {
    resetCancel();
    setIsCancelModalOpen(true);
  };

  if (isAuthLoading || isPlansLoading) {
    return (
      <section className="center-section py-20 text-center">
        <p className="secondary-text-color">Loading pricing...</p>
      </section>
    );
  }

  if (isPlansError || !plans) {
    return (
      <section className="center-section py-20 text-center">
        <p className="text-red-600">
          Unable to load pricing plans. Please try again.
        </p>
      </section>
    );
  }

  if (isAuthenticated && isSubscriptionLoading) {
    return (
      <section className="center-section py-20 text-center">
        <p className="secondary-text-color">Loading your subscription...</p>
      </section>
    );
  }

  if (isAuthenticated && (isSubscriptionError || !accountSubscription)) {
    return (
      <section className="center-section py-20 text-center">
        <p className="text-red-600">
          Unable to load your subscription. Please refresh the page.
        </p>
      </section>
    );
  }

  const canCancel =
    isAuthenticated &&
    subscription?.status === "ACTIVE" &&
    !subscription.cancelAtPeriodEnd;

  const canUndoCancellation =
    isAuthenticated &&
    subscription?.status === "ACTIVE" &&
    subscription.cancelAtPeriodEnd;

  const actionError =
    getErrorMessage(checkoutError) ??
    getErrorMessage(upgradeError) ??
    getErrorMessage(downgradeError) ??
    getErrorMessage(undoCancellationError) ??
    getErrorMessage(cancelError);

  const visibleError =
    actionError && actionError !== dismissedError ? actionError : null;

  const handleUpgrade = () => {
    setActionMessage(null);
    setDismissedError(null);
    upgrade(undefined, {
      onSuccess: () => {
        setActionMessage("Your upgrade has been submitted successfully.");
      },
    });
  };

  const handleDowngrade = () => {
    setActionMessage(null);
    setDismissedError(null);
    downgrade(undefined, {
      onSuccess: () => {
        setActionMessage("Your downgrade has been scheduled.");
      },
    });
  };

  const handleUndoCancellation = () => {
    setActionMessage(null);
    setDismissedError(null);
    undoCancellation(undefined, {
      onSuccess: () => {
        setActionMessage("Your subscription cancellation has been reversed.");
      },
    });
  };

  return (
    <>
      <section className="center-section py-20">
        <div className="mb-10 text-center">
          <p className="mb-3 text-sm font-bold uppercase tracking-wider text-[#6a4dff]">
            Pricing
          </p>

          <h1 className="heading-color mb-4 text-4xl font-medium sm:text-5xl">
            Simple plans.{" "}
            <span className="bg-gradient-to-r from-[#6a4dff] via-[#8b6dff] to-[#b49cff] bg-clip-text text-transparent">
              Powerful clips.
            </span>
          </h1>

          <p className="secondary-text-color mx-auto max-w-2xl text-lg">
            Choose the plan that fits your podcast workflow.
          </p>
        </div>

        {/* Status banner — shown above the plans so it's seen immediately */}
        {(visibleError || actionMessage) && (
          <div
            className="mx-auto mb-8 max-w-2xl"
            role="status"
            aria-live="polite"
          >
            {visibleError ? (
              <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/[0.06] px-4 py-3">
                <AlertCircle
                  size={18}
                  className="mt-0.5 shrink-0 text-red-500"
                />
                <p className="flex-1 text-sm text-red-600">{visibleError}</p>
                <button
                  type="button"
                  onClick={() => setDismissedError(visibleError)}
                  aria-label="Dismiss"
                  className="shrink-0 text-red-400 transition hover:text-red-600"
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              <div className="flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] px-4 py-3">
                <CheckCircle2
                  size={18}
                  className="mt-0.5 shrink-0 text-emerald-500"
                />
                <p className="flex-1 text-sm text-emerald-700">
                  {actionMessage}
                </p>
                <button
                  type="button"
                  onClick={() => setActionMessage(null)}
                  aria-label="Dismiss"
                  className="shrink-0 text-emerald-500 transition hover:text-emerald-700"
                >
                  <X size={16} />
                </button>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {plans.map((plan) => {
            const isCurrentPlan = currentPlanCode === plan.code;

            const consumedSeconds =
              accountSubscription?.usage.consumedSeconds ?? 0;

            const remainingSeconds =
              accountSubscription?.usage.remainingSeconds ?? 0;

            const usagePercentage =
              plan.monthlyProcessingSeconds > 0
                ? Math.min(
                    (consumedSeconds / plan.monthlyProcessingSeconds) * 100,
                    100,
                  )
                : 0;

            const isPaidPlan = plan.code === "STARTER" || plan.code === "PRO";

            const isCheckoutLoading =
              isCheckingOut && checkoutPlanCode === plan.code;

            const isUpgradeTarget =
              isAuthenticated &&
              currentPlanCode === "STARTER" &&
              plan.code === "PRO";

            const isDowngradeTarget =
              isAuthenticated &&
              currentPlanCode === "PRO" &&
              plan.code === "STARTER";

            const downgradeScheduled =
              subscription?.pendingPlan?.code === "STARTER";

            return (
              <div
                key={plan.id}
                className={`surface-background border-color relative flex flex-col rounded-2xl border p-7 transition ${
                  isCurrentPlan
                    ? "ring-2 ring-[#6a4dff] shadow-xl shadow-[#6a4dff]/10"
                    : plan.code === "PRO"
                      ? "ring-1 ring-[#6a4dff]/30"
                      : ""
                }`}
              >
                {isCurrentPlan && (
                  <span className="absolute -top-3 left-7 inline-flex items-center gap-2 rounded-full bg-[#6a4dff] px-3.5 py-1 text-[11px] font-bold tracking-wider text-white shadow-lg shadow-[#6a4dff]/30">
                    <span className="size-1.5 rounded-full bg-white" />
                    CURRENT PLAN
                  </span>
                )}

                <div className="flex items-center justify-between gap-3">
                  <h2 className="heading-color text-2xl font-semibold">
                    {plan.name}
                  </h2>

                  {PLAN_ICONS[plan.code] &&
                    (() => {
                      const { icon: PlanIcon, className } =
                        PLAN_ICONS[plan.code];
                      return (
                        <span
                          className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${className}`}
                        >
                          <PlanIcon size={20} />
                        </span>
                      );
                    })()}
                </div>

                <p className="heading-color mt-6 text-4xl font-bold">
                  {formatPrice(plan)}
                  {plan.monthlyPriceCents > 0 && (
                    <span className="secondary-text-color text-base font-normal">
                      /month
                    </span>
                  )}
                </p>

                <ul className="secondary-text-color mt-6 space-y-3 text-sm">
                  <li className="flex items-center gap-2.5">
                    <span className="flex size-5 items-center justify-center rounded-full bg-[#6a4dff]/10 text-[#6a4dff]">
                      <Check size={12} strokeWidth={3} />
                    </span>
                    {Math.floor(plan.monthlyProcessingSeconds / 60)} processing
                    minutes/month
                  </li>

                  <li className="flex items-center gap-2.5">
                    <span className="flex size-5 items-center justify-center rounded-full bg-[#6a4dff]/10 text-[#6a4dff]">
                      <Check size={12} strokeWidth={3} />
                    </span>
                    Maximum upload: {formatUploadSize(plan.maxUploadBytes)}
                  </li>
                </ul>

                <div className="mt-auto pt-8">
                  {isCurrentPlan ? (
                    <div className="space-y-3">
                      {/* Compact usage */}
                      <div className="rounded-xl bg-[#6a4dff]/[0.05] px-4 py-3">
                        <div className="flex items-baseline justify-between text-xs">
                          <span className="heading-color font-semibold">
                            {(consumedSeconds / 60).toFixed(1)} min used
                          </span>
                          <span className="secondary-text-color">
                            {(remainingSeconds / 60).toFixed(1)} min left ·{" "}
                            {usagePercentage.toFixed(0)}%
                          </span>
                        </div>

                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#6a4dff]/15">
                          <div
                            className="h-full rounded-full bg-[#6a4dff] transition-all duration-500"
                            style={{ width: `${usagePercentage}%` }}
                          />
                        </div>
                      </div>

                      {subscription?.pendingPlan &&
                        subscription.pendingPlanEffectiveAt && (
                          <p className="flex items-start gap-2 rounded-lg bg-amber-500/[0.08] px-3 py-2 text-xs text-amber-700">
                            <CalendarClock
                              size={14}
                              className="mt-px shrink-0"
                            />
                            <span>
                              <span className="font-semibold">
                                Plan change scheduled:
                              </span>{" "}
                              switches to {subscription.pendingPlan.name} on{" "}
                              {formatDate(subscription.pendingPlanEffectiveAt)}.
                            </span>
                          </p>
                        )}

                      {subscription?.cancelAtPeriodEnd && (
                        <p className="flex items-start gap-2 rounded-lg bg-amber-500/[0.08] px-3 py-2 text-xs text-amber-700">
                          <CalendarClock size={14} className="mt-px shrink-0" />
                          <span>
                            <span className="font-semibold">
                              Cancellation scheduled:
                            </span>{" "}
                            paid access ends on{" "}
                            {formatDate(subscription.currentPeriodEnd)}.
                          </span>
                        </p>
                      )}

                      {canUndoCancellation && (
                        <button
                          type="button"
                          disabled={isUndoingCancellation}
                          onClick={handleUndoCancellation}
                          className={`${PRIMARY_BUTTON} text-sm`}
                        >
                          {isUndoingCancellation
                            ? "Restoring subscription..."
                            : "Undo cancellation"}
                        </button>
                      )}

                      {canCancel && (
                        <button
                          type="button"
                          disabled={isCanceling}
                          onClick={handleOpenCancelModal}
                          className="w-full rounded-lg px-4 py-2 text-sm font-medium text-red-500 transition hover:bg-red-500/[0.06] hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Cancel subscription
                        </button>
                      )}
                    </div>
                  ) : !isAuthenticated ? (
                    <button
                      type="button"
                      onClick={() => router.push("/auth/signup")}
                      className={PRIMARY_BUTTON}
                    >
                      Get started
                    </button>
                  ) : isPaidPlan && currentPlanCode === "FREE" ? (
                    <button
                      type="button"
                      disabled={isCheckingOut}
                      onClick={() => checkout(plan.code as "STARTER" | "PRO")}
                      className={PRIMARY_BUTTON}
                    >
                      {isCheckoutLoading
                        ? "Opening checkout..."
                        : `Choose ${plan.name}`}
                    </button>
                  ) : isUpgradeTarget ? (
                    <div className="space-y-3">
                      <button
                        type="button"
                        disabled={
                          isUpgrading ||
                          subscription?.cancelAtPeriodEnd === true
                        }
                        onClick={handleUpgrade}
                        className={PRIMARY_BUTTON}
                      >
                        {isUpgrading ? "Upgrading..." : "Upgrade to Pro"}
                      </button>

                      <p className="secondary-text-color text-center text-xs">
                        Upgrade now with prorated billing.
                      </p>
                    </div>
                  ) : isDowngradeTarget ? (
                    <div className="space-y-3">
                      <button
                        type="button"
                        disabled={
                          isDowngrading ||
                          downgradeScheduled ||
                          subscription?.cancelAtPeriodEnd === true
                        }
                        onClick={handleDowngrade}
                        className="heading-color w-full rounded-lg border border-[#6a4dff]/30 px-4 py-3 font-medium transition hover:border-[#6a4dff]/60 hover:bg-[#6a4dff]/[0.05] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isDowngrading
                          ? "Scheduling..."
                          : downgradeScheduled
                            ? "Downgrade scheduled"
                            : "Switch to Starter"}
                      </button>

                      <p className="secondary-text-color text-center text-xs">
                        {downgradeScheduled
                          ? "Your scheduled plan change is shown on your current plan."
                          : "Your Pro access continues until the current billing period ends."}
                      </p>
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        {isAuthenticated && currentPlanCode === "PRO" && (
          <p className="secondary-text-color mt-8 text-center text-sm">
            Your Pro subscription remains active according to its billing period
            and scheduled changes.
          </p>
        )}
      </section>

      <CancelSubscriptionModal
        planName={accountSubscription?.plan.name ?? ""}
        isOpen={isCancelModalOpen}
        isCanceling={isCanceling}
        message={cancelData?.message ?? null}
        effectiveAt={cancelData?.effectiveAt ?? null}
        error={getErrorMessage(cancelError)}
        onClose={handleCloseCancelModal}
        onConfirm={() => cancel()}
      />
    </>
  );
}
