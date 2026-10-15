import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/dashboard/referrals")({
  head: () => ({ meta: [{ title: "Referrals — Launchpad" }, { name: "robots", content: "noindex" }] }),
  component: () => <Outlet />,
});
