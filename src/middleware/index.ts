import { defineMiddleware } from "astro:middleware";
import { createServerSupabaseClient } from "@/db/supabase.client";

const PROTECTED_ROUTES = ["/generate", "/flashcards", "/session", "/profile"];
const AUTH_ROUTES = ["/login", "/register"];

export const onRequest = defineMiddleware(async (context, next) => {
  const supabase = createServerSupabaseClient(context.cookies);
  context.locals.supabase = supabase;

  const {
    data: { session },
  } = await supabase.auth.getSession();

  context.locals.session = session;
  context.locals.user = session?.user ?? null;

  const pathname = context.url.pathname;

  if (PROTECTED_ROUTES.some((route) => pathname.startsWith(route))) {
    if (!session) {
      return context.redirect("/login");
    }
  }

  if (AUTH_ROUTES.some((route) => pathname.startsWith(route))) {
    if (session) {
      return context.redirect("/generate");
    }
  }

  return next();
});
