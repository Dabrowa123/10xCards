import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../db/database.types";
import type { FlashcardListResponseDTO } from "../../types";

export class FlashcardService {
  constructor(private supabase: SupabaseClient<Database>) {}

  async getFlashcards(params: {
    page: number;
    limit: number;
    sort: "created_at" | "updated_at" | "front" | "back";
    order: "asc" | "desc";
    source?: "ai-full" | "ai-edited" | "manual";
    generation_id?: number;
  }): Promise<FlashcardListResponseDTO> {
    const { page, limit, sort, order, source, generation_id } = params;
    const offset = (page - 1) * limit;

    let query = this.supabase
      .from("flashcards")
      .select("id, front, back, source, created_at, updated_at, generation_id", { count: "exact" });

    if (source) {
      query = query.eq("source", source);
    }
    if (generation_id !== undefined) {
      query = query.eq("generation_id", generation_id);
    }

    query = query.order(sort, { ascending: order === "asc" }).range(offset, offset + limit - 1);

    const { data, error, count } = await query;

    if (error) {
      throw error;
    }

    return {
      data: data || [],
      pagination: {
        page,
        limit,
        total: count || 0,
      },
    };
  }
}
