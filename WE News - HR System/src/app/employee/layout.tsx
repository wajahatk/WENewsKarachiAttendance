import { DeviceGuard } from "@/components/auth/device-guard";
import { EmployeeNav } from "@/components/employee/employee-nav";

export default function EmployeeLayout({ children }: { children: React.ReactNode }) {
  return (
    <DeviceGuard>
      <div className="flex min-h-screen flex-col bg-secondary/20">
        <EmployeeNav />
        <main className="mx-auto w-full max-w-3xl flex-1 space-y-4 p-4 pb-24 safe-bottom">{children}</main>
      </div>
    </DeviceGuard>
  );
}
