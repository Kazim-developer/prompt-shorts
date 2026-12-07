"use client";

import { useEffect, useRef, useState } from "react";
import { initializePaddle } from "@paddle/paddle-js";

export default function CheckoutPage() {
  const initialized = useRef(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialized.current) return;

    initialized.current = true;

    async function initializeCheckout() {
      await Promise.resolve();

      const transactionId = new URLSearchParams(window.location.search).get(
        "_ptxn",
      );

      if (!transactionId) {
        setError("No checkout transaction was provided.");
        return;
      }

      const token = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN;

      if (!token) {
        setError("Paddle configuration is missing.");
        return;
      }

      try {
        console.log("[Checkout] Initializing Paddle...");

        const paddle = await initializePaddle({
          token,
          environment:
            process.env.NEXT_PUBLIC_PADDLE_ENVIRONMENT === "production"
              ? "production"
              : "sandbox",
        });

        console.log("[Checkout] Paddle initialized:", Boolean(paddle));

        if (!paddle) {
          throw new Error("Paddle initialization returned no instance.");
        }

        console.log("[Checkout] Opening transaction:", transactionId);

        paddle.Checkout.open({
          transactionId,
        });
      } catch (error) {
        console.error("Paddle checkout initialization failed:", error);
        setError("Unable to initialize checkout. Please try again.");
      }
    }

    console.log("[Checkout] Initialization started");

    const transactionId = new URLSearchParams(window.location.search).get(
      "_ptxn",
    );

    console.log("[Checkout] Transaction ID:", transactionId);

    const token = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN;

    console.log("[Checkout] Client token available:", Boolean(token));

    void initializeCheckout();
  }, []);

  return (
    <div className="flex min-h-[70vh] items-center justify-center p-6">
      <div className="text-center">
        {error ? (
          <p className="text-red-600">{error}</p>
        ) : (
          <p className="text-zinc-600">Initializing secure checkout...</p>
        )}
      </div>
    </div>
  );
}
