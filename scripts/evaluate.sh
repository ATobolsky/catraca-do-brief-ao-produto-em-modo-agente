#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BASE="${BASE_URL:-http://127.0.0.1:3000}"
KEY="catraca-partner-key"
OUT="$ROOT/docs/eval-evidence"
mkdir -p "$OUT"
COOKIE_A="$OUT/org-a.cookie"
COOKIE_B="$OUT/org-b.cookie"
COOKIE_P="$OUT/part.cookie"
COOKIE_NEW="$OUT/new.cookie"

json() { python3 -c 'import json,sys; print(json.dumps(json.load(sys.stdin), ensure_ascii=False))'; }

echo "== health =="
curl -sf "$BASE/health" | tee "$OUT/health.json"
echo

echo "== F01 register/login/roles =="
EMAIL="novo.$(date +%s)@catraca.local"
curl -s -D "$OUT/f01-register.headers" -o "$OUT/f01-register.html" \
  -c "$COOKIE_NEW" -X POST "$BASE/register" \
  --data-urlencode "name=Novo Participante" \
  --data-urlencode "email=$EMAIL" \
  --data-urlencode "password=Nova123!"
echo "register_status=$(awk 'NR==1{print $2}' "$OUT/f01-register.headers")"

curl -s -D "$OUT/f01-login-a.headers" -o /dev/null -c "$COOKIE_A" \
  -X POST "$BASE/login" --data-urlencode "email=org.a@catraca.local" --data-urlencode "password=OrgA123!"
curl -s -D "$OUT/f01-login-b.headers" -o /dev/null -c "$COOKIE_B" \
  -X POST "$BASE/login" --data-urlencode "email=org.b@catraca.local" --data-urlencode "password=OrgB123!"
curl -s -D "$OUT/f01-login-p.headers" -o /dev/null -c "$COOKIE_P" \
  -X POST "$BASE/login" --data-urlencode "email=participante@catraca.local" --data-urlencode "password=Part123!"
echo "login_a=$(awk 'NR==1{print $2}' "$OUT/f01-login-a.headers")"
echo "login_b=$(awk 'NR==1{print $2}' "$OUT/f01-login-b.headers")"
echo "login_p=$(awk 'NR==1{print $2}' "$OUT/f01-login-p.headers")"

curl -s -o /dev/null -w "visitor_organizer=%{http_code} redirect=%{redirect_url}\n" "$BASE/organizer"
curl -s -o "$OUT/f01-participant-organizer.html" -w "participant_organizer=%{http_code}\n" \
  -b "$COOKIE_P" "$BASE/organizer"

echo "== F02 create/publish/isolation =="
STARTS=$(python3 - <<'PY'
from datetime import datetime, timedelta
print((datetime.now() + timedelta(days=3)).strftime("%Y-%m-%dT%H:%M"))
PY
)
curl -s -D "$OUT/f02-invalid.headers" -o "$OUT/f02-invalid.html" -b "$COOKIE_A" \
  -X POST "$BASE/organizer/events" \
  --data-urlencode "name=Inválido" \
  --data-urlencode "startsAt=$STARTS" \
  --data-urlencode "venue=Sala" \
  --data-urlencode "capacity=0" \
  --data-urlencode "price=10"
echo "invalid_create=$(awk 'NR==1{print $2}' "$OUT/f02-invalid.headers")"

curl -s -D "$OUT/f02-create.headers" -o /dev/null -b "$COOKIE_A" \
  -X POST "$BASE/organizer/events" \
  --data-urlencode "name=Eval Show" \
  --data-urlencode "startsAt=$STARTS" \
  --data-urlencode "venue=Arena Eval" \
  --data-urlencode "capacity=5" \
  --data-urlencode "price=40.00"
EVENT_ID=$(awk 'tolower($1)=="location:"{print $2}' "$OUT/f02-create.headers" | tr -d '\r' | awk -F/ '{print $NF}')
echo "event_id=$EVENT_ID"
echo "$EVENT_ID" > "$OUT/event.id"

curl -s -o "$OUT/f02-draft-catalog.html" "$BASE/"
if grep -q "Eval Show" "$OUT/f02-draft-catalog.html"; then echo "draft_on_catalog=yes"; else echo "draft_on_catalog=no"; fi
curl -s -o /dev/null -w "draft_event_page=%{http_code}\n" "$BASE/events/$EVENT_ID"

