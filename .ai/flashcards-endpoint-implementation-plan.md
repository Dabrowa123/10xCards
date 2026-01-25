# API Endpoint Implementation Plan: GET /flashcards

## 1. Przegląd punktu końcowego

Endpoint GET /flashcards służy do pobierania listy flashcards dla zalogowanego użytkownika. Umożliwia paginację, filtrowanie oraz sortowanie wyników, zapewniając przy tym automatyczną autoryzację poprzez Row-Level Security (RLS) w Supabase. Użytkownik ma dostęp wyłącznie do własnych fiszek.

**Główne funkcjonalności:**

- Paginacja wyników (domyślnie 10 elementów na stronę)
- Sortowanie po wybranych kolumnach (created_at, updated_at, front, back)
- Filtrowanie po źródle (source) oraz ID generacji (generation_id)
- Automatyczna autoryzacja poprzez RLS

## 2. Szczegóły żądania

**Metoda HTTP:** GET

**Struktura URL:** /flashcards

**Parametry:**

**Opcjonalne:**

| Parameter       | Type   | Default    | Description              | Validation                                |
| --------------- | ------ | ---------- | ------------------------ | ----------------------------------------- |
| `page`          | number | 1          | Numer strony             | min: 1                                    |
| `limit`         | number | 10         | Liczba wyników na stronę | min: 1, max: 100                          |
| `sort`          | string | created_at | Kolumna sortowania       | enum: created_at, updated_at, front, back |
| `order`         | string | desc       | Kierunek sortowania      | enum: asc, desc                           |
| `source`        | string | -          | Filtr po źródle fiszki   | enum: ai-full, ai-edited, manual          |
| `generation_id` | number | -          | Filtr po ID generacji    | positive integer                          |

**Przykładowe zapytania:**

```
GET /api/flashcards?page=1&limit=20
GET /api/flashcards?source=manual&sort=created_at&order=desc
GET /api/flashcards?generation_id=123&page=2&limit=10
```

## 3. Wykorzystywane typy

**DTOs z `src/types.ts`:**

```typescript
FlashcardDTO;
FlashcardListResponseDTO;
PaginationDTO;
```

**Zod Schema (do utworzenia w endpoincie):**

```typescript
const GetFlashcardsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  sort: z.enum(["created_at", "updated_at", "front", "back"]).default("created_at"),
  order: z.enum(["asc", "desc"]).default("desc"),
  source: z.enum(["ai-full", "ai-edited", "manual"]).optional(),
  generation_id: z.coerce.number().int().positive().optional(),
});
```

## 4. Szczegóły odpowiedzi

**Sukces:**

Kod statusu: 200 (OK) dla pomyślnego pobrania listy flashcards.

Struktura JSON:

```json
{
  "data": [
    {
      "id": 1,
      "front": "Question text",
      "back": "Answer text",
      "source": "manual",
      "created_at": "2026-01-25T22:00:00.000Z",
      "updated_at": "2026-01-25T22:00:00.000Z",
      "generation_id": null
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 100
  }
}
```

**Typ odpowiedzi**: `FlashcardListResponseDTO`

**Błędy:**

| Status Code | Scenario                 | Response Body                                       |
| ----------- | ------------------------ | --------------------------------------------------- |
| 400         | Invalid query parameters | `{ "error": "Validation error", "details": [...] }` |
| 401         | Missing or invalid token | `{ "error": "Unauthorized" }`                       |
| 500         | Server error             | `{ "error": "Internal server error" }`              |

## 5. Przepływ danych

1. Klient wysyła żądanie GET z opcjonalnymi parametrami query (page, limit, sort, order, source, generation_id).
2. Warstwa API (w `/src/pages/api/flashcards.ts`) odbiera żądanie i weryfikuje autoryzację użytkownika poprzez middleware.
3. Parametry query są walidowane pod kątem:
   - Poprawności typów danych,
   - Wartości granicznych (np. page >= 1, limit <= 100),
   - Dozwolonych wartości enum (source, sort, order).
4. W przypadku poprawnej walidacji wywoływany jest serwis (`src/lib/services/flashcard.service.ts`), który implementuje logikę biznesową:
   - Budowanie zapytania Supabase z dynamicznymi filtrami,
   - Zastosowanie sortowania i paginacji,
   - Pobranie liczby wszystkich rekordów (total count).
5. Flashcards są pobierane z bazy danych z automatycznym zastosowaniem RLS (user_id).
6. Dane są transformowane do FlashcardDTO (bez pola user_id).
7. Zwracana jest odpowiedź z listą fiszek oraz informacjami o paginacji.

**Przykładowe zapytanie do bazy danych:**

```sql
-- Przykładowe zapytanie generowane przez Supabase:
SELECT id, front, back, source, created_at, updated_at, generation_id
FROM flashcards
WHERE user_id = $1  -- RLS automatycznie dodaje ten warunek
  AND source = $2   -- jeśli podano filtr source
  AND generation_id = $3  -- jeśli podano filtr generation_id
ORDER BY created_at DESC
LIMIT 10 OFFSET 0;

-- Zapytanie liczące total:
SELECT COUNT(*) FROM flashcards
WHERE user_id = $1
  AND source = $2
  AND generation_id = $3;
```

