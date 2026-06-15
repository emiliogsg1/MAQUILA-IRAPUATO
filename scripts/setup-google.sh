#!/usr/bin/env bash
# Automatiza .env para Google Sheets cuando tengas el JSON del service account.
set -euo pipefail
cd "$(dirname "$0")/.."

KEY_FILE="${1:-secrets/google-service-account.json}"
ENV_FILE=".env"

if [[ ! -f "$KEY_FILE" ]]; then
  echo "❌ No encontré: $KEY_FILE"
  echo ""
  echo "Pasos mínimos (solo una vez):"
  echo "  1. Abre https://sheets.new y crea la hoja"
  echo "  2. Abre https://console.cloud.google.com/apis/library/sheets.googleapis.com"
  echo "     → inicia sesión → Enable"
  echo "  3. Service account + JSON key:"
  echo "     https://console.cloud.google.com/iam-admin/serviceaccounts"
  echo "  4. Guarda el JSON como: secrets/google-service-account.json"
  echo "  5. Comparte la hoja con el client_email del JSON (Editor)"
  echo "  6. Vuelve a ejecutar: npm run google:setup"
  exit 1
fi

read -rp "Pega el GOOGLE_SHEETS_ID (de la URL de la hoja): " SHEET_ID
if [[ -z "$SHEET_ID" ]]; then
  echo "❌ ID vacío"
  exit 1
fi

JSON_ONE_LINE=$(node -e "console.log(JSON.stringify(require('./$KEY_FILE')))")
EMAIL=$(node -e "console.log(require('./$KEY_FILE').client_email)")

touch "$ENV_FILE"
# Backup keys we want to keep
JWT_SECRET=$(grep -E '^JWT_SECRET=' "$ENV_FILE" 2>/dev/null | cut -d= -f2- || echo "change_this_in_production_please")

cat > "$ENV_FILE" <<EOF
DATA_STORE=sheets
GOOGLE_SHEETS_ID=$SHEET_ID
GOOGLE_SERVICE_ACCOUNT_JSON=$JSON_ONE_LINE
JWT_SECRET=$JWT_SECRET
JWT_EXPIRES_IN=7d
PORT=3001
HOST=0.0.0.0
CORS_ORIGIN=http://localhost:3000
NODE_ENV=development
EOF

echo "✅ .env actualizado para Google Sheets"
echo "📧 Comparte la hoja con: $EMAIL (Editor)"
read -rp "¿Ya compartiste la hoja? (s/n): " SHARED
if [[ "$SHARED" != "s" && "$SHARED" != "S" ]]; then
  echo "Comparte la hoja y luego: npm run sheets:seed"
  exit 0
fi

npm run sheets:seed
echo "✅ Listo. Arranca con: npm run dev && npm run dev:web"
