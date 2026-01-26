import type { APIRoute } from "astro";
import { z } from "zod";

export const prerender = false;

const createGenerationSchema = z.object({
  source_text: z
    .string()
    .min(1000, "Tekst musi mieć co najmniej 1000 znaków")
    .max(10000, "Tekst może mieć maksymalnie 10000 znaków"),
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
    const validatedData = createGenerationSchema.parse(body);

    const supabase = locals.supabase;

    const sourceTextHash = Buffer.from(validatedData.source_text).toString("base64").slice(0, 64);

    const { data: generation, error: generationError } = await supabase
      .from("generations")
      .insert({
        user_id: user.id,
        model: "mock-model",
        generated_count: 3,
        source_text_hash: sourceTextHash,
        source_text_length: validatedData.source_text.length,
        generation_duration: 1000,
      })
      .select()
      .single();

    if (generationError || !generation) {
      return new Response(JSON.stringify({ error: "Nie udało się utworzyć generacji" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    const mockFlashcards = [
      {
        front: "Pytanie 1",
        back: "Odpowiedź 1",
        source: "ai-full" as const,
      },
      {
        front: "Pytanie 2",
        back: "Odpowiedź 2",
        source: "ai-full" as const,
      },
      {
        front: "Pytanie 3",
        back: "Odpowiedź 3",
        source: "ai-full" as const,
      },
    ];

    return new Response(
      JSON.stringify({
        generation_id: generation.id,
        flashcards_proposals: mockFlashcards,
        generated_count: mockFlashcards.length,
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

    return new Response(JSON.stringify({ error: "Wystąpił błąd podczas generowania fiszek" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};

const getGenerationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const GET: APIRoute = async ({ request, locals }) => {
  const user = locals.user;

  if (!user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const url = new URL(request.url);
  const queryParams = Object.fromEntries(url.searchParams);

  const validationResult = getGenerationsQuerySchema.safeParse(queryParams);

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
    const supabase = locals.supabase;
    const { page, limit } = validationResult.data;
    const offset = (page - 1) * limit;

    const {
      data: generations,
      error,
      count,
    } = await supabase
      .from("generations")
      .select("*", { count: "exact" })
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      return new Response(JSON.stringify({ error: "Nie udało się pobrać generacji" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({
        data: generations,
        pagination: {
          page,
          limit,
          total: count || 0,
          totalPages: Math.ceil((count || 0) / limit),
        },
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "private, max-age=60",
        },
      }
    );
  } catch {
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};
