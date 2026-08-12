import { DeviceGuard } from "@/components/auth/device-guard";
import { AdminNav } from "@/components/admin/admin-nav";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <DeviceGuard>
      <div className="flex min-h-screen bg-secondary/20">
        <AdminNav />
        <main className="flex-1 overflow-x-hidden p-4 pb-20 md:p-6 md:pb-6">
          <div className="mx-auto max-w-6xl space-y-6">{children}</div>
        </main>
      </div>
    </DeviceGuard>
  );
}
