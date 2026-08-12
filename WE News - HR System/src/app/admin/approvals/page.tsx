"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Check, Loader2, Smartphone, Users, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { describeDevice } from "@/lib/device-fingerprint";
import { useDeviceBindQueue, useLeaveQueue, useManualCheckQueue } from "@/hooks/use-approval-queues";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function ApprovalsPage() {
  const deviceQueue = useDeviceBindQueue();
  const manualQueue = useManualCheckQueue();
  const leaveQueue = useLeaveQueue();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Approval center</h1>
        <p className="text-sm text-muted-foreground">Device bindings, time corrections and leave requests awaiting review.</p>
      </div>

      <Tabs defaultValue="devices">
        <TabsList>
          <TabsTrigger value="devices">Devices ({deviceQueue.items.length})</TabsTrigger>
          <TabsTrigger value="corrections">Corrections ({manualQueue.items.length})</TabsTrigger>
          <TabsTrigger value="leave">Leave ({leaveQueue.items.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="devices">
          <DeviceQueueList queue={deviceQueue} />
        </TabsContent>
        <TabsContent value="corrections">
          <CorrectionQueueList queue={manualQueue} />
        </TabsContent>
        <TabsContent value="leave">
          <LeaveQueueList queue={leaveQueue} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function EmptyState({ label }: { label: string }) {
  return <p className="py-8 text-center text-sm text-muted-foreground">{label}</p>;
}

function DeviceQueueList({ queue }: { queue: ReturnType<typeof useDeviceBindQueue> }) {
  const { toast } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);
  const supabase = createClient();

  async function review(id: string, approve: boolean) {
    setBusyId(id);
    const { error } = await supabase.rpc("rpc_review_device_bind", { p_request_id: id, p_approve: approve });
    setBusyId(null);
    if (error) return toast({ title: "Failed", description: error.message, variant: "destructive" });
    toast({ title: approve ? "Device approved" : "Device rejected" });
    void queue.refresh();
  }

  if (queue.loading) return <Loader2 className="mx-auto mt-8 h-5 w-5 animate-spin text-muted-foreground" />;
  if (queue.items.length === 0) return <EmptyState label="No pending device bind requests." />;

  return (
    <div className="space-y-3">
      {queue.items.map((req) => (
        <Card key={req.id}>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Smartphone className="h-5 w-5" />
              </div>
              <div>
                <p className="font-medium">{req.requester?.full_name || req.requester?.email}</p>
                <p className="text-xs text-muted-foreground">
                  {describeDevice(req.device_info as Record<string, unknown>)} · requested{" "}
                  {format(new Date(req.created_at), "PPp")}
                </p>
                {req.previous_device_id && (
                  <p className="text-xs text-muted-foreground">Replaces a previously bound device</p>
                )}
              </div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={busyId === req.id} onClick={() => review(req.id, false)}>
                <X className="h-4 w-4" /> Reject
              </Button>
              <Button size="sm" disabled={busyId === req.id} onClick={() => review(req.id, true)}>
                {busyId === req.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                Approve & bind
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function CorrectionQueueList({ queue }: { queue: ReturnType<typeof useManualCheckQueue> }) {
  const { toast } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);
  const supabase = createClient();

  async function review(id: string, approve: boolean) {
    setBusyId(id);
    const { error } = await supabase.rpc("rpc_review_manual_check", { p_request_id: id, p_approve: approve });
    setBusyId(null);
    if (error) return toast({ title: "Failed", description: error.message, variant: "destructive" });
    toast({ title: approve ? "Correction approved" : "Correction rejected" });
    void queue.refresh();
  }

  if (queue.loading) return <Loader2 className="mx-auto mt-8 h-5 w-5 animate-spin text-muted-foreground" />;
  if (queue.items.length === 0) return <EmptyState label="No pending time correction requests." />;

  return (
    <div className="space-y-3">
      {queue.items.map((req) => (
        <Card key={req.id}>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="font-medium">{req.requester?.full_name || req.requester?.email}</p>
              <p className="text-xs text-muted-foreground">
                {format(new Date(req.work_date), "PP")} · In:{" "}
                {req.requested_in ? format(new Date(req.requested_in), "p") : "—"} · Out:{" "}
                {req.requested_out ? format(new Date(req.requested_out), "p") : "—"}
              </p>
              <p className="mt-1 max-w-md text-xs text-muted-foreground">{req.reason}</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={busyId === req.id} onClick={() => review(req.id, false)}>
                <X className="h-4 w-4" /> Reject
              </Button>
              <Button size="sm" disabled={busyId === req.id} onClick={() => review(req.id, true)}>
                {busyId === req.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                Approve
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function LeaveQueueList({ queue }: { queue: ReturnType<typeof useLeaveQueue> }) {
  const { toast } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);
  const supabase = createClient();

  async function review(id: string, approve: boolean) {
    setBusyId(id);
    const { error } = await supabase.rpc("rpc_review_leave", { p_request_id: id, p_approve: approve });
    setBusyId(null);
    if (error) return toast({ title: "Failed", description: error.message, variant: "destructive" });
    toast({ title: approve ? "Leave approved" : "Leave rejected" });
    void queue.refresh();
  }

  if (queue.loading) return <Loader2 className="mx-auto mt-8 h-5 w-5 animate-spin text-muted-foreground" />;
  if (queue.items.length === 0) return <EmptyState label="No pending leave requests." />;

  return (
    <div className="space-y-3">
      {queue.items.map((req) => (
        <Card key={req.id}>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <p className="font-medium">{req.requester?.full_name || req.requester?.email}</p>
                <p className="text-xs text-muted-foreground">
                  <Badge variant="outline" className="mr-1 capitalize">
                    {req.leave_type}
                  </Badge>
                  {format(new Date(req.start_date), "MMM d")} – {format(new Date(req.end_date), "MMM d, yyyy")}
                </p>
                <p className="mt-1 max-w-md text-xs text-muted-foreground">{req.reason}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={busyId === req.id} onClick={() => review(req.id, false)}>
                <X className="h-4 w-4" /> Reject
              </Button>
              <Button size="sm" disabled={busyId === req.id} onClick={() => review(req.id, true)}>
                {busyId === req.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                Approve
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
