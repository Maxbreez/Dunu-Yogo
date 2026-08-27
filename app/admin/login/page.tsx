import type { Metadata } from "next";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { ThemeSwitcher } from "@/components/theme-switcher";

export const metadata: Metadata = {
  title: "Admin Sign In | Dunu Yogo",
};

export default function AdminLoginPage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <div className="absolute right-4 top-4">
        <ThemeSwitcher />
      </div>
      <div className="w-full max-w-sm">
        <AdminLoginForm />
      </div>
    </div>
  );
}
