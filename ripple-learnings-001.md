# Tide Pack Learnings — Ripple Wallet Integration

Reusable lessons from integrating Tide into a vanilla AngularJS cryptocurrency wallet.

---

## L-01: Vanilla JS / No-Build-System Apps Need a Bundling Strategy

**What the pack got wrong**: The framework-matrix's "Vanilla JS" section assumes `npm install @tidecloak/js` + a module bundler. Apps with no build system (plain `<script>` tags) have no documented path for including the SDK.

**Lowest layer to patch**: `canon/framework-matrix.md` — add a "No Build System" subsection under Vanilla JS explaining the esbuild/IIFE bundle approach.

**Pattern discovered**: Use esbuild to bundle `@tidecloak/js` into an IIFE that exposes `window.TideSDK.IAMService`. One-time build step, preserves the static HTML architecture.

```bash
esbuild src/tide-entry.js --bundle --format=iife --global-name=TideSDK --outfile=lib/tidecloak-bundle.js --platform=browser
```

**Regression test**: Verify that `@tidecloak/js@0.13.23` bundles successfully with esbuild for browser IIFE format without errors.

---

## L-02: Ed25519 VVK Enables Direct Blockchain Transaction Signing

**What the pack got wrong**: The `policy-governed-signing` scenario focuses on SSH/document signing. It does not address blockchain transaction signing where the ORK-produced Ed25519 signature must be compatible with an external protocol (e.g., XRP uses Ed25519 with `0xED` prefix for public keys).

**Lowest layer to patch**: `reference-apps/policy-governed-signing/manifest.yaml` — add `blockchain-signing` to `match_keywords`. Consider a new scenario `blockchain-wallet` or extend the existing one.

**Key insight**: If the Tide VVK uses Ed25519, the VVK public key can derive a blockchain address (XRP, Solana, etc.) and ORK threshold signing can produce protocol-compatible signatures. This eliminates the need for E2EE of private keys — the private key simply never exists.

**Anti-pattern to forbid**: Do not default to "encrypt the blockchain private key with Tide E2EE" when the VVK curve matches the blockchain's signature scheme. Threshold signing is strictly superior — it achieves I-01 (never-whole-key) at the cryptographic level rather than just encrypting a whole key at rest.

**Open question (GAP)**: Does the Tide VVK always use Ed25519, or is the curve configurable per realm? If configurable, the JWK `crv` field must be checked before assuming blockchain compatibility. The adapter JWK `kty` should be `OKP` with `crv: Ed25519` for this to work.

---

## L-03: Scenario Resolver Has No Path for Blockchain/Cryptocurrency Wallets

**What the pack got wrong**: `tide_choose_scenario` returns no match for "cryptocurrency wallet" or "blockchain transaction signing." The closest match (`policy-governed-signing`) requires manual selection.

**MCP routing correction**: Add match keywords to `policy-governed-signing`: `blockchain`, `cryptocurrency`, `wallet signing`, `transaction signing`, `xrp`, `solana`, `ethereum`.

**Or**: Create a new scenario `blockchain-wallet` that combines auth + threshold signing for blockchain protocols where VVK curve matches.

---

## L-04: AngularJS / Legacy Framework Integration Not Covered

**What the pack got wrong**: All playbooks target Next.js or React. No playbook exists for AngularJS, jQuery, or other legacy frameworks. The framework-matrix Vanilla JS section is close but assumes module bundler availability.

**Lowest layer to patch**: Add a playbook `add-auth-vanillajs-legacy` that covers:
1. Bundling `@tidecloak/js` for `<script>` tag inclusion
2. Wrapping IAMService in the framework's service/factory pattern
3. Adding auth gates without React/Next.js patterns

**Scenario/MCP routing**: When `package.json` lists `angularjs`, `angular` (1.x), `backbone`, `ember`, or has no framework dependency, route to vanilla JS guidance rather than failing to match.

---

## L-05: XRP Address Derivation from VVK Public Key

**Pattern discovered** (ASSUMED — needs runtime validation):

1. Extract Ed25519 public key from `tidecloak.json` JWK: `keys[0].x` (base64url, 32 bytes)
2. Prefix with `0xED` to form 33-byte XRP Ed25519 public key
3. SHA-256 → RIPEMD-160 → 20-byte account ID
4. Base58Check encode with XRP alphabet and `0x00` prefix → XRP address

This address must be funded on the XRP ledger before transactions can be submitted.

**Bug found**: The manual base58check encoding using `sjcl` + `base58.encode_check` produced incorrect addresses. The fix is to use ripplelib's `UInt160.from_bytes(accountIdBytes).to_json()` which handles XRP's specific base58 alphabet and check encoding correctly.

