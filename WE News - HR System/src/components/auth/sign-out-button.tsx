"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";

function useSignOut() {
  const router = useRouter();
  const supabase = createClient();

  return async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };
}

/** For use inside a DropdownMenuContent. */
export function SignOutButton() {
  const handleSignOut = useSignOut();
  return (
    <DropdownMenuItem onSelect={handleSignOut} className="text-destructive focus:text-destructive">
      <LogOut className="mr-2 h-4 w-4" />
      Sign out
    </DropdownMenuItem>
  );
}

/** Standalone variant for contexts without a surrounding DropdownMenu (e.g. mobile nav sheets). */
export function SignOutInlineButton() {
  const handleSignOut = useSignOut();
  return (
    <button
      onClick={handleSignOut}
      className="flex w-full items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium text-destructive hover:bg-destructive/10"
    >
      <LogOut className="h-4 w-4" />
      Sign out
    </button>
  );
}
