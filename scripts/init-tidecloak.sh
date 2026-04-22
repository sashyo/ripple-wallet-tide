#!/bin/bash
# =============================================================================
# Ripple Wallet — TideCloak Auto-Initialization
#
# Bootstraps TideCloak with:
#   - Realm + client for the ripple wallet
#   - Tide licensing + IGA
#   - Admin user creation + invite link
#   - tx:ripple signing role for threshold XRP transaction signing
#   - Adapter JSON export (tidecloak.json)
#
# Usage:
#   chmod +x scripts/init-tidecloak.sh
#   ./scripts/init-tidecloak.sh
#
# Override defaults:
#   TIDECLOAK_URL=http://localhost:9080 ADMIN_EMAIL=you@co.com ./scripts/init-tidecloak.sh
# =============================================================================

set -u
# Not using set -e or pipefail: curl failures are handled explicitly.
# pipefail causes silent exits when approve_and_commit subshells encounter
# HTTP errors from sign/commit endpoints.

TIDECLOAK_URL="${TIDECLOAK_URL:-http://localhost:8080}"
CLIENT_APP_URL="${CLIENT_APP_URL:-http://localhost:3000}"
REALM_NAME="ripple-wallet"
CLIENT_NAME="ripple-wallet-client"
ADMIN_EMAIL="${ADMIN_EMAIL:-admin@ripple-wallet.local}"
ADAPTER_OUTPUT="./tidecloak.json"
# Image: "dev" (local-only, no ORK network) or "staging" (connected to Tide test ORKs)
# Staging is required for threshold signing (Forseti) and E2EE.
TIDE_IMAGE="${TIDE_IMAGE:-staging}"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

info()  { echo -e "${GREEN}[INFO]${NC} $1"; }
warn()  { echo -e "${YELLOW}[WARN]${NC} $1"; }
error() { echo -e "${RED}[ERROR]${NC} $1"; exit 1; }

# --- Helper: get admin token (refreshed before each call group) ---
get_token() {
  local token
  token=$(curl -sf -X POST "$TIDECLOAK_URL/realms/master/protocol/openid-connect/token" \
    -H "Content-Type: application/x-www-form-urlencoded" \
    -d "username=admin&password=password&grant_type=password&client_id=admin-cli" \
    | jq -r '.access_token')
  if [ -z "$token" ] || [ "$token" = "null" ]; then
    error "Failed to obtain admin token. Is TideCloak running at $TIDECLOAK_URL?"
  fi
  echo "$token"
}

# --- Helper: approve and commit all change requests of a given type ---
approve_and_commit() {
  local TYPE=$1
  local TOKEN
  TOKEN="$(get_token)"
  local requests
  requests=$(curl -sf "$TIDECLOAK_URL/admin/realms/$REALM_NAME/tide-admin/change-set/$TYPE/requests" \
    -H "Authorization: Bearer $TOKEN" 2>/dev/null || echo "[]")

  local count
  count=$(echo "$requests" | jq 'length')
  if [ "$count" = "0" ]; then
    info "No pending $TYPE change requests."
    return
  fi

  info "Approving $count $TYPE change request(s)..."
  # Use for loop instead of pipe to avoid subshell/pipefail issues
  local i=0
  while [ $i -lt "$count" ]; do
    local id cst at payload
    id=$(echo "$requests" | jq -r ".[$i].draftRecordId")
    cst=$(echo "$requests" | jq -r ".[$i].changeSetType")
    at=$(echo "$requests" | jq -r ".[$i].actionType")
    payload="{\"changeSetId\":\"$id\",\"changeSetType\":\"$cst\",\"actionType\":\"$at\"}"

    TOKEN="$(get_token)"
    curl -s -X POST "$TIDECLOAK_URL/admin/realms/$REALM_NAME/tide-admin/change-set/sign" \
      -H "Authorization: Bearer $TOKEN" \
      -H "Content-Type: application/json" -d "$payload" > /dev/null 2>&1 || true
    curl -s -X POST "$TIDECLOAK_URL/admin/realms/$REALM_NAME/tide-admin/change-set/commit" \
      -H "Authorization: Bearer $TOKEN" \
      -H "Content-Type: application/json" -d "$payload" > /dev/null 2>&1 || true
    i=$((i + 1))
  done
}