**Regression test**: VVK public key `l317YPdkY46Rg_XIcAfKN8IcxcNAIspSfi2tMlHlx44` must derive to `rBZRUujVoeMExNGiKvD3gnih4c9HdBoizk`. Verify against the `xrpl` npm package's `encodeAccountID`.

---

## L-06: IAMService Is a Singleton Instance, Not a Class

**What the pack got wrong**: The framework-matrix Vanilla JS section shows `IAMService.getInstance()`. In the actual `@tidecloak/js@0.13.23` bundle, `IAMService` is exported as a **pre-instantiated singleton** — `new IAMService()` is called internally and the instance is the default export. Calling `.getInstance()` throws `is not a function`.

**Lowest layer to patch**: `canon/framework-matrix.md` — Vanilla JS section. Replace `IAMService.getInstance()` with direct usage of the `IAMService` import (it IS the instance).

**Anti-pattern to forbid**: Do not call `IAMService.getInstance()` — call methods directly on the imported `IAMService` object.

**Regression test**: `typeof IAMService.initIAM === 'function'` should be true. `typeof IAMService.getInstance` should be `'undefined'`.

---

## L-07: initIAM Expects Full Adapter JSON, Not {url, realm, clientId}

**What the pack got wrong**: The framework-matrix Vanilla JS section shows `iam.initIAM({ url: '...', realm: '...', clientId: '...' })`. In practice, `initIAM` calls `loadConfig(config)` which reads `config["auth-server-url"]`, `config.realm`, `config.resource` (not `clientId`), `config.vendorId`, `config.homeOrkUrl`, and `config["client-origin-auth-" + origin]`. Passing `{url, realm, clientId}` results in `undefined` for all fields — the SDK constructs `undefined/protocol/openid-connect/...` URLs.

**Lowest layer to patch**: `canon/framework-matrix.md` — Vanilla JS IAMService Initialization section. Replace the example with passing the full parsed `tidecloak.json` object directly.

**Correct pattern**:
```js
var config = JSON.parse(xhr.responseText); // full tidecloak.json
iam.initIAM(config);
```

**Anti-pattern to forbid**: Do not destructure/remap adapter JSON fields into `{url, realm, clientId}` for `initIAM`. Pass the full adapter object.

**Regression test**: After `initIAM(config)`, verify `iam._tc` is not null and `iam._tc.authServerUrl` does not contain `undefined`.

---

## L-13: Forseti Contract Sandbox API Differs From Documentation

**What the pack got wrong**: The `contracts/` examples and scenario docs show `using System; using Tide.Ork.Classes.Forseti;` and direct parameter types like `byte[] data`, `DokenDto[] approvers`, `DokenDto executor`. The actual ORK sandbox:

1. **No `using` statements** — all types are globally available
2. **Class must be named `Contract`** (not a custom name) and implement `IAccessPolicy`
3. **Method signatures use context objects**: `ValidateData(DataContext ctx)`, `ValidateApprovers(ApproversContext ctx)`, `ValidateExecutor(ExecutorContext ctx)`
4. **Access data via context**: `ctx.Data`, `ctx.Dokens`, `ctx.Doken`
5. **`PolicyDecision.Allow()`** not `PolicyDecision.Approve()`
6. **`[PolicyParam(Required = true, Description = "...")]`** not bare `[PolicyParam]`
7. **Fluent Decision API**: `Decision.Require(...).RequireAnyWithRole(...)` not separate calls
8. **Contract ID is uppercase hex** SHA-512 hash of source

**Correct using statement**: `using Ork.Forseti.Sdk;` — this is the only Tide-specific namespace needed. Also include `using System;`, `using System.Collections.Generic;`, `using System.Text;` for standard library access.

**Lowest layer to patch**: `canon/framework-matrix.md` Forseti section, `reference-apps/policy-governed-signing/role-policy-matrix.md`, and all contract examples.

**Anti-pattern to forbid**: Do not use `using Tide.Ork.Classes.Forseti;` or `using Tide.Forseti;` — these namespaces do not exist. The correct namespace is `Ork.Forseti.Sdk`.

---

## L-14: XRP Ed25519 Signs Raw Bytes, Not SHA-512Half Hash

**What went wrong**: Used `transaction.signingHash()` which returns the SHA-512Half of (prefix + serialized tx). For secp256k1, XRP signs this hash. But Ed25519 does its own internal SHA-512 — so the input must be the **raw bytes**: `HASH_TX_SIGN prefix (0x53545800, 4 bytes big-endian) + serialized unsigned transaction`.

**Symptom**: XRP network returns `Invalid signature` even though the ORK produced a valid 64-byte Ed25519 signature. The signature was over the wrong data.

**Correct pattern**:
```js
var serialized = transaction.serialize();
var serializedBytes = hexToBytes(serialized.to_hex());
var prefix = new Uint8Array([0x53, 0x54, 0x58, 0x00]); // HASH_TX_SIGN
var rawSigningData = concat(prefix, serializedBytes);
// Send rawSigningData to ORK, NOT signingHash()
```

**Anti-pattern**: Do not use `signingHash()` for Ed25519 threshold signing — it pre-hashes, causing double-hashing.

---

## L-15: ripplelib requestSubmit Pattern

**What went wrong**: Tried `remote.request({command: 'submit', tx_blob: blob}, callback)` — throws "Argument is not a Request". Also tried `submitRequest.request(callback)` — callback never fires.

**Correct pattern** (from existing `txSubmit` in the wallet):
```js
var submitRequest = remote.requestSubmit();
submitRequest.tx_blob(blob);
submitRequest.once('success', function (res) { ... });
submitRequest.once('error', function (err) { ... });
submitRequest.broadcast().request();
```

---

## L-16: Stored Policy Must Be policy.toBytes() With VVK Signature Attached

**What went wrong**: Stored the raw `executeSignRequest` result (which is the VVK signature array) as the policy data. The ORK expects the full Policy object serialized via `policy.toBytes()` with `policy.signature` set to the VVK signature.

**Correct pattern**:
```js
var result = await tc.executeSignRequest(signRequest);
var sigBytes = result[0]; // Uint8Array(64) — VVK signature
policy.signature = new TideMemory(sigBytes.length);
policy.signature.set(sigBytes);
var signedPolicyData = policy.toBytes(); // THIS is what gets stored and attached to signing requests
```

---

## L-17: Admin Policy Endpoint Is Public But Has No CORS Headers

**Endpoint**: `GET {realm-url}/tide-policy-resources/admin-policy`

Returns base64-encoded admin policy bytes. Required for every `Policy:1` auth flow request. However, it does not set CORS headers, so browser apps on a different origin cannot fetch it directly. Workaround: fetch server-side during init and save as a local file (e.g., `admin-policy.b64`).

---

## L-08: createTideRequest Takes Pre-Encoded Uint8Array, Not a JSON Object

**What the pack got wrong**: The framework-matrix and scenario docs show `tc.createTideRequest({ contract, modelName, authFlow, authorizer, challengeData })` as if it takes a JSON config object. In reality, `createTideRequest(encodedRequest)` takes a single `Uint8Array` parameter — a pre-encoded `BaseTideRequest` built via `Models.BaseTideRequest` from `@tideorg/js`.

**Lowest layer to patch**: `canon/framework-matrix.md` — Forseti signing section. Document the actual `BaseTideRequest` construction and encoding flow.

**Correct pattern**:
```js
var Models = TideSDK.Models; // exposed from @tidecloak/js
var BaseTideRequest = Models.BaseTideRequest;

var request = new BaseTideRequest(name, version, authFlow, draftData);
request.addAuthorizer(dokenBytes);
var encoded = request.encode();
var signRequest = await tc.createTideRequest(encoded);
var result = await tc.executeSignRequest(signRequest);
```

**Anti-pattern to forbid**: Do not pass a plain JS object `{ contract, modelName, ... }` to `createTideRequest` — it causes "Insufficient data to read" because the SDK tries to deserialize the object as a `Uint8Array`.

**Regression test**: `typeof tc.createTideRequest === 'function'` and first parameter must be `Uint8Array`.

---

## L-08b: Custom Model ID Format Is Custom<Name>:Custom<Version>, Not BasicCustomName

**What the pack got wrong**: The scenario docs and role-policy-matrix show `BasicCustom<Name>:BasicCustom<Version>` as the model ID format. The actual ORK-side regex is `/^Custom<(.*)>$/` — meaning the name field must be literally `Custom<RippleTx>` and version `Custom<1>`, producing model ID `Custom<RippleTx>:Custom<1>`.

**Lowest layer to patch**: `reference-apps/policy-governed-signing/role-policy-matrix.md` — fix the model ID format documentation.

**Correct pattern**: `name='Custom<X>'`, `version='Custom<Y>'` → model ID `Custom<X>:Custom<Y>`.

**Anti-pattern**: Do not use `BasicCustomX` without angle brackets — both client and ORK need angle brackets.

**Additional finding**: The client-side `ModelRegistry` uses regex `/^Custom<(.*)>$/` to identify custom models, while the ORK accepts `BasicCustom<X>`. For policy creation, use the `Policy:1` model which has a registered `PolicySignRequestBuilder` on the client side. The `Policy:1` model's `authFlow: Policy:1` requires a pre-existing admin policy to be attached, creating a chicken-and-egg problem for fresh realms.