curl -s -o /dev/null -w "publish=%{http_code}\n" -b "$COOKIE_A" -X POST "$BASE/organizer/events/$EVENT_ID/publish"
curl -s -o "$OUT/f02-published-catalog.html" "$BASE/"
if grep -q "Eval Show" "$OUT/f02-published-catalog.html"; then echo "published_on_catalog=yes"; else echo "published_on_catalog=no"; fi
curl -s -o /dev/null -w "org_b_direct_url=%{http_code}\n" -b "$COOKIE_B" "$BASE/organizer/events/$EVENT_ID"
curl -s -o "$OUT/f02-manage.html" -b "$COOKIE_A" "$BASE/organizer/events/$EVENT_ID"
grep -E "Editar|Publicar|Cancelar evento|Check-in|Painel|Confirmados" "$OUT/f02-manage.html" | head

echo "== F06 partner contract =="
curl -s -o "$OUT/f06-unauth.json" -w "partner_unauth=%{http_code}\n" "$BASE/api/partner/events"
cat "$OUT/f06-unauth.json"; echo
curl -s -H "X-Api-Key: $KEY" "$BASE/api/partner/events" | tee "$OUT/f06-events.json" | json
echo
curl -s -o "$OUT/f06-invalid.json" -w "partner_invalid=%{http_code}\n" \
  -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"buyerEmail":"x","cardNumber":"123"}' \
  "$BASE/api/partner/events/$EVENT_ID/purchases"
cat "$OUT/f06-invalid.json"; echo
curl -s -o "$OUT/f06-missing.json" -w "partner_missing=%{http_code}\n" \
  -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"buyerEmail":"ok@parceiro.local","cardNumber":"4111111111110001"}' \
  "$BASE/api/partner/events/999999/purchases"
cat "$OUT/f06-missing.json"; echo

echo "== F03/F04 purchase pending then confirm =="
BUY=$(curl -s -D "$OUT/f03-web-buy.headers" -o /dev/null -w "%{http_code}" -b "$COOKIE_P" \
  -X POST "$BASE/events/$EVENT_ID/purchase" --data-urlencode "cardNumber=4111111111110001")
echo "web_buy=$BUY"
curl -s -b "$COOKIE_P" "$BASE/tickets" > "$OUT/f03-tickets-pending.html"
grep -E "Eval Show|Pendente|Confirmado|CAT-" "$OUT/f03-tickets-pending.html" | head

PARTNER_BUY=$(curl -s -w "\n%{http_code}" -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"buyerEmail":"eval@parceiro.local","cardNumber":"4111111111110001"}' \
  "$BASE/api/partner/events/$EVENT_ID/purchases")
echo "$PARTNER_BUY" | tee "$OUT/f06-buy.txt"
TICKET_ID=$(echo "$PARTNER_BUY" | python3 -c 'import sys,json; print(json.loads(sys.stdin.read().splitlines()[0])["ticketId"])')
CODE=$(echo "$PARTNER_BUY" | python3 -c 'import sys,json; print(json.loads(sys.stdin.read().splitlines()[0])["code"])')
echo "partner_ticket=$TICKET_ID code=$CODE"
curl -s -H "X-Api-Key: $KEY" "$BASE/api/partner/tickets/$TICKET_ID" | tee "$OUT/f04-ticket-pending.json"; echo

echo "waiting gateway default window..."
for i in $(seq 1 20); do
  STATUS=$(curl -s -H "X-Api-Key: $KEY" "$BASE/api/partner/tickets/$TICKET_ID" | python3 -c 'import json,sys; print(json.load(sys.stdin)["status"])')
  echo "poll_$i=$STATUS"
  if [[ "$STATUS" != "pending" ]]; then break; fi
  sleep 0.5
done
curl -s -H "X-Api-Key: $KEY" "$BASE/api/partner/tickets/$TICKET_ID" | tee "$OUT/f04-ticket-final.json"; echo

echo "== F04 decline frees seat =="
DECLINE=$(curl -s -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"buyerEmail":"decline@parceiro.local","cardNumber":"4111111111110002"}' \
  "$BASE/api/partner/events/$EVENT_ID/purchases")
echo "$DECLINE" | tee "$OUT/f04-decline-buy.json"
DECLINE_ID=$(echo "$DECLINE" | python3 -c 'import json,sys; print(json.load(sys.stdin)["ticketId"])')
for i in $(seq 1 20); do
  STATUS=$(curl -s -H "X-Api-Key: $KEY" "$BASE/api/partner/tickets/$DECLINE_ID" | python3 -c 'import json,sys; print(json.load(sys.stdin)["status"])')
  echo "decline_poll_$i=$STATUS"
  if [[ "$STATUS" != "pending" ]]; then break; fi
  sleep 0.5
done

