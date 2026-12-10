"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

import {
  useMySubscription,
  useSubscriptionPlans,
} from "../hooks/useSubscription";
import { useSubscriptionActions } from "../hooks/useSubscriptionActions";
import CancelSubscriptionModal from "./CancelSubscriptionModal";
import type { SubscriptionPlan } from "../types/subscription.type";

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

export default function Pricing() {
  const router = useRouter();

  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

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

  const handleUpgrade = () => {
    setActionMessage(null);
    upgrade(undefined, {
      onSuccess: () => {
        setActionMessage("Your upgrade has been submitted successfully.");
      },
    });
  };

  const handleDowngrade = () => {
    setActionMessage(null);
    downgrade(undefined, {
      onSuccess: () => {
        setActionMessage("Your downgrade has been scheduled.");
      },
    });
  };

  const handleUndoCancellation = () => {
    setActionMessage(null);
    undoCancellation(undefined, {
      onSuccess: () => {
        setActionMessage("Your subscription cancellation has been reversed.");
      },
    });
  };

  return (
    <>
      <section className="center-section py-20">
        <div className="mb-12 text-center">
          <p className="mb-3 text-sm font-bold uppercase tracking-wider text-primary">
            Pricing
          </p>

          <h1 className="heading-color mb-4 text-4xl font-medium sm:text-5xl">
            Simple plans. Powerful clips.
          </h1>

          <p className="secondary-text-color mx-auto max-w-2xl text-lg">
            Choose the plan that fits your podcast workflow.
          </p>
        </div>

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
                className={`surface-background border-color relative flex flex-col rounded-2xl border p-7 ${
                  isCurrentPlan
                    ? "ring-2 ring-primary shadow-xl shadow-purple-100"
                    : plan.code === "PRO"
                      ? "ring-1 ring-primary/30"
                      : ""
                }`}
              >
                {isCurrentPlan && (
                  <div className="mb-5">
                    <span className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-1.5 text-xs font-bold tracking-wider text-white shadow-lg shadow-purple-200">
                      <span className="size-2 rounded-full bg-white" />
                      CURRENT PLAN
                    </span>
                  </div>
                )}

                <h2 className="heading-color text-2xl font-semibold">
                  {plan.name}
                </h2>

                <p className="heading-color mt-6 text-4xl font-bold">
                  {formatPrice(plan)}
                  {plan.monthlyPriceCents > 0 && (
                    <span className="secondary-text-color text-base font-normal">
                      /month
                    </span>
                  )}
                </p>

                <div className="secondary-text-color mt-6 space-y-3 text-sm">
                  <p>
                    {Math.floor(plan.monthlyProcessingSeconds / 60)} processing
                    minutes/month
                  </p>

                  <p>Maximum upload: {formatUploadSize(plan.maxUploadBytes)}</p>
                </div>

                <div className="mt-auto pt-8">
                  {isCurrentPlan ? (
                    <div className="space-y-4">
                      <div className="border-color rounded-xl border p-4">
                        <div className="mb-3 flex items-center justify-between">
                          <p className="heading-color text-sm font-semibold">
                            Monthly usage
                          </p>

                          <p className="secondary-text-color text-xs">
                            {usagePercentage.toFixed(0)}% used
                          </p>
                        </div>

                        <div className="mb-3 flex items-center justify-between text-sm">
                          <div>
                            <p className="heading-color font-semibold">
                              {(consumedSeconds / 60).toFixed(1)} min
                            </p>
                            <p className="secondary-text-color text-xs">Used</p>
                          </div>

                          <div className="text-right">
                            <p className="heading-color font-semibold">
                              {(remainingSeconds / 60).toFixed(1)} min
                            </p>
                            <p className="secondary-text-color text-xs">
                              Remaining
                            </p>
                          </div>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-gray-200">
                          <div
                            className="h-full rounded-full bg-primary transition-all duration-500"
                            style={{ width: `${usagePercentage}%` }}
                          />
                        </div>
                      </div>

                      {subscription?.pendingPlan &&
                        subscription.pendingPlanEffectiveAt && (
                          <div className="rounded-lg bg-amber-50 p-3 text-center">
                            <p className="text-sm font-semibold text-amber-800">
                              Plan change scheduled
                            </p>

                            <p className="mt-1 text-xs text-amber-700">
                              Your plan will change to{" "}
                              {subscription.pendingPlan.name} on{" "}
                              {formatDate(subscription.pendingPlanEffectiveAt)}.
                            </p>
                          </div>
                        )}

                      {canCancel && (
                        <button
                          type="button"
                          disabled={isCanceling}
                          onClick={handleOpenCancelModal}
                          className="w-full rounded-lg border border-red-200 px-4 py-3 text-sm font-medium text-red-600 transition hover:border-red-300 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Cancel subscription
                        </button>
                      )}

                      {canUndoCancellation && (
                        <button
                          type="button"
                          disabled={isUndoingCancellation}
                          onClick={handleUndoCancellation}
                          className="button-color button-hover-color w-full rounded-lg px-4 py-3 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {isUndoingCancellation
                            ? "Restoring subscription..."
                            : "Undo cancellation"}
                        </button>
                      )}

                      {subscription?.cancelAtPeriodEnd && (
                        <div className="rounded-lg bg-amber-50 p-3 text-center">
                          <p className="text-sm font-semibold text-amber-800">
                            Cancellation scheduled
                          </p>

                          <p className="mt-1 text-xs text-amber-700">
                            Your paid access ends on{" "}
                            {formatDate(subscription.currentPeriodEnd)}.
                          </p>
                        </div>
                      )}
                    </div>
                  ) : !isAuthenticated ? (
                    <button
                      type="button"
                      onClick={() => router.push("/signup")}
                      className="button-color button-hover-color w-full rounded-lg px-4 py-3 font-medium"
                    >
                      Get started
                    </button>
                  ) : isPaidPlan && currentPlanCode === "FREE" ? (
                    <button
                      type="button"
                      disabled={isCheckingOut}
                      onClick={() => checkout(plan.code as "STARTER" | "PRO")}
                      className="button-color button-hover-color w-full rounded-lg px-4 py-3 font-medium disabled:cursor-not-allowed disabled:opacity-60"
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
                        className="button-color button-hover-color w-full rounded-lg px-4 py-3 font-medium disabled:cursor-not-allowed disabled:opacity-60"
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
                        className="w-full rounded-lg border border-color px-4 py-3 font-medium transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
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

        <div className="mt-8 space-y-2 text-center">
          {actionError && <p className="text-sm text-red-600">{actionError}</p>}

          {actionMessage && !actionError && (
            <p className="text-sm text-green-600">{actionMessage}</p>
          )}
        </div>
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
