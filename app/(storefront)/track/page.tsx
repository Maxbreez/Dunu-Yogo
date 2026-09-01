import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderTrackerForm } from "@/components/track/order-tracker-form";

export const metadata: Metadata = {
  title: "Track Your Order | Dunu Yogo",
  description: "Check the status of your Dunu Yogo order.",
};

export default function TrackOrderPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-10 sm:px-6">
      <div className="mb-8 text-center">
        <h1 className="font-display text-3xl font-semibold tracking-tight">
          Track Your Order
        </h1>
        <p className="mt-2 text-muted-foreground">
          Enter your order number and the phone number you used at checkout.
        </p>
      </div>

      {/* useSearchParams (to prefill the order number from a confirmation
          page link) needs a Suspense boundary around it in the App Router. */}
      <Suspense>
        <OrderTrackerForm />
      </Suspense>
    </div>
  );
}
