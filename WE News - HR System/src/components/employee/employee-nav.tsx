"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Home, MapPin, User as UserIcon } from "lucide-react";
import { cn, initials } from "@/lib/utils";
import { useProfile } from "@/hooks/use-profile";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SignOutButton } from "@/components/auth/sign-out-button";

const TABS = [
  { href: "/employee", label: "Dashboard", icon: Home },
  { href: "/employee/history", label: "History", icon: CalendarDays },
  { href: "/employee/leave", label: "Leave", icon: MapPin },
];

export function EmployeeNav() {
  const pathname = usePathname();
  const { profile } = useProfile();

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b bg-background/95 px-4 py-3 backdrop-blur safe-top">
        <div className="flex items-center gap-2 font-semibold">
          <MapPin className="h-5 w-5 text-primary" />
          WE News HR
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger className="outline-none">
            <Avatar className="h-8 w-8">
              <AvatarImage src={profile?.photo_url ?? undefined} alt={profile?.full_name ?? ""} />
              <AvatarFallback>{initials(profile?.full_name || profile?.email || "?")}</AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel className="max-w-[220px] truncate">
              {profile?.full_name || profile?.email}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <SignOutButton />
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t bg-background/95 backdrop-blur safe-bottom">
        <div className="mx-auto flex max-w-3xl items-center justify-around py-1.5">
          {TABS.map(({ href, label, icon: Icon }) => {
            const active = href === "/employee" ? pathname === href : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex flex-col items-center gap-0.5 rounded-md px-4 py-1.5 text-xs font-medium transition-colors",
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="h-5 w-5" />
                {label}
              </Link>
            );
          })}
          <DropdownMenu>
            <DropdownMenuTrigger className="flex flex-col items-center gap-0.5 rounded-md px-4 py-1.5 text-xs font-medium text-muted-foreground outline-none hover:text-foreground">
              <UserIcon className="h-5 w-5" />
              Profile
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" side="top">
              <DropdownMenuLabel className="max-w-[220px] truncate">
                {profile?.designation || "Employee"}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <SignOutButton />
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </nav>
    </>
  );
}
