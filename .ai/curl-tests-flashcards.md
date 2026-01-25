# Testy curl dla endpointu GET /flashcards

## Uwaga: Przed testowaniem

1. Uruchom serwer deweloperski: `npm run dev`
2. Uzyskaj token autoryzacji z Supabase (zaloguj się w aplikacji)
3. Zastąp `<YOUR_TOKEN>` prawdziwym tokenem w poniższych przykładach

## 1. Test bez autoryzacji (oczekiwany błąd 401)

```bash
curl -X GET http://localhost:4321/api/flashcards \
  -H "Content-Type: application/json"
```

**Oczekiwany wynik:**

```json
{
  "error": "Unauthorized"
}
```

## 2. Test podstawowy - pobierz pierwszą stronę (domyślne parametry)

```bash
curl -X GET http://localhost:4321/api/flashcards \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <YOUR_TOKEN>"
```

**Oczekiwany wynik:**

```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 100
  }
}
```

## 3. Test z paginacją - strona 2, limit 5

```bash
curl -X GET "http://localhost:4321/api/flashcards?page=2&limit=5" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <YOUR_TOKEN>"
```

## 4. Test z sortowaniem - sortuj po created_at DESC

```bash
curl -X GET "http://localhost:4321/api/flashcards?sort=created_at&order=desc" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <YOUR_TOKEN>"
```

## 5. Test z sortowaniem - sortuj po front ASC

```bash
curl -X GET "http://localhost:4321/api/flashcards?sort=front&order=asc" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <YOUR_TOKEN>"
```

## 6. Test z filtrem - tylko fiszki manualne

```bash
curl -X GET "http://localhost:4321/api/flashcards?source=manual" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <YOUR_TOKEN>"
```

## 7. Test z filtrem - tylko fiszki z AI (ai-full)

```bash
curl -X GET "http://localhost:4321/api/flashcards?source=ai-full" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <YOUR_TOKEN>"
```

## 8. Test z filtrem - fiszki z konkretnej generacji

```bash
curl -X GET "http://localhost:4321/api/flashcards?generation_id=123" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <YOUR_TOKEN>"
```

## 9. Test z wieloma parametrami

```bash
curl -X GET "http://localhost:4321/api/flashcards?page=1&limit=20&sort=created_at&order=desc&source=manual" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <YOUR_TOKEN>"
```

## 10. Test z nieprawidłowym parametrem page (oczekiwany błąd 400)

```bash
curl -X GET "http://localhost:4321/api/flashcards?page=-1" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <YOUR_TOKEN>"
```

**Oczekiwany wynik:**

```json
{
  "error": "Validation error",
  "details": [...]
}
```

## 11. Test z nieprawidłowym parametrem limit (oczekiwany błąd 400)

```bash
curl -X GET "http://localhost:4321/api/flashcards?limit=200" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <YOUR_TOKEN>"
```

**Oczekiwany wynik:**

```json
{
  "error": "Validation error",
  "details": [...]
}
```

## 12. Test z nieprawidłowym parametrem sort (oczekiwany błąd 400)

```bash
curl -X GET "http://localhost:4321/api/flashcards?sort=invalid_column" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <YOUR_TOKEN>"
```

## 13. Test z nieprawidłowym parametrem source (oczekiwany błąd 400)

```bash
curl -X GET "http://localhost:4321/api/flashcards?source=invalid-source" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <YOUR_TOKEN>"
```

## 14. Test z verbose output (pokazuje headers)

```bash
curl -v -X GET "http://localhost:4321/api/flashcards?page=1&limit=5" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <YOUR_TOKEN>"
```

## 15. Test z zapisem odpowiedzi do pliku

```bash
curl -X GET "http://localhost:4321/api/flashcards?page=1&limit=10" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <YOUR_TOKEN>" \
  -o response.json
```

---

## Jak uzyskać token autoryzacji?

### Opcja 1: Z Supabase Dashboard

1. Przejdź do Supabase Dashboard
2. Authentication → Users
3. Kliknij na użytkownika
4. Skopiuj Access Token

### Opcja 2: Z aplikacji (DevTools)

1. Zaloguj się w aplikacji
2. Otwórz DevTools (F12)
3. Application → Local Storage → supabase.auth.token
4. Skopiuj wartość `access_token`

### Opcja 3: Przez API (login)

```bash
curl -X POST https://<YOUR_SUPABASE_URL>/auth/v1/token?grant_type=password \
  -H "apikey: <YOUR_SUPABASE_ANON_KEY>" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123"
  }'
```

---

## Testowanie w Postman

Możesz zaimportować te zapytania do Postman:

1. Utwórz nową kolekcję "Flashcards API"
2. Dodaj zmienną środowiskową `base_url` = `http://localhost:4321`
3. Dodaj zmienną środowiskową `token` = `<YOUR_TOKEN>`
4. Użyj `{{base_url}}/api/flashcards` jako URL
5. W Headers dodaj: `Authorization: Bearer {{token}}`

---

## Checklist testowania

- [ ] Test bez autoryzacji (401)
- [ ] Test podstawowy z autoryzacją (200)
- [ ] Test paginacji (page, limit)
- [ ] Test sortowania (sort, order)
- [ ] Test filtrowania po source
- [ ] Test filtrowania po generation_id
- [ ] Test z wieloma parametrami
- [ ] Test walidacji - nieprawidłowy page
- [ ] Test walidacji - nieprawidłowy limit
- [ ] Test walidacji - nieprawidłowy sort
- [ ] Test walidacji - nieprawidłowy source
- [ ] Sprawdzenie Cache-Control header
- [ ] Sprawdzenie czy RLS działa (użytkownik widzi tylko swoje fiszki)