## 6. Względy bezpieczeństwa

**Uwierzytelnienie:**

- **Mechanizm**: Bearer token w header `Authorization: Bearer <token>`
- **Implementacja**: Middleware Astro sprawdza sesję przez `context.locals.supabase.auth.getUser()`
- **Błąd**: Zwróć 401 jeśli brak tokenu lub token nieprawidłowy

**Autoryzacja:**

- **Mechanizm**: Row-Level Security (RLS) w Supabase
- **Polityka RLS**: `user_id = auth.uid()`
- **Efekt**: Użytkownik widzi tylko swoje fiszki, nawet jeśli próbuje manipulować zapytaniem

**Walidacja danych wejściowych:**

- **Zod schema**: Walidacja wszystkich query parameters
- **Sanitization**: Supabase automatycznie chroni przed SQL injection
- **Rate limiting**: Rozważyć dodanie rate limiting w middleware

**Zapobieganie wyciekom danych:**

- **Nie eksponować**: `user_id` w odpowiedzi API
- **Typ DTO**: `FlashcardDTO = Omit<Tables<'flashcards'>, 'user_id'>`

**Dodatkowe środki bezpieczeństwa:**

- **HTTPS**: Wymagane w produkcji
- **CORS**: Konfiguracja w Astro dla dozwolonych origin
- **Max limit**: Ograniczenie `limit` do 100 zapobiega DoS

## 7. Obsługa błędów

**400 – Invalid Input:**

Zwracane, gdy parametry query nie spełniają wymagań walidacyjnych (np. niepoprawna wartość page, limit, sort, order, source lub generation_id).

**Przykład kodu:**

```typescript
try {
  const params = GetFlashcardsQuerySchema.parse(queryParams);
} catch (error) {
  if (error instanceof z.ZodError) {
    return new Response(
      JSON.stringify({
        error: "Validation error",
        details: error.errors,
      }),
      { status: 400 }
    );
  }
}
```

**401 – Unauthorized:**

Zwracane, gdy użytkownik nie jest zalogowany lub token jest nieprawidłowy.

**Przykład kodu:**

```typescript
const {
  data: { user },
  error,
} = await supabase.auth.getUser();

if (error || !user) {
  return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
}
```

**500 – Internal Server Error:**

Zwracane w przypadku błędów serwera lub problemów z bazą danych.

**Przykład kodu:**

```typescript
try {
  const result = await flashcardService.getFlashcards(params, user.id);
  return new Response(JSON.stringify(result), { status: 200 });
} catch (error) {
  console.error("Error fetching flashcards:", error);
  return new Response(JSON.stringify({ error: "Internal server error" }), { status: 500 });
}
```

**Logowanie błędów:**

- Błędy serwera logowane przez `console.error()`
- Nie logować wrażliwych danych (tokeny, hasła)
- Logować: Stack trace, user_id, timestamp, parametry zapytania

## 8. Rozważania dotyczące wydajności

**Optymalizacja bazy danych:**

- **Indeksy**: Upewnić się, że istnieją indeksy na:
  - `user_id` (dla RLS)
  - `created_at` (dla sortowania)
  - `generation_id` (dla filtrowania)
  - `source` (dla filtrowania)

**Optymalizacja zapytań:**

- **Pagination**: Użycie `LIMIT` i `OFFSET` dla efektywnej paginacji
- **Count optimization**: Rozważyć cache dla `total` count jeśli zapytania są wolne
- **Select specific columns**: Nie używać `SELECT *`, wybierać tylko potrzebne kolumny

**Strategia cache'owania:**

- **Client-side**: Dodać `Cache-Control` headers dla odpowiedzi
- **Server-side**: Rozważyć Redis cache dla często pobieranych danych
- **Invalidation**: Cache invalidation przy POST/PUT/DELETE na flashcards

**Rozmiar odpowiedzi:**

- **Pagination**: Domyślny limit 10, max 100 zapobiega zbyt dużym odpowiedziom
- **Compression**: Astro automatycznie kompresuje odpowiedzi

## 9. Etapy wdrożenia

### Krok 1: Utworzenie serwisu flashcard

**Plik**: `src/lib/services/flashcard.service.ts`

```typescript
import type { SupabaseClient } from "@/db/supabase.client";
import type { FlashcardListResponseDTO } from "@/types";

export class FlashcardService {
  constructor(private supabase: SupabaseClient) {}

  async getFlashcards(params: {
    page: number;
    limit: number;
    sort: string;
    order: "asc" | "desc";
    source?: string;
    generation_id?: number;
  }): Promise<FlashcardListResponseDTO> {
    // Implementacja w następnym kroku
  }
}
```

### Krok 2: Implementacja logiki pobierania fiszek w serwisie

