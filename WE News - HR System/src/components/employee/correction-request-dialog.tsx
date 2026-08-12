"use client";

import { useState } from "react";
import { PenLine, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function CorrectionRequestDialog({ userId }: { userId: string }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [workDate, setWorkDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [inTime, setInTime] = useState("");
  const [outTime, setOutTime] = useState("");
  const [reason, setReason] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const supabase = createClient();

    const { error } = await supabase.from("manual_check_requests").insert({
      user_id: userId,
      work_date: workDate,
      requested_in: inTime ? new Date(`${workDate}T${inTime}`).toISOString() : null,
      requested_out: outTime ? new Date(`${workDate}T${outTime}`).toISOString() : null,
      reason,
    });

    setSubmitting(false);
    if (error) {
      toast({ title: "Couldn't submit request", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Correction request submitted", description: "An admin will review it shortly." });
    setOpen(false);
    setInTime("");
    setOutTime("");
    setReason("");
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="w-full">
          <PenLine className="h-4 w-4" />
          Request time correction
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Manual time correction</DialogTitle>
          <DialogDescription>
            Submit the correct check-in/out time with a reason. Your admin will review and approve it.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="work-date">Date</Label>
            <Input id="work-date" type="date" required value={workDate} onChange={(e) => setWorkDate(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="in-time">Check-in time</Label>
              <Input id="in-time" type="time" value={inTime} onChange={(e) => setInTime(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="out-time">Check-out time</Label>
              <Input id="out-time" type="time" value={outTime} onChange={(e) => setOutTime(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reason">Reason</Label>
            <Textarea
              id="reason"
              required
              placeholder="E.g. forgot to check out, GPS failed, offsite meeting…"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={submitting || (!inTime && !outTime)}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Submit request
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
