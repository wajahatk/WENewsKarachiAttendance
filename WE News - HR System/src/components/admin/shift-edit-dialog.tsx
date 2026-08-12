"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useEmployees } from "@/hooks/use-employees";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const WEEKDAYS = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
  { value: 7, label: "Sun" },
];

export function ShiftEditDialog({ onSaved }: { onSaved?: () => void }) {
  const { toast } = useToast();
  const { employees } = useEmployees();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("Morning Shift");
  const [userId, setUserId] = useState<string>("");
  const [department, setDepartment] = useState("");
  const [scope, setScope] = useState<"employee" | "department">("employee");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("17:00");
  const [requiredHours, setRequiredHours] = useState("8");
  const [graceMinutes, setGraceMinutes] = useState("10");
  const [workDays, setWorkDays] = useState<number[]>([1, 2, 3, 4, 5]);

  useEffect(() => {
    if (employees.length > 0 && !userId) setUserId(employees[0]!.id);
  }, [employees, userId]);

  function toggleDay(day: number) {
    setWorkDays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const supabase = createClient();
    const { error } = await supabase.from("shifts").insert({
      name,
      user_id: scope === "employee" ? userId : null,
      department: scope === "department" ? department : null,
      start_time: startTime,
      end_time: endTime,
      required_hours: Number(requiredHours),
      grace_minutes: Number(graceMinutes),
      work_days: workDays,
    });
    setSaving(false);
    if (error) return toast({ title: "Failed to save shift", description: error.message, variant: "destructive" });
    toast({ title: "Shift created" });
    setOpen(false);
    onSaved?.();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>New shift</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create shift</DialogTitle>
          <DialogDescription>Assign custom hours to an employee or an entire department.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Shift name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} required />
          </div>

          <div className="space-y-1.5">
            <Label>Applies to</Label>
            <div className="flex gap-2">
              <Button type="button" size="sm" variant={scope === "employee" ? "default" : "outline"} onClick={() => setScope("employee")}>
                Specific employee
              </Button>
              <Button type="button" size="sm" variant={scope === "department" ? "default" : "outline"} onClick={() => setScope("department")}>
                Whole department
              </Button>
            </div>
          </div>

          {scope === "employee" ? (
            <div className="space-y-1.5">
              <Label>Employee</Label>
              <Select value={userId} onValueChange={setUserId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {employees.map((emp) => (
                    <SelectItem key={emp.id} value={emp.id}>
                      {emp.full_name || emp.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label>Department name</Label>
              <Input value={department} onChange={(e) => setDepartment(e.target.value)} required placeholder="e.g. Editorial" />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Start time</Label>
              <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label>End time</Label>
              <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} required />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Required hours/day</Label>
              <Input type="number" min="1" max="24" step="0.5" value={requiredHours} onChange={(e) => setRequiredHours(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Grace period (min)</Label>
              <Input type="number" min="0" max="120" value={graceMinutes} onChange={(e) => setGraceMinutes(e.target.value)} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Work days</Label>
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAYS.map((d) => (
                <button
                  type="button"
                  key={d.value}
                  onClick={() => toggleDay(d.value)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    workDays.includes(d.value) ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent"
                  )}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save shift
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
