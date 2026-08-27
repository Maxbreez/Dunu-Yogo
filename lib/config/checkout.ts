/**
 * Mobile Money details shown at checkout, pulled from env vars so they're
 * easy to update without touching code — see .env.local.example. Falls
 * back to placeholders if unset so the site still runs before they're
 * configured.
 */
export const paymentConfig = {
  network: process.env.NEXT_PUBLIC_MOMO_NETWORK || "MTN Mobile Money",
  number: process.env.NEXT_PUBLIC_MOMO_NUMBER || "024 XXX XXXX",
  accountName: process.env.NEXT_PUBLIC_MOMO_ACCOUNT_NAME || "YOUR BUSINESS NAME",
};

/**
 * No fixed delivery fee — a rider gets booked per order, so the cost isn't
 * known until then and isn't part of the Mobile Money total. Customer pays
 * it in cash on delivery instead. Shared copy for wherever checkout needs
 * to explain that.
 */
export const DELIVERY_NOTE =
  "Delivery fee is arranged separately, based on your location, and is paid in cash directly to the delivery rider when your order arrives.";
