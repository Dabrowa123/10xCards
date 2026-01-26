import type { APIRoute } from "astro";
import { z } from "zod";

export const prerender = false;

const updateFlashcardSchema = z.object({
  front: z.string().min(1).max(200).optional(),
  back: z.string().min(1).max(500).optional(),
});

export const PATCH: APIRoute = async ({ params, request, locals }) => {
  const user = locals.user;

  if (!user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const flashcardId = params.id;

  if (!flashcardId) {
    return new Response(JSON.stringify({ error: "Brak ID fiszki" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const flashcardIdNum = parseInt(flashcardId, 10);

  if (isNaN(flashcardIdNum)) {
    return new Response(JSON.stringify({ error: "Nieprawidłowe ID fiszki" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const body = await request.json();
    const validatedData = updateFlashcardSchema.parse(body);

    const supabase = locals.supabase;

    const { data: existingFlashcard, error: fetchError } = await supabase
      .from("flashcards")
      .select("*")
      .eq("id", flashcardIdNum)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !existingFlashcard) {
      return new Response(JSON.stringify({ error: "Fiszka nie znaleziona" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    const updateData: { front?: string; back?: string; source?: string } = {};

    if (validatedData.front) updateData.front = validatedData.front;
    if (validatedData.back) updateData.back = validatedData.back;

    if (existingFlashcard.source === "ai-full" && (validatedData.front || validatedData.back)) {
      updateData.source = "ai-edited";
    }

    const { data, error } = await supabase
      .from("flashcards")
      .update(updateData)
      .eq("id", flashcardIdNum)
      .eq("user_id", user.id)
      .select()
      .single();

    if (error) {
      return new Response(JSON.stringify({ error: "Nie udało się zaktualizować fiszki" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({
        message: "Fiszka zaktualizowana pomyślnie",
        data,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return new Response(JSON.stringify({ error: error.errors[0].message }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Wystąpił błąd podczas aktualizacji fiszki" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};

export const DELETE: APIRoute = async ({ params, locals }) => {
  const user = locals.user;

  if (!user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const flashcardId = params.id;

  if (!flashcardId) {
    return new Response(JSON.stringify({ error: "Brak ID fiszki" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const flashcardIdNum = parseInt(flashcardId, 10);

  if (isNaN(flashcardIdNum)) {
    return new Response(JSON.stringify({ error: "Nieprawidłowe ID fiszki" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const supabase = locals.supabase;

    const { error } = await supabase.from("flashcards").delete().eq("id", flashcardIdNum).eq("user_id", user.id);

    if (error) {
      return new Response(JSON.stringify({ error: "Nie udało się usunąć fiszki" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({
        message: "Fiszka usunięta pomyślnie",
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch {
    return new Response(JSON.stringify({ error: "Wystąpił błąd podczas usuwania fiszki" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};