```typescript
async getFlashcards(params): Promise<FlashcardListResponseDTO> {
  const { page, limit, sort, order, source, generation_id } = params;
  const offset = (page - 1) * limit;

  // Budowanie zapytania
  let query = this.supabase
    .from('flashcards')
    .select('id, front, back, source, created_at, updated_at, generation_id', { count: 'exact' });

  // Aplikowanie filtrów
  if (source) {
    query = query.eq('source', source);
  }
  if (generation_id) {
    query = query.eq('generation_id', generation_id);
  }

  // Sortowanie i paginacja
  query = query
    .order(sort, { ascending: order === 'asc' })
    .range(offset, offset + limit - 1);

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
```

### Krok 3: Utworzenie endpointu API

**Plik**: `src/pages/api/flashcards.ts`

```typescript
import type { APIRoute } from "astro";
import { z } from "zod";
import { FlashcardService } from "@/lib/services/flashcard.service";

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
  // Implementacja w następnym kroku
};
```

### Krok 4: Implementacja handlera GET

```typescript
export const GET: APIRoute = async ({ request, locals }) => {
  const supabase = locals.supabase;

  // 1. Sprawdzenie autentykacji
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

  // 2. Parsowanie i walidacja query parameters
  const url = new URL(request.url);
  const queryParams = Object.fromEntries(url.searchParams);

  let validatedParams;
  try {
    validatedParams = GetFlashcardsQuerySchema.parse(queryParams);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return new Response(
        JSON.stringify({
          error: "Validation error",
          details: error.errors,
        }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }
  }

  // 3. Wywołanie serwisu
  try {
    const flashcardService = new FlashcardService(supabase);
    const result = await flashcardService.getFlashcards(validatedParams);

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "private, max-age=60",
      },
    });
  } catch (error) {
    console.error("Error fetching flashcards:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};
```

### Krok 5: Konfiguracja middleware (jeśli nie istnieje)

**Plik**: `src/middleware/index.ts`

Upewnić się, że middleware inicjalizuje `locals.supabase` z sesją użytkownika:

```typescript
import { defineMiddleware } from "astro:middleware";
import { createServerClient } from "@/db/supabase.client";

export const onRequest = defineMiddleware(async (context, next) => {
  context.locals.supabase = createServerClient(context);
  return next();
});
```

### Krok 6: Testowanie endpointu

**Testy manualne:**

1. Test bez autentykacji:

```bash
curl -X GET http://localhost:4321/api/flashcards
# Oczekiwany wynik: 401 Unauthorized
```

2. Test z autentykacją:

```bash
curl -X GET http://localhost:4321/api/flashcards \
  -H "Authorization: Bearer <token>"
# Oczekiwany wynik: 200 OK z listą fiszek
```

3. Test z parametrami:

```bash
curl -X GET "http://localhost:4321/api/flashcards?page=1&limit=5&sort=created_at&order=desc" \
  -H "Authorization: Bearer <token>"
```

4. Test z filtrem:

```bash
curl -X GET "http://localhost:4321/api/flashcards?source=manual" \
  -H "Authorization: Bearer <token>"
```

5. Test z nieprawidłowymi parametrami:

```bash
curl -X GET "http://localhost:4321/api/flashcards?page=-1" \
  -H "Authorization: Bearer <token>"
# Oczekiwany wynik: 400 Bad Request
```

### Krok 7: Weryfikacja RLS w Supabase

Sprawdzić czy polityki RLS są aktywne:

```sql
-- W Supabase SQL Editor
SELECT * FROM flashcards WHERE user_id = auth.uid();
```

### Krok 8: Dodanie testów jednostkowych (opcjonalnie)

**Plik**: `src/lib/services/flashcard.service.test.ts`

Utworzyć testy jednostkowe dla `FlashcardService.getFlashcards()` z mockami Supabase.

### Krok 9: Dokumentacja API

Zaktualizować dokumentację API (np. w Swagger/OpenAPI) z:

- Opisem endpointu
- Parametrami zapytania
- Przykładami odpowiedzi
- Kodami błędów

### Krok 10: Monitoring i logging

Dodać monitoring dla:

- Czasu odpowiedzi endpointu
- Liczby błędów 500
- Najpopularniejszych filtrów/sortowań
- Rate limiting violations

## 10. Lista kontrolna implementacji

- [ ] Utworzenie `FlashcardService` w `src/lib/services/flashcard.service.ts`
- [ ] Implementacja metody `getFlashcards()` w serwisie
- [ ] Utworzenie endpointu `src/pages/api/flashcards.ts`
- [ ] Dodanie Zod schema dla walidacji query parameters
- [ ] Implementacja handlera GET z autentykacją
- [ ] Obsługa błędów (400, 401, 500)
- [ ] Konfiguracja middleware dla Supabase client
- [ ] Weryfikacja polityk RLS w bazie danych
- [ ] Dodanie indeksów w bazie danych (jeśli brakuje)
- [ ] Testy manualne wszystkich scenariuszy
- [ ] Dodanie Cache-Control headers
- [ ] Dokumentacja API
- [ ] Code review
- [ ] Deploy na środowisko testowe