---

## L-11: PolicyParameters Constructor Requires Map-Compatible Entries, Not Plain Object

**What the pack got wrong**: Not documented. `new Policy({ params: { key: value } })` throws "object is not iterable" because `PolicyParameters` constructor calls `new Map(data)` which needs `[key, value]` pairs.

**Correct pattern**: `params: [['Role', 'tx:ripple'], ['Resource', 'myapp'], ...]`

---

## L-12: Forseti Policy Creation Flow — Full Discovery

**What the pack got wrong**: The `policy-governed-signing` scenario describes policy creation at a high level but omits critical implementation details for browser-based policy creation.

### Admin Policy Endpoint (L-12a)

The admin policy is available from a **public, unauthenticated** endpoint:
```
GET {realm-url}/tide-policy-resources/admin-policy
```
Returns base64-encoded policy bytes. This must be attached to every `Policy:1` request via `request.policy`. Without it, the ORK rejects with "Model does not have a policy passed with it".

**Lowest layer to patch**: `canon/framework-matrix.md` and `reference-apps/policy-governed-signing/bootstrap-sequence.md` — document the admin policy endpoint.

**CORS caveat**: This endpoint does not set CORS headers. Browser apps must fetch it server-side or save it as a local file during init.

### Policy keyId Is vendorId, Not clientId (L-12b)

**What the pack got wrong**: Not documented which field to use as `keyId` in the `Policy` constructor.

**Correct value**: `keyId` must be the `vendorId` from `tidecloak.json`, NOT the `resource`/clientId. Using the wrong value causes "Policy referenced wrong user/key id" from the ORK.

**Lowest layer to patch**: `reference-apps/policy-governed-signing/role-policy-matrix.md` — clarify that keyId = vendorId.

### PolicySignRequest Model ID Is "Policy:1" (L-12c)

For creating new policies via the enclave approval flow, use model name `Policy` and version `1`. This matches the client-side `PolicySignRequestBuilder` in the `ModelRegistry`. Do NOT use `BasicCustom<X>` for policy creation — that's for signing requests.

### PolicySignRequest Draft Structure (L-12d)

The draft for a `Policy:1` request contains:
- `draft[0]` = `policy.toBytes()` (the Policy object with contract ID, params, approval/execution types)
- `draft[1]` = contract transport: `TideMemory.CreateFromArray([contractType("forseti"), [emptyBytes, [sourceCode, entryType("Contract")]]])`

### Complete Policy Creation Flow (L-12e)

1. Fetch admin policy: `GET {realm-url}/tide-policy-resources/admin-policy`
2. Compute contract ID: SHA-512 hash of C# contract source (hex-encoded)
3. Build `Policy` object with version `"3"`, contractId, modelId `"BasicCustom<X>:BasicCustom<Y>"`, keyId = vendorId, approvalType, executionType, params (as Map-compatible entries)
4. Build contract transport via `TideMemory.CreateFromArray`
5. Build `BaseTideRequest` with name `"Policy"`, version `"1"`, authFlow `"Policy:1"`, draft = `[policyBytes, contractTransport]`
6. Attach admin policy: `request.policy = adminPolicyBytes`
7. Attach doken: `request.addAuthorizer(dokenBytes)`
8. Encode and send: `tc.createTideRequest(request.encode())`
9. Request approval: `tc.requestTideOperatorApproval(...)` — shows enclave popup
10. Execute: `tc.executeSignRequest(approvedRequest)` — commits to ORK network

---

## L-09: Transaction.signingData() Does Not Exist in ripplelib

**What the pack assumed**: ripplelib transactions have a `signingData()` method to get the bytes-to-sign. This method does not exist.

**Correct API**: Use `transaction.signingHash()` which returns the SHA-512Half of (HASH_TX_SIGN prefix + serialized unsigned tx) as a hex string. For Ed25519 XRP signing, sign this 32-byte hash.

**Also**: `transaction.complete()` requires a local secret to be set via `remote.setSecret()`. For threshold signing where no local secret exists, bypass `complete()` and manually fill Fee, Sequence, and LastLedgerSequence from the remote.

---

## L-10: XRP Address Derivation — UInt160.to_json() Returns Hex, Not Base58

**What happened**: Using `UInt160.from_bytes(accountIdBytes).to_json()` returns the raw 20-byte hex string, not the base58check-encoded XRP address.

**Correct pattern**: Use `ripple.Base.encode_check(0, accountIdBytes)` where `0` is `VER_ACCOUNT_ID`. This produces the correct base58check-encoded XRP address with the XRP-specific alphabet.
