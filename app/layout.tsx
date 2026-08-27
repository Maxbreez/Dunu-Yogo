import type { Metadata } from "next";
import { ThemeProvider } from "next-themes";
import { CartProvider } from "@/lib/cart/cart-context";
import { ToastProvider } from "@/components/toast/toast-provider";
import "./globals.css";

const defaultUrl = process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(defaultUrl),
  title: "Dunu Yogo",
  description: "Small-batch, real-fruit yogurt made fresh and shipped to your door.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      {/* Skipping next/font/google here — it fetches from Google at build
          time, which breaks on a flaky/blocked network. Tailwind's own
          system-font stack covers this fine with zero network dependency. */}
      <body className="antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <CartProvider>
            <ToastProvider>{children}</ToastProvider>
          </CartProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
