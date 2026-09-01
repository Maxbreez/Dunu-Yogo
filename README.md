# Dunu Yogo

A small e-commerce storefront for a small-batch yogurt business — browsing,
cart, guest checkout with manual Mobile Money payment, and an admin
dashboard to manage products and orders.

## Tech stack

- [Next.js](https://nextjs.org) (App Router) + TypeScript
- [Tailwind CSS](https://tailwindcss.com) + [shadcn/ui](https://ui.shadcn.com) components
- [Supabase](https://supabase.com) — Postgres, Storage, and Auth (admin
  login only — customers check out as guests, no account needed)
- [Resend](https://resend.com) for the admin new-order email

## How checkout works

There's no payment gateway — this is built around manual Mobile Money:

1. Customer builds a cart and fills in their details at checkout.
2. They send the total via Mobile Money and upload a screenshot of the
   payment confirmation.
3. `place_order()` (a Postgres function — see
   [supabase/migrations](./supabase/migrations)) creates the order,
   computing price/stock/total server-side from the real product data. The
   customer's input is never trusted for any of that.
4. An admin reviews the receipt in `/admin/orders` and marks the payment
   verified or rejected. Placing an order emails the admin; the customer
   checks their own order's progress at `/track` with their order number
   and checkout phone number — no accounts, no customer emails.

Delivery fees aren't collected online — a rider is booked per order and
paid in cash on arrival, since the cost isn't known until then.

## Project structure

```
app/
  (storefront)/       # Home, products, cart, checkout, order tracking
  admin/               # Admin login + dashboard (products, orders)
  api/notify/           # New-order email to the admin
components/
  products/            # Product cards, variant picker, add-to-cart
  checkout/              # Checkout form, receipt upload, order summary
  track/                  # Order tracking form + status display
  admin/                   # Product/order management UI
  ui/                       # shadcn/ui primitives
lib/
  supabase/            # Browser/server/service-role Supabase clients
  cart/                  # Cart state (React context + localStorage)
  checkout/, admin/, notifications/, config/
proxy.ts               # Middleware — session refresh, route protection
supabase/migrations/    # Schema, RLS policies, place_order()
```

## Getting started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the environment variable template and fill in your own values:

   ```bash
   cp .env.local.example .env.local
   ```

3. Apply the database migrations in
   [supabase/migrations](./supabase/migrations) to your Supabase project
   (SQL Editor or the Supabase CLI), then add yourself to `admin_users` to
   get into `/admin`.

4. Run the dev server:

   ```bash
   npm run dev
   ```

   The site runs at [localhost:3000](http://localhost:3000).

## Environment variables

See [.env.local.example](./.env.local.example) for the full list and where
each value comes from. Nothing is hard-coded — everything reads from these,
and the service-role/Resend keys are server-only, never exposed to the
browser.

## Database

Schema, RLS policies, and `place_order()` live in
[supabase/migrations](./supabase/migrations). Tables: `products`,
`product_variants`, `orders`, `order_items`, `admin_users`.
