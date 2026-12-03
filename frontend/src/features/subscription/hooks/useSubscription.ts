"use client";

import { useQuery } from "@tanstack/react-query";

import {
  getMySubscription,
  getSubscriptionPlans,
} from "../api/subscription.api";

export const subscriptionKeys = {
  all: ["subscription"] as const,
  plans: () => [...subscriptionKeys.all, "plans"] as const,
  me: () => [...subscriptionKeys.all, "me"] as const,
};

export function useSubscriptionPlans() {
  return useQuery({
    queryKey: subscriptionKeys.plans(),
    queryFn: getSubscriptionPlans,
    staleTime: 5 * 60 * 1000,
  });
}

export function useMySubscription(enabled = true) {
  return useQuery({
    queryKey: subscriptionKeys.me(),
    queryFn: getMySubscription,
    enabled,
    retry: false,
    staleTime: 60 * 1000,
  });
}
