#!/bin/bash

if [ ! -f .env ]; then
  echo "❌ Plik .env nie istnieje!"
  exit 1
fi

export $(cat .env | grep -v '^#' | xargs)

EMAIL="${1:-test@example.com}"
PASSWORD="${2:-testpassword123}"

echo "🔐 Logowanie do Supabase..."
echo "Email: $EMAIL"
echo ""

RESPONSE=$(curl -s -X POST "${SUPABASE_URL}/auth/v1/token?grant_type=password" \
  -H "apikey: ${SUPABASE_KEY}" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"${EMAIL}\",\"password\":\"${PASSWORD}\"}")

if echo "$RESPONSE" | grep -q "error"; then
  echo "❌ Błąd logowania:"
  echo "$RESPONSE"
  echo ""
  echo "💡 Sprawdź:"
  echo "  1. Czy użytkownik istnieje w Supabase Dashboard"
  echo "  2. Czy email i hasło są poprawne"
  echo "  3. Czy email jest potwierdzony"
  exit 1
fi

TOKEN=$(echo "$RESPONSE" | python3 -c "import sys, json; print(json.load(sys.stdin).get('access_token', ''))" 2>/dev/null)

if [ -z "$TOKEN" ]; then
  TOKEN=$(echo "$RESPONSE" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
fi

if [ -z "$TOKEN" ]; then
  echo "❌ Nie udało się uzyskać tokenu"
  echo "$RESPONSE"
  exit 1
fi

echo "✅ Token uzyskany pomyślnie!"
echo ""
echo "📋 Access Token:"
echo "$TOKEN"
echo ""
echo "📝 Użyj w curl:"
echo "export TOKEN=\"$TOKEN\""
echo ""
echo "🧪 Przykładowe zapytanie:"
echo "curl -H \"Authorization: Bearer $TOKEN\" http://localhost:4321/api/flashcards"
echo ""

export TOKEN="$TOKEN"
echo "💾 Token zapisany w zmiennej \$TOKEN dla tej sesji terminala"
