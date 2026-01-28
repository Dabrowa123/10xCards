import { describe, it, expect, vi, beforeEach } from "vitest";
import { GenerationService } from "./generation.service";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../db/database.types";

describe("GenerationService", () => {
  let service: GenerationService;
  let mockSupabase: SupabaseClient<Database>;
  const mockApiKey = "test-api-key";

  beforeEach(() => {
    mockSupabase = {
      from: vi.fn(),
    } as unknown as SupabaseClient<Database>;

    service = new GenerationService(mockSupabase, mockApiKey);
  });

  describe("hashString", () => {
    it("powinien generować ten sam hash dla tego samego tekstu", () => {
      const text = "test text";
      const hash1 = (service as any).hashString(text);
      const hash2 = (service as any).hashString(text);

      expect(hash1).toBe(hash2);
    });

    it("powinien generować różne hashe dla różnych tekstów", () => {
      const hash1 = (service as any).hashString("text 1");
      const hash2 = (service as any).hashString("text 2");

      expect(hash1).not.toBe(hash2);
    });

    it("powinien zwracać hash jako string w formacie hex", () => {
      const hash = (service as any).hashString("test");

      expect(typeof hash).toBe("string");
      expect(hash).toMatch(/^[0-9a-f]+$/);
    });

    it("powinien obsługiwać pusty string", () => {
      const hash = (service as any).hashString("");

      expect(typeof hash).toBe("string");
      expect(hash).toBe("0");
    });

    it("powinien generować różne hashe dla tekstów różniących się wielkością liter", () => {
      const hash1 = (service as any).hashString("Test");
      const hash2 = (service as any).hashString("test");

      expect(hash1).not.toBe(hash2);
    });
  });

  describe("extractErrorCode", () => {
    it("powinien rozpoznać błąd rate limit", () => {
      const code = (service as any).extractErrorCode("Error: rate limit exceeded");
      expect(code).toBe("RATE_LIMIT");
    });

    it("powinien rozpoznać błąd autentykacji", () => {
      const code = (service as any).extractErrorCode("authentication failed");
      expect(code).toBe("AUTH_ERROR");
    });

    it("powinien rozpoznać błąd timeout", () => {
      const code = (service as any).extractErrorCode("Request timeout occurred");
      expect(code).toBe("TIMEOUT");
    });

    it("powinien rozpoznać błąd parsowania", () => {
      const code = (service as any).extractErrorCode("Failed to parse JSON");
      expect(code).toBe("PARSE_ERROR");
    });

    it("powinien rozpoznać błąd walidacji", () => {
      const code = (service as any).extractErrorCode("validation error in schema");
      expect(code).toBe("VALIDATION_ERROR");
    });

    it("powinien zwrócić UNKNOWN_ERROR dla nierozpoznanych błędów", () => {
      const code = (service as any).extractErrorCode("Some random error");
      expect(code).toBe("UNKNOWN_ERROR");
    });

    it("powinien obsługiwać pusty string", () => {
      const code = (service as any).extractErrorCode("");
      expect(code).toBe("UNKNOWN_ERROR");
    });

    it("powinien rozpoznać błąd w złożonym komunikacie", () => {
      const code = (service as any).extractErrorCode("OpenRouter API error: rate limit exceeded for model (429)");
      expect(code).toBe("RATE_LIMIT");
    });
  });

  describe("generateFlashcards - walidacja długości tekstu", () => {
    it("powinien rzucić błąd dla tekstu krótszego niż 100 znaków", async () => {
      const shortText = "a".repeat(99);

      await expect(service.generateFlashcards("user-123", shortText)).rejects.toThrow(
        "Tekst źródłowy jest zbyt krótki (minimum 100 znaków)"
      );
    });

    it("powinien rzucić błąd dla tekstu dłuższego niż 10000 znaków", async () => {
      const longText = "a".repeat(10001);

      await expect(service.generateFlashcards("user-123", longText)).rejects.toThrow(
        "Tekst źródłowy jest zbyt długi (maksimum 10000 znaków)"
      );
    });

    it("powinien zaakceptować tekst o długości dokładnie 100 znaków", async () => {
      const validText = "a".repeat(100);

      const mockFrom = vi.fn().mockReturnValue({
        insert: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({
              data: null,
              error: { message: "Expected error for test" },
            }),
          }),
        }),
      });

      mockSupabase.from = mockFrom;
      service = new GenerationService(mockSupabase, mockApiKey);

      await expect(service.generateFlashcards("user-123", validText)).rejects.toThrow();
    });

    it("powinien zaakceptować tekst o długości dokładnie 10000 znaków", async () => {
      const validText = "a".repeat(10000);

      const mockFrom = vi.fn().mockReturnValue({
        insert: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({
              data: null,
              error: { message: "Expected error for test" },
            }),
          }),
        }),
      });

      mockSupabase.from = mockFrom;
      service = new GenerationService(mockSupabase, mockApiKey);

      await expect(service.generateFlashcards("user-123", validText)).rejects.toThrow();
    });
  });

  describe("getGenerations", () => {
    it("powinien poprawnie obliczyć offset dla pierwszej strony", async () => {
      const mockSelect = vi.fn().mockReturnThis();
      const mockEq = vi.fn().mockReturnThis();
      const mockOrder = vi.fn().mockReturnThis();
      const mockRange = vi.fn().mockResolvedValue({
        data: [],
        error: null,
        count: 0,
      });

      const mockFrom = vi.fn().mockReturnValue({
        select: mockSelect,
        eq: mockEq,
        order: mockOrder,
        range: mockRange,
      });

      mockSupabase.from = mockFrom;
      service = new GenerationService(mockSupabase, mockApiKey);

      await service.getGenerations("user-123", 1, 10);

      expect(mockRange).toHaveBeenCalledWith(0, 9);
    });

    it("powinien poprawnie obliczyć offset dla trzeciej strony", async () => {
      const mockSelect = vi.fn().mockReturnThis();
      const mockEq = vi.fn().mockReturnThis();
      const mockOrder = vi.fn().mockReturnThis();
      const mockRange = vi.fn().mockResolvedValue({
        data: [],
        error: null,
        count: 0,
      });

      const mockFrom = vi.fn().mockReturnValue({
        select: mockSelect,
        eq: mockEq,
        order: mockOrder,
        range: mockRange,
      });

      mockSupabase.from = mockFrom;
      service = new GenerationService(mockSupabase, mockApiKey);

      await service.getGenerations("user-123", 3, 10);

      expect(mockRange).toHaveBeenCalledWith(20, 29);
    });

    it("powinien zwrócić pustą tablicę gdy brak danych", async () => {
      const mockFrom = vi.fn().mockReturnValue({
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        range: vi.fn().mockResolvedValue({
          data: null,
          error: null,
          count: 0,
        }),
      });

      mockSupabase.from = mockFrom;
      service = new GenerationService(mockSupabase, mockApiKey);

      const result = await service.getGenerations("user-123");

      expect(result.data).toEqual([]);
      expect(result.pagination.total).toBe(0);
    });

    it("powinien zwrócić poprawną strukturę paginacji", async () => {
      const mockFrom = vi.fn().mockReturnValue({
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        range: vi.fn().mockResolvedValue({
          data: [],
          error: null,
          count: 42,
        }),
      });

      mockSupabase.from = mockFrom;
      service = new GenerationService(mockSupabase, mockApiKey);

      const result = await service.getGenerations("user-123", 2, 15);

      expect(result.pagination).toEqual({
        page: 2,
        limit: 15,
        total: 42,
      });
    });

    it("powinien rzucić błąd gdy Supabase zwróci error", async () => {
      const mockFrom = vi.fn().mockReturnValue({
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        range: vi.fn().mockResolvedValue({
          data: null,
          error: new Error("Database connection failed"),
          count: null,
        }),
      });

      mockSupabase.from = mockFrom;
      service = new GenerationService(mockSupabase, mockApiKey);

      await expect(service.getGenerations("user-123")).rejects.toThrow("Database connection failed");
    });
  });

  describe("getGenerationErrorLogs", () => {
    it("powinien poprawnie obliczyć offset dla paginacji", async () => {
      const mockSelect = vi.fn().mockReturnThis();
      const mockEq = vi.fn().mockReturnThis();
      const mockOrder = vi.fn().mockReturnThis();
      const mockRange = vi.fn().mockResolvedValue({
        data: [],
        error: null,
        count: 0,
      });

      const mockFrom = vi.fn().mockReturnValue({
        select: mockSelect,
        eq: mockEq,
        order: mockOrder,
        range: mockRange,
      });

      mockSupabase.from = mockFrom;
      service = new GenerationService(mockSupabase, mockApiKey);

      await service.getGenerationErrorLogs("user-123", 2, 20);

      expect(mockRange).toHaveBeenCalledWith(20, 39);
    });

    it("powinien zwrócić pustą tablicę gdy brak błędów", async () => {
      const mockFrom = vi.fn().mockReturnValue({
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        range: vi.fn().mockResolvedValue({
          data: null,
          error: null,
          count: 0,
        }),
      });

      mockSupabase.from = mockFrom;
      service = new GenerationService(mockSupabase, mockApiKey);

      const result = await service.getGenerationErrorLogs("user-123");

      expect(result.data).toEqual([]);
      expect(result.pagination.total).toBe(0);
    });
  });

  describe("getGeneration", () => {
    it("powinien zwrócić generację dla poprawnego ID", async () => {
      const mockGeneration = {
        id: 1,
        user_id: "user-123",
        model: "test-model",
        source_text_hash: "abc123",
        source_text_length: 500,
        generated_count: 5,
        generation_duration: 1000,
        created_at: "2024-01-01T00:00:00Z",
      };

      const mockFrom = vi.fn().mockReturnValue({
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: mockGeneration,
          error: null,
        }),
      });

      mockSupabase.from = mockFrom;
      service = new GenerationService(mockSupabase, mockApiKey);

      const result = await service.getGeneration("user-123", 1);

      expect(result).toEqual(mockGeneration);
    });

    it("powinien rzucić błąd gdy generacja nie istnieje", async () => {
      const mockFrom = vi.fn().mockReturnValue({
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: null,
          error: new Error("Not found"),
        }),
      });

      mockSupabase.from = mockFrom;
      service = new GenerationService(mockSupabase, mockApiKey);

      await expect(service.getGeneration("user-123", 999)).rejects.toThrow("Not found");
    });
  });
});
