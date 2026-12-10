import { getData } from "@/lib/api/getData";
import { postData } from "@/lib/api/postData";

import type {
  AccountSubscription,
  CancelSubscriptionResponse,
  CheckoutResponse,
  SubscriptionPlan,
} from "../types/subscription.type";

export function getSubscriptionPlans() {
  return getData<SubscriptionPlan[]>("subscription/plans");
}

export function getMySubscription() {
  return getData<AccountSubscription>("subscription/me");
}

export function createCheckout(planCode: "STARTER" | "PRO") {
  return postData<{ planCode: "STARTER" | "PRO" }, CheckoutResponse>(
    "subscription/checkout",
    { planCode },
  );
}

export function upgradeSubscription() {
  return postData<Record<string, never>, unknown>("subscription/upgrade", {});
}

export function cancelSubscription() {
  return postData<Record<string, never>, CancelSubscriptionResponse>(
    "subscription/cancel",
    {},
  );
}

export function downgradeSubscription() {
  return postData<Record<string, never>, unknown>("subscription/downgrade", {});
}

export function undoCancellation() {
  return postData<Record<string, never>, unknown>(
    "subscription/undo-cancellation",
    {},
  );
}
