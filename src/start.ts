import { createStart, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";
// IMPORTANT — DO NOT re-add the generated `attachSupabaseAuth` here.
// It calls supabase.auth.getSession() on every server-fn call, which contends
// on the auth-js internal lock and freezes the app (it was re-added once by an
// automated edit on 2026-07-01 and brought the freezes back). `attachAuthBearer`
// does the same job — it attaches the Bearer token to every server-fn RPC —
// but reads the token from the centralized auth store without taking the lock.
import { attachAuthBearer } from "@/lib/auth-bearer-middleware";

const errorMiddleware = createMiddleware().server(async ({ next, request }) => {
  const url = new URL(request.url);
  if (url.pathname.startsWith("/lovable/")) {
    return next();
  }
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

export const startInstance = createStart(() => ({
  functionMiddleware: [attachAuthBearer],
  requestMiddleware: [errorMiddleware],
}));
