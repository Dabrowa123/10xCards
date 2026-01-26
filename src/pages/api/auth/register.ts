import type { APIRoute } from "astro";
import { z } from "zod";
import { createServerSupabaseClient } from "@/db/supabase.client";

const registerSchema = z.object({
  email: z.string().email("Nieprawidłowy adres email"),
  password: z.string().min(6, "Hasło musi mieć co najmniej 6 znaków"),
});

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const body = await request.json();
    const validatedData = registerSchema.parse(body);

    const supabase = createServerSupabaseClient(cookies);

    const { data, error } = await supabase.auth.signUp({
      email: validatedData.email,
      password: validatedData.password,
      options: {
        emailRedirectTo: `${new URL(request.url).origin}/generate`,
      },
    });

    if (error) {
      return new Response(
        JSON.stringify({
          error: error.message === "User already registered" ? "Użytkownik już istnieje" : error.message,
        }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    if (!data.user) {
      return new Response(JSON.stringify({ error: "Nie udało się utworzyć konta" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({
        message: "Konto utworzone pomyślnie",
        user: {
          id: data.user.id,
          email: data.user.email,
        },
      }),
      { status: 201, headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return new Response(JSON.stringify({ error: error.errors[0].message }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Wystąpił błąd podczas rejestracji" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};
