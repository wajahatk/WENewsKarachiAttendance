"use client";

import { Loader2, MapPin, Plus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useOfficeLocations } from "@/hooks/use-office-locations";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { LocationEditDialog } from "@/components/admin/location-edit-dialog";

export default function LocationsPage() {
  const { offices, loading, refresh } = useOfficeLocations();
  const { toast } = useToast();

  async function handleDelete(id: string) {
    const supabase = createClient();
    const { error } = await supabase.from("office_locations").delete().eq("id", id);
    if (error) return toast({ title: "Delete failed", description: error.message, variant: "destructive" });
    toast({ title: "Location removed" });
    void refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Office locations</h1>
          <p className="text-sm text-muted-foreground">Each office has its own GPS-fenced check-in radius.</p>
        </div>
        <LocationEditDialog
          onSaved={refresh}
          trigger={
            <Button>
              <Plus className="h-4 w-4" />
              Add location
            </Button>
          }
        />
      </div>

      {loading ? (
        <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {offices.map((office) => (
            <Card key={office.id}>
              <CardContent className="space-y-2 p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-primary" />
                    <p className="font-medium">{office.name}</p>
                  </div>
                  <Badge variant={office.is_active ? "success" : "secondary"}>{office.is_active ? "Active" : "Inactive"}</Badge>
                </div>
                {office.address && <p className="text-xs text-muted-foreground">{office.address}</p>}
                <p className="text-xs text-muted-foreground">
                  {office.latitude.toFixed(5)}, {office.longitude.toFixed(5)} · {office.radius_meters}m radius
                </p>
                <div className="flex gap-2 pt-1">
                  <LocationEditDialog
                    location={office}
                    onSaved={refresh}
                    trigger={
                      <Button variant="outline" size="sm">
                        Edit
                      </Button>
                    }
                  />
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(office.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
