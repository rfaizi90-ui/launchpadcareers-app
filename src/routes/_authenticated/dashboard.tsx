import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AppSidebar, MobileTopBar } from "@/components/AppSidebar";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: () => (
    <div className="flex md:h-screen min-h-screen bg-background text-foreground">
      <AppSidebar />
      <main className="flex-1 md:overflow-auto min-w-0">
        <MobileTopBar />
        <Outlet />
      </main>
    </div>
  ),
});