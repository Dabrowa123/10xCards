import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../db/database.types";
import { z } from "zod";
import { OpenRouterService } from "./openrouter.service";
import type { CreateGenerationResponseDTO, FlashcardProposalDTO } from "../../types";

const FlashcardProposalSchema = z.object({
  front: z.string().min(1).max(500),
  back: z.string().min(1).max(2000),
});

const FlashcardsGenerationSchema = z.object({
  flashcards: z.array(FlashcardProposalSchema).min(1).max(20),
});

export class GenerationService {
  private openRouter: OpenRouterService;

  constructor(
    private supabase: SupabaseClient<Database>,
    openRouterApiKey: string
  ) {
    this.openRouter = new OpenRouterService(openRouterApiKey);
  }

  async generateFlashcards(
    userId: string,
    sourceText: string,
    model = "google/gemini-2.0-flash-exp:free"
  ): Promise<CreateGenerationResponseDTO> {
    const startTime = Date.now();
    const sourceTextHash = this.hashString(sourceText);
    const sourceTextLength = sourceText.length;

    if (sourceTextLength < 100) {
      throw new Error("Tekst źródłowy jest zbyt krótki (minimum 100 znaków)");
    }

    if (sourceTextLength > 10000) {
      throw new Error("Tekst źródłowy jest zbyt długi (maksimum 10000 znaków)");
    }

    try {
      const systemPrompt = `Jesteś ekspertem w tworzeniu fiszek edukacyjnych. Twoim zadaniem jest przekształcenie podanego tekstu w zestaw wysokiej jakości fiszek do nauki.

Zasady tworzenia fiszek:
1. Każda fiszka powinna zawierać jedno konkretne pytanie lub pojęcie (front) i odpowiedź (back)
2. Pytania powinny być jasne, zwięzłe i jednoznaczne
3. Odpowiedzi powinny być kompletne ale zwięzłe
4. Unikaj zbyt ogólnych lub zbyt szczegółowych pytań
5. Twórz fiszki, które testują zrozumienie, a nie tylko zapamiętywanie
6. Generuj od 3 do 20 fiszek w zależności od długości i złożoności tekstu
7. Fiszki powinny być w tym samym języku co tekst źródłowy

WAŻNE: Odpowiedź musi być w formacie JSON według tego schematu:
{
  "flashcards": [
    {
      "front": "pytanie lub pojęcie",
      "back": "odpowiedź lub wyjaśnienie"
    }
  ]
}

Zwróć TYLKO JSON, bez dodatkowego tekstu.`;

      const userPrompt = `Na podstawie poniższego tekstu wygeneruj fiszki edukacyjne w formacie JSON:

${sourceText}`;

      const response = await this.openRouter.chat({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.7,
        max_tokens: 2000,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error("Brak odpowiedzi z modelu AI");
      }

      let cleanedContent = content.trim();
      if (cleanedContent.startsWith("```json")) {
        cleanedContent = cleanedContent.replace(/^```json\s*/, "").replace(/```\s*$/, "");
      } else if (cleanedContent.startsWith("```")) {
        cleanedContent = cleanedContent.replace(/^```\s*/, "").replace(/```\s*$/, "");
      }

      const parsed = JSON.parse(cleanedContent.trim());
      const result = FlashcardsGenerationSchema.parse(parsed);

      const generationDuration = Date.now() - startTime;
      const generatedCount = result.flashcards.length;

      const { data: generation, error: generationError } = await this.supabase
        .from("generations")
        .insert({
          user_id: userId,
          model,
          source_text_hash: sourceTextHash,
          source_text_length: sourceTextLength,
          generated_count: generatedCount,
          generation_duration: generationDuration,
        })
        .select("id")
        .single();

      if (generationError || !generation) {
        throw new Error("Nie udało się zapisać generacji w bazie danych");
      }

      const flashcardsProposals: FlashcardProposalDTO[] = result.flashcards.map((fc) => ({
        front: fc.front,
        back: fc.back,
        source: "ai-full" as const,
      }));

      return {
        generation_id: generation.id,
        flashcards_proposals: flashcardsProposals,
        generated_count: generatedCount,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      const errorCode = this.extractErrorCode(errorMessage);

      await this.supabase.from("generation_error_logs").insert({
        user_id: userId,
        model,
        source_text_hash: sourceTextHash,
        source_text_length: sourceTextLength,
        error_code: errorCode,
        error_message: errorMessage.substring(0, 1000),
      });

      throw new Error(`Nie udało się wygenerować fiszek: ${errorMessage}`);
    }
  }

  async getGeneration(userId: string, generationId: number) {
    const { data, error } = await this.supabase
      .from("generations")
      .select("*")
      .eq("id", generationId)
      .eq("user_id", userId)
      .single();

    if (error) {
      throw error;
    }

    return data;
  }

  async getGenerations(userId: string, page = 1, limit = 10) {
    const offset = (page - 1) * limit;

    const { data, error, count } = await this.supabase
      .from("generations")
      .select("*", { count: "exact" })
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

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

  async getGenerationErrorLogs(userId: string, page = 1, limit = 10) {
    const offset = (page - 1) * limit;

    const { data, error, count } = await this.supabase
      .from("generation_error_logs")
      .select("*", { count: "exact" })
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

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

  private hashString(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(16);
  }

  private extractErrorCode(errorMessage: string): string {
    if (errorMessage.includes("rate limit")) return "RATE_LIMIT";
    if (errorMessage.includes("authentication")) return "AUTH_ERROR";
    if (errorMessage.includes("timeout")) return "TIMEOUT";
    if (errorMessage.includes("parse")) return "PARSE_ERROR";
    if (errorMessage.includes("validation")) return "VALIDATION_ERROR";
    return "UNKNOWN_ERROR";
  }
}