# ===========================================================================
# Step 0: Clean up previous state
# ===========================================================================
info "Cleaning up previous TideCloak state..."
docker stop tidecloak 2>/dev/null || true
docker rm tidecloak 2>/dev/null || true
mkdir -p ./data
sudo rm -f ./data/keycloakdb* 2>/dev/null || true
sudo chown -R 1000:1000 ./data 2>/dev/null || true

if lsof -i :8080 >/dev/null 2>&1; then
  error "Port 8080 is already in use. Stop the existing service or set TIDECLOAK_URL to a different port."
fi

# ===========================================================================
# Step 1: Start TideCloak container
# ===========================================================================
info "Starting TideCloak container (tideorg/tidecloak-dev)..."
sudo docker run -d --name tidecloak \
  -v "$(pwd)/data:/opt/keycloak/data/h2" \
  -p 8080:8080 \
  -e KC_BOOTSTRAP_ADMIN_USERNAME=admin \
  -e KC_BOOTSTRAP_ADMIN_PASSWORD=password \
  tideorg/tidecloak-dev:latest || error "Docker failed to start."

# ===========================================================================
# Step 2: Wait for TideCloak readiness
# ===========================================================================
info "Waiting for TideCloak to be ready..."
for i in {1..30}; do
  if curl -sf "$TIDECLOAK_URL" > /dev/null 2>&1; then
    info "TideCloak is ready."
    break
  fi
  if [ "$i" = "30" ]; then
    error "TideCloak did not become ready in time. Check: docker logs tidecloak"
  fi
  sleep 5
done

# ===========================================================================
# Step 3: Create realm from template
# ===========================================================================
info "Creating realm '$REALM_NAME' from template..."
TOKEN="$(get_token)"
curl -sf -X POST "$TIDECLOAK_URL/admin/realms" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  --data-binary @realm.json > /dev/null
info "Realm created."

# ===========================================================================
# Step 4: Initialize Tide realm (licensing) + enable IGA
# ===========================================================================
info "Initializing Tide realm (licensing)..."
TOKEN="$(get_token)"
curl -sf -X POST "$TIDECLOAK_URL/admin/realms/$REALM_NAME/vendorResources/setUpTideRealm" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  --data-urlencode "email=$ADMIN_EMAIL" \
  --data-urlencode "isRagnarokEnabled=true" > /dev/null
info "Tide realm licensed."

info "Enabling IGA..."
TOKEN="$(get_token)"
curl -sf -X POST "$TIDECLOAK_URL/admin/realms/$REALM_NAME/tide-admin/toggle-iga" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  --data-urlencode "isIGAEnabled=true" > /dev/null
info "IGA enabled."

# ===========================================================================
# Step 5: Approve client change requests
# ===========================================================================
sleep 2
approve_and_commit clients

# ===========================================================================
# Step 6: Create admin user
# ===========================================================================
info "Creating admin user..."
TOKEN="$(get_token)"
curl -sf -X POST "$TIDECLOAK_URL/admin/realms/$REALM_NAME/users" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"admin\",\"email\":\"$ADMIN_EMAIL\",\"enabled\":true}" > /dev/null

sleep 2
approve_and_commit users

# ===========================================================================
# Step 7: Assign tide-realm-admin role
# ===========================================================================
info "Assigning tide-realm-admin role..."
TOKEN="$(get_token)"
USER_ID=$(curl -sf "$TIDECLOAK_URL/admin/realms/$REALM_NAME/users?username=admin" \
  -H "Authorization: Bearer $TOKEN" | jq -r '.[0].id')

