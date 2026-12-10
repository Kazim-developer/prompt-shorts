export type SubscriptionPlan = {
  id: string;
  code: "FREE" | "STARTER" | "PRO";
  name: string;
  monthlyPriceCents: number;
  currency: string;
  monthlyProcessingSeconds: number;
  maxUploadBytes: number;
};

export type AccountSubscription = {
  plan: SubscriptionPlan;
  subscription: {
    status: string;
    currentPeriodStart: string;
    currentPeriodEnd: string;
    cancelAtPeriodEnd: boolean;
    pendingPlan: {
      code: "STARTER" | "PRO";
      name: string;
    } | null;
    pendingPlanEffectiveAt: string | null;
  } | null;
  usage: {
    billingPeriodStart: string;
    billingPeriodEnd: string;
    consumedSeconds: number;
    remainingSeconds: number;
  };
};

export type CheckoutResponse = {
  transactionId: string;
  checkoutUrl: string;
};

export type CancelSubscriptionResponse = {
  message: string;
  cancelAtPeriodEnd: boolean;
  effectiveAt: string;
};
