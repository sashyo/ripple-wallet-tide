# Tide Integration — Ripple Wallet

## What Tide Provides

This wallet uses Tide's threshold cryptography for:

1. **Authentication** — Threshold PRISM login (no password hash stored anywhere)
2. **Threshold Transaction Signing** — XRP transactions signed by Tide ORK network via Ed25519 threshold protocol. The private key never exists in complete form on any device (I-01: never-whole-key)
3. **Policy-Governed Transactions** — Forseti contracts validate and authorize each signing request. Multi-admin approval can be required for high-value transactions

## Architecture

```
User -> TideCloak Login (threshold PRISM)
     -> Wallet UI (authenticated)
     -> Sign XRP Transaction
        -> Serialize transaction
        -> Send to Forseti contract on ORK network
        -> ORKs validate via RippleTransactionPolicy
        -> Threshold Ed25519 signature produced
        -> Signature attached to transaction
        -> Submit to XRP ledger
```

The XRP wallet address is derived from the Tide VVK Ed25519 public key (`jwk.keys[0].x` in `tidecloak.json`). This address must be funded on the XRP ledger before transactions can be sent.

## Prerequisites

- Docker (for running TideCloak)
- Node.js 18+ (for building the Tide SDK bundle)
- A funded XRP account at the VVK-derived address

## Setup Steps

### 1. Build the Tide SDK Bundle

```bash
npm run setup
```

This installs `@tidecloak/js` and builds `lib/tidecloak-bundle.js`.

### 2. Start TideCloak

```bash
docker run -d --name tidecloak \
  -p 8080:8080 \
  -e KC_BOOTSTRAP_ADMIN_USERNAME=admin \
  -e KC_BOOTSTRAP_ADMIN_PASSWORD=admin \
  tideorg/tidecloak-dev:latest
```

Wait for readiness:
```bash
curl http://localhost:8080/health/ready
```

### 3. Bootstrap the Realm

Follow the bootstrap sequence:

1. Obtain admin token from master realm
2. Import realm template with `ripple-wallet` realm and client
3. License the realm: `POST /admin/realms/ripple-wallet/vendorResources/setUpTideRealm`
4. Enable IGA: `POST /admin/realms/ripple-wallet/tide-admin/toggle-iga`
5. Create and link admin user
6. Approve all pending change-sets

### 4. Create Signing Role and Policy

1. Create client role `tx:ripple` on the `ripple-wallet-client`
2. Assign the role to users who should be able to sign transactions
3. Approve and commit role change-sets via IGA
4. Create a PolicySignRequest with the `RippleTransactionPolicy` contract (see `contracts/RippleTransactionPolicy.cs`)
5. Sign and commit the policy

### 5. Export Adapter JSON

```bash
# Export from TideCloak admin API
GET /admin/realms/ripple-wallet/vendorResources/get-installations-provider?clientId={clientUUID}&providerId=keycloak-oidc-keycloak-json
```

Save the output to `tidecloak.json` in the project root. Verify it contains:
- `jwk` with an Ed25519 key (the VVK public key)
- `vendorId`
- `homeOrkUrl`

### 6. Fund the VVK-Derived XRP Address

The wallet will display the VVK-derived XRP address on startup (check browser console). Fund this address on the XRP ledger (mainnet or testnet) before attempting transactions.

### 7. Serve the Wallet

Serve the wallet with any static file server:

```bash
npx http-server . -p 3000
```

Navigate to `http://localhost:3000`. You'll see the TideCloak login screen.

## Security Properties

| Property | Mechanism |
|----------|-----------|
| No password stored | Threshold PRISM across ORKs |
| No private key exists | VVK threshold-distributed across ORKs (I-01) |
| Policy-governed signing | Forseti contract validates every transaction |
| Multi-admin approval | IGA quorum for role/policy changes |
| CSP protection | `frame-src '*'` for ORK SWE iframe |

## Files Added/Modified

| File | Purpose |
|------|---------|
| `lib/tidecloak-bundle.js` | Bundled `@tidecloak/js` for browser |
| `js/tidecloak-service.js` | AngularJS service wrapping IAMService |
| `js/tide-transaction-guard.js` | Forseti threshold signing for XRP transactions |
| `contracts/RippleTransactionPolicy.cs` | Forseti contract for XRP validation |
| `tidecloak.json` | TideCloak adapter config (replace placeholders) |
| `silent-check-sso.html` | Required for silent SSO token refresh |
| `index.html` | Added Tide auth UI, CSP, script includes |
| `js/mywallet.js` | Modified to use Tide auth and threshold signing |
| `src/tide-entry.js` | esbuild entry point for SDK bundle |

## Legacy Mode

Non-VVK accounts still work with manual secrets (original behavior). Tide threshold signing only activates when the active account matches the VVK-derived address.
