"use client";

import { Loader2, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useShifts } from "@/hooks/use-shifts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ShiftEditDialog } from "@/components/admin/shift-edit-dialog";

const WEEKDAY_LABELS = ["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function ShiftsPage() {
  const { shifts, loading, refresh } = useShifts();
  const { toast } = useToast();

  async function handleDelete(id: string) {
    const supabase = createClient();
    const { error } = await supabase.from("shifts").delete().eq("id", id);
    if (error) return toast({ title: "Delete failed", description: error.message, variant: "destructive" });
    toast({ title: "Shift removed" });
    void refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Shifts</h1>
          <p className="text-sm text-muted-foreground">Custom hours per employee or department, used for OT/under-hours calculations.</p>
        </div>
        <ShiftEditDialog onSaved={refresh} />
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <Loader2 className="mx-auto my-8 h-5 w-5 animate-spin text-muted-foreground" />
          ) : shifts.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">No shifts configured yet — the 8h default applies to everyone.</p>
          ) : (
            <div className="divide-y">
              {shifts.map((s) => (
                <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-medium">
                      {s.name}{" "}
                      <span className="font-normal text-muted-foreground">
                        · {s.assignee ? s.assignee.full_name || s.assignee.email : s.department}
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {s.start_time.slice(0, 5)} – {s.end_time.slice(0, 5)} · {s.required_hours}h required ·{" "}
                      {s.work_days.map((d) => WEEKDAY_LABELS[d]).join(", ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={s.is_active ? "success" : "secondary"}>{s.is_active ? "Active" : "Inactive"}</Badge>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(s.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