[ -z "$USER_ID" ] || [ "$USER_ID" = "null" ] && error "Admin user not found. Change request may not be committed."

TOKEN="$(get_token)"
RM_CLIENT_UUID=$(curl -sf "$TIDECLOAK_URL/admin/realms/$REALM_NAME/clients?clientId=realm-management" \
  -H "Authorization: Bearer $TOKEN" | jq -r '.[0].id')

ROLE_JSON=$(curl -sf "$TIDECLOAK_URL/admin/realms/$REALM_NAME/clients/$RM_CLIENT_UUID/roles/tide-realm-admin" \
  -H "Authorization: Bearer $TOKEN")

echo "$ROLE_JSON" | jq -e '.error' > /dev/null 2>&1 && error "tide-realm-admin role not found."

TOKEN="$(get_token)"
curl -sf -X POST "$TIDECLOAK_URL/admin/realms/$REALM_NAME/users/$USER_ID/role-mappings/clients/$RM_CLIENT_UUID" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "[$ROLE_JSON]" > /dev/null

# ===========================================================================
# Step 8: Assign tx:ripple signing role to admin
# ===========================================================================
info "Assigning tx:ripple signing role..."
TOKEN="$(get_token)"
APP_CLIENT_UUID=$(curl -sf "$TIDECLOAK_URL/admin/realms/$REALM_NAME/clients?clientId=$CLIENT_NAME" \
  -H "Authorization: Bearer $TOKEN" | jq -r '.[0].id')

TX_ROLE_JSON=$(curl -sf "$TIDECLOAK_URL/admin/realms/$REALM_NAME/clients/$APP_CLIENT_UUID/roles/tx:ripple" \
  -H "Authorization: Bearer $TOKEN")

if echo "$TX_ROLE_JSON" | jq -e '.error' > /dev/null 2>&1; then
  warn "tx:ripple role not found (may need to be created after IGA approval). Skipping."
else
  TOKEN="$(get_token)"
  curl -sf -X POST "$TIDECLOAK_URL/admin/realms/$REALM_NAME/users/$USER_ID/role-mappings/clients/$APP_CLIENT_UUID" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d "[$TX_ROLE_JSON]" > /dev/null
fi

# ===========================================================================
# Step 9: Generate invite link
# ===========================================================================
info "Generating admin invite link..."
TOKEN="$(get_token)"
INVITE_LINK=$(curl -sf -X POST \
  "$TIDECLOAK_URL/admin/realms/$REALM_NAME/tideAdminResources/get-required-action-link?userId=$USER_ID&lifespan=43200" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '["link-tide-account-action"]')

echo ""
echo -e "${YELLOW}=============================================${NC}"
echo -e "${YELLOW}  Open this link in your browser to link${NC}"
echo -e "${YELLOW}  your admin Tide account:${NC}"
echo ""
echo -e "  $INVITE_LINK"
echo ""
echo -e "${YELLOW}=============================================${NC}"
echo ""

# ===========================================================================
# Step 10: Wait for account linking
# ===========================================================================
info "Waiting for admin to link Tide account (polling every 5s)..."
while true; do
  TOKEN="$(get_token)"
  KEY=$(curl -sf "$TIDECLOAK_URL/admin/realms/$REALM_NAME/users?username=admin" \
    -H "Authorization: Bearer $TOKEN" | jq -r '.[0].attributes.tideUserKey[0] // empty')
  if [ -n "$KEY" ]; then
    info "Admin Tide account linked."
    break
  fi
  sleep 5
done

# ===========================================================================
# Step 11: Approve remaining change requests
# ===========================================================================
sleep 2
approve_and_commit users
approve_and_commit roles
approve_and_commit clients

# ===========================================================================
# Step 12: Configure IdP domain + sign settings
# ===========================================================================
info "Configuring IdP settings..."
TOKEN="$(get_token)"
INST=$(curl -s "$TIDECLOAK_URL/admin/realms/$REALM_NAME/identity-provider/instances/tide" \
  -H "Authorization: Bearer $TOKEN")
