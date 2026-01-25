import type { Tables, TablesInsert, TablesUpdate } from "./db/database.types";

export type FlashcardSource = "ai-full" | "ai-edited" | "manual";

export type FlashcardDTO = Omit<Tables<"flashcards">, "user_id">;

export interface PaginationDTO {
  page: number;
  limit: number;
  total: number;
}

export interface FlashcardListResponseDTO {
  data: FlashcardDTO[];
  pagination: PaginationDTO;
}

export type CreateFlashcardCommand = Pick<TablesInsert<"flashcards">, "front" | "back" | "source" | "generation_id">;

export interface CreateFlashcardsRequestDTO {
  flashcards: CreateFlashcardCommand[];
}

export interface CreateFlashcardsResponseDTO {
  flashcards: FlashcardDTO[];
}

export type UpdateFlashcardCommand = Partial<Pick<TablesUpdate<"flashcards">, "front" | "back" | "source">>;

export interface CreateGenerationCommand {
  source_text: string;
}

export type FlashcardProposalDTO = Pick<CreateFlashcardCommand, "front" | "back" | "source">;

export interface CreateGenerationResponseDTO {
  generation_id: number;
  flashcards_proposals: FlashcardProposalDTO[];
  generated_count: number;
}

export type GenerationDTO = Omit<Tables<"generations">, "user_id">;

export type GenerationWithFlashcardsDTO = GenerationDTO & {
  flashcards: FlashcardDTO[];
};

export interface GenerationListResponseDTO {
  data: GenerationDTO[];
  pagination: PaginationDTO;
}

export type GenerationErrorLogDTO = Omit<Tables<"generation_error_logs">, "user_id">;

export interface GenerationErrorLogListResponseDTO {
  data: GenerationErrorLogDTO[];
  pagination: PaginationDTO;
}
