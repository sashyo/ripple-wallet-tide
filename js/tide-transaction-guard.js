/**
 * Tide Transaction Guard — Forseti-based threshold signing for XRP transactions.
 *
 * Instead of storing XRP private keys, this service uses Tide's ORK network
 * to threshold-sign XRP transactions via Ed25519. The signing key (VVK) never
 * exists in complete form on any single device or server (I-01: never-whole-key).
 *
 * Flow:
 * 1. Extract VVK Ed25519 public key from tidecloak.json JWK (x parameter)
 * 2. Derive XRP account address from VVK public key
 * 3. When signing a transaction, send serialized bytes to Forseti
 * 4. ORKs validate via RippleTransactionPolicy contract, produce threshold Ed25519 signature
 * 5. Attach signature + VVK public key to transaction, submit to XRP network
 *
 * Requires: lib/tidecloak-bundle.js, lib/ripple-1.2.5-min.js loaded first.
 */

walletApp.factory('TideTransactionGuard', ['$q', '$http', 'TideCloakService', function ($q, $http, TideCloakService) {

  var _config = null;
  var _vvkPublicKeyB64url = null; // raw Ed25519 public key (base64url, 32 bytes)
  var _xrpPublicKeyHex = null;   // 0xED + 32 bytes = 33-byte XRP Ed25519 public key (hex)
  var _xrpAddress = null;        // XRP account address derived from VVK

  var SIGNING_ROLE = 'tx:ripple';
  var MODEL_ID = 'BasicCustomRippleTx:BasicCustom1';

  var guard = {

    /**
     * The XRP account address derived from the Tide VVK Ed25519 public key.
     * This is the address that must be funded on the XRP ledger.
     */
    vvkAddress: null,

    /**
     * The 33-byte XRP public key (ED-prefixed) as hex.
     */
    vvkPublicKeyHex: null,

    /**
     * Whether the guard has been initialized with VVK key material.
     */
    ready: false,

    /**
     * Get the Forseti contract source code.
     */
    getContractSource: function () {
      return RIPPLE_TX_CONTRACT;
    },

    /**
     * Get the loaded tidecloak.json config.
     */
    getConfig: function () {
      return _config;
    },

    /**
     * Initialize from tidecloak.json config.
     * Extracts the VVK Ed25519 public key and derives the XRP address.
     */
    init: function () {
      var deferred = $q.defer();

      var xhr = new XMLHttpRequest();
      xhr.open('GET', 'tidecloak.json', true);
      xhr.onload = function () {
        if (xhr.status !== 200) {
          deferred.reject('Failed to load tidecloak.json');
          return;
        }

        try {
          _config = JSON.parse(xhr.responseText);
        } catch (e) {
          deferred.reject('Invalid tidecloak.json');
          return;
        }

        if (!_config.jwk || !_config.jwk.keys || !_config.jwk.keys.length) {
          deferred.reject('Missing jwk in tidecloak.json — re-export adapter with IGA enabled');
          return;
        }

        // Find the Ed25519 (OKP/Ed25519) key
        var edKey = null;
        for (var i = 0; i < _config.jwk.keys.length; i++) {
          var k = _config.jwk.keys[i];
          if (k.kty === 'OKP' && k.crv === 'Ed25519') {
            edKey = k;
            break;
          }
        }

        if (!edKey) {
          deferred.reject('No Ed25519 key found in JWK — Tide VVK must use Ed25519 for XRP signing');
          return;
        }

        _vvkPublicKeyB64url = edKey.x;

        // Guard against placeholder values in tidecloak.json
        if (!_vvkPublicKeyB64url || _vvkPublicKeyB64url.indexOf('REPLACE') !== -1) {
          deferred.reject('tidecloak.json contains placeholder JWK values — run scripts/init-tidecloak.sh to export real adapter config');
          return;
        }

        var pubKeyBytes = base64urlToBytes(_vvkPublicKeyB64url);

        // XRP Ed25519 public key: 0xED prefix + 32-byte key = 33 bytes
        _xrpPublicKeyHex = 'ED' + bytesToHex(pubKeyBytes);
        guard.vvkPublicKeyHex = _xrpPublicKeyHex;

        // Derive XRP address from public key
        _xrpAddress = deriveXrpAddress(pubKeyBytes);
        guard.vvkAddress = _xrpAddress;
        guard.ready = true;

        console.log('[TideXRP] VVK-derived XRP address:', _xrpAddress);
        console.log('[TideXRP] VVK public key (XRP format):', _xrpPublicKeyHex);

        deferred.resolve({
          address: _xrpAddress,
          publicKey: _xrpPublicKeyHex
        });
      };
      xhr.onerror = function () {
        deferred.reject('Network error loading tidecloak.json');
      };
      xhr.send();

      return deferred.promise;
    },

    /**
     * Sign an XRP transaction via Tide Forseti threshold signing.
     *
     * @param {Object} transaction - The ripple Transaction object (from remote.transaction())
     * @returns {Promise<string>} - The signed transaction blob (hex)
     */
    signTransaction: function (transaction) {
      var deferred = $q.defer();

      if (!guard.ready) {
        deferred.reject('TideTransactionGuard not initialized');
        return deferred.promise;
      }

      // TideSDK.IAMService is already a singleton instance
      var iam = TideSDK.IAMService;

      if (!iam || !iam._tc) {
        deferred.reject('IAMService not initialized');
        return deferred.promise;
      }

      var tc = iam._tc;

      // Set the VVK public key
      transaction.tx_json.SigningPubKey = _xrpPublicKeyHex;

      // Cannot use complete() — it requires a local secret which doesn't exist
      // for Tide threshold signing (I-01: never-whole-key). Fill in fields manually.
      var remote = transaction.remote;

      // Fee: use the remote's current fee if not set
      if (!transaction.tx_json.Fee) {
        var server = remote.getServer();
        var fee = server ? server._fee : 12;
        transaction.tx_json.Fee = String(fee);
      }

      // Sequence: get from cached account info, or fetch from network
      function proceedWithSequence(seq) {
        transaction.tx_json.Sequence = seq;

        // LastLedgerSequence: set a reasonable offset from current ledger
        if (!transaction.tx_json.LastLedgerSequence && remote._ledger_current_index) {
          transaction.tx_json.LastLedgerSequence = remote._ledger_current_index + 10;
        }

        // Remove any existing signature before serializing
        delete transaction.tx_json.TxnSignature;

        // For Ed25519, XRP signs the RAW bytes: (HASH_TX_SIGN prefix + serialized unsigned tx)
        // Ed25519 does its own internal SHA-512, so we must NOT pre-hash.
        // signingHash() returns SHA-512Half which is for secp256k1 only.
        var rawSigningData;
        try {
          var serialized = transaction.serialize();
          var serializedHex = serialized.to_hex();
          var serializedBytes = hexToBytes(serializedHex);

          // Prepend HASH_TX_SIGN prefix (0x53545800) as 4 bytes big-endian
          var HASH_TX_SIGN = 0x53545800;
          var prefix = new Uint8Array(4);
          prefix[0] = (HASH_TX_SIGN >>> 24) & 0xFF;
          prefix[1] = (HASH_TX_SIGN >>> 16) & 0xFF;
          prefix[2] = (HASH_TX_SIGN >>> 8) & 0xFF;
          prefix[3] = HASH_TX_SIGN & 0xFF;

          rawSigningData = new Uint8Array(prefix.length + serializedBytes.length);
          rawSigningData.set(prefix, 0);
          rawSigningData.set(serializedBytes, prefix.length);
        } catch (e) {
          deferred.reject('Failed to serialize transaction: ' + e.message);
          return;
        }

        var dataToSign = rawSigningData;
        console.log('[TideXRP] Raw signing data:', dataToSign.length, 'bytes (prefix + serialized tx)');

        // Build the Tide signing request with Policy attached
        var Models = TideSDK.Models;
        var BaseTideRequest = Models.BaseTideRequest;
        var Policy = Models.Policy;

        console.log('[TideXRP] Building signing request with stored signed policy...');

        try {
          // Get the signed policy from localStorage
          var storedPolicy = null;
          try {
            var stored = JSON.parse(localStorage.getItem('ngStorage-tidePolicyData'));
            if (stored) {
              storedPolicy = new Uint8Array(stored);
            }
          } catch (e) {}

          if (!storedPolicy || storedPolicy.length === 0) {
            deferred.reject('No signed policy found. Go to Tide Admin tab and create a signing policy first.');
            return;
          }

          console.log('[TideXRP] Signed policy:', storedPolicy.length, 'bytes');

          // Build BaseTideRequest with the transaction hash as draft
          var request = new BaseTideRequest(
            'BasicCustom<RippleTx>',
            'BasicCustom<1>',
            'Policy:1',
            new Uint8Array(dataToSign)
          );

          // Attach the SIGNED policy (created and approved via Tide Admin tab)
          var TideMemory = TideSDK.Tools.TideMemory;
          request.policy = new TideMemory(storedPolicy.length);
          request.policy.set(storedPolicy);

          // Set authorizer (doken)
          if (tc.doken) {
            var dokenBytes = typeof tc.doken === 'string'
              ? new TextEncoder().encode(tc.doken)
              : tc.doken;
            request.addAuthorizer(dokenBytes);
          }

          var encodedRequest = request.encode();
          console.log('[TideXRP] Encoded request:', encodedRequest.length, 'bytes');

          // Send to ORK network for threshold signing
          tc.createTideRequest(encodedRequest).then(function (signRequest) {
            console.log('[TideXRP] Request created, executing...');
            return tc.executeSignRequest(signRequest);
          }).then(function (result) {
            console.log('[TideXRP] Sign result:', result);
            if (!result || result.length === 0) {
              deferred.reject('Forseti signing returned no signature');
              return;
            }

            var sig = result[0] || result;
            var sigBytes = sig instanceof Uint8Array ? sig : base64urlToBytes(String(sig));
            var sigHex = bytesToHex(sigBytes);

            transaction.tx_json.TxnSignature = sigHex;
            transaction.tx_json.SigningPubKey = _xrpPublicKeyHex;

            var blob = transaction.serialize().to_hex();
            deferred.resolve(blob);
          }).catch(function (err) {
            console.error('[TideXRP] Forseti signing failed:', err);
            deferred.reject('Threshold signing failed: ' + (err.message || err));
          });
        } catch (err) {
          console.error('[TideXRP] Request build failed:', err);
          deferred.reject('Failed to build signing request: ' + (err.message || err));
        }
      }

      if (transaction.tx_json.Sequence) {
        proceedWithSequence(transaction.tx_json.Sequence);
      } else {
        // Try cached account entry
        var account = remote.account(transaction.tx_json.Account);
        if (account && account._entry && account._entry.Sequence) {
          proceedWithSequence(account._entry.Sequence);
        } else {
          // Fetch from network
          var req = remote.requestAccountInfo({ account: transaction.tx_json.Account });
          req.request(function (err, res) {
            if (err || !res || !res.account_data) {
              deferred.reject('Failed to fetch account sequence: ' + (err ? err.error || err : 'no data'));
              return;
            }
            proceedWithSequence(res.account_data.Sequence);
          });
        }
      }

      return deferred.promise;
    }
  };

  // ---- Utility functions ----

  function base64urlToBytes(b64url) {
    var b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';
    var raw = atob(b64);
    var bytes = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return bytes;
  }

  function bytesToHex(bytes) {
    var hex = '';
    for (var i = 0; i < bytes.length; i++) {
      hex += ('0' + bytes[i].toString(16)).slice(-2);
    }
    return hex.toUpperCase();
  }

  function hexToBytes(hex) {
    var bytes = new Uint8Array(hex.length / 2);
    for (var i = 0; i < hex.length; i += 2) {
      bytes[i / 2] = parseInt(hex.substr(i, 2), 16);
    }
    return bytes;
  }

  /**
   * Derive an XRP account address from a raw Ed25519 public key (32 bytes).
   * Process: 0xED + pubkey -> SHA-256 -> RIPEMD-160 -> 20-byte account ID -> base58check
   *
   * Uses ripplelib's Base.encode_check(version, bytes) for correct XRP base58 encoding.
   */
  function deriveXrpAddress(pubKeyBytes) {
    var xrpPubKeyHex = 'ED' + bytesToHex(pubKeyBytes);
    var pubKeyArray = hexToBytes(xrpPubKeyHex);

    // SHA-256 of the 33-byte ED-prefixed public key
    var sha256Bits = sjcl.hash.sha256.hash(sjcl.codec.bytes.toBits(Array.from(pubKeyArray)));

    // RIPEMD-160 of the SHA-256 hash -> 20-byte account ID
    var ripemd160Bits = sjcl.hash.ripemd160.hash(sha256Bits);
    var accountIdBytes = sjcl.codec.bytes.fromBits(ripemd160Bits);

    // base58check encode: version=0 (VER_ACCOUNT_ID) + 20-byte account ID
    return base58.encode_check(0, accountIdBytes);
  }

  // Forseti contract source (loaded from contracts/RippleTransactionPolicy.cs at build time,
  // or inlined here for the browser bundle)
  // Forseti contract for XRP transaction signing.
  // Must use sandbox types directly (no 'using' statements).
  // Class must be named 'Contract' and implement IAccessPolicy.
  var RIPPLE_TX_CONTRACT = [
    'using Ork.Forseti.Sdk;',
    '',
    'public class Contract : IAccessPolicy',
    '{',
    '    [PolicyParam(Required = true, Description = "Role required for XRP transaction signing.")]',
    '    public string Role { get; set; }',
    '',
    '    [PolicyParam(Required = true, Description = "Resource identifier for role check.")]',
    '    public string Resource { get; set; }',
    '',
    '    public PolicyDecision ValidateData(DataContext ctx)',
    '    {',
    '        if (string.IsNullOrWhiteSpace(Role))',
    '            return PolicyDecision.Deny("Role is missing.");',
    '        if (ctx == null || ctx.Data == null || ctx.Data.Length == 0)',
    '            return PolicyDecision.Deny("Transaction data is empty.");',
    '        if (ctx.Data.Length < 30)',
    '            return PolicyDecision.Deny("Transaction data too short.");',
    '        if (ctx.Data.Length > 65536)',
    '            return PolicyDecision.Deny("Transaction data exceeds maximum size.");',
    '        return PolicyDecision.Allow();',
    '    }',
    '',
    '    public PolicyDecision ValidateApprovers(ApproversContext ctx)',
    '    {',
    '        var approvers = DokenDto.WrapAll(ctx.Dokens);',
    '        return Decision',
    '            .Require(approvers != null && approvers.Count > 0, "No approver dokens provided")',
    '            .RequireAnyWithRole(approvers, Resource, Role);',
    '    }',
    '',
    '    public PolicyDecision ValidateExecutor(ExecutorContext ctx)',
    '    {',
    '        var executor = new DokenDto(ctx.Doken);',
    '        return Decision',
    '            .RequireNotExpired(executor)',
    '            .RequireRole(executor, Resource, Role);',
    '    }',
    '}'
  ].join('\n');

  return guard;
}]);
