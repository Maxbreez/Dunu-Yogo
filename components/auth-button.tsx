import Link from "next/link";
import { Button } from "./ui/button";
import { createClient } from "@/lib/supabase/server";
import { LogoutButton } from "./logout-button";

export async function AuthButton() {
  const supabase = await createClient();

  // You can also use getUser() which will be slower.
  const { data } = await supabase.auth.getClaims();

  const user = data?.claims;

  // Being signed in doesn't make someone an admin — is_admin() (SECURITY
  // DEFINER, checks the admin_users allow-list) is the real check, same one
  // app/admin/(dashboard)/layout.tsx uses to gate the dashboard itself. This
  // is only for showing the link; it grants no access on its own.
  const isAdmin = user ? (await supabase.rpc("is_admin")).data === true : false;

  return user ? (
    <div className="flex items-center gap-4">
      Hey, {user.email}!
      {isAdmin && (
        <Button asChild size="sm" variant="outline">
          <Link href="/admin">Admin Dashboard</Link>
        </Button>
      )}
      <LogoutButton />
    </div>
  ) : (
    <div className="flex gap-2">
      <Button asChild size="sm" variant={"outline"}>
        <Link href="/auth/login">Sign in</Link>
      </Button>
      <Button asChild size="sm" variant={"default"}>
        <Link href="/auth/sign-up">Sign up</Link>
      </Button>
    </div>
  );
}
