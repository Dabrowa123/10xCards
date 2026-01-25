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
  const supabase = locals.supabase;

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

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
