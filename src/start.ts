import { createStart, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";
// Intentionally NOT using the generated `attachSupabaseAuth` — it calls
// supabase.auth.getSession() on every server-fn call, which contends on
// the auth-js internal lock and causes navigation freezes. Use the
// project-specific bearer middleware backed by the centralized auth store.
import { attachAuthBearer } from "@/lib/auth-bearer-middleware";
import { attachSupabaseAuth } from "@/integrations/supabase/auth-attacher";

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
  functionMiddleware: [attachSupabaseAuth, attachAuthBearer],
  requestMiddleware: [errorMiddleware],
}));
