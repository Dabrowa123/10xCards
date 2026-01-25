# Jak uzyskać token Supabase do testowania API

## Metoda 1: Użyj Supabase CLI (NAJŁATWIEJSZA)

### Krok 1: Zainstaluj Supabase CLI (jeśli nie masz)

```bash
npm install -g supabase
```

### Krok 2: Zaloguj się do Supabase

```bash
supabase login
```

### Krok 3: Utwórz użytkownika testowego (jeśli nie masz)

```bash
# Uruchom lokalnie Supabase (jeśli używasz lokalnie)
supabase start

# Lub użyj dashboard do utworzenia użytkownika
```

### Krok 4: Uzyskaj token przez API

```bash
# Zastąp wartości swoimi danymi z .env
SUPABASE_URL="your-supabase-url"
SUPABASE_ANON_KEY="your-supabase-anon-key"
EMAIL="test@example.com"
PASSWORD="testpassword123"

curl -X POST "${SUPABASE_URL}/auth/v1/token?grant_type=password" \
  -H "apikey: ${SUPABASE_ANON_KEY}" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"${EMAIL}\",\"password\":\"${PASSWORD}\"}"
```

**Odpowiedź będzie zawierać:**

```json
{
  "access_token": "eyJhbGc...",
  "token_type": "bearer",
  "expires_in": 3600,
  "refresh_token": "...",
  "user": {...}
}
```

**Skopiuj wartość `access_token`** i użyj jej w testach curl.

---

## Metoda 2: Użyj skryptu Node.js

Utwórz plik `get-token.js`:

```javascript
import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_KEY;

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function getToken() {
  const email = process.argv[2] || "test@example.com";
  const password = process.argv[3] || "testpassword123";

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    console.error("Error:", error.message);
    process.exit(1);
  }

  console.log("\n✅ Token uzyskany pomyślnie!\n");
  console.log("Access Token:");
  console.log(data.session.access_token);
  console.log("\nUżyj tego tokenu w curl:");
  console.log(`-H "Authorization: Bearer ${data.session.access_token}"`);
  console.log("\nToken wygasa za:", data.session.expires_in, "sekund");
}

getToken();
```

**Uruchom:**

```bash
node get-token.js your-email@example.com your-password
```

---

## Metoda 3: Przez Supabase Dashboard

### Krok 1: Otwórz Supabase Dashboard

```bash
# Znajdź swój URL projektu w .env
cat .env | grep SUPABASE_URL
```

### Krok 2: Przejdź do Authentication

1. Otwórz https://app.supabase.com
2. Wybierz swój projekt
3. Przejdź do **Authentication** → **Users**

### Krok 3: Utwórz użytkownika testowego

1. Kliknij **Add user** → **Create new user**
2. Podaj email i hasło
3. Kliknij **Create user**

### Krok 4: Uzyskaj token przez SQL

W **SQL Editor** wykonaj:

```sql
-- Najpierw znajdź ID użytkownika
SELECT id, email FROM auth.users WHERE email = 'test@example.com';

-- Następnie wygeneruj token (to nie zadziała bezpośrednio, użyj metody 1 lub 2)
```

**UWAGA:** Dashboard nie pokazuje bezpośrednio access token. Musisz użyć metody 1 lub 2.

---

## Metoda 4: Szybki skrypt curl (POLECANA)

Utwórz plik `get-token.sh`:

```bash
#!/bin/bash

# Wczytaj zmienne z .env
export $(cat .env | xargs)

# Dane logowania
EMAIL="${1:-test@example.com}"
PASSWORD="${2:-testpassword123}"

echo "🔐 Logowanie do Supabase..."
echo "Email: $EMAIL"
echo ""

# Wykonaj request
RESPONSE=$(curl -s -X POST "${SUPABASE_URL}/auth/v1/token?grant_type=password" \
  -H "apikey: ${SUPABASE_KEY}" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"${EMAIL}\",\"password\":\"${PASSWORD}\"}")

# Sprawdź czy jest błąd
if echo "$RESPONSE" | grep -q "error"; then
  echo "❌ Błąd logowania:"
  echo "$RESPONSE" | jq '.'
  exit 1
fi

# Wyciągnij token
TOKEN=$(echo "$RESPONSE" | jq -r '.access_token')

if [ "$TOKEN" = "null" ] || [ -z "$TOKEN" ]; then
  echo "❌ Nie udało się uzyskać tokenu"
  echo "$RESPONSE" | jq '.'
  exit 1
fi

echo "✅ Token uzyskany pomyślnie!"
echo ""
echo "📋 Access Token:"
echo "$TOKEN"
echo ""
echo "⏰ Token wygasa za: $(echo "$RESPONSE" | jq -r '.expires_in') sekund"
echo ""
echo "📝 Użyj w curl:"
echo "export TOKEN=\"$TOKEN\""
echo 'curl -H "Authorization: Bearer $TOKEN" ...'
echo ""
echo "💾 Zapisano token do zmiennej środowiskowej:"
echo "export TOKEN=\"$TOKEN\""
```

**Nadaj uprawnienia i uruchom:**

```bash
chmod +x get-token.sh
./get-token.sh test@example.com testpassword123
```

**Następnie użyj:**

```bash
export TOKEN="<skopiowany-token>"
curl -H "Authorization: Bearer $TOKEN" http://localhost:4321/api/flashcards
```

---

## Metoda 5: Utwórz użytkownika testowego przez SQL

Jeśli nie masz jeszcze użytkownika testowego:

```sql
-- W Supabase SQL Editor lub lokalnie
INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  created_at,
  updated_at
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'test@example.com',
  crypt('testpassword123', gen_salt('bf')),
  now(),
  now(),
  now()
);
```

**UWAGA:** To może nie zadziałać w zależności od konfiguracji. Lepiej użyj Dashboard lub Supabase CLI.

---

## Szybki test - Sprawdź czy masz użytkownika

```bash
# Wczytaj zmienne
export $(cat .env | xargs)

# Sprawdź użytkowników (wymaga admin API key)
curl "${SUPABASE_URL}/auth/v1/admin/users" \
  -H "apikey: ${SUPABASE_SERVICE_ROLE_KEY}" \
  -H "Authorization: Bearer ${SUPABASE_SERVICE_ROLE_KEY}"
```

---

## Troubleshooting

### Problem: "Invalid login credentials"

- Sprawdź czy użytkownik istnieje w Dashboard → Authentication → Users
- Sprawdź czy email jest potwierdzony
- Sprawdź czy hasło jest poprawne

### Problem: "Invalid API key"

- Sprawdź plik `.env` czy ma poprawne wartości
- Sprawdź czy używasz `SUPABASE_KEY` (anon key), nie service role key

### Problem: Token wygasa za szybko

- Domyślnie token wygasa po 1 godzinie
- Możesz zmienić to w Supabase Dashboard → Authentication → Settings

### Problem: "User not found"

- Utwórz użytkownika przez Dashboard
- Lub użyj Supabase CLI: `supabase db reset` (lokalnie)

---

## Rekomendacja

**Użyj Metody 4 (skrypt bash)** - jest najszybsza i najwygodniejsza do testowania.

1. Utwórz plik `get-token.sh` z kodem powyżej
2. Uruchom: `./get-token.sh test@example.com testpassword123`
3. Skopiuj token
4. Użyj w testach curl

Alternatywnie, jeśli masz Node.js, użyj **Metody 2** (skrypt Node.js).
