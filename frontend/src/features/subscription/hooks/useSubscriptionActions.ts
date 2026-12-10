"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  cancelSubscription,
  createCheckout,
  downgradeSubscription,
  undoCancellation,
  upgradeSubscription,
} from "../api/subscription.api";
import { subscriptionKeys } from "./useSubscription";

export function useSubscriptionActions() {
  const queryClient = useQueryClient();

  const checkoutMutation = useMutation({
    mutationFn: createCheckout,
  });

  const checkout = (planCode: "STARTER" | "PRO") => {
    // Open the checkout tab immediately during the user's click.
    const checkoutWindow = window.open("about:blank", "_blank");

    if (!checkoutWindow) {
      window.alert(
        "Please allow pop-ups for PromptShorts to open the checkout in a new tab.",
      );
      return;
    }

    // Prevent the checkout page from accessing the original window.
    checkoutWindow.opener = null;

    checkoutMutation.mutate(planCode, {
      onSuccess: (data) => {
        if (!checkoutWindow.closed) {
          checkoutWindow.location.href = data.checkoutUrl;
        }
      },
      onError: () => {
        checkoutWindow.close();
      },
    });
  };

  const upgradeMutation = useMutation({
    mutationFn: upgradeSubscription,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: subscriptionKeys.me(),
      });
    },
  });

  const downgradeMutation = useMutation({
    mutationFn: downgradeSubscription,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: subscriptionKeys.me(),
      });
    },
  });

  const undoCancellationMutation = useMutation({
    mutationFn: undoCancellation,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: subscriptionKeys.me(),
      });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: cancelSubscription,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: subscriptionKeys.me(),
      });
    },
  });

  return {
    checkout,
    isCheckingOut: checkoutMutation.isPending,
    checkoutPlanCode: checkoutMutation.variables ?? null,
    checkoutError: checkoutMutation.error,

    upgrade: upgradeMutation.mutate,
    isUpgrading: upgradeMutation.isPending,
    upgradeError: upgradeMutation.error,

    cancel: cancelMutation.mutate,
    isCanceling: cancelMutation.isPending,
    cancelError: cancelMutation.error,

    cancelData: cancelMutation.data,
    resetCancel: cancelMutation.reset,

    downgrade: downgradeMutation.mutate,
    isDowngrading: downgradeMutation.isPending,
    downgradeError: downgradeMutation.error,

    undoCancellation: undoCancellationMutation.mutate,
    isUndoingCancellation: undoCancellationMutation.isPending,
    undoCancellationError: undoCancellationMutation.error,
  };
}
