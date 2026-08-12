"use client";

import { useState } from "react";
import { Loader2, LocateFixed } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getCurrentPosition } from "@/lib/geolocation";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Database } from "@/types/database.types";

type OfficeLocation = Database["public"]["Tables"]["office_locations"]["Row"];

export function LocationEditDialog({
  location,
  onSaved,
  trigger,
}: {
  location?: OfficeLocation;
  onSaved?: () => void;
  trigger: React.ReactNode;
}) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [name, setName] = useState(location?.name ?? "");
  const [address, setAddress] = useState(location?.address ?? "");
  const [latitude, setLatitude] = useState(String(location?.latitude ?? ""));
  const [longitude, setLongitude] = useState(String(location?.longitude ?? ""));
  const [radius, setRadius] = useState(String(location?.radius_meters ?? 300));

  async function useMyLocation() {
    setLocating(true);
    try {
      const coords = await getCurrentPosition();
      setLatitude(coords.latitude.toFixed(6));
      setLongitude(coords.longitude.toFixed(6));
    } catch (err) {
      toast({ title: "Couldn't get location", description: err instanceof Error ? err.message : "", variant: "destructive" });
    } finally {
      setLocating(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const supabase = createClient();
    const payload = {
      name,
      address,
      latitude: Number(latitude),
      longitude: Number(longitude),
      radius_meters: Number(radius),
    };
    const { error } = location
      ? await supabase.from("office_locations").update(payload).eq("id", location.id)
      : await supabase.from("office_locations").insert(payload);
    setSaving(false);
    if (error) return toast({ title: "Save failed", description: error.message, variant: "destructive" });
    toast({ title: location ? "Location updated" : "Location created" });
    setOpen(false);
    onSaved?.();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{location ? "Edit location" : "New office location"}</DialogTitle>
          <DialogDescription>The geofence radius controls how close employees must be to check in.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Head Office" />
          </div>
          <div className="space-y-1.5">
            <Label>Address</Label>
            <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Optional" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Latitude</Label>
              <Input value={latitude} onChange={(e) => setLatitude(e.target.value)} required type="number" step="any" />
            </div>
            <div className="space-y-1.5">
              <Label>Longitude</Label>
              <Input value={longitude} onChange={(e) => setLongitude(e.target.value)} required type="number" step="any" />
            </div>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={useMyLocation} disabled={locating}>
            {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />}
            Use my current location
          </Button>
          <div className="space-y-1.5">
            <Label>Geofence radius (meters)</Label>
            <Input value={radius} onChange={(e) => setRadius(e.target.value)} required type="number" min="20" max="5000" />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save location
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
