"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CheckSquare,
  ClipboardList,
  LayoutDashboard,
  MapPin,
  Menu,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useState } from "react";
import { cn, initials } from "@/lib/utils";
import { useProfile } from "@/hooks/use-profile";
import { usePendingApprovalCount } from "@/hooks/use-pending-approval-count";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SignOutButton, SignOutInlineButton } from "@/components/auth/sign-out-button";

const LINKS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/approvals", label: "Approvals", icon: CheckSquare, badge: true },
  { href: "/admin/employees", label: "Employees", icon: Users },
  { href: "/admin/shifts", label: "Shifts", icon: ClipboardList },
  { href: "/admin/locations", label: "Locations", icon: MapPin },
  { href: "/admin/reports", label: "Reports", icon: ShieldCheck },
];

export function AdminNav() {
  const pathname = usePathname();
  const { profile } = useProfile();
  const pendingCount = usePendingApprovalCount();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r bg-background md:flex">
        <div className="flex items-center gap-2 border-b px-5 py-4 font-semibold">
          <MapPin className="h-5 w-5 text-primary" />
          WE News HR
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {LINKS.map(({ href, label, icon: Icon, badge }) => {
            const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
              >
                <span className="flex items-center gap-2">
                  <Icon className="h-4 w-4" />
                  {label}
                </span>
                {badge && pendingCount > 0 && (
                  <Badge variant="destructive" className="h-5 min-w-5 justify-center px-1">
                    {pendingCount}
                  </Badge>
                )}
              </Link>
            );
          })}
        </nav>
        <div className="border-t p-3">
          <DropdownMenu>
            <DropdownMenuTrigger className="flex w-full items-center gap-2 rounded-md p-2 text-left outline-none hover:bg-accent">
              <Avatar className="h-8 w-8">
                <AvatarImage src={profile?.photo_url ?? undefined} />
                <AvatarFallback>{initials(profile?.full_name || profile?.email || "?")}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{profile?.full_name || profile?.email}</p>
                <p className="truncate text-xs text-muted-foreground">Admin</p>
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" side="top" className="w-52">
              <DropdownMenuLabel className="truncate">{profile?.email}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <SignOutButton />
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b bg-background/95 px-4 py-3 backdrop-blur md:hidden">
        <div className="flex items-center gap-2 font-semibold">
          <MapPin className="h-5 w-5 text-primary" />
          WE News HR
        </div>
        <Button variant="ghost" size="icon" onClick={() => setMobileOpen((o) => !o)}>
          <Menu className="h-5 w-5" />
        </Button>
      </header>
      {mobileOpen && (
        <nav className="fixed inset-x-0 top-[57px] z-20 border-b bg-background p-3 shadow-lg md:hidden">
          {LINKS.map(({ href, label, icon: Icon, badge }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium hover:bg-accent"
            >
              <span className="flex items-center gap-2">
                <Icon className="h-4 w-4" />
                {label}
              </span>
              {badge && pendingCount > 0 && (
                <Badge variant="destructive" className="h-5 min-w-5 justify-center px-1">
                  {pendingCount}
                </Badge>
              )}
            </Link>
          ))}
          <div className="mt-2 border-t pt-2">
            <SignOutInlineButton />
          </div>
        </nav>
      )}
    </>
  );
}
