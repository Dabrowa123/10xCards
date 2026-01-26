import type { APIRoute } from "astro";
import { z } from "zod";
import { FlashcardService } from "../../lib/services/flashcard.service";

export const prerender = false;

const GetFlashcardsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  sort: z.enum(["created_at", "updated_at", "front", "back"]).default("created_at"),
  order: z.enum(["asc", "desc"]).default("desc"),
  source: z.enum(["ai-full", "ai-edited", "manual"]).optional(),
  generation_id: z.coerce.number().int().positive().optional(),
});

export const GET: APIRoute = async ({ request, locals }) => {
  const user = locals.user;

  if (!user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const supabase = locals.supabase;

  const url = new URL(request.url);
  const queryParams = Object.fromEntries(url.searchParams);

  const validationResult = GetFlashcardsQuerySchema.safeParse(queryParams);

  if (!validationResult.success) {
    return new Response(
      JSON.stringify({
        error: "Validation error",
        details: validationResult.error.errors,
      }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  try {
    const flashcardService = new FlashcardService(supabase);
    const result = await flashcardService.getFlashcards(validationResult.data);

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "private, max-age=60",
      },
    });
  } catch {
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};

const createFlashcardSchema = z.object({
  flashcards: z.array(
    z.object({
      front: z.string().min(1).max(200),
      back: z.string().min(1).max(500),
      source: z.enum(["ai-full", "ai-edited", "manual"]),
      generation_id: z.number().int().positive().nullable().optional(),
    })
  ),
});

export const POST: APIRoute = async ({ request, locals }) => {
  const user = locals.user;

  if (!user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const body = await request.json();
    const validatedData = createFlashcardSchema.parse(body);

    const supabase = locals.supabase;

    const flashcardsToInsert = validatedData.flashcards.map((fc) => ({
      front: fc.front,
      back: fc.back,
      source: fc.source,
      generation_id: fc.generation_id || null,
      user_id: user.id,
    }));

    const { data, error } = await supabase.from("flashcards").insert(flashcardsToInsert).select();

    if (error) {
      return new Response(JSON.stringify({ error: "Nie udało się utworzyć fiszek" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({
        message: "Fiszki utworzone pomyślnie",
        data,
      }),
      {
        status: 201,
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

    return new Response(JSON.stringify({ error: "Wystąpił błąd podczas tworzenia fiszek" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};
