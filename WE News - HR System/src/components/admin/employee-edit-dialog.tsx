"use client";

import { useState } from "react";
import { Loader2, ShieldOff } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useOfficeLocations } from "@/hooks/use-office-locations";
import { describeDevice } from "@/lib/device-fingerprint";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Database, UserRole } from "@/types/database.types";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

export function EmployeeEditDialog({
  employee,
  open,
  onOpenChange,
  onSaved,
}: {
  employee: Profile | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: () => void;
}) {
  const { toast } = useToast();
  const { offices } = useOfficeLocations();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Partial<Profile>>({});

  if (employee && form.id !== employee.id) {
    setForm(employee);
  }

  async function handleSave() {
    if (!employee) return;
    setSaving(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: form.full_name,
        designation: form.designation,
        department: form.department,
        role: form.role,
        office_location_id: form.office_location_id,
        is_active: form.is_active,
      })
      .eq("id", employee.id);
    setSaving(false);
    if (error) return toast({ title: "Save failed", description: error.message, variant: "destructive" });
    toast({ title: "Employee updated" });
    onSaved?.();
    onOpenChange(false);
  }

  async function handleUnbindDevice() {
    if (!employee) return;
    setSaving(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update({ active_device_id: null, device_approved: false, device_info: null })
      .eq("id", employee.id);
    setSaving(false);
    if (error) return toast({ title: "Failed", description: error.message, variant: "destructive" });
    toast({ title: "Device unbound", description: "They'll need admin approval to sign in again." });
    onSaved?.();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit employee</DialogTitle>
          <DialogDescription>{employee?.email}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Full name</Label>
            <Input value={form.full_name ?? ""} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Designation</Label>
              <Input value={form.designation ?? ""} onChange={(e) => setForm({ ...form, designation: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Department</Label>
              <Input value={form.department ?? ""} onChange={(e) => setForm({ ...form, department: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Role</Label>
              <Select value={form.role ?? "employee"} onValueChange={(v) => setForm({ ...form, role: v as UserRole })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="employee">Employee</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Office location</Label>
              <Select
                value={form.office_location_id ?? "none"}
                onValueChange={(v) => setForm({ ...form, office_location_id: v === "none" ? null : v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Unassigned</SelectItem>
                  {offices.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <p className="text-sm font-medium">Active</p>
              <p className="text-xs text-muted-foreground">Inactive employees can&apos;t sign in or check in.</p>
            </div>
            <Switch checked={form.is_active ?? true} onCheckedChange={(v) => setForm({ ...form, is_active: v })} />
          </div>

          <div className="rounded-lg border p-3">
            <p className="text-sm font-medium">Bound device</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {employee?.active_device_id
                ? describeDevice(employee.device_info as Record<string, unknown>)
                : "No device bound yet"}
            </p>
            {employee?.active_device_id && (
              <Button variant="outline" size="sm" className="mt-2" disabled={saving} onClick={handleUnbindDevice}>
                <ShieldOff className="h-4 w-4" />
                Unbind device
              </Button>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