if echo "$INST" | jq -e '.alias' > /dev/null 2>&1; then
  UPDATED=$(echo "$INST" | jq --arg d "$CLIENT_APP_URL" '.config.CustomAdminUIDomain=$d')
  curl -s -X PUT "$TIDECLOAK_URL/admin/realms/$REALM_NAME/identity-provider/instances/tide" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" -d "$UPDATED" > /dev/null 2>&1 || warn "Failed to update IdP settings"

  TOKEN="$(get_token)"
  curl -s -X POST "$TIDECLOAK_URL/admin/realms/$REALM_NAME/vendorResources/sign-idp-settings" \
    -H "Authorization: Bearer $TOKEN" > /dev/null 2>&1 || warn "Failed to sign IdP settings"
  info "IdP settings signed."
else
  warn "Tide IdP not found — skipping IdP configuration."
fi

# ===========================================================================
# Step 13: Download admin policy (for Forseti policy creation from browser)
# ===========================================================================
info "Downloading admin policy..."
curl -s "$TIDECLOAK_URL/realms/$REALM_NAME/tide-policy-resources/admin-policy" > ./admin-policy.b64
if [ -s ./admin-policy.b64 ]; then
  info "Admin policy saved to admin-policy.b64 ($(wc -c < ./admin-policy.b64) bytes)"
else
  warn "Admin policy download failed or empty"
fi

# ===========================================================================
# Step 14: Export adapter JSON
# ===========================================================================
info "Exporting adapter JSON..."
TOKEN="$(get_token)"
APP_CLIENT_UUID=$(curl -sf "$TIDECLOAK_URL/admin/realms/$REALM_NAME/clients?clientId=$CLIENT_NAME" \
  -H "Authorization: Bearer $TOKEN" | jq -r '.[0].id')

curl -sf "$TIDECLOAK_URL/admin/realms/$REALM_NAME/vendorResources/get-installations-provider?clientId=$APP_CLIENT_UUID&providerId=keycloak-oidc-keycloak-json" \
  -H "Authorization: Bearer $TOKEN" > "$ADAPTER_OUTPUT"

# ===========================================================================
# Verify
# ===========================================================================
echo ""
info "Verifying adapter config..."
if jq -e '.jwk' "$ADAPTER_OUTPUT" > /dev/null 2>&1; then
  info "jwk: present"
else
  warn "jwk: MISSING — IGA may not be enabled"
fi

JWK_CRV=$(jq -r '.jwk.keys[0].crv // "unknown"' "$ADAPTER_OUTPUT" 2>/dev/null)
info "JWK curve: $JWK_CRV"

if [ "$JWK_CRV" = "Ed25519" ]; then
  info "Ed25519 VVK detected — threshold XRP transaction signing is supported."
  VVK_X=$(jq -r '.jwk.keys[0].x' "$ADAPTER_OUTPUT")
  info "VVK public key (base64url): $VVK_X"
else
  warn "VVK is NOT Ed25519 (got: $JWK_CRV). Threshold XRP signing requires Ed25519."
fi

echo ""
echo -e "${GREEN}=============================================${NC}"
echo -e "${GREEN}  TideCloak setup complete!${NC}"
echo -e "${GREEN}  Adapter config: $ADAPTER_OUTPUT${NC}"
echo -e "${GREEN}  Realm: $REALM_NAME${NC}"
echo -e "${GREEN}  Client: $CLIENT_NAME${NC}"
echo -e "${GREEN}${NC}"
echo -e "${GREEN}  Next steps:${NC}"
echo -e "${GREEN}  1. npm run setup     (build Tide SDK bundle)${NC}"
echo -e "${GREEN}  2. npx http-server . -p 3000${NC}"
echo -e "${GREEN}  3. Open http://localhost:3000${NC}"
echo -e "${GREEN}=============================================${NC}"
