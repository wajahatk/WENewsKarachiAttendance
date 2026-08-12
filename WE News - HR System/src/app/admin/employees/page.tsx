"use client";

import { useState } from "react";
import { Loader2, Pencil } from "lucide-react";
import { initials } from "@/lib/utils";
import { useEmployees } from "@/hooks/use-employees";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { InviteEmployeeDialog } from "@/components/admin/invite-employee-dialog";
import { EmployeeEditDialog } from "@/components/admin/employee-edit-dialog";
import type { Database } from "@/types/database.types";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

export default function EmployeesPage() {
  const { employees, loading, refresh } = useEmployees();
  const [editing, setEditing] = useState<Profile | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Employees</h1>
          <p className="text-sm text-muted-foreground">{employees.length} total</p>
        </div>
        <InviteEmployeeDialog onInvited={refresh} />
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <Loader2 className="mx-auto my-8 h-5 w-5 animate-spin text-muted-foreground" />
          ) : (
            <div className="divide-y">
              {employees.map((emp) => (
                <div key={emp.id} className="flex items-center gap-3 p-3">
                  <Avatar className="h-9 w-9">
                    <AvatarImage src={emp.photo_url ?? undefined} />
                    <AvatarFallback>{initials(emp.full_name || emp.email)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{emp.full_name || emp.email}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {emp.designation || "—"} {emp.department ? `· ${emp.department}` : ""}
                    </p>
                  </div>
                  <div className="hidden gap-1.5 sm:flex">
                    <Badge variant={emp.role === "admin" ? "default" : "secondary"} className="capitalize">
                      {emp.role}
                    </Badge>
                    <Badge variant={emp.device_approved ? "success" : "warning"}>
                      {emp.device_approved ? "Device bound" : "No device"}
                    </Badge>
                    {!emp.is_active && <Badge variant="destructive">Inactive</Badge>}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setEditing(emp);
                      setDialogOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <EmployeeEditDialog employee={editing} open={dialogOpen} onOpenChange={setDialogOpen} onSaved={refresh} />
    </div>
  );
}
