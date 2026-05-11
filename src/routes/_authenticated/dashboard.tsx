import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AppSidebar, MobileTopBar } from "@/components/AppSidebar";
import { AdminViewBanner } from "@/components/AdminViewBanner";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: () => (
    <div className="flex flex-col min-h-screen md:h-screen bg-background text-foreground">
      <AdminViewBanner />
      <div className="flex flex-1 min-h-0">
        <AppSidebar />
        <main className="flex-1 md:overflow-auto min-w-0">
          <MobileTopBar />
          <Outlet />
        </main>
      </div>
    </div>
  ),
});