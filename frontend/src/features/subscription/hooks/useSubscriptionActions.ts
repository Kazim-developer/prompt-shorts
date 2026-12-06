"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  cancelSubscription,
  createCheckout,
  upgradeSubscription,
} from "../api/subscription.api";
import { subscriptionKeys } from "./useSubscription";

export function useSubscriptionActions() {
  const queryClient = useQueryClient();

  const checkoutMutation = useMutation({
    mutationFn: createCheckout,
    onSuccess: (data) => {
      window.location.assign(data.checkoutUrl);
    },
  });

  const upgradeMutation = useMutation({
    mutationFn: upgradeSubscription,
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
    checkout: checkoutMutation.mutate,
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
  };
}
