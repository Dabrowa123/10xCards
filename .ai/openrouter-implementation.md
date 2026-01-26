# Implementacja OpenRouter - Logika Biznesowa z LLM

## Przegląd

Zaimplementowano pełną integrację z OpenRouter do automatycznego generowania fiszek edukacyjnych przy użyciu modeli AI.

## Zaimplementowane komponenty

### 1. OpenRouterService (`src/lib/services/openrouter.service.ts`)

Uniwersalny serwis do komunikacji z API OpenRouter:

- **Metoda `chat()`** - podstawowa komunikacja z modelami AI
- **Metoda `chatWithSchema()`** - komunikacja ze strukturyzowanym outputem (JSON Schema)
- **Konwersja Zod → JSON Schema** - automatyczna konwersja schematów walidacyjnych
- **Obsługa błędów** - szczegółowe komunikaty błędów z API

**Kluczowe funkcje:**

- Wsparcie dla Structured Outputs (JSON Schema)
- Walidacja odpowiedzi za pomocą Zod
- Bezpieczne przechowywanie klucza API
- Pełna typizacja TypeScript

### 2. GenerationService (`src/lib/services/generation.service.ts`)

Serwis logiki biznesowej do generowania fiszek:

**Główne funkcje:**

- `generateFlashcards()` - generowanie fiszek z tekstu źródłowego
- `getGeneration()` - pobieranie pojedynczej generacji
- `getGenerations()` - lista generacji z paginacją
- `getGenerationErrorLogs()` - logi błędów generacji

**Logika generowania:**

1. Walidacja długości tekstu (10-10000 znaków)
2. Utworzenie hash'a tekstu źródłowego
3. Wywołanie OpenRouter z systemowym i user promptem
4. Parsowanie i walidacja odpowiedzi (3-20 fiszek)
5. Zapis generacji do bazy danych
6. Zwrot propozycji fiszek do użytkownika

**Obsługa błędów:**

- Automatyczne logowanie błędów do tabeli `generation_error_logs`
- Kategoryzacja błędów (RATE_LIMIT, AUTH_ERROR, TIMEOUT, etc.)
- Śledzenie czasu generacji

### 3. Endpoint API (`src/pages/api/generations.ts`)

Zaktualizowany endpoint POST `/api/generations`:

**Request:**

```json
{
  "source_text": "Tekst do wygenerowania fiszek...",
  "model": "google/gemini-2.0-flash-exp:free" // opcjonalne
}
```

**Response:**

```json
{
  "generation_id": 123,
  "flashcards_proposals": [
    {
      "front": "Pytanie",
      "back": "Odpowiedź",
      "source": "ai-full"
    }
  ],
  "generated_count": 5
}
```

### 4. Konfiguracja środowiska

**Plik `.env.example`:**

```
PUBLIC_SUPABASE_URL=your_supabase_url
PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
OPENROUTER_API_KEY=your_openrouter_api_key
```

**Typy środowiskowe (`src/env.d.ts`):**

- Dodano `OPENROUTER_API_KEY` do `ImportMetaEnv`

## Prompt systemowy dla AI

Serwis wykorzystuje zaawansowany prompt systemowy, który:

- Definiuje rolę AI jako eksperta w tworzeniu fiszek edukacyjnych
- Określa 7 zasad tworzenia wysokiej jakości fiszek
- Wymusza generowanie 3-20 fiszek w zależności od długości tekstu
- Zachowuje język tekstu źródłowego

## Structured Outputs

Wykorzystano JSON Schema do wymuszenia struktury odpowiedzi:

```typescript
const FlashcardProposalSchema = z.object({
  front: z.string().min(1).max(500),
  back: z.string().min(1).max(2000),
});

const FlashcardsGenerationSchema = z.object({
  flashcards: z.array(FlashcardProposalSchema).min(1).max(20),
});
```

## Model domyślny

`google/gemini-2.0-flash-exp:free` - darmowy model z limitami:

- 20 zapytań na minutę
- 200 zapytań dziennie

## Bezpieczeństwo

- Klucz API przechowywany w zmiennych środowiskowych
- Walidacja wszystkich inputów za pomocą Zod
- Sprawdzanie autoryzacji użytkownika
- Limity długości tekstu źródłowego
- Logowanie błędów bez wrażliwych danych

## Integracja z bazą danych

**Tabele wykorzystywane:**

- `generations` - metadane generacji (model, czas, liczba fiszek)
- `generation_error_logs` - logi błędów
- `flashcards` - fiszki utworzone przez użytkownika

## Następne kroki

1. Dodaj klucz `OPENROUTER_API_KEY` do pliku `.env`
2. Przetestuj endpoint `/api/generations` z przykładowym tekstem
3. Zintegruj z frontendem (komponent generowania fiszek)
4. Rozważ dodanie wyboru modelu w UI
5. Implementuj limity użytkowania dla użytkowników

## Przykład użycia

```bash
curl -X POST http://localhost:4321/api/generations \
  -H "Content-Type: application/json" \
  -d '{
    "source_text": "TypeScript to język programowania rozszerzający JavaScript o statyczne typowanie. Został stworzony przez Microsoft i jest szeroko używany w nowoczesnych aplikacjach webowych."
  }'
```

## Koszty

Przy użyciu darmowego modelu Gemini Flash - **$0**

Dla płatnych modeli (np. `openai/gpt-4o-mini`):

- ~$0.15 za 1M tokenów input
- ~$0.60 za 1M tokenów output
- Średni koszt generacji: **$0.001-0.003** za tekst 1000-2000 znaków
