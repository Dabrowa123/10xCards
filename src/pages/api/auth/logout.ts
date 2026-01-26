import type { APIRoute } from "astro";
import { createServerSupabaseClient } from "@/db/supabase.client";

export const POST: APIRoute = async ({ cookies }) => {
  try {
    const supabase = createServerSupabaseClient(cookies);

    const { error } = await supabase.auth.signOut();

    if (error) {
      return new Response(JSON.stringify({ error: "Nie udało się wylogować" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ message: "Wylogowano pomyślnie" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    return new Response(JSON.stringify({ error: "Wystąpił błąd podczas wylogowania" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};