echo "== F05 check-in messages =="
WEB_CODE=$(grep -o 'CAT-[A-F0-9]*' "$OUT/f03-tickets-pending.html" | head -1)
# refresh tickets after confirm
sleep 1
curl -s -b "$COOKIE_P" "$BASE/tickets" > "$OUT/f03-tickets-final.html"
WEB_CODE=$(grep -o 'CAT-[A-F0-9]*' "$OUT/f03-tickets-final.html" | head -1)
echo "web_code=$WEB_CODE"

curl -s -b "$COOKIE_A" -X POST "$BASE/organizer/events/$EVENT_ID/checkin" --data-urlencode "code=CAT-NAOEXISTE" > "$OUT/f05-invalid.html"
grep -o "Ingresso inválido para este evento" "$OUT/f05-invalid.html" | head -1

# pending check-in on a slow card
SLOW=$(curl -s -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"buyerEmail":"slow@parceiro.local","cardNumber":"4111111111110003"}' \
  "$BASE/api/partner/events/$EVENT_ID/purchases")
SLOW_CODE=$(echo "$SLOW" | python3 -c 'import json,sys; print(json.load(sys.stdin)["code"])')
curl -s -b "$COOKIE_A" -X POST "$BASE/organizer/events/$EVENT_ID/checkin" --data-urlencode "code=$SLOW_CODE" > "$OUT/f05-pending.html"
grep -o "Ingresso não confirmado" "$OUT/f05-pending.html" | head -1

curl -s -b "$COOKIE_A" -X POST "$BASE/organizer/events/$EVENT_ID/checkin" --data-urlencode "code=$WEB_CODE" > "$OUT/f05-ok.html"
grep -o "Entrada liberada" "$OUT/f05-ok.html" | head -1
curl -s -b "$COOKIE_A" -X POST "$BASE/organizer/events/$EVENT_ID/checkin" --data-urlencode "code=$WEB_CODE" > "$OUT/f05-used.html"
grep -o "Ingresso já utilizado" "$OUT/f05-used.html" | head -1

curl -s -b "$COOKIE_A" "$BASE/organizer/events/$EVENT_ID" > "$OUT/f05-dashboard.html"
python3 - <<PY
from html.parser import HTMLParser
from pathlib import Path
html = Path("$OUT/f05-dashboard.html").read_text()
for label in ["Confirmados", "Pendentes", "Check-ins", "Vagas disponíveis", "Receita", "Estornados"]:
    print(label, "present" if label in html else "MISSING")
PY

echo "== F03 sold out message after filling remaining seats =="
# fill remaining with 0003 pending to occupy
for i in 1 2 3 4 5; do
  curl -s -o /tmp/fill.json -w "fill_$i=%{http_code}\n" -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
    -d "{\"buyerEmail\":\"fill$i@parceiro.local\",\"cardNumber\":\"4111111111110003\"}" \
    "$BASE/api/partner/events/$EVENT_ID/purchases" || true
done
curl -s "$BASE/events/$EVENT_ID" > "$OUT/f03-soldout.html"
grep -o "Ingressos esgotados" "$OUT/f03-soldout.html" | head -1
curl -s -o "$OUT/f06-soldout.json" -w "partner_soldout=%{http_code}\n" \
  -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"buyerEmail":"late@parceiro.local","cardNumber":"4111111111110001"}' \
  "$BASE/api/partner/events/$EVENT_ID/purchases"
cat "$OUT/f06-soldout.json"; echo

echo "== F05/F02 cancel =="
curl -s -o /dev/null -w "cancel=%{http_code}\n" -b "$COOKIE_A" -X POST "$BASE/organizer/events/$EVENT_ID/cancel"
curl -s -b "$COOKIE_A" -X POST "$BASE/organizer/events/$EVENT_ID/checkin" --data-urlencode "code=$WEB_CODE" > "$OUT/f05-cancelled.html"
grep -o "Evento cancelado" "$OUT/f05-cancelled.html" | head -1
curl -s -o "$OUT/f06-after-cancel.json" -w "buy_after_cancel=%{http_code}\n" \
  -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"buyerEmail":"after@parceiro.local","cardNumber":"4111111111110001"}' \
  "$BASE/api/partner/events/$EVENT_ID/purchases"
cat "$OUT/f06-after-cancel.json"; echo
curl -s -H "X-Api-Key: $KEY" "$BASE/api/partner/tickets/$TICKET_ID" | tee "$OUT/f06-ticket-after-cancel.json"; echo

echo "== missing ticket =="
curl -s -o "$OUT/f06-ticket-missing.json" -w "ticket_missing=%{http_code}\n" \
  -H "X-Api-Key: $KEY" "$BASE/api/partner/tickets/999999"
cat "$OUT/f06-ticket-missing.json"; echo

echo "EVAL_DONE event=$EVENT_ID"
