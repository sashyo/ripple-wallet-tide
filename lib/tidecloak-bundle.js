var TideSDK = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __esm = (fn, res) => function __init() {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  };
  var __commonJS = (cb, mod2) => function __require() {
    return mod2 || (0, cb[__getOwnPropNames(cb)[0]])((mod2 = { exports: {} }).exports, mod2), mod2.exports;
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod2) => __copyProps(__defProp({}, "__esModule", { value: true }), mod2);

  // node_modules/@tidecloak/js/dist/cjs/src/utils/pkce.js
  function randomPkceVerifier(len = 96) {
    const charset = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";
    const bytes = new Uint8Array(len);
    crypto.getRandomValues(bytes);
    let out = "";
    for (let i = 0; i < len; i++) {
      out += charset[bytes[i] % charset.length];
    }
    return out;
  }
  function base64UrlEncode(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    let binary = "";
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }
  async function makePkce() {
    const verifier = randomPkceVerifier(96);
    const encoder = new TextEncoder();
    const digest = await crypto.subtle.digest("SHA-256", encoder.encode(verifier));
    const challenge = base64UrlEncode(digest);
    return { verifier, challenge, method: "S256" };
  }
  var init_pkce = __esm({
    "node_modules/@tidecloak/js/dist/cjs/src/utils/pkce.js"() {
    }
  });

  // node_modules/@tidecloak/js/dist/cjs/src/utils/fetch.js
  async function fetchJson(url, options = {}) {
    const res = await fetch(url, {
      credentials: "include",
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers || {}
      }
    });
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
    }
    if (!res.ok) {
      const err2 = new Error((json === null || json === void 0 ? void 0 : json.message) || `Request failed (${res.status})`);
      err2.status = res.status;
      err2.body = json !== null && json !== void 0 ? json : text;
      throw err2;
    }
    return json;
  }
  var init_fetch = __esm({
    "node_modules/@tidecloak/js/dist/cjs/src/utils/fetch.js"() {
    }
  });

  // node_modules/@tidecloak/js/dist/cjs/src/utils/index.js
  var init_utils = __esm({
    "node_modules/@tidecloak/js/dist/cjs/src/utils/index.js"() {
      init_pkce();
      init_fetch();
    }
  });

  // node_modules/heimdall-tide/dist/esm/heimdall.js
  var Heimdall, windowType;
  var init_heimdall = __esm({
    "node_modules/heimdall-tide/dist/esm/heimdall.js"() {
      Heimdall = class {
        constructor(init) {
          this.enclaveOrigin = init.homeOrkOrigin;
          this.voucherURL = init.voucherURL;
          this.signed_client_origin = init.signed_client_origin;
          this.vendorId = init.vendorId;
          this.isRunningLocal = init.isRunningLocal != null ? init.isRunningLocal : false;
        }
        enclaveClosed() {
          if (!this.enclaveWindow)
            return true;
          return this.enclaveWindow.closed;
        }
        getOrkUrl() {
          throw new Error("Method not implemented.");
        }
        async open() {
          switch (this._windowType) {
            case windowType.Popup:
              return this.openPopUp();
            case windowType.Redirect:
              throw new Error("Method not implemented.");
            case windowType.Hidden:
              return this.openHiddenIframe();
          }
        }
        send(data) {
          switch (this._windowType) {
            case windowType.Popup:
              this.sendPostWindowMessage(data);
              break;
            case windowType.Redirect:
              throw new Error("Method not implemented.");
            case windowType.Hidden:
              this.sendPostWindowMessage(data);
              break;
          }
        }
        async recieve(type, silent = false) {
          switch (this._windowType) {
            case windowType.Popup:
              return this.waitForWindowPostMessage(type, silent);
            case windowType.Redirect:
              throw new Error("Method not implemented.");
            case windowType.Hidden:
              return this.waitForWindowPostMessage(type, silent);
          }
        }
        close() {
          switch (this._windowType) {
            case windowType.Popup:
              this.closePopupEnclave();
              break;
            case windowType.Redirect:
              throw new Error("Method not implemented.");
            case windowType.Hidden:
              this.closeHiddenIframe();
              break;
            default:
              throw "Unknown window type";
          }
        }
        onerror(data) {
          throw new Error("Method not implemented.");
        }
        async openPopUp() {
          const left_pos = window.length / 2 - 400;
          const w = window.open(this.getOrkUrl(), "_blank", `width=800,height=800,left=${left_pos}`);
          if (!w)
            return false;
          this.enclaveWindow = w;
          await this.waitForWindowPostMessage("pageLoaded");
          return true;
        }
        async closeHiddenIframe() {
          window.document.querySelectorAll("iframe#heimdall").forEach((iframe) => iframe.remove());
        }
        async openHiddenIframe() {
          try {
            this.closeHiddenIframe();
            const iframe = document.createElement("iframe");
            const iframeErrorListener = new Promise((res) => {
              iframe.onerror = () => res(false);
              iframe.addEventListener("error", () => {
                res(false);
              });
            });
            iframe.src = this.getOrkUrl().toString();
            iframe.style.display = "none";
            iframe.id = "heimdall";
            iframe.setAttribute("aria-hidden", "true");
            if (this.isRunningLocal)
              iframe.allow = "local-network-access";
            document.body.appendChild(iframe);
            this.enclaveWindow = iframe.contentWindow;
            if (!this.enclaveWindow)
              return false;
            const pageLoaded = new Promise(async (res) => {
              await this.waitForWindowPostMessage("pageLoaded");
              res(true);
            });
            const timeout = new Promise((resolve) => {
              setTimeout(() => resolve(false), 4e3);
            });
            const loadedResult = await Promise.race([iframeErrorListener, pageLoaded, timeout]);
            return loadedResult;
          } catch {
            return false;
          }
        }
        closePopupEnclave() {
          this.enclaveWindow?.close();
        }
        async waitForWindowPostMessage(responseTypeToAwait, silent = false) {
          return new Promise((resolve) => {
            const handler = (event) => {
              const response = this.processEvent(event.data, event.origin, responseTypeToAwait, silent);
              if (response.ok) {
                resolve(response.message);
                window.removeEventListener("message", handler);
              } else {
                if (response.print)
                  console.error("[HEIMDALL] Recieved enclave error: " + response.error);
              }
            };
            window.addEventListener("message", handler, false);
          });
        }
        sendPostWindowMessage(message) {
          this.enclaveWindow?.postMessage(message, this.enclaveOrigin);
        }
        processEvent(data, origin, expectedType, silent) {
          if (origin !== new URL(this.enclaveOrigin).origin) {
            return { ok: false, print: false, error: "WRONG WINDOW SENT MESSAGE" };
          }
          switch (data.type) {
            case "newORKUrl":
              this.enclaveOrigin = new URL(data.url).origin;
              break;
            case "error":
              this.onerror(data);
              return { ok: false, print: false, error: "handled error" };
          }
          if (expectedType !== data.type) {
            if (!silent)
              console.log("[HEIMDALL] Received type{" + data.type + "} but waiting for type{" + expectedType + "}");
            return { ok: false, print: false, error: "handled error" };
          } else {
            if (!silent)
              console.log("[HEIMDALL] Correctly received type{" + data.type + "}");
            return { ok: true, message: data.message };
          }
        }
      };
      (function(windowType2) {
        windowType2[windowType2["Popup"] = 0] = "Popup";
        windowType2[windowType2["Redirect"] = 1] = "Redirect";
        windowType2[windowType2["Hidden"] = 2] = "Hidden";
      })(windowType || (windowType = {}));
    }
  });

  // node_modules/heimdall-tide/dist/esm/enclaves/ApprovalEnclave.js
  var init_ApprovalEnclave = __esm({
    "node_modules/heimdall-tide/dist/esm/enclaves/ApprovalEnclave.js"() {
      init_heimdall();
    }
  });

  // node_modules/@tideorg/js/dist/Clients/ClientBase.js
  var init_ClientBase = __esm({
    "node_modules/@tideorg/js/dist/Clients/ClientBase.js"() {
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/Math.js
  function mod(a, b = CURVE.n) {
    var res = a % b;
    return res >= BigInt(0) ? res : b + res;
  }
  function RandomBigInt() {
    const buf = new Uint8Array(32);
    window.crypto.getRandomValues(buf);
    return mod(BigIntFromByteArray(buf), CURVE.n);
  }
  var _0n, _1n, _2n;
  var init_Math = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/Math.js"() {
      init_Ed255192();
      init_Serialization();
      _0n = BigInt(0);
      _1n = BigInt(1);
      _2n = BigInt(2);
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/Components/ComponentRegistry.js
  var Ed25519PublicComponentFactory, Ed25519PrivateComponentFactory, Ed25519SeedComponentFactory, Registery;
  var init_ComponentRegistry = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/Components/ComponentRegistry.js"() {
      init_Ed25519Components();
      Ed25519PublicComponentFactory = class {
        static Create(b) {
          return new Ed25519PublicComponent(b);
        }
      };
      Ed25519PrivateComponentFactory = class {
        static Create(b) {
          return new Ed25519PrivateComponent(b);
        }
      };
      Ed25519SeedComponentFactory = class {
        static Create(b) {
          return new Ed25519SeedComponent(b);
        }
      };
      Registery = {
        Ed25519Scheme: {
          Public: Ed25519PublicComponentFactory,
          Private: Ed25519PrivateComponentFactory,
          Seed: Ed25519SeedComponentFactory
        }
      };
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/Components/Schemes/BaseScheme.js
  var BaseScheme, BaseScheme_default;
  var init_BaseScheme = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/Components/Schemes/BaseScheme.js"() {
      BaseScheme = class {
        static get Name() {
          throw Error("Name not implemented");
        }
      };
      BaseScheme.GetVerifyingFunction = () => {
        throw Error("Verifying function not implemented");
      };
      BaseScheme.GetSigningFunction = () => {
        throw Error("Signing function not implemented");
      };
      BaseScheme.GetEncryptingFunction = () => {
        throw Error("Encrypting function not implemented");
      };
      BaseScheme_default = BaseScheme;
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/Components/Schemes/AES/AESScheme.js
  var AESScheme;
  var init_AESScheme = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/Components/Schemes/AES/AESScheme.js"() {
      init_BaseScheme();
      AESScheme = class extends BaseScheme_default {
        static get Name() {
          return "AESScheme";
        }
      };
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/Encryption/AES.js
  function createAESKey(rawKey, keyUsage) {
    return window.crypto.subtle.importKey("raw", rawKey, "AES-GCM", true, keyUsage);
  }
  async function encryptDataRawOutput(encodedData, aesKey) {
    const cryptoKey = await createAESKey(aesKey, ["encrypt"]);
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const encryptedBuffer = await window.crypto.subtle.encrypt({ name: "AES-GCM", iv }, cryptoKey, encodedData);
    const buff = ConcatUint8Arrays([iv, new Uint8Array(encryptedBuffer)]);
    return buff;
  }
  async function decryptDataRawOutput(encryptedData, key) {
    const aesKey = await createAESKey(key, ["decrypt"]);
    const iv = encryptedData.slice(0, 12);
    const data = encryptedData.slice(12);
    const decryptedContent = await window.crypto.subtle.decrypt({
      name: "AES-GCM",
      iv
    }, aesKey, data);
    return new Uint8Array(decryptedContent);
  }
  var enc, dec;
  var init_AES = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/Encryption/AES.js"() {
      init_Serialization();
      enc = new TextEncoder();
      dec = new TextDecoder();
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/Hashing/Hash.js
  async function SHA256_Digest(message) {
    const data = typeof message === "string" ? new TextEncoder().encode(message) : message;
    const hash = await crypto.subtle.digest("SHA-256", data);
    return new Uint8Array(hash);
  }
  async function SHA512_Digest(message) {
    const data = typeof message === "string" ? new TextEncoder().encode(message) : message;
    const hash = await crypto.subtle.digest("SHA-512", data);
    return new Uint8Array(hash);
  }
  var init_Hash = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/Hashing/Hash.js"() {
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/Encryption/DH.js
  async function computeSharedKey(pub, priv) {
    let privNum;
    if (typeof priv == "string") {
      privNum = BigIntFromByteArray(base64ToBytes(priv));
    } else if (priv instanceof Uint8Array) {
      privNum = BigIntFromByteArray(priv);
    } else if (typeof priv == "bigint") {
      privNum = priv;
    } else
      throw Error("Unknown Type");
    return await SHA256_Digest(pub.mul(privNum).toRawBytes());
  }
  var init_DH = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/Encryption/DH.js"() {
      init_Hash();
      init_Serialization();
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/TideKey.js
  function hasOwnInstanceMethod(obj, methodName) {
    const proto = Object.getPrototypeOf(obj);
    return Object.prototype.hasOwnProperty.call(proto, methodName) && typeof proto[methodName] === "function";
  }
  var TideKey;
  var init_TideKey = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/TideKey.js"() {
      init_BaseComponent();
      init_ComponentRegistry();
      init_Ed25519Scheme();
      init_DH();
      init_Math();
      init_Serialization();
      TideKey = class _TideKey {
        static NewKey(scheme) {
          const seedFactory = Registery[scheme.Name][Seed];
          return new _TideKey(seedFactory.Create(void 0));
        }
        static FromSerializedComponent(c) {
          return new _TideKey(BaseComponent.DeserializeComponent(c));
        }
        constructor(c) {
          this.component = void 0;
          if (c instanceof BaseComponent)
            this.component = c;
          else
            throw Error("Expecting object derived from BaseComponent");
        }
        get_private_component() {
          if (!hasOwnInstanceMethod(this.component, "GetPrivate") && !(this.component instanceof BasePrivateComponent))
            throw Error("Cannot generate or find private component");
          this.privateComponent = this.component instanceof BasePrivateComponent ? this.component : this.component.GetPrivate();
          return this.privateComponent;
        }
        get_public_component() {
          if (!hasOwnInstanceMethod(this.component, "GetPublic") && !(this.component instanceof BasePublicComponent))
            throw Error("Cannot generate or find public component");
          this.publicComponent = this.component instanceof BasePublicComponent ? this.component : this.component.GetPublic();
          return this.publicComponent;
        }
        async sign(message) {
          const f = this.component.Scheme.GetSigningFunction();
          return await f(message, this.get_private_component());
        }
        async verify(message, signature) {
          const f = this.component.Scheme.GetVerifyingFunction();
          return await f(message, signature, this.get_public_component());
        }
        async asymmetricDecrypt(cipher) {
          const d = this.component.Scheme.GetDecryptingFunction();
          return await d(cipher, this.get_private_component());
        }
        async asymmetricEncrypt(message) {
          const e = this.component.Scheme.GetEncryptingFunction();
          return await e(message, this.get_public_component());
        }
        async prepVouchersReq(gORKn) {
          if (this.component.Scheme !== Ed25519Scheme_default)
            throw Error("Cannot execute prepVouchersReq on a non Ed25519 key");
          let blurKeyPub = [];
          for (let i = 0; i < gORKn.length; i++) {
            const z = mod(BigIntFromByteArray(await computeSharedKey(gORKn[i], this.get_private_component().priv)));
            blurKeyPub[i] = gORKn[i].mul(z);
          }
          return blurKeyPub;
        }
      };
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/Components/Schemes/Ed25519/index.js
  var init_Ed25519 = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/Components/Schemes/Ed25519/index.js"() {
      init_Ed25519Components();
      init_Ed25519Scheme();
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/Encryption/ElGamal.js
  var ElGamal;
  var init_ElGamal = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/Encryption/ElGamal.js"() {
      init_Ed255192();
      init_Math();
      init_AES();
      init_Hash();
      init_Serialization();
      init_TideKey();
      init_Ed25519();
      ElGamal = class {
        static async encryptData(secretData, publicKey) {
          return bytesToBase64(await this.encryptDataRaw(secretData, publicKey));
        }
        static async encryptDataRaw(secretData, publicKey) {
          const r = RandomBigInt();
          const c1 = Point.BASE.mul(r).toRawBytes();
          const c2 = await encryptDataRawOutput(secretData, await SHA256_Digest(publicKey.mul(r).toRawBytes()));
          return ConcatUint8Arrays([c1, c2]);
        }
        static async encryptDataRaw_withAuthentication(secretData, publicKey, authMsg) {
          const r = RandomBigInt();
          const c1 = Point.BASE.mul(r).toRawBytes();
          const c2 = await encryptDataRawOutput(secretData, await SHA256_Digest(publicKey.mul(r).toRawBytes()));
          const authSig = await new TideKey(new Ed25519PrivateComponent(r)).sign(authMsg);
          return {
            cipher: ConcatUint8Arrays([c1, c2]),
            auth: authSig
          };
        }
        static async decryptData(base64_c1_c2, k) {
          const priv = typeof k == "bigint" ? k : BigIntFromByteArray(k);
          const b = base64ToBytes(base64_c1_c2);
          const c1 = b.slice(0, 32);
          const c2 = b.slice(32);
          const c1Point = Point.fromBytes(c1);
          const decrypted = await decryptDataRawOutput(c2, await SHA256_Digest(c1Point.mul(priv).toRawBytes()));
          return decrypted;
        }
        static async decryptDataRaw(base64_c1_c2, k) {
          const priv = typeof k == "bigint" ? k : BigIntFromByteArray(k);
          const c1 = base64_c1_c2.slice(0, 32);
          const c2 = base64_c1_c2.slice(32);
          const c1Point = Point.fromBytes(c1);
          const decrypted = await decryptDataRawOutput(c2, await SHA256_Digest(c1Point.mul(priv).toRawBytes()));
          return decrypted;
        }
      };
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/Components/Schemes/Ed25519/Ed25519Scheme.js
  var _a, Ed25519Scheme, Ed25519Scheme_default;
  var init_Ed25519Scheme = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/Components/Schemes/Ed25519/Ed25519Scheme.js"() {
      init_Ed255192();
      init_ElGamal();
      init_BaseScheme();
      init_Ed25519Components();
      Ed25519Scheme = class extends BaseScheme_default {
        static get Name() {
          return "Ed25519Scheme";
        }
      };
      _a = Ed25519Scheme;
      Ed25519Scheme.GetSigningFunction = () => {
        const signingFunc = (msg, component) => {
          if (msg instanceof Uint8Array && component instanceof Ed25519PrivateComponent) {
            return signNonDeterministicAsync(msg, component.priv);
          }
          throw Error("Mismatch of expected types (Uint8Array, Ed25519PrivateComponent)");
        };
        return signingFunc;
      };
      Ed25519Scheme.GetVerifyingFunction = () => {
        const verifyingFunc = async (msg, signature, component) => {
          if (msg instanceof Uint8Array && signature instanceof Uint8Array && component instanceof Ed25519PublicComponent) {
            const valid = await verifyAsync(signature, msg, component.rawBytes);
            if (!valid)
              throw Error("Signature validation failed");
          } else
            throw Error("Mismatch of expected types (Uint8Array, Uint8Array, Ed25519PublicComponent)");
        };
        return verifyingFunc;
      };
      Ed25519Scheme.GetEncryptingFunction = () => {
        const encryptingFunc = async (msg, component) => {
          if (msg instanceof Uint8Array && component instanceof Ed25519PublicComponent) {
            return await ElGamal.encryptDataRaw(msg, component.public);
          } else
            throw Error("Mismatch between expected types (Uint8Array, Ed25519PublicComponent)");
        };
        return encryptingFunc;
      };
      Ed25519Scheme.GetDecryptingFunction = () => {
        const decryptingFunc = async (cipher, component) => {
          if (cipher instanceof Uint8Array && component instanceof Ed25519PrivateComponent) {
            return await ElGamal.decryptDataRaw(cipher, component.priv);
          } else
            throw Error("Mismatch between expected types (Uint8Array, Ed25519PrivateComponent)");
        };
        return decryptingFunc;
      };
      Ed25519Scheme_default = Ed25519Scheme;
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/Components/Schemes/SchemeRegistry.js
  var SchemeType;
  var init_SchemeRegistry = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/Components/Schemes/SchemeRegistry.js"() {
      init_AESScheme();
      init_Ed25519Scheme();
      SchemeType = [
        Ed25519Scheme_default,
        // 0
        AESScheme
        // 1
      ];
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/Components/BaseComponent.js
  function toInt16(bytes, offset = 0) {
    const buffer = bytes.buffer;
    const view = new DataView(buffer);
    return view.getInt16(offset, true);
  }
  var BaseComponent, BaseSeedComponent, BasePrivateComponent, BasePublicComponent, SerializedComponent, Seed, Private, Public, Symmetric, QuantumPrivate, QuantumPublic, ComponentKeyType;
  var init_BaseComponent = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/Components/BaseComponent.js"() {
      init_Serialization();
      init_ComponentRegistry();
      init_SchemeRegistry();
      BaseComponent = class _BaseComponent {
        constructor() {
        }
        Add(component) {
          if (component.Scheme == this.Scheme) {
            let res = this.AddComponent(component);
            if (res instanceof _BaseComponent && res.Scheme == this.Scheme)
              return res;
          }
          throw Error("Mismatch between components");
        }
        Multiply(component) {
          if (component.Scheme == this.Scheme) {
            let res = this.MultiplyComponent(component);
            if (res instanceof _BaseComponent && res.Scheme == this.Scheme)
              return res;
          }
          throw Error("Mismatch between components");
        }
        Minus(component) {
          if (component.Scheme == this.Scheme) {
            let res = this.MinusComponent(component);
            if (res instanceof _BaseComponent && res.Scheme == this.Scheme)
              return res;
          }
          throw Error("Mismatch between components");
        }
        Equals(component) {
          if (component.Scheme == this.Scheme) {
            let res = this.EqualsComponent(component);
            if (typeof res == "boolean")
              return res;
          }
          throw Error("Mismatch between components");
        }
        Mod() {
          let res = this.ModComponent();
          if (res instanceof _BaseComponent && res.Scheme == this.Scheme)
            return res;
          throw Error("Mismatch between components");
        }
        ModInv() {
          let res = this.ModInvComponent();
          if (res instanceof _BaseComponent && res.Scheme == this.Scheme)
            return res;
          throw Error("Mismatch between components");
        }
        AddComponent(component) {
          throw Error("Add not implemented");
        }
        MultiplyComponent(component) {
          throw Error("Multiply not implemented");
        }
        MinusComponent(component) {
          throw Error("Minus not implemented");
        }
        EqualsComponent(component) {
          throw Error("Equals not implemented");
        }
        ModComponent() {
          throw Error("Mod not implemented");
        }
        ModInvComponent() {
          throw Error("Mod inv not implemented");
        }
        SerializeComponent() {
          throw Error("Serialize not implemented");
        }
        /**@returns {BaseScheme} */
        get Scheme() {
          throw Error("Not implemented");
        }
        /**@returns {string} */
        get ComponentType() {
          throw Error("Not implemented");
        }
        Serialize() {
          let raw = this.SerializeComponent();
          let schemeInt = SchemeType.indexOf(this.Scheme);
          let componentTypeInt = ComponentKeyType.indexOf(this.ComponentType);
          if (schemeInt == -1 || componentTypeInt == -1)
            throw Error("Could not find scheme or component type in registries");
          let schemeBytes = getBytesFromInt16(schemeInt);
          let header = ConcatUint8Arrays([new Uint8Array([componentTypeInt << 4]), schemeBytes]);
          return new SerializedComponent(ConcatUint8Arrays([header, raw]), this.ComponentType);
        }
        static DeserializeComponent(serialized) {
          let b = [];
          if (!(serialized instanceof Uint8Array)) {
            try {
              try {
                b = Hex2Bytes(serialized);
              } catch {
                b = base64ToBytes(serialized);
              }
            } catch {
              throw Error("Unable to deserialize component");
            }
          } else
            b = serialized;
          let scheme = SchemeType[toInt16(b.slice(1, 3), 0)];
          let k = b[0] >> 4 & 15;
          let keyType = ComponentKeyType[k];
          let component = Registery[scheme.Name][keyType];
          return component.Create(b.slice(3));
        }
      };
      BaseComponent.Name = () => {
        throw Error("Name not implemented");
      };
      BaseComponent.Version = () => {
        throw Error("Version not implemented");
      };
      BaseSeedComponent = class extends BaseComponent {
        get ComponentType() {
          return Seed;
        }
        static New() {
          throw Error("Not implemented");
        }
        GetPublic() {
          throw Error("Not implemented");
        }
        GetPrivate() {
          throw Error("Not implemented");
        }
        get rawBytes() {
          throw Error("Not implemented");
        }
      };
      BasePrivateComponent = class extends BaseComponent {
        get ComponentType() {
          return Private;
        }
        static New() {
          throw Error("Not implemented");
        }
        GetPublic() {
          throw Error("Not implemented");
        }
        get priv() {
          throw Error("Not implemented");
        }
        get rawBytes() {
          throw Error("Not implemented");
        }
      };
      BasePublicComponent = class extends BaseComponent {
        get ComponentType() {
          return Public;
        }
        get public() {
          throw Error("Not implemented");
        }
      };
      SerializedComponent = class {
        constructor(bytes, compentType) {
          this.Bytes = bytes;
          this.ComponentType = compentType;
        }
        ToBytes() {
          return this.Bytes;
        }
        ToString() {
          switch (this.ComponentType) {
            case Seed:
              return bytesToBase64(this.Bytes);
            case Private:
              return bytesToBase64(this.Bytes);
            case Public:
              return Bytes2Hex(this.Bytes);
            case Symmetric:
              return bytesToBase64(this.Bytes);
            case QuantumPrivate:
              throw Error("Not implemented yet");
            case QuantumPublic:
              throw Error("Not implemented yet");
            default:
              throw Error("Unknown component type");
          }
        }
      };
      Seed = "Seed";
      Private = "Private";
      Public = "Public";
      Symmetric = "Symmetric";
      QuantumPrivate = "QuantumPrivate";
      QuantumPublic = "QuantumPublic";
      ComponentKeyType = [
        Seed,
        // 0
        Private,
        // 1
        Public,
        // 2
        Symmetric,
        // 3
        QuantumPrivate,
        // 4
        QuantumPublic
        // 5
      ];
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/Components/Schemes/Ed25519/Ed25519Components.js
  var Ed25519PublicComponent, Ed25519PrivateComponent, Ed25519SeedComponent;
  var init_Ed25519Components = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/Components/Schemes/Ed25519/Ed25519Components.js"() {
      init_Ed255192();
      init_Math();
      init_Serialization();
      init_BaseComponent();
      init_Ed25519Scheme();
      Ed25519PublicComponent = class _Ed25519PublicComponent extends BasePublicComponent {
        get Scheme() {
          return Ed25519Scheme_default;
        }
        get ComponentType() {
          return Public;
        }
        constructor(rawData) {
          super();
          this.pb = void 0;
          this.p = void 0;
          if (rawData instanceof Point) {
            this.p = rawData;
          } else if (rawData instanceof Uint8Array) {
            this.pb = rawData;
          } else {
            throw Error("unexpected type;");
          }
        }
        get public() {
          if (!this.p && this.pb)
            this.p = Point.fromBytes(this.pb);
          else if (!this.p && !this.pb)
            throw Error("empty object");
          return this.p;
        }
        get rawBytes() {
          if (!this.pb && this.p)
            this.pb = this.p.toRawBytes();
          else if (!this.pb && !this.p)
            throw Error("empty object");
          return this.pb;
        }
        AddComponent(component) {
          if (component instanceof _Ed25519PublicComponent) {
            return new _Ed25519PublicComponent(this.public.add(component.public));
          }
          throw Error("Mismatch with components");
        }
        MultiplyComponent(component) {
          if (component instanceof Ed25519PrivateComponent) {
            return new _Ed25519PublicComponent(this.public.mul(component.priv));
          }
          throw Error("Mismatch with components");
        }
        MinusComponent(component) {
          if (component instanceof _Ed25519PublicComponent) {
            return new _Ed25519PublicComponent(this.public.add(component.public.negate()));
          }
          throw Error("Mismatch with components");
        }
        EqualsComponent(component) {
          if (component instanceof _Ed25519PublicComponent) {
            return this.public.equals(component.public);
          }
          throw Error("Mismatch with components");
        }
        SerializeComponent() {
          return this.rawBytes.slice();
        }
      };
      Ed25519PublicComponent.Name = "Ed25519PublicComponent";
      Ed25519PublicComponent.Version = "1";
      Ed25519PrivateComponent = class extends BasePrivateComponent {
        get Scheme() {
          return Ed25519Scheme_default;
        }
        get ComponentType() {
          return Private;
        }
        get priv() {
          if (!this.p && this.rB)
            this.p = BigIntFromByteArray(this.rB);
          else if (!this.p && !this.rB)
            throw Error("Empty object");
          return this.p;
        }
        get rawBytes() {
          if (!this.rB && this.p)
            this.rB = BigIntToByteArray(this.p);
          else if (!this.rB && !this.p)
            throw Error("Empty object");
          return this.rB;
        }
        constructor(rawData) {
          super();
          this.p = void 0;
          this.rB = void 0;
          if (typeof rawData == "bigint") {
            this.p = rawData;
          } else if (rawData instanceof Uint8Array) {
            this.rB = rawData;
          } else {
            throw Error("unexpected type;");
          }
        }
        SerializeComponent() {
          return this.rawBytes.slice();
        }
        GetPublic() {
          return new Ed25519PublicComponent(Point.BASE.mul(this.priv));
        }
        static New() {
          return Ed25519SeedComponent.New().GetPrivate();
        }
      };
      Ed25519PrivateComponent.Name = "Ed25519PrivateComponent";
      Ed25519PrivateComponent.Version = "1";
      Ed25519SeedComponent = class _Ed25519SeedComponent extends BaseSeedComponent {
        get Scheme() {
          return Ed25519Scheme_default;
        }
        get ComponentType() {
          return Seed;
        }
        get rawBytes() {
          return this.rB;
        }
        constructor(rawData) {
          super();
          this.rB = void 0;
          if (rawData instanceof Uint8Array)
            this.rB = rawData.slice();
          else if (!rawData)
            this.rB = _Ed25519SeedComponent.GenerateSeed();
          else
            throw Error("Expecting Uint8Array or nothing for constructor");
        }
        SerializeComponent() {
          return this.rB.slice();
        }
        static GenerateSeed() {
          const head = etc.randomBytes(32);
          head[0] &= 248;
          head[31] &= 127;
          head[31] |= 64;
          return head;
        }
        GetPrivate() {
          return new Ed25519PrivateComponent(mod(BigIntFromByteArray(this.rawBytes)));
        }
        GetPublic() {
          return this.GetPrivate().GetPublic();
        }
        static New() {
          return new _Ed25519SeedComponent(this.GenerateSeed());
        }
      };
      Ed25519SeedComponent.Name = "Ed25519SeedComponent";
      Ed25519SeedComponent.Version = "1";
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/Encryption/index.js
  var init_Encryption = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/Encryption/index.js"() {
      init_ElGamal();
      init_AES();
      init_DH();
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/Signing/EdDSA.js
  var init_EdDSA = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/Signing/EdDSA.js"() {
      init_Ed255192();
      init_Hash();
      init_Math();
      init_Serialization();
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/Signing/BlindSig.js
  var init_BlindSig = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/Signing/BlindSig.js"() {
      init_Math();
      init_Hash();
      init_Serialization();
      init_EdDSA();
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/Signing/index.js
  var init_Signing = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/Signing/index.js"() {
      init_TideSignature();
      init_EdDSA();
      init_BlindSig();
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/Hashing/H2P.js
  function multiply_nums(num1, num2, modulus = curveP) {
    return mod(BigInt(num1 * num2), modulus);
  }
  function to_the_power_of(number, power, modulus = curveP) {
    if (power < _0n2)
      throw new Error("Expected power > 0");
    if (power === _0n2)
      return _1n2;
    if (power === _1n2)
      return number;
    let p = _1n2;
    let d = number;
    while (power > _0n2) {
      if (power & _1n2)
        p = multiply_nums(p, d, modulus);
      d = multiply_nums(d, d, modulus);
      power >>= _1n2;
    }
    ;
    return p;
  }
  var curveP, _0n2, _1n2, _2n2, ELL2_C1_EDWARDS, ELL2_C1, ELL2_C2, ELL2_C3, ELL2_C4, ELL2_J;
  var init_H2P = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/Hashing/H2P.js"() {
      init_Ed255192();
      init_Serialization();
      init_Math();
      init_Hash();
      curveP = BigInt("57896044618658097711785492504343953926634992332820282019728792003956564819949");
      _0n2 = BigInt(0);
      _1n2 = BigInt(1);
      _2n2 = BigInt(2);
      ELL2_C1_EDWARDS = BigInt("6853475219497561581579357271197624642482790079785650197046958215289687604742");
      ELL2_C1 = (curveP + BigInt(3)) / BigInt(8);
      ELL2_C2 = to_the_power_of(_2n2, ELL2_C1);
      ELL2_C3 = BigInt("38214883241950591754978413199355411911188925816896391856984770930832735035197");
      ELL2_C4 = (curveP - BigInt(5)) / BigInt(8);
      ELL2_J = BigInt(486662);
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/Hashing/index.js
  var init_Hashing = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/Hashing/index.js"() {
      init_Hash();
      init_H2P();
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/Interpolation.js
  var init_Interpolation = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/Interpolation.js"() {
      init_Math();
      init_Ed255192();
      init_Ed25519Components();
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/Components/Schemes/AES/index.js
  var init_AES2 = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/Components/Schemes/AES/index.js"() {
      init_AESScheme();
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/Components/Schemes/index.js
  var init_Schemes = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/Components/Schemes/index.js"() {
      init_BaseScheme();
      init_SchemeRegistry();
      init_Ed25519();
      init_AES2();
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/Components/index.js
  var init_Components = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/Components/index.js"() {
      init_BaseComponent();
      init_ComponentRegistry();
      init_Schemes();
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/index.js
  var init_Cryptide = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/index.js"() {
      init_TideKey();
      init_Encryption();
      init_Signing();
      init_Hashing();
      init_Interpolation();
      init_Math();
      init_Serialization();
      init_Ed255192();
      init_TideMemoryObjects();
      init_Components();
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/Signing/TideSignature.js
  var TideSignatureFormat, PolicyAuthorizedTideRequestSignatureFormat;
  var init_TideSignature = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/Signing/TideSignature.js"() {
      init_Cryptide();
      init_Serialization();
      TideSignatureFormat = class {
        constructor(message) {
          this.Header = () => "=====TIDE_" + this.Name + ":" + this.Version + "_START=====\n";
          this.Footer = () => "\n=====TIDE_" + this.Name + ":" + this.Version + "_END=====";
          if (typeof message == "string") {
            this.Message = StringToUint8Array(message);
          } else if (message instanceof Uint8Array) {
            this.Message = message.slice();
          } else
            throw Error("Unknown type provided");
        }
        format() {
          return ConcatUint8Arrays([StringToUint8Array(this.Header()), this.Message, StringToUint8Array(this.Footer())]);
        }
      };
      PolicyAuthorizedTideRequestSignatureFormat = class extends TideSignatureFormat {
        constructor(issueTimeBytes, exp, modelId, draftHash) {
          const expiry = new Uint8Array(8);
          const expiry_view = new DataView(expiry.buffer);
          expiry_view.setBigInt64(0, typeof exp === "number" ? BigInt(exp) : exp, true);
          const message = Serialization_exports.ConcatUint8Arrays([issueTimeBytes, expiry, StringToUint8Array(modelId), draftHash]);
          super(message);
          this.Name = "PolicyAuthorizedTideRequest";
          this.Version = "1";
        }
      };
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/TideMemoryObjects.js
  function CreateVRKPackage(gvrk, expiry) {
    const serializedgvrk = gvrk.Serialize().ToBytes();
    const ex = typeof expiry == "bigint" ? expiry : BigInt(expiry);
    if (ex < BigInt(Tools_exports.CurrentTime() + 5))
      throw Error("Expiry must be at least 5 seconds into future");
    const time_b = writeInt64LittleEndian(ex);
    const vrk_pack = CreateTideMemory(serializedgvrk, 4 + 4 + serializedgvrk.length + time_b.length);
    WriteValue(vrk_pack, 1, time_b);
    return vrk_pack;
  }
  var init_TideMemoryObjects = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/TideMemoryObjects.js"() {
      init_Serialization();
      init_dist();
      init_TideSignature();
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/Serialization.js
  var Serialization_exports = {};
  __export(Serialization_exports, {
    AuthorizerPack: () => AuthorizerPack,
    BigIntFromByteArray: () => BigIntFromByteArray,
    BigIntToByteArray: () => BigIntToByteArray,
    Byte: () => Byte,
    Bytes2Hex: () => Bytes2Hex,
    ConcatUint8Arrays: () => ConcatUint8Arrays,
    CreateTideMemory: () => CreateTideMemory,
    CreateTideMemoryFromArray: () => CreateTideMemoryFromArray,
    DeserializeNetworkKey: () => DeserializeNetworkKey,
    DeserializeTIDE_KEY: () => DeserializeTIDE_KEY,
    EdPointToJWK: () => EdPointToJWK,
    GVRK_Pack: () => GVRK_Pack,
    GetUID: () => GetUID,
    GetValue: () => GetValue,
    Hex2Bytes: () => Hex2Bytes,
    PadRight: () => PadRight,
    StringFromUint8Array: () => StringFromUint8Array,
    StringToUint8Array: () => StringToUint8Array,
    TryGetValue: () => TryGetValue,
    Uint8ArrayToNumber: () => Uint8ArrayToNumber,
    WriteValue: () => WriteValue,
    XOR: () => XOR,
    base64ToBase64Url: () => base64ToBase64Url,
    base64ToBytes: () => base64ToBytes,
    base64UrlToBase64: () => base64UrlToBase64,
    bitArrayAND: () => bitArrayAND,
    bitArrayToUint8Array: () => bitArrayToUint8Array,
    bytesToBase64: () => bytesToBase64,
    deserializeBitArray: () => deserializeBitArray,
    getBytesFromInt16: () => getBytesFromInt16,
    numberToUint8Array: () => numberToUint8Array,
    readInt64LittleEndian: () => readInt64LittleEndian,
    serializeBitArray: () => serializeBitArray,
    uint8ArrayToBitArray: () => uint8ArrayToBitArray,
    writeInt64LittleEndian: () => writeInt64LittleEndian
  });
  function writeInt64LittleEndian(value) {
    const INT64_MIN = -9223372036854775808n;
    const INT64_MAX = 9223372036854775807n;
    if (value < INT64_MIN || value > INT64_MAX) {
      throw new RangeError("Value is out of range for a 64-bit signed integer.");
    }
    const bytes = new Uint8Array(8);
    for (let i = 0; i < 8; i++) {
      bytes[i] = Number(value >> BigInt(8 * i) & 0xffn);
    }
    return bytes;
  }
  function readInt64LittleEndian(bytes) {
    if (bytes.length !== 8) {
      throw new Error("Invalid byte array length. Expected 8 bytes.");
    }
    let value = 0n;
    for (let i = 0; i < 8; i++) {
      value |= BigInt(bytes[i]) << BigInt(8 * i);
    }
    value = BigInt.asIntN(64, value);
    return value;
  }
  function CreateTideMemory(initialValue, totalLength, version = 1) {
    if (totalLength < initialValue.length + 4) {
      throw new Error("Not enough space to allocate requested data. Make sure to request more space in totalLength than length of InitialValue plus 4 bytes for length.");
    }
    const bufferLength = 4 + totalLength;
    const buffer = new Uint8Array(bufferLength);
    const dataView = new DataView(buffer.buffer);
    dataView.setInt32(0, version, true);
    let dataLocationIndex = 4;
    dataView.setInt32(dataLocationIndex, initialValue.length, true);
    dataLocationIndex += 4;
    buffer.set(initialValue, dataLocationIndex);
    return buffer;
  }
  function CreateTideMemoryFromArray(datas) {
    if (datas.length == 0)
      return new Uint8Array();
    const length = datas.reduce((sum, next) => sum + 4 + next.length, 0);
    const mem = CreateTideMemory(datas[0], length);
    for (let i = 1; i < datas.length; i++) {
      WriteValue(mem, i, datas[i]);
    }
    return mem;
  }
  function WriteValue(memory, index, value) {
    if (index < 0)
      throw new Error("Index cannot be less than 0");
    if (index === 0)
      throw new Error("Use CreateTideMemory to set value at index 0");
    if (memory.length < 4 + value.length)
      throw new Error("Could not write to memory. Memory too small for this value");
    const dataView = new DataView(memory.buffer);
    let dataLocationIndex = 4;
    for (let i = 0; i < index; i++) {
      if (dataLocationIndex + 4 > memory.length) {
        throw new RangeError("Index out of range.");
      }
      const nextDataLength = dataView.getInt32(dataLocationIndex, true);
      dataLocationIndex += 4;
      dataLocationIndex += nextDataLength;
    }
    if (dataLocationIndex + 4 + value.length > memory.length) {
      throw new RangeError("Not enough space to write value");
    }
    const existingLength = dataView.getInt32(dataLocationIndex, true);
    if (existingLength !== 0) {
      throw new Error("Data has already been written to this index");
    }
    dataView.setInt32(dataLocationIndex, value.length, true);
    dataLocationIndex += 4;
    memory.set(value, dataLocationIndex);
  }
  function GetValue(a, index) {
    if (!(a instanceof Uint8Array)) {
      console.error("[GetValue] Invalid input type:", typeof a, "value:", a);
      throw new TypeError("Input must be a Uint8Array.");
    }
    const buffer = a;
    if (buffer.length < 4) {
      throw new Error("Insufficient data to read.");
    }
    const dataView = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
    let dataLocationIndex = 4;
    for (let i = 0; i < index; i++) {
      if (dataLocationIndex + 4 > buffer.length) {
        throw new RangeError("Index out of range.");
      }
      const nextDataLength = dataView.getInt32(dataLocationIndex, true);
      dataLocationIndex += 4 + nextDataLength;
    }
    if (dataLocationIndex + 4 > buffer.length) {
      throw new RangeError("Index out of range.");
    }
    const finalDataLength = dataView.getInt32(dataLocationIndex, true);
    dataLocationIndex += 4;
    if (dataLocationIndex + finalDataLength > buffer.length) {
      throw new RangeError("Index out of range.");
    }
    return buffer.subarray(dataLocationIndex, dataLocationIndex + finalDataLength);
  }
  function TryGetValue(a, index, returnObj) {
    try {
      returnObj["result"] = GetValue(a, index);
      return true;
    } catch {
      returnObj["result"] = null;
      return false;
    }
  }
  function DeserializeNetworkKey(data) {
    return Point.fromBytes(Hex2Bytes(data.toLowerCase()));
  }
  async function EdPointToJWK(p) {
    return JSON.stringify({
      "kty": "OKP",
      "kid": Bytes2Hex(await SHA256_Digest(p.toRawBytes())),
      "alg": "EdDSA",
      "crv": "Ed25519",
      "x": base64ToBase64Url(p.toBase64())
    });
  }
  function DeserializeTIDE_KEY(key, prefix) {
    const header = key.substring(0, 8);
    const data = base64ToBytes(key.substring(8, key.length));
    if (header != "tide" + prefix + "key")
      throw Error("Unexpected header in deserialization");
    if (data.length != 32)
      throw Error("Unexpected key length in deserialization");
    return BigIntFromByteArray(data);
  }
  async function GetUID(str) {
    return Bytes2Hex(await SHA256_Digest(str.toLowerCase()));
  }
  function BigIntToByteArray(num) {
    return etc.bigIntToBytes(num);
  }
  function BigIntFromByteArray(bytes) {
    return etc.bytesToBigInt(bytes);
  }
  function ConcatUint8Arrays(arrays) {
    const totalLength = arrays.reduce((sum, next) => next.length + sum, 0);
    var newArray = new Uint8Array(totalLength);
    var offset = 0;
    arrays.forEach((item) => {
      newArray.set(item, offset);
      offset += item.length;
    });
    return newArray;
  }
  function XOR(array1, array2) {
    if (array1.length !== array2.length) {
      throw new Error("Arrays have different lengths, cannot XOR them.");
    }
    let result = new Uint8Array(array1.length);
    for (let i = 0; i < array1.length; i++) {
      result[i] = array1[i] ^ array2[i];
    }
    return result;
  }
  function PadRight(array, length, padding = 0) {
    while (array.length < length) {
      array.push(padding);
    }
    return array;
  }
  function StringToUint8Array(string) {
    const enc2 = new TextEncoder();
    return enc2.encode(string);
  }
  function StringFromUint8Array(bytes) {
    const decoder = new TextDecoder("utf-8");
    return decoder.decode(bytes);
  }
  function getBytesFromInt16(schemeInt) {
    const buffer = new ArrayBuffer(2);
    const view = new DataView(buffer);
    view.setInt16(0, schemeInt, true);
    return new Uint8Array(buffer);
  }
  function numberToUint8Array(num, len = -1) {
    if (num < 0 || !Number.isInteger(num)) {
      throw new Error("Number must be a non-negative integer.");
    }
    if (num === 0)
      return new Uint8Array([0]);
    let numberOfBytes = Math.ceil(Math.log2(num + 1) / 8);
    let byteArray = new Uint8Array(numberOfBytes);
    for (let i = 0; i < numberOfBytes; i++) {
      byteArray[i] = num >> 8 * i & 255;
    }
    if (len == -1)
      return byteArray;
    else {
      const offset = len - byteArray.length;
      if (offset == 0)
        return byteArray;
      const padding = new Uint8Array(offset).fill(0);
      return ConcatUint8Arrays([byteArray, padding]);
    }
  }
  function Uint8ArrayToNumber(byteArray) {
    if (!(byteArray instanceof Uint8Array)) {
      throw new Error("Input must be a Uint8Array.");
    }
    let num = 0;
    for (let i = byteArray.length - 1; i >= 0; i--) {
      num = num << 8 | byteArray[i];
    }
    return num;
  }
  function base64ToBase64Url(base64) {
    return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function base64UrlToBase64(base64Url) {
    let base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    while (base64.length % 4) {
      base64 += "=";
    }
    return base64;
  }
  function bitArrayToUint8Array(array) {
    const byteArray = new Uint8Array(Math.ceil(array.length / 8));
    let bitCount = 0;
    for (let i = 0; i < byteArray.length; i++) {
      const currentByteLength = array.length - bitCount >= 8 ? 8 : array.length - bitCount;
      for (let j = 0; j < currentByteLength; j++) {
        byteArray[i] |= array[bitCount] << currentByteLength - 1 - j;
        bitCount++;
      }
    }
    return byteArray;
  }
  function serializeBitArray(bitArray_p) {
    let bitArray = bitArray_p.slice();
    while (bitArray.length % 8 !== 0) {
      bitArray.push(0);
    }
    const byteArray = new Uint8Array(bitArray.length / 8);
    for (let byteIndex = 0; byteIndex < byteArray.length; byteIndex++) {
      let byteValue = 0;
      for (let bitPosition = 0; bitPosition < 8; bitPosition++) {
        byteValue |= bitArray[byteIndex * 8 + bitPosition] << bitPosition;
      }
      byteArray[byteIndex] = byteValue;
    }
    return byteArray;
  }
  function bitArrayAND(bitarray1, bitarray2) {
    return bitarray1.map((b, i) => b == 1 && bitarray2[i] == 1 ? 1 : 0);
  }
  function deserializeBitArray(byteArray) {
    const bitArray = [];
    byteArray.forEach((byte) => {
      for (let bitPosition = 0; bitPosition < 8; bitPosition++) {
        bitArray.push(byte >> bitPosition & 1);
      }
    });
    while (bitArray.length > 0 && bitArray[bitArray.length - 1] === 0) {
      bitArray.pop();
    }
    return bitArray;
  }
  function uint8ArrayToBitArray(byteArray) {
    const bitArray = [];
    let count = 0;
    for (let i = 0; i < byteArray.length; i++) {
      for (let j = 7; j >= 0; j--) {
        const bit = byteArray[i] >> j & 1;
        if (count < 16 || count > 19)
          bitArray.push(bit);
        count++;
      }
    }
    return bitArray;
  }
  function Hex2Bytes(string) {
    const hexRegex = /^0x[0-9A-Fa-f]+$|^[0-9A-Fa-f]+$/;
    if (!hexRegex.test(string))
      throw Error("Invalid Hex");
    const normal = string.length % 2 ? "0" + string : string;
    const bytes = new Uint8Array(normal.length / 2);
    for (let index = 0; index < bytes.length; ++index) {
      const c1 = normal.charCodeAt(index * 2);
      const c2 = normal.charCodeAt(index * 2 + 1);
      const n1 = c1 - (c1 < 58 ? 48 : c1 < 97 ? 55 : 87);
      const n2 = c2 - (c2 < 58 ? 48 : c2 < 97 ? 55 : 87);
      bytes[index] = n1 * 16 + n2;
    }
    return bytes;
  }
  function Bytes2Hex(byteArray) {
    const chars = new Uint8Array(byteArray.length * 2);
    const alpha = "a".charCodeAt(0) - 10;
    const digit = "0".charCodeAt(0);
    let p = 0;
    for (let i = 0; i < byteArray.length; i++) {
      let nibble = byteArray[i] >>> 4;
      chars[p++] = nibble > 9 ? nibble + alpha : nibble + digit;
      nibble = byteArray[i] & 15;
      chars[p++] = nibble > 9 ? nibble + alpha : nibble + digit;
    }
    return String.fromCharCode.apply(null, Array.from(chars));
  }
  function getBase64Code(charCode) {
    if (charCode >= base64codes.length) {
      throw new Error("Unable to parse base64 string.");
    }
    const code = base64codes[charCode];
    if (code === 255) {
      throw new Error("Unable to parse base64 string.");
    }
    return code;
  }
  function bytesToBase64(bytes) {
    let result = "", i, l = bytes.length;
    for (i = 2; i < l; i += 3) {
      result += base64abc[bytes[i - 2] >> 2];
      result += base64abc[(bytes[i - 2] & 3) << 4 | bytes[i - 1] >> 4];
      result += base64abc[(bytes[i - 1] & 15) << 2 | bytes[i] >> 6];
      result += base64abc[bytes[i] & 63];
    }
    if (i === l + 1) {
      result += base64abc[bytes[i - 2] >> 2];
      result += base64abc[(bytes[i - 2] & 3) << 4];
      result += "==";
    }
    if (i === l) {
      result += base64abc[bytes[i - 2] >> 2];
      result += base64abc[(bytes[i - 2] & 3) << 4 | bytes[i - 1] >> 4];
      result += base64abc[(bytes[i - 1] & 15) << 2];
      result += "=";
    }
    return result;
  }
  function base64ToBytes(str) {
    const base64Regex = /^(?:[A-Za-z0-9+\/]{4})*(?:[A-Za-z0-9+\/]{2}==|[A-Za-z0-9+\/]{3}=)?$/;
    if (!base64Regex.test(str))
      throw Error("Not valid base64");
    if (str.length % 4 !== 0) {
      throw new Error("Unable to parse base64 string.");
    }
    const index = str.indexOf("=");
    if (index !== -1 && index < str.length - 2) {
      throw new Error("Unable to parse base64 string.");
    }
    let missingOctets = str.endsWith("==") ? 2 : str.endsWith("=") ? 1 : 0, n = str.length, result = new Uint8Array(3 * (n / 4)), buffer;
    for (let i = 0, j = 0; i < n; i += 4, j += 3) {
      buffer = getBase64Code(str.charCodeAt(i)) << 18 | getBase64Code(str.charCodeAt(i + 1)) << 12 | getBase64Code(str.charCodeAt(i + 2)) << 6 | getBase64Code(str.charCodeAt(i + 3));
      result[j] = buffer >> 16;
      result[j + 1] = buffer >> 8 & 255;
      result[j + 2] = buffer & 255;
    }
    return result.subarray(0, result.length - missingOctets);
  }
  var AuthorizerPack, GVRK_Pack, Byte, base64abc, base64codes;
  var init_Serialization = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/Serialization.js"() {
      init_Ed25519Components();
      init_Ed255192();
      init_Hash();
      init_TideMemoryObjects();
      AuthorizerPack = class {
        constructor(data) {
          const d = data;
          const isUint8Like = d && (d instanceof Uint8Array || ArrayBuffer.isView(d) && d.constructor?.name === "Uint8Array" || typeof d === "object" && typeof d.length === "number" && d.buffer instanceof ArrayBuffer);
          if (!isUint8Like)
            throw Error("Data must be byte array");
          this.AuthFlow = StringFromUint8Array(GetValue(data, 0));
          this.Authorizer = new GVRK_Pack(GetValue(data, 1));
          var c = true;
          var i = 2;
          this.SignModels = [];
          while (c) {
            try {
              this.SignModels.push(StringFromUint8Array(GetValue(data, i)));
              i++;
            } catch {
              c = false;
            }
          }
        }
      };
      GVRK_Pack = class {
        constructor(data) {
          this.GVRK = Ed25519PublicComponent.DeserializeComponent(GetValue(data, 0));
          this.Expiry = readInt64LittleEndian(GetValue(data, 1));
        }
        encode() {
          return CreateVRKPackage(this.GVRK, this.Expiry);
        }
      };
      Byte = class _Byte {
        constructor() {
          this.bits = [];
          this.bits = [];
        }
        /**
         * Sets a bit at the start of the array (index 0)
         */
        setFirstBit(bit) {
          const b = bit === 0 ? 0 : 1;
          this.bits[0] = b;
        }
        toUint8Array() {
          let number = 0;
          for (let i = 0; i < 8; i++) {
            number += this.bits[i] * Math.pow(2, 7 - i);
          }
          const byteArray = new Uint8Array(1);
          byteArray[0] = number & 255;
          return byteArray;
        }
        static fromUint8Array(uint8Array) {
          let bitArray = new _Byte();
          for (let i = 7; i >= 0; i--) {
            bitArray.bits.push(uint8Array[0] >> i & 1);
          }
          return bitArray;
        }
        /**
         * Maximum number of 255
         */
        static fromNumber(number) {
          if (number < 0 || number > 255) {
            throw Error("Number must be between 0 and 255");
          }
          let byte = new _Byte();
          let binaryString = number.toString(2).padStart(8, "0");
          for (let i = 0; i < 8; i++) {
            byte.bits.push(binaryString[i] === "1" ? 1 : 0);
          }
          return byte;
        }
      };
      base64abc = [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "I",
        "J",
        "K",
        "L",
        "M",
        "N",
        "O",
        "P",
        "Q",
        "R",
        "S",
        "T",
        "U",
        "V",
        "W",
        "X",
        "Y",
        "Z",
        "a",
        "b",
        "c",
        "d",
        "e",
        "f",
        "g",
        "h",
        "i",
        "j",
        "k",
        "l",
        "m",
        "n",
        "o",
        "p",
        "q",
        "r",
        "s",
        "t",
        "u",
        "v",
        "w",
        "x",
        "y",
        "z",
        "0",
        "1",
        "2",
        "3",
        "4",
        "5",
        "6",
        "7",
        "8",
        "9",
        "+",
        "/"
      ];
      base64codes = [
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        255,
        62,
        255,
        255,
        255,
        63,
        52,
        53,
        54,
        55,
        56,
        57,
        58,
        59,
        60,
        61,
        255,
        255,
        255,
        0,
        255,
        255,
        255,
        0,
        1,
        2,
        3,
        4,
        5,
        6,
        7,
        8,
        9,
        10,
        11,
        12,
        13,
        14,
        15,
        16,
        17,
        18,
        19,
        20,
        21,
        22,
        23,
        24,
        25,
        255,
        255,
        255,
        255,
        255,
        255,
        26,
        27,
        28,
        29,
        30,
        31,
        32,
        33,
        34,
        35,
        36,
        37,
        38,
        39,
        40,
        41,
        42,
        43,
        44,
        45,
        46,
        47,
        48,
        49,
        50,
        51
      ];
    }
  });

  // node_modules/@tideorg/js/dist/Cryptide/Ed25519.js
  function hashFinish(asynchronous, res) {
    if (asynchronous)
      return sha512a(res.hashable).then(res.finish);
    return res.finish(sha512s(res.hashable));
  }
  var P, N, Gx, Gy, _d, MASK, CURVE, err, isS, isB, isu8, au8, u8n, u8fr, toU8, M, arange, apoint, Point, G, I, padh, b2h, C, _ch, h2b, n2b_32LE, b2n_LE, concatB, invert, pow2, pow_2_252_3, RM1, uvRatio, modL_LE, sha512a, sha512s, getExtendedNonDeterministicPublicKeyAsync, _sign, signNonDeterministicAsync, dvo, _verify, verifyAsync, cr, subtle, etc, W, scalarBits, pwindows, pwindowSize, precompute, Gpows, wNAF;
  var init_Ed255192 = __esm({
    "node_modules/@tideorg/js/dist/Cryptide/Ed25519.js"() {
      init_Serialization();
      init_Hash();
      P = 2n ** 255n - 19n;
      N = 2n ** 252n + 27742317777372353535851937790883648493n;
      Gx = 0x216936d3cd6e53fec0a4e231fdd6dc5c692cc7609525a7b2c9562d608f25d51an;
      Gy = 0x6666666666666666666666666666666666666666666666666666666666666658n;
      _d = 37095705934669439343138083508754565189542113879843219016388785533085940283555n;
      MASK = 2n ** 256n;
      CURVE = {
        a: -1n,
        // -1 mod p
        d: _d,
        // -(121665/121666) mod p
        p: P,
        n: N,
        h: 8,
        Gx,
        Gy
        // field prime, curve (group) order, cofactor
      };
      err = (m = "") => {
        throw new Error(m);
      };
      isS = (s) => typeof s === "string";
      isB = (s) => typeof s === "bigint";
      isu8 = (a) => a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array";
      au8 = (a, l) => (
        // is Uint8Array (of specific length)
        !isu8(a) || typeof l === "number" && l > 0 && a.length !== l ? err("Uint8Array of valid length expected") : a
      );
      u8n = (len) => new Uint8Array(len);
      u8fr = (buf) => Uint8Array.from(buf);
      toU8 = (a, len) => au8(isS(a) ? h2b(a) : u8fr(au8(a, void 0)), len);
      M = (a, b = P) => {
        let r = a % b;
        return r >= 0n ? r : b + r;
      };
      arange = (n, min, max = MASK, msg = "bad number: out of range") => isB(n) && min <= n && n < max ? n : err(msg);
      apoint = (p) => p instanceof Point ? p : err("Point expected");
      Point = class _Point {
        constructor(ex, ey, ez = 1n, et = 0n) {
          this.ex = arange(ex, 0n);
          this.ey = arange(ey, 0n);
          this.ez = arange(ez, 1n);
          this.et = arange(et, 0n);
          Object.freeze(this);
        }
        static fromAffine(p) {
          return new _Point(p.x, p.y, 1n, M(p.x * p.y));
        }
        /** RFC8032 5.1.3: hex / Uint8Array to Point. */
        static fromHex(hex, zip215) {
          hex = toU8(hex, 32);
          return this.fromBytes(hex, zip215);
        }
        static fromBase64(b64string) {
          if (isS(b64string))
            return this.fromBytes(base64ToBytes(b64string));
          else
            err("Point.fromBase64 not provided with a string");
        }
        static fromBytes(bytes, zip215 = false) {
          const { d } = CURVE;
          const normed = bytes.slice();
          const lastByte = bytes[31];
          normed[31] = lastByte & ~128;
          const y = b2n_LE(normed);
          const max = zip215 ? MASK : P;
          arange(y, 0n, max);
          const y2 = M(y * y);
          const u = M(y2 - 1n);
          const v = M(d * y2 + 1n);
          let { isValid, value: x } = uvRatio(u, v);
          if (!isValid)
            err("bad y coord 3");
          const isXOdd = (x & 1n) === 1n;
          const isLastByteOdd = (lastByte & 128) !== 0;
          if (!zip215 && x === 0n && isLastByteOdd)
            err("bad y coord 4");
          if (isLastByteOdd !== isXOdd)
            x = M(-x);
          return new _Point(x, y, 1n, M(x * y));
        }
        get x() {
          return this.toAffine().x;
        }
        // .x, .y will call expensive toAffine.
        get y() {
          return this.toAffine().y;
        }
        // Should be used with care.
        assertValidity() {
          const { a, d } = CURVE;
          const p = this;
          if (p.is0())
            throw new Error("bad point: ZERO");
          const { ex: X, ey: Y, ez: Z, et: T } = p;
          const X2 = M(X * X);
          const Y2 = M(Y * Y);
          const Z2 = M(Z * Z);
          const Z4 = M(Z2 * Z2);
          const aX2 = M(X2 * a);
          const left = M(Z2 * M(aX2 + Y2));
          const right = M(Z4 + M(d * M(X2 * Y2)));
          if (left !== right)
            throw new Error("bad point: equation left != right (1)");
          const XY = M(X * Y);
          const ZT = M(Z * T);
          if (XY !== ZT)
            throw new Error("bad point: equation left != right (2)");
          return true;
        }
        equals(other) {
          const { ex: X1, ey: Y1, ez: Z1 } = this;
          const { ex: X2, ey: Y2, ez: Z2 } = apoint(other);
          const X1Z2 = M(X1 * Z2), X2Z1 = M(X2 * Z1);
          const Y1Z2 = M(Y1 * Z2), Y2Z1 = M(Y2 * Z1);
          return X1Z2 === X2Z1 && Y1Z2 === Y2Z1;
        }
        is0() {
          return this.equals(I);
        }
        negate() {
          return new _Point(M(-this.ex), this.ey, this.ez, M(-this.et));
        }
        /** Point doubling. Complete formula. */
        double() {
          const { ex: X1, ey: Y1, ez: Z1 } = this;
          const { a } = CURVE;
          const A = M(X1 * X1);
          const B = M(Y1 * Y1);
          const C2 = M(2n * M(Z1 * Z1));
          const D = M(a * A);
          const x1y1 = X1 + Y1;
          const E = M(M(x1y1 * x1y1) - A - B);
          const G2 = D + B;
          const F = G2 - C2;
          const H = D - B;
          const X3 = M(E * F);
          const Y3 = M(G2 * H);
          const T3 = M(E * H);
          const Z3 = M(F * G2);
          return new _Point(X3, Y3, Z3, T3);
        }
        /** Point addition. Complete formula. */
        add(other) {
          const { ex: X1, ey: Y1, ez: Z1, et: T1 } = this;
          const { ex: X2, ey: Y2, ez: Z2, et: T2 } = apoint(other);
          const { a, d } = CURVE;
          const A = M(X1 * X2);
          const B = M(Y1 * Y2);
          const C2 = M(T1 * d * T2);
          const D = M(Z1 * Z2);
          const E = M((X1 + Y1) * (X2 + Y2) - A - B);
          const F = M(D - C2);
          const G2 = M(D + C2);
          const H = M(B - a * A);
          const X3 = M(E * F);
          const Y3 = M(G2 * H);
          const T3 = M(E * H);
          const Z3 = M(F * G2);
          return new _Point(X3, Y3, Z3, T3);
        }
        mul(n, safe = true) {
          if (n === 0n)
            return safe === true ? err("cannot multiply by 0") : I;
          arange(n, 1n, N);
          if (n === 1n || !safe && this.is0())
            return this;
          if (this.equals(G))
            return wNAF(n).p;
          let p = I, f = G;
          for (let d = this; n > 0n; d = d.double(), n >>= 1n) {
            if (n & 1n)
              p = p.add(d);
            else if (safe)
              f = f.add(d);
          }
          return p;
        }
        multiply(scalar) {
          return this.mul(scalar);
        }
        // Aliases for compatibilty
        divide(scalar) {
          return this.mul(invert(scalar, CURVE.n));
        }
        clearCofactor() {
          return this.mul(BigInt(CURVE.h), false);
        }
        // multiply by cofactor
        isSmallOrder() {
          return this.clearCofactor().is0();
        }
        // check if P is small order
        isTorsionFree() {
          let p = this.mul(N / 2n, false).double();
          if (N % 2n)
            p = p.add(this);
          return p.is0();
        }
        /** converts point to 2d xy affine point. (x, y, z, t) ∋ (x=x/z, y=y/z, t=xy). */
        toAffine() {
          const { ex: x, ey: y, ez: z } = this;
          if (this.equals(I))
            return { x: 0n, y: 1n };
          const iz = invert(z, P);
          if (M(z * iz) !== 1n)
            err("invalid inverse");
          return { x: M(x * iz), y: M(y * iz) };
        }
        toRawBytes() {
          const { x, y } = this.toAffine();
          this.assertValidity();
          const b = n2b_32LE(y);
          b[31] |= x & 1n ? 128 : 0;
          return b;
        }
        toHex() {
          return b2h(this.toRawBytes());
        }
        // encode to hex string
        toBase64() {
          return bytesToBase64(this.toRawBytes());
        }
        async hash() {
          return M(b2n_LE(await SHA256_Digest(this.toRawBytes())), CURVE.n);
        }
      };
      Point.BASE = new Point(Gx, Gy, 1n, M(Gx * Gy));
      Point.ZERO = new Point(0n, 1n, 1n, 0n);
      ({ BASE: G, ZERO: I } = Point);
      padh = (num, pad) => num.toString(16).padStart(pad, "0");
      b2h = (b) => Array.from(au8(b, void 0)).map((e) => padh(e, 2)).join("");
      C = { _0: 48, _9: 57, A: 65, F: 70, a: 97, f: 102 };
      _ch = (ch) => {
        if (ch >= C._0 && ch <= C._9)
          return ch - C._0;
        if (ch >= C.A && ch <= C.F)
          return ch - (C.A - 10);
        if (ch >= C.a && ch <= C.f)
          return ch - (C.a - 10);
        return;
      };
      h2b = (hex) => {
        const e = "hex invalid";
        if (!isS(hex))
          return err(e);
        const hl = hex.length, al = hl / 2;
        if (hl % 2)
          return err(e);
        const array = u8n(al);
        for (let ai = 0, hi = 0; ai < al; ai++, hi += 2) {
          const n1 = _ch(hex.charCodeAt(hi));
          const n2 = _ch(hex.charCodeAt(hi + 1));
          if (n1 === void 0 || n2 === void 0)
            return err(e);
          array[ai] = n1 * 16 + n2;
        }
        return array;
      };
      n2b_32LE = (num) => h2b(padh(num, 32 * 2)).reverse();
      b2n_LE = (b) => BigInt("0x" + b2h(u8fr(au8(b, void 0)).reverse()));
      concatB = (...arrs) => {
        const r = u8n(arrs.reduce((sum, a) => sum + au8(a, void 0).length, 0));
        let pad = 0;
        arrs.forEach((a) => {
          r.set(a, pad);
          pad += a.length;
        });
        return r;
      };
      invert = (num, md) => {
        if (!isB(num))
          throw Error("Expecting bigint");
        if (num === 0n || md <= 0n)
          err("no inverse n=" + num + " mod=" + md);
        let a = M(num, md), b = md, x = 0n, y = 1n, u = 1n, v = 0n;
        while (a !== 0n) {
          const q = b / a, r = b % a;
          const m = x - u * q, n = y - v * q;
          b = a, a = r, x = u, y = v, u = m, v = n;
        }
        return b === 1n ? M(x, md) : err("no inverse");
      };
      pow2 = (x, power) => {
        let r = x;
        while (power-- > 0n) {
          r *= r;
          r %= P;
        }
        return r;
      };
      pow_2_252_3 = (x) => {
        const x2 = M(x * x);
        const b2 = M(x2 * x);
        const b4 = M(pow2(b2, 2n) * b2);
        const b5 = M(pow2(b4, 1n) * x);
        const b10 = M(pow2(b5, 5n) * b5);
        const b20 = M(pow2(b10, 10n) * b10);
        const b40 = M(pow2(b20, 20n) * b20);
        const b80 = M(pow2(b40, 40n) * b40);
        const b160 = M(pow2(b80, 80n) * b80);
        const b240 = M(pow2(b160, 80n) * b80);
        const b250 = M(pow2(b240, 10n) * b10);
        const pow_p_5_8 = M(pow2(b250, 2n) * x);
        return { pow_p_5_8, b2 };
      };
      RM1 = 19681161376707505956807079304988542015446066515923890162744021073123829784752n;
      uvRatio = (u, v) => {
        const v3 = M(v * v * v);
        const v7 = M(v3 * v3 * v);
        const pow = pow_2_252_3(u * v7).pow_p_5_8;
        let x = M(u * v3 * pow);
        const vx2 = M(v * x * x);
        const root1 = x;
        const root2 = M(x * RM1);
        const useRoot1 = vx2 === u;
        const useRoot2 = vx2 === M(-u);
        const noRoot = vx2 === M(BigInt(-1) * u * RM1);
        if (useRoot1)
          x = root1;
        if (useRoot2 || noRoot)
          x = root2;
        if ((M(x) & 1n) === 1n)
          x = M(-x);
        return { isValid: useRoot1 || useRoot2, value: x };
      };
      modL_LE = (hash) => M(b2n_LE(hash), N);
      sha512a = (...m) => etc.sha512Async(...m);
      sha512s = (...m) => {
        const fn = etc.sha512Sync;
        if (typeof fn !== "function")
          err("etc.sha512Sync not set");
        return fn(...m);
      };
      getExtendedNonDeterministicPublicKeyAsync = (priv) => {
        const prefix = etc.randomBytes(32);
        const point = G.mul(priv);
        const pointBytes = point.toRawBytes();
        return { head: void 0, prefix, scalar: priv, point, pointBytes };
      };
      _sign = (e, rBytes, msg) => {
        const { pointBytes: P2, scalar: s } = e;
        const r = modL_LE(rBytes);
        const R = G.mul(r).toRawBytes();
        const hashable = concatB(R, P2, msg);
        const finish = (hashed) => {
          const S = M(r + modL_LE(hashed) * s, N);
          return au8(concatB(R, n2b_32LE(S)), 64);
        };
        return { hashable, finish };
      };
      signNonDeterministicAsync = async (msg, privKey) => {
        const m = toU8(msg);
        const e = await getExtendedNonDeterministicPublicKeyAsync(privKey);
        const rBytes = await sha512a(e.prefix, m);
        return hashFinish(true, _sign(e, rBytes, m));
      };
      dvo = { zip215: false };
      _verify = (sig, msg, pub, opts = dvo) => {
        sig = toU8(sig, 64);
        msg = toU8(msg);
        pub = toU8(pub, 32);
        const { zip215 } = opts;
        let A, R, s, SB, hashable = new Uint8Array();
        try {
          A = Point.fromHex(pub, zip215);
          R = Point.fromHex(sig.slice(0, 32), zip215);
          s = b2n_LE(sig.slice(32, 64));
          SB = G.mul(s, false);
          hashable = concatB(R.toRawBytes(), A.toRawBytes(), msg);
        } catch (error) {
        }
        const finish = (hashed) => {
          if (SB == null)
            return false;
          if (!zip215 && A.isSmallOrder())
            return false;
          const k = modL_LE(hashed);
          const RkA = R.add(A.mul(k, false));
          return RkA.add(SB.negate()).clearCofactor().is0();
        };
        return { hashable, finish };
      };
      verifyAsync = async (s, m, p, opts = dvo) => hashFinish(true, _verify(s, m, p, opts));
      cr = () => (
        // We support: 1) browsers 2) node.js 19+
        typeof globalThis === "object" && "crypto" in globalThis ? globalThis.crypto : void 0
      );
      subtle = () => {
        const c = cr();
        return c && c.subtle || err("crypto.subtle must be defined");
      };
      etc = {
        bytesToHex: b2h,
        hexToBytes: h2b,
        concatBytes: concatB,
        mod: M,
        invert,
        randomBytes: (len = 32) => {
          const c = cr();
          if (!c || !c.getRandomValues)
            err("crypto.getRandomValues must be defined");
          return c.getRandomValues(u8n(len));
        },
        sha512Async: async (...messages) => {
          const s = subtle();
          const m = concatB(...messages);
          return u8n(await s.digest("SHA-512", m.buffer));
        },
        sha512Sync: void 0,
        // Actual logic below
        bigIntToBytes: n2b_32LE,
        bytesToBigInt: b2n_LE
      };
      W = 8;
      scalarBits = 256;
      pwindows = Math.ceil(scalarBits / W) + 1;
      pwindowSize = 2 ** (W - 1);
      precompute = () => {
        const points = [];
        let p = G, b = p;
        for (let w = 0; w < pwindows; w++) {
          b = p;
          points.push(b);
          for (let i = 1; i < pwindowSize; i++) {
            b = b.add(p);
            points.push(b);
          }
          p = b.double();
        }
        return points;
      };
      Gpows = void 0;
      wNAF = (n) => {
        const comp = Gpows || (Gpows = precompute());
        const ctneg = (cnd, p2) => {
          let n2 = p2.negate();
          return cnd ? n2 : p2;
        };
        let p = I, f = G;
        const pow_2_w = 2 ** W;
        const maxNum = pow_2_w;
        const mask = BigInt(pow_2_w - 1);
        const shiftBy = BigInt(W);
        for (let w = 0; w < pwindows; w++) {
          let wbits = Number(n & mask);
          n >>= shiftBy;
          if (wbits > pwindowSize) {
            wbits -= maxNum;
            n += 1n;
          }
          const off = w * pwindowSize;
          const offF = off, offP = off + Math.abs(wbits) - 1;
          const isEven = w % 2 !== 0, isNeg = wbits < 0;
          if (wbits === 0) {
            f = f.add(ctneg(isEven, comp[offF]));
          } else {
            p = p.add(ctneg(isNeg, comp[offP]));
          }
        }
        return { p, f };
      };
    }
  });

  // node_modules/@tideorg/js/dist/Models/Infos/OrkInfo.js
  function normalizeKeys(obj) {
    const normalized = {};
    Object.keys(obj).forEach((key) => {
      normalized[key.toLowerCase()] = obj[key];
    });
    return normalized;
  }
  var OrkInfo;
  var init_OrkInfo = __esm({
    "node_modules/@tideorg/js/dist/Models/Infos/OrkInfo.js"() {
      init_Ed255192();
      init_Serialization();
      OrkInfo = class _OrkInfo {
        constructor(orkID, orkPublic, orkURL, orkPaymentPublic) {
          this.orkID = orkID;
          this.orkPublic = orkPublic;
          this.orkURL = orkURL;
          this.orkPaymentPublic = orkPaymentPublic;
        }
        toString() {
          return JSON.stringify({
            Id: this.orkID,
            PublicKey: this.orkPublic.toBase64(),
            URL: this.orkURL,
            PaymentPublicKey: this.orkPaymentPublic.toBase64()
          });
        }
        toNativeTypeObject() {
          return {
            Id: this.orkID,
            PublicKey: this.orkPublic.toBase64(),
            URL: this.orkURL,
            PaymentPublicKey: this.orkPaymentPublic.toBase64()
          };
        }
        static fromNativeTypeObject(json) {
          return new _OrkInfo(json.Id, Point.fromBase64(json.PublicKey), json.URL, Point.fromBase64(json.PaymentPublicKey));
        }
        static from(json) {
          const { publickey, paymentpublickey, id, url } = normalizeKeys(json);
          const pub = Point.fromBytes(Hex2Bytes(publickey).slice(3));
          const paymentPub = Point.fromBytes(Hex2Bytes(paymentpublickey).slice(3));
          return new _OrkInfo(id, pub, url, paymentPub);
        }
      };
    }
  });

  // node_modules/@tideorg/js/dist/Models/Infos/KeyInfo.js
  var KeyInfo;
  var init_KeyInfo = __esm({
    "node_modules/@tideorg/js/dist/Models/Infos/KeyInfo.js"() {
      init_Ed255192();
      init_OrkInfo();
      KeyInfo = class _KeyInfo {
        constructor(userId, userPublic, userM, orkInfo) {
          this.UserId = userId;
          this.UserPublic = userPublic;
          this.UserM = userM;
          this.OrkInfo = orkInfo;
        }
        toString() {
          return JSON.stringify({
            UserId: this.UserId,
            UserPublic: this.UserPublic.toBase64(),
            UserM: this.UserM,
            OrkInfos: this.OrkInfo.map((info) => info.toString())
          });
        }
        toNativeTypeObject() {
          return {
            UserId: this.UserId,
            UserPublic: this.UserPublic.toBase64(),
            UserM: this.UserM,
            OrkInfos: this.OrkInfo.map((info) => info.toNativeTypeObject())
          };
        }
        static from(data) {
          const json = JSON.parse(data);
          const pub = Point.fromBase64(json.UserPublic);
          const orkInfo = json.OrkInfos.map((orkInfo2) => OrkInfo.from(orkInfo2));
          return new _KeyInfo(json.UserId, pub, json.UserM, orkInfo);
        }
        static fromNativeTypeObject(json) {
          return new _KeyInfo(json.UserId, Point.fromBase64(json.UserPublic), json.UserM, json.OrkInfos.map((o) => OrkInfo.fromNativeTypeObject(o)));
        }
      };
    }
  });

  // node_modules/@tideorg/js/dist/Clients/NetworkClient.js
  var init_NetworkClient = __esm({
    "node_modules/@tideorg/js/dist/Clients/NetworkClient.js"() {
      init_KeyInfo();
      init_OrkInfo();
      init_ClientBase();
    }
  });

  // node_modules/@tideorg/js/dist/Clients/NodeClient.js
  var init_NodeClient = __esm({
    "node_modules/@tideorg/js/dist/Clients/NodeClient.js"() {
      init_Cryptide();
      init_ClientBase();
      init_Serialization();
      init_Ed255192();
    }
  });

  // node_modules/@tideorg/js/dist/Models/Responses/Vendor/VoucherResponse.js
  var VoucherResponse;
  var init_VoucherResponse = __esm({
    "node_modules/@tideorg/js/dist/Models/Responses/Vendor/VoucherResponse.js"() {
      VoucherResponse = class _VoucherResponse {
        constructor(voucherPacks, qPub, payerPub, Yhat, blurerK, UDeObf) {
          this.voucherPacks = voucherPacks;
          this.qPub = qPub;
          this.payerPub = payerPub;
          this.Yhat = Yhat;
          this.blurerK = blurerK;
          this.UDeObf = UDeObf;
        }
        static from(data, blurerK) {
          const json = JSON.parse(data);
          return new _VoucherResponse(json.voucherPacks, json.QPub, json.PayerPub, json.YHat, blurerK, json.UDeObf);
        }
        toORK(index) {
          return JSON.stringify({
            VoucherPack: this.voucherPacks[index],
            YHat: this.Yhat,
            QPub: this.qPub,
            BlurerK: this.blurerK,
            PayerPublic: this.payerPub
          });
        }
      };
    }
  });

  // node_modules/@tideorg/js/dist/Clients/VoucherClient.js
  var init_VoucherClient = __esm({
    "node_modules/@tideorg/js/dist/Clients/VoucherClient.js"() {
      init_ClientBase();
      init_VoucherResponse();
    }
  });

  // node_modules/@tideorg/js/dist/Clients/index.js
  var init_Clients = __esm({
    "node_modules/@tideorg/js/dist/Clients/index.js"() {
      init_ClientBase();
      init_NetworkClient();
      init_NodeClient();
      init_VoucherClient();
    }
  });

  // node_modules/@tideorg/js/dist/Tools/TideMemory.js
  var TideMemory;
  var init_TideMemory = __esm({
    "node_modules/@tideorg/js/dist/Tools/TideMemory.js"() {
      TideMemory = class _TideMemory extends Uint8Array {
        static CreateFromArray(datas) {
          if (datas.length == 0)
            return new _TideMemory();
          const length = datas.reduce((sum, next) => sum + 4 + next.length, 0);
          const mem = this.Create(datas[0], length);
          for (let i = 1; i < datas.length; i++) {
            mem.WriteValue(i, datas[i]);
          }
          return mem;
        }
        static Create(initialValue, totalLength, version = 1) {
          if (totalLength < initialValue.length + 4) {
            throw new Error("Not enough space to allocate requested data. Make sure to request more space in totalLength than length of InitialValue plus 4 bytes for length.");
          }
          const bufferLength = 4 + totalLength;
          const buffer = new _TideMemory(bufferLength);
          const dataView = new DataView(buffer.buffer);
          dataView.setInt32(0, version, true);
          let dataLocationIndex = 4;
          dataView.setInt32(dataLocationIndex, initialValue.length, true);
          dataLocationIndex += 4;
          buffer.set(initialValue, dataLocationIndex);
          return buffer;
        }
        WriteValue(index, value) {
          if (index < 0)
            throw new Error("Index cannot be less than 0");
          if (index === 0)
            throw new Error("Use CreateTideMemory to set value at index 0");
          if (this.length < 4 + value.length)
            throw new Error("Could not write to memory. Memory too small for this value");
          const dataView = new DataView(this.buffer);
          let dataLocationIndex = 4;
          for (let i = 0; i < index; i++) {
            if (dataLocationIndex + 4 > this.length) {
              throw new RangeError("Index out of range.");
            }
            const nextDataLength = dataView.getInt32(dataLocationIndex, true);
            dataLocationIndex += 4;
            dataLocationIndex += nextDataLength;
          }
          if (dataLocationIndex + 4 + value.length > this.length) {
            throw new RangeError("Not enough space to write value");
          }
          const existingLength = dataView.getInt32(dataLocationIndex, true);
          if (existingLength !== 0) {
            throw new Error("Data has already been written to this index");
          }
          dataView.setInt32(dataLocationIndex, value.length, true);
          dataLocationIndex += 4;
          this.set(value, dataLocationIndex);
        }
        GetValue(index) {
          if (this.length < 4) {
            throw new Error("Insufficient data to read.");
          }
          const dataView = new DataView(this.buffer, this.byteOffset, this.byteLength);
          let dataLocationIndex = 4;
          for (let i = 0; i < index; i++) {
            if (dataLocationIndex + 4 > this.length) {
              throw new RangeError("Index out of range.");
            }
            const nextDataLength = dataView.getInt32(dataLocationIndex, true);
            dataLocationIndex += 4 + nextDataLength;
          }
          if (dataLocationIndex + 4 > this.length) {
            throw new RangeError("Index out of range.");
          }
          const finalDataLength = dataView.getInt32(dataLocationIndex, true);
          dataLocationIndex += 4;
          if (dataLocationIndex + finalDataLength > this.length) {
            throw new RangeError("Index out of range.");
          }
          return this.subarray(dataLocationIndex, dataLocationIndex + finalDataLength);
        }
        TryGetValue(index, returnObj) {
          try {
            returnObj.result = this.GetValue(index);
            return true;
          } catch {
            returnObj.result = void 0;
            return false;
          }
        }
      };
    }
  });

  // node_modules/@tideorg/js/dist/Models/Policy.js
  var ApprovalType, ExecutionType, Policy, PolicyParameters, PolicyV2, PolicyV1;
  var init_Policy = __esm({
    "node_modules/@tideorg/js/dist/Models/Policy.js"() {
      init_TideMemory();
      init_Serialization();
      (function(ApprovalType2) {
        ApprovalType2[ApprovalType2["EXPLICIT"] = 0] = "EXPLICIT";
        ApprovalType2[ApprovalType2["IMPLICIT"] = 1] = "IMPLICIT";
      })(ApprovalType || (ApprovalType = {}));
      (function(ExecutionType2) {
        ExecutionType2[ExecutionType2["PRIVATE"] = 0] = "PRIVATE";
        ExecutionType2[ExecutionType2["PUBLIC"] = 1] = "PUBLIC";
      })(ExecutionType || (ExecutionType = {}));
      Policy = class _Policy {
        constructor(data) {
          if (typeof data["version"] !== "string")
            throw "Version is not a string";
          if (new.target === _Policy) {
            if (data["version"] !== _Policy.latestVersion) {
              throw "Breaking changes made to Policies. Update how you create a policy in your application";
            }
          }
          this.version = data["version"];
          if (typeof data["contractId"] !== "string")
            throw "ContractId is not a string";
          this.contractId = data["contractId"];
          if (!Array.isArray(data["modelId"]) && typeof data["modelId"] !== "string")
            throw "ModelId is not a string";
          this.modelIds = typeof data["modelId"] === "string" ? [data["modelId"]] : data["modelId"];
          if (typeof data["keyId"] !== "string")
            throw "KeyId is not a string";
          this.keyId = data["keyId"];
          this.approvalType = data.approvalType;
          this.executionType = data.executionType;
          if (!data["params"])
            throw "Params is null";
          this.params = data["params"] instanceof PolicyParameters ? data["params"] : new PolicyParameters(data["params"]);
          this.dataToVerify = TideMemory.CreateFromArray([
            StringToUint8Array(this.version),
            StringToUint8Array(this.contractId),
            TideMemory.CreateFromArray(this.modelIds.map((i) => StringToUint8Array(i))),
            StringToUint8Array(this.keyId),
            StringToUint8Array(ApprovalType[this.approvalType]),
            StringToUint8Array(ExecutionType[this.executionType]),
            this.params.toBytes()
          ]);
        }
        static from(data) {
          const d = new TideMemory(data.length);
          d.set(data);
          const dataToVerify = d.GetValue(0);
          const version = StringFromUint8Array(dataToVerify.GetValue(0));
          if (version != _Policy.latestVersion) {
            switch (version) {
              case PolicyV1.thisVersion:
                return PolicyV1.from(d);
              case PolicyV2.thisVersion:
                return PolicyV2.from(d);
              default:
                throw Error("Unknown policy version: " + version);
            }
          }
          const contractId = StringFromUint8Array(dataToVerify.GetValue(1));
          const modelIdSection = dataToVerify.GetValue(2);
          const modelIds = [];
          let returnObj = { result: void 0 };
          for (let i = 0; modelIdSection.TryGetValue(i, returnObj); i++) {
            modelIds.push(StringFromUint8Array(returnObj.result));
          }
          const keyId = StringFromUint8Array(dataToVerify.GetValue(3));
          const approvalType = ApprovalType[StringFromUint8Array(dataToVerify.GetValue(4))];
          const executionType = ExecutionType[StringFromUint8Array(dataToVerify.GetValue(5))];
          const params = new PolicyParameters(dataToVerify.GetValue(6));
          const p = new _Policy({
            version,
            contractId,
            modelId: modelIds,
            keyId,
            approvalType,
            executionType,
            params
          });
          const sigRes = { result: void 0 };
          if (d.TryGetValue(1, sigRes)) {
            p.signature = sigRes.result;
          }
          return p;
        }
        toBytes() {
          let d = [
            TideMemory.CreateFromArray([
              StringToUint8Array(this.version),
              StringToUint8Array(this.contractId),
              TideMemory.CreateFromArray(this.modelIds.map((i) => StringToUint8Array(i))),
              StringToUint8Array(this.keyId),
              StringToUint8Array(ApprovalType[this.approvalType]),
              StringToUint8Array(ExecutionType[this.executionType]),
              this.params.toBytes()
            ])
          ];
          if (this.signature)
            d.push(this.signature);
          return TideMemory.CreateFromArray(d);
        }
      };
      Policy.latestVersion = "3";
      PolicyParameters = class _PolicyParameters {
        constructor(data) {
          if (data instanceof Uint8Array) {
            this.entries = _PolicyParameters.fromBytes(data);
          } else {
            this.entries = new Map(data);
          }
        }
        static fromBytes(data) {
          let params = /* @__PURE__ */ new Map();
          let i = 0;
          const value = { result: void 0 };
          const tideData = new TideMemory(data.length);
          tideData.set(data);
          while (tideData.TryGetValue(i, value)) {
            const nameBytes = value.result.GetValue(0);
            const name = StringFromUint8Array(nameBytes);
            const typeBytes = value.result.GetValue(1);
            const type = StringFromUint8Array(typeBytes);
            const dataBytes = value.result.GetValue(2);
            let datum;
            switch (type) {
              case "str":
                datum = StringFromUint8Array(dataBytes);
                break;
              case "num":
                const numView = new DataView(dataBytes.buffer, dataBytes.byteOffset, dataBytes.byteLength);
                datum = numView.getInt32(0, true);
                break;
              case "bnum":
                datum = BigIntFromByteArray(dataBytes);
                break;
              case "bln":
                datum = dataBytes[0] === 1;
                break;
              case "byt":
                datum = new Uint8Array(dataBytes);
                break;
              default:
                throw new Error(`Could not find type of ${type}`);
            }
            params.set(name, datum);
            i++;
          }
          return params;
        }
        tryGetParameter(key) {
          try {
            return [true, this.getParameter(key)];
          } catch {
            return [false, null];
          }
        }
        getParameter(key) {
          if (!this.entries.has(key)) {
            throw new Error(`Parameter '${key}' not found`);
          }
          const value = this.entries.get(key);
          const actualType = value instanceof Uint8Array ? "Uint8Array" : typeof value;
          let expectedType;
          if (value instanceof Uint8Array) {
            expectedType = "Uint8Array";
          } else {
            expectedType = typeof value;
          }
          const isCorrectType = typeof value === "string" && value.constructor === String || typeof value === "number" && value.constructor === Number || typeof value === "bigint" && value.constructor === BigInt || typeof value === "boolean" && value.constructor === Boolean || value instanceof Uint8Array;
          if (!isCorrectType) {
            throw new Error(`Parameter '${key}' exists but has unexpected type '${actualType}'`);
          }
          return value;
        }
        toBytes() {
          let params = [];
          for (const [key, value] of this.entries) {
            const nameBytes = StringToUint8Array(key);
            let dataBytes, typeStr;
            if (typeof value === "string") {
              dataBytes = StringToUint8Array(value);
              typeStr = "str";
            } else if (typeof value === "number" && Number.isInteger(value)) {
              const buffer = new ArrayBuffer(4);
              const view = new DataView(buffer);
              view.setInt32(0, value, true);
              dataBytes = new Uint8Array(buffer);
              typeStr = "num";
            } else if (typeof value === "bigint") {
              dataBytes = BigIntToByteArray(value);
              typeStr = "bnum";
            } else if (typeof value === "boolean") {
              dataBytes = new Uint8Array([value ? 1 : 0]);
              typeStr = "bln";
            } else if (value instanceof Uint8Array) {
              dataBytes = value;
              typeStr = "byt";
            } else {
              throw new Error(`Could not serialize key '${key}' of type '${typeof value}'`);
            }
            const typeBytes = StringToUint8Array(typeStr);
            const paramMemory = TideMemory.CreateFromArray([nameBytes, typeBytes, dataBytes]);
            params.push(paramMemory);
          }
          return TideMemory.CreateFromArray(params);
        }
      };
      PolicyV2 = class _PolicyV2 extends Policy {
        static from(data) {
          const dataToVerify = data.GetValue(0);
          const v = StringFromUint8Array(dataToVerify.GetValue(0));
          if (v != _PolicyV2.thisVersion) {
            throw Error("Dev error");
          }
          const contractId = StringFromUint8Array(dataToVerify.GetValue(1));
          const modelId = StringFromUint8Array(dataToVerify.GetValue(2));
          const keyId = StringFromUint8Array(dataToVerify.GetValue(3));
          const approvalType = ApprovalType[StringFromUint8Array(dataToVerify.GetValue(4))];
          const executionType = ExecutionType[StringFromUint8Array(dataToVerify.GetValue(5))];
          const params = new PolicyParameters(dataToVerify.GetValue(6));
          const p = new _PolicyV2({
            version: v,
            contractId,
            modelId,
            keyId,
            approvalType,
            executionType,
            params
          });
          const sigRes = { result: void 0 };
          if (data.TryGetValue(1, sigRes)) {
            p.signature = sigRes.result;
          }
          return p;
        }
        toBytes() {
          let d = [
            TideMemory.CreateFromArray([
              StringToUint8Array(this.version),
              StringToUint8Array(this.contractId),
              StringToUint8Array(this.modelIds[0]),
              StringToUint8Array(this.keyId),
              StringToUint8Array(ApprovalType[this.approvalType]),
              StringToUint8Array(ExecutionType[this.executionType]),
              this.params.toBytes()
            ])
          ];
          if (this.signature)
            d.push(this.signature);
          return TideMemory.CreateFromArray(d);
        }
      };
      PolicyV2.thisVersion = "2";
      PolicyV1 = class _PolicyV1 extends Policy {
        static from(data) {
          const dataToVerify = data.GetValue(0);
          const v = StringFromUint8Array(dataToVerify.GetValue(0));
          if (v != _PolicyV1.thisVersion) {
            throw Error("Dev error");
          }
          const contractId = StringFromUint8Array(dataToVerify.GetValue(1));
          const modelId = StringFromUint8Array(dataToVerify.GetValue(2));
          const keyId = StringFromUint8Array(dataToVerify.GetValue(3));
          const params = new PolicyParameters(dataToVerify.GetValue(4));
          const p = new _PolicyV1({
            version: v,
            contractId,
            modelId,
            keyId,
            approvalType: ApprovalType.EXPLICIT,
            // didn't exist on v1 so this is default
            executionType: ExecutionType.PUBLIC,
            // didn't exist on v1 so this is default
            params
          });
          const sigRes = { result: void 0 };
          if (data.TryGetValue(1, sigRes)) {
            p.signature = sigRes.result;
          }
          return p;
        }
        toBytes() {
          let d = [
            TideMemory.CreateFromArray([
              StringToUint8Array(_PolicyV1.thisVersion),
              StringToUint8Array(this.contractId),
              StringToUint8Array(this.modelIds[0]),
              StringToUint8Array(this.keyId),
              this.params.toBytes()
            ])
          ];
          if (this.signature)
            d.push(this.signature);
          return TideMemory.CreateFromArray(d);
        }
      };
      PolicyV1.thisVersion = "1";
    }
  });

  // node_modules/@tideorg/js/dist/Models/BaseTideRequest.js
  var BaseTideRequest;
  var init_BaseTideRequest = __esm({
    "node_modules/@tideorg/js/dist/Models/BaseTideRequest.js"() {
      init_BaseContract();
      init_TideMemory();
      init_Policy();
      init_Hash();
      init_Serialization();
      init_TideSignature();
      init_Cryptide();
      BaseTideRequest = class _BaseTideRequest {
        constructor(name, version, authFlow, draft = new Uint8Array(), dyanmicData = new Uint8Array()) {
          this.name = name;
          this.version = version;
          this.authFlow = authFlow;
          this.draft = new TideMemory(draft.length);
          this.draft.set(draft);
          this.dyanmicData = new TideMemory(dyanmicData.length);
          this.dyanmicData.set(dyanmicData);
          this.authorization = new TideMemory();
          this.authorizerCert = new TideMemory();
          ;
          this.authorizer = new TideMemory();
          this.expiry = Math.floor(Date.now() / 1e3) + 30;
          this.policy = new TideMemory();
        }
        id() {
          return this.name + ":" + this.version;
        }
        /**
         * This isn't copying. Just created another BaseTideRequest object that allows you to point each individual field to OTHER sections of memory.
         * If you modify an existing 'replicated' field, you'll also modify the other object you originally replicated.
         */
        replicate() {
          const r = new _BaseTideRequest(this.name, this.version, this.authFlow, this.draft, this.dyanmicData);
          r.authorization = this.authorization;
          r.authorizerCert = this.authorizerCert;
          r.authorizer = this.authorizer;
          r.expiry = this.expiry;
          r.policy = this.policy;
          return r;
        }
        setNewDynamicData(d) {
          this.dyanmicData = new TideMemory(d.length);
          this.dyanmicData.set(d);
          return this;
        }
        setCustomExpiry(timeFromNowInSeconds) {
          this.expiry = Math.floor(Date.now() / 1e3) + timeFromNowInSeconds;
          return this;
        }
        addAuthorizer(authorizer) {
          this.authorizer = new TideMemory(authorizer.length);
          this.authorizer.set(authorizer);
        }
        addAuthorizerCertificate(authorizerCertificate) {
          this.authorizerCert = new TideMemory(authorizerCertificate.length);
          this.authorizerCert.set(authorizerCertificate);
        }
        addAuthorization(authorization) {
          this.authorization = new TideMemory(authorization.length);
          this.authorization.set(authorization);
          return this;
        }
        addPolicy(policy) {
          this.policy = new TideMemory(policy.length);
          this.policy.set(policy);
          return this;
        }
        hasPolicy() {
          return this.policy.length != 0;
        }
        // Additional method from tide-js version
        async dataToAuthorize() {
          return StringToUint8Array("<datatoauthorize-" + this.name + ":" + this.version + bytesToBase64(await SHA512_Digest(this.draft)) + this.expiry.toString() + "-datatoauthorize>");
        }
        // Additional method from tide-js version
        async dataToApprove() {
          const creationTime = this.authorization.GetValue(0).GetValue(0);
          const creationSig = this.authorization.GetValue(0).GetValue(1);
          const creationMessage = new PolicyAuthorizedTideRequestSignatureFormat(creationTime, this.expiry, this.id(), await SHA512_Digest(this.draft));
          return Serialization_exports.ConcatUint8Arrays([creationMessage.format(), creationSig]);
        }
        async getRequestInitDetails() {
          const te = new TextEncoder();
          return {
            "creationTime": _BaseTideRequest.uint32ToUint8ArrayLE(Math.floor(Date.now() / 1e3)),
            // now
            "expireTime": _BaseTideRequest.uint32ToUint8ArrayLE(this.expiry),
            "modelId": te.encode(this.id()),
            "draftHash": new TideMemory(await crypto.subtle.digest("SHA-512", this.draft))
          };
        }
        addCreationSignature(creationTime, sig) {
          this.authorization = TideMemory.CreateFromArray([
            TideMemory.CreateFromArray([
              creationTime,
              sig
            ]),
            new TideMemory()
            // empty as no approvals have been added yet
          ]);
          return this;
        }
        isInitialized() {
          try {
            if (this.authorization.GetValue(0).GetValue(0).length > 0 && this.authorization.GetValue(0).GetValue(1).length == 64)
              return true;
            else
              return false;
          } catch {
            return false;
          }
        }
        getUniqueId() {
          if (!this.isInitialized())
            throw "Must initialize request to generate unique id";
          const bytes = this.authorization.GetValue(0).GetValue(1);
          return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
        }
        getInitializedTime() {
          if (!this.isInitialized())
            throw "Must initialize request to get creation time";
          const time_bytes = this.authorization.GetValue(0).GetValue(0);
          return _BaseTideRequest.uint8ArrayToUint32LE(time_bytes);
        }
        getCurrentApprovalCount() {
          if (!this.isInitialized())
            throw "Must initialize request to get approval count";
          let i = 0;
          let res = { result: void 0 };
          while (this.authorizer.TryGetValue(i, res)) {
            i++;
          }
          return i;
        }
        getPolicy() {
          return Policy.from(this.policy);
        }
        /**
         * Add an approval for this request. To be used for policy auth flow
         */
        addApproval(doken, sig) {
          let res = {};
          if (!Serialization_exports.TryGetValue(this.authorization, 0, res))
            throw Error("Creation authorization hasn't been added yet");
          let existingSessKeySigs = [];
          let currentSig = { result: void 0 };
          for (let i = 0; Serialization_exports.TryGetValue(Serialization_exports.GetValue(this.authorization, 1), i, currentSig); i++) {
            if (currentSig.result.length == 0)
              continue;
            existingSessKeySigs.push(currentSig.result);
          }
          let existingDokens = [];
          let currentDoken = { result: void 0 };
          for (let i = 0; Serialization_exports.TryGetValue(this.authorizer, i, currentDoken); i++) {
            if (currentDoken.result.length == 0)
              continue;
            existingDokens.push(currentDoken.result);
          }
          existingDokens.push(StringToUint8Array(doken.serialize()));
          existingSessKeySigs.push(sig);
          this.authorization = TideMemory.CreateFromArray([
            Serialization_exports.GetValue(this.authorization, 0),
            Serialization_exports.CreateTideMemoryFromArray(existingSessKeySigs)
          ]);
          this.authorizer = TideMemory.CreateFromArray(existingDokens);
        }
        removeApproval(approvalVuid) {
          if (!this.isInitialized())
            return false;
          if (this.getCurrentApprovalCount() == 0)
            return false;
          try {
            let i = 0;
            let res = { result: new TideMemory() };
            let dokenWithVuidFound = {};
            let keepTheseDokensList = [];
            let keepTheseApprovalSigs = [];
            while (this.authorizer.TryGetValue(i, res)) {
              const d = new Doken(res.result);
              if (d.hasVuid(approvalVuid)) {
                dokenWithVuidFound = {
                  index: i,
                  value: d
                };
              } else {
                keepTheseDokensList.push(res.result);
                keepTheseApprovalSigs.push(this.authorization.GetValue(1).GetValue(i));
              }
              i++;
            }
            if (dokenWithVuidFound) {
              const creationAuth = this.authorization.GetValue(0);
              this.authorization = TideMemory.CreateFromArray([
                creationAuth,
                TideMemory.CreateFromArray(keepTheseApprovalSigs)
              ]);
              this.authorizer = TideMemory.CreateFromArray(keepTheseDokensList);
              return true;
            } else
              return false;
          } catch (ex) {
            console.error(ex);
            return false;
          }
        }
        encode() {
          if (this.authorizer == null)
            throw Error("Authorizer not added to request");
          if (this.authorizerCert == null)
            throw Error("Authorizer cert not provided");
          if (this.authorization == null)
            throw Error("Authorize this request first with an authorizer");
          const te = new TextEncoder();
          const name_b = te.encode(this.name);
          const version_b = te.encode(this.version);
          const authFlow_b = te.encode(this.authFlow);
          const expiry = _BaseTideRequest.uint32ToUint8ArrayLE(this.expiry);
          const req = TideMemory.CreateFromArray([
            name_b,
            version_b,
            expiry,
            this.draft,
            authFlow_b,
            this.dyanmicData,
            this.authorizer,
            this.authorization,
            this.authorizerCert,
            this.policy
          ]);
          return req;
        }
        static decode(data) {
          const d = new TideMemory(data.length);
          d.set(data);
          const name = new TextDecoder().decode(d.GetValue(0));
          const version = new TextDecoder().decode(d.GetValue(1));
          if (this._name != void 0 && this._version != void 0) {
            if (name != this._name || version != this._version)
              throw Error("Name and Version in decoded data don't match this object's set name and version.");
          }
          const expiry = _BaseTideRequest.uint8ArrayToUint32LE(d.GetValue(2));
          const draft = d.GetValue(3);
          const authFlow = new TextDecoder().decode(d.GetValue(4));
          const dynamicData = d.GetValue(5);
          const authorizer = d.GetValue(6);
          const authorization = d.GetValue(7);
          const authorizerCert = d.GetValue(8);
          const policy = d.GetValue(9);
          const request = new this(name, version, authFlow, draft, dynamicData);
          request.expiry = expiry;
          request.authorizer = authorizer;
          request.authorization = authorization;
          request.authorizerCert = authorizerCert;
          request.policy = policy;
          return request;
        }
        static uint32ToUint8ArrayLE(num) {
          const arr = new Uint8Array(8);
          arr[0] = num & 255;
          arr[1] = num >>> 8 & 255;
          arr[2] = num >>> 16 & 255;
          arr[3] = num >>> 24 & 255;
          return arr;
        }
        static uint8ArrayToUint32LE(bytes) {
          if (bytes.length !== 8) {
            throw new Error("Expected 8 bytes for a 64-bit value");
          }
          return bytes[0] + (bytes[1] << 8) + (bytes[2] << 16) + bytes[3] * 16777216;
        }
      };
    }
  });

  // node_modules/@tideorg/js/dist/Contracts/BaseContract.js
  function base64UrlDecode(input) {
    let output = input.replaceAll("-", "+").replaceAll("_", "/");
    switch (output.length % 4) {
      case 0:
        break;
      case 2:
        output += "==";
        break;
      case 3:
        output += "=";
        break;
      default:
        throw new Error("Input is not of the correct length.");
    }
    try {
      return b64DecodeUnicode(output);
    } catch (error) {
      return atob(output);
    }
  }
  function b64DecodeUnicode(input) {
    return decodeURIComponent(atob(input).replace(/(.)/g, (m, p) => {
      let code = p.charCodeAt(0).toString(16).toUpperCase();
      if (code.length < 2) {
        code = "0" + code;
      }
      return "%" + code;
    }));
  }
  var BaseContract, Doken;
  var init_BaseContract = __esm({
    "node_modules/@tideorg/js/dist/Contracts/BaseContract.js"() {
      init_Policy();
      init_BaseTideRequest();
      init_Serialization();
      BaseContract = class {
        /**
         * Inheritors must implement this if the policy has set it's approvalType to EXPLICIT
         * @param policy Policy object
         * @param approverDokens Approver Dokens
         */
        validateApprovers(policy, approverDokens) {
          throw `validateApprovers not implemented`;
        }
        /**
         * Inheritors must implement this if the policy has set it's executionType to PRIVATE
         * @param policy Policy object
         * @param executorDoken Executor Doken
         */
        validateExecutor(policy, executorDoken) {
          throw `validateExecutor not implemented`;
        }
        /**
         * To help with clients testing if their Tide Request will pass their contract's specified contract
         * @param policy Serialized policy from Tide
         * @returns
         */
        async testPolicy(policy, executorDoken = null) {
          const p = policy instanceof Uint8Array ? Policy.from(policy) : policy;
          if (p.contractId !== this.id)
            throw `Mismatch between policy provided's contract (${p.contractId}) and this contract's id (${this.id})`;
          if (!p.modelIds.includes(this.tideRequest.id()) && p.modelIds[0] !== "any")
            throw `Mismatch between policy provided model id (${p.modelIds}) and tide request id (${this.tideRequest.id()})`;
          try {
            await this.validateData(p);
            if (p.approvalType == ApprovalType.EXPLICIT)
              await this.validateApprovers(p, this.dokens);
            if (p.executionType == ExecutionType.PRIVATE) {
              if (!executorDoken)
                throw `Policy as set it's execution type to PRIVATE. You must test this with the doken of the executor`;
              await this.validateExecutor(p, new Doken(executorDoken));
            }
            return {
              success: true
            };
          } catch (ex) {
            return {
              success: false,
              failed: ex
            };
          }
        }
        constructor(tideRequest) {
          this.dokens = [];
          this.tideRequest = tideRequest instanceof Uint8Array ? BaseTideRequest.decode(tideRequest) : tideRequest;
          this.authorizedRequestPayload = this.tideRequest.draft;
          this.informationalRequestPayload = this.tideRequest.dyanmicData;
          let res = { result: new Uint8Array() };
          let i = 0;
          while (this.tideRequest.authorizer.TryGetValue(i, res)) {
            this.dokens.push(new Doken(res.result));
            i++;
          }
        }
      };
      Doken = class {
        constructor(d) {
          if (!d || d.length === 0) {
            throw new Error("Doken constructor: received empty or null Uint8Array");
          }
          const tokenString = typeof d === "string" ? d : StringFromUint8Array(d);
          const s = tokenString.split(".");
          if (s.length !== 3) {
            throw new Error(`Doken constructor: invalid token format. Expected 3 parts (header.payload.signature) but got ${s.length} parts in: "${tokenString.substring(0, 50)}..."`);
          }
          try {
            const decodedPayload = base64UrlDecode(s[1]);
            this.payload = JSON.parse(decodedPayload);
          } catch (error) {
            throw new Error(`Doken constructor: failed to parse token payload. ${error instanceof Error ? error.message : String(error)}. Raw payload part: "${s[1].substring(0, 50)}..."`);
          }
          if (!this.payload || typeof this.payload !== "object") {
            throw new Error(`Doken constructor: parsed payload is not a valid object. Got type: ${typeof this.payload}`);
          }
        }
        hasResourceAccessRole(role, client) {
          if (!role)
            throw new Error("hasResourceAccessRole: role parameter is empty or undefined");
          if (!client)
            throw new Error("hasResourceAccessRole: client parameter is empty or undefined");
          if (!this.payload.resource_access) {
            return false;
          }
          if (!this.payload.resource_access[client]) {
            return false;
          }
          if (!Array.isArray(this.payload.resource_access[client].roles)) {
            return false;
          }
          return this.payload.resource_access[client].roles.includes(role);
        }
        hasRealmAccessRole(role) {
          if (!role)
            throw new Error("hasRealmAccessRole: role parameter is empty or undefined");
          if (!this.payload.realm_access) {
            return false;
          }
          if (!Array.isArray(this.payload.realm_access.roles)) {
            return false;
          }
          return this.payload.realm_access.roles.includes(role);
        }
        hasVuid(vuid) {
          if (!vuid)
            throw new Error("hasVuid: vuid cannot be null");
          if (!this.payload.vuid)
            throw new Error("hasVuid: cannot find vuid in paylod");
          return this.payload.vuid === vuid;
        }
      };
    }
  });

  // node_modules/@tideorg/js/dist/Contracts/GenericRealmAccessThresholdRoleContract.js
  var GenericRealmAccessThresholdRoleContract;
  var init_GenericRealmAccessThresholdRoleContract = __esm({
    "node_modules/@tideorg/js/dist/Contracts/GenericRealmAccessThresholdRoleContract.js"() {
      init_BaseContract();
      GenericRealmAccessThresholdRoleContract = class extends BaseContract {
        constructor() {
          super(...arguments);
          this.id = "GenericRealmAccessThresholdRole:1";
        }
        validateData(policy) {
          console.warn("Validate Data not implemented!");
          return;
        }
        async validateApprovers(policy, approverDokens) {
          let successfulDokens = 0;
          approverDokens.forEach((d) => {
            if (d.hasRealmAccessRole(policy.params.getParameter("role")))
              successfulDokens++;
          });
          const threshold = policy.params.getParameter("threshold");
          if (successfulDokens < threshold)
            throw "Not enough successful dokens with requires roles/clients";
        }
      };
    }
  });

  // node_modules/@tideorg/js/dist/Contracts/GenericResourceAccessThresholdRoleContract.js
  var GenericResourceAccessThresholdRoleContract;
  var init_GenericResourceAccessThresholdRoleContract = __esm({
    "node_modules/@tideorg/js/dist/Contracts/GenericResourceAccessThresholdRoleContract.js"() {
      init_BaseContract();
      GenericResourceAccessThresholdRoleContract = class extends BaseContract {
        constructor() {
          super(...arguments);
          this.id = "GenericResourceAccessThresholdRole:1";
        }
        validateData(policy) {
          console.warn("Validate Data not implemented!");
          return;
        }
        async validateApprovers(policy, approverDokens) {
          let successfulDokens = 0;
          approverDokens.forEach((d) => {
            if (d.hasResourceAccessRole(policy.params.getParameter("role"), policy.params.getParameter("resource")))
              successfulDokens++;
          });
          const threshold = policy.params.getParameter("threshold");
          if (successfulDokens < threshold)
            throw "Not enough successful dokens with requires roles/clients";
        }
      };
    }
  });

  // node_modules/@tideorg/js/dist/Contracts/index.js
  var Contracts_exports = {};
  __export(Contracts_exports, {
    BaseContract: () => BaseContract,
    Doken: () => Doken,
    GenericRealmAccessThresholdRoleContract: () => GenericRealmAccessThresholdRoleContract,
    GenericResourceAccessThresholdRoleContract: () => GenericResourceAccessThresholdRoleContract
  });
  var init_Contracts = __esm({
    "node_modules/@tideorg/js/dist/Contracts/index.js"() {
      init_BaseContract();
      init_GenericRealmAccessThresholdRoleContract();
      init_GenericResourceAccessThresholdRoleContract();
    }
  });

  // node_modules/@tideorg/js/dist/Tools/Utils.js
  function CurrentTime() {
    return Math.floor(Date.now() / 1e3);
  }
  async function PromiseRace(promises, keyType, amountRequired, customTimeout = null, customPromiseChecker = null) {
    let results = [];
    let failed = [];
    let timeoutReached = false;
    let initLength = promises.length;
    const timeout = (ms, id) => new Promise((resolve) => setTimeout(resolve, ms, id));
    const oneSecondCheck = timeout(1e3, "1s");
    const timeoutLength = customTimeout == null ? 8e3 : customTimeout;
    const timeoutCheck = timeout(timeoutLength, "ts");
    promises.push(oneSecondCheck);
    promises.push(timeoutCheck);
    let oneSecCheckPassed = false;
    let fullyCompletedPromises = 0;
    while (promises.length > 0 && fullyCompletedPromises < initLength) {
      const racePromises = promises.map((p, index) => p.then((result) => ({ result, index })).catch((error) => ({ error, index })));
      const fastestPromise = await Promise.race(racePromises);
      if (fastestPromise.result === "1s") {
        oneSecCheckPassed = true;
      } else if (fastestPromise.result === "ts") {
        if (fullyCompletedPromises >= amountRequired) {
          break;
        } else if (failed.length > 0) {
          console.log("Errors in flow:");
          failed.forEach((f) => console.error(f));
          break;
        } else {
          timeoutReached = true;
          break;
        }
      } else {
        if (!fastestPromise.error) {
          if (customPromiseChecker != null) {
            if (customPromiseChecker(fastestPromise.result)) {
              fullyCompletedPromises++;
            }
            results.push(fastestPromise.result);
          } else {
            fullyCompletedPromises++;
            results.push(fastestPromise.result);
          }
        } else {
          failed.push(fastestPromise.error);
        }
      }
      if (fullyCompletedPromises >= amountRequired)
        break;
      promises.splice(fastestPromise.index, 1);
    }
    if (fullyCompletedPromises >= amountRequired) {
      return results;
    } else {
      if (failed.some((ex) => ex === "Too many attempts")) {
        throw Error("enclave.throttled");
      } else if (failed.length > 0) {
        throw Error(failed[0]);
      } else if (timeoutReached) {
        throw Error("enclave.thresholdTimeoutFailure");
      } else {
        throw Error(keyType + " Orks for this account are down");
      }
    }
  }
  async function WaitForNumberofORKs(orkList_Ref, pre_responses, keyType, amountRequired = Threshold, bitwise_p = null, optionalArray = null, customTimeout = null, customPromiseChecker = null) {
    const unsortedResponses = await PromiseRace(pre_responses, keyType, amountRequired, customTimeout, customPromiseChecker);
    const sortedResponses = unsortedResponses.sort((a, b) => a.index - b.index);
    let bitwise = [];
    if (bitwise_p != null) {
      let previousActiveOrkIndexes = [];
      bitwise_p.forEach((b, i2) => {
        if (b == 1)
          previousActiveOrkIndexes.push(i2);
      });
      let currentUnresponsiveOrkIndexs = [];
      let i = 0, j = 0;
      console.log("total: " + orkList_Ref.length);
      console.log("responded: " + sortedResponses.length);
      while (i < orkList_Ref.length && j < sortedResponses.length) {
        if (i === sortedResponses[j].index) {
          i++;
          j++;
        } else {
          currentUnresponsiveOrkIndexs.push(i);
          console.log(orkList_Ref[i].orkID + ":" + orkList_Ref[i].orkURL + " is slow");
          i++;
        }
      }
      while (i < orkList_Ref.length) {
        currentUnresponsiveOrkIndexs.push(i);
        console.log(orkList_Ref[i].orkID + ":" + orkList_Ref[i].orkURL + " is slow");
        i++;
      }
      console.log("didn't respond: " + currentUnresponsiveOrkIndexs.length);
      bitwise = bitwise_p.slice();
      let occurrenceCount = 0;
      let indexCount = 0;
      for (let i2 = 0; i2 < bitwise.length; i2++) {
        if (bitwise[i2] === 1) {
          occurrenceCount++;
          if (occurrenceCount === currentUnresponsiveOrkIndexs[indexCount] + 1) {
            bitwise[i2] = 0;
            indexCount++;
          }
        }
      }
    } else {
      bitwise = Array(Max).fill(0).map((_, i) => sortedResponses.every((resp) => resp.index != i) ? 0 : 1);
    }
    const newOrkList = orkList_Ref.filter((_, i) => !sortedResponses.every((resp) => resp.index != i));
    orkList_Ref.splice(0, orkList_Ref.length);
    newOrkList.forEach((el) => orkList_Ref.push(el));
    if (optionalArray != null) {
      const newOptArray = optionalArray.filter((_, i) => !sortedResponses.every((resp) => resp.index != i));
      optionalArray.splice(0, optionalArray.length);
      newOptArray.forEach((el) => optionalArray.push(el));
    }
    const cleanedResponses = sortedResponses.map((resp) => {
      for (let key in resp) {
        if (resp.hasOwnProperty(key) && key !== "index" && key !== "tag")
          return resp[key];
      }
      throw Error("WaitForThresholdNumberofORKs should only be used on NodeClient responses that return an index in the JSON");
    });
    return { fulfilledResponses: cleanedResponses, bitwise };
  }
  function removeRandomElements(array, targetArraySize) {
    let newArray = array.slice();
    if (newArray.length < targetArraySize) {
      throw new Error("Array size must be greater than n.");
    } else if (newArray.length == targetArraySize)
      return newArray;
    while (newArray.length > targetArraySize) {
      let randomIndex = Math.floor(Math.random() * newArray.length);
      newArray.splice(randomIndex, 1);
    }
    return newArray;
  }
  function randBetween(x, y) {
    x = BigInt(x);
    y = BigInt(y);
    if (x > y) {
      const temp = x;
      x = y;
      y = temp;
    }
    const range = BigInt(y) - BigInt(x) + BigInt(1);
    const randNum = Math.floor(Math.random() * Number(range));
    const rand = BigInt(randNum);
    return rand + BigInt(x);
  }
  function sortORKs(orks) {
    const orkRef = orks.slice();
    return orkRef.sort((a, b) => {
      if (BigInt(a.orkID) < BigInt(b.orkID))
        return -1;
      if (BigInt(a.orkID) > BigInt(b.orkID))
        return 1;
      return 0;
    });
  }
  function randomiseEmails(arr) {
    if (arr == null) {
      return Array(Max).fill(null);
    }
    let output = [];
    const repetitions = Math.floor(Max / arr.length);
    let remainingSpaces = Max % arr.length;
    arr.forEach((item) => {
      for (let i = 0; i < repetitions; i++) {
        output.push(item);
      }
      if (remainingSpaces > 0) {
        output.push(item);
        remainingSpaces--;
      }
    });
    for (let i = output.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [output[i], output[j]] = [output[j], output[i]];
    }
    return output;
  }
  var Threshold, Max;
  var init_Utils = __esm({
    "node_modules/@tideorg/js/dist/Tools/Utils.js"() {
      Threshold = 14;
      Max = 20;
    }
  });

  // node_modules/@tideorg/js/dist/Flow/VoucherFlows/VoucherFlow.js
  var init_VoucherFlow = __esm({
    "node_modules/@tideorg/js/dist/Flow/VoucherFlows/VoucherFlow.js"() {
      init_VoucherClient();
      init_VoucherResponse();
      init_TideKey();
      init_Ed25519Scheme();
    }
  });

  // node_modules/@tideorg/js/dist/Math/KeyDecryption.js
  var init_KeyDecryption = __esm({
    "node_modules/@tideorg/js/dist/Math/KeyDecryption.js"() {
      init_Hash();
      init_Interpolation();
    }
  });

  // node_modules/@tideorg/js/dist/Flow/DecryptionFlows/dVVKDecryptionFlow.js
  var init_dVVKDecryptionFlow = __esm({
    "node_modules/@tideorg/js/dist/Flow/DecryptionFlows/dVVKDecryptionFlow.js"() {
      init_Utils();
      init_NodeClient();
      init_VoucherFlow();
      init_KeyDecryption();
    }
  });

  // node_modules/@tideorg/js/dist/Flow/DecryptionFlows/index.js
  var init_DecryptionFlows = __esm({
    "node_modules/@tideorg/js/dist/Flow/DecryptionFlows/index.js"() {
      init_dVVKDecryptionFlow();
    }
  });

  // node_modules/@tideorg/js/dist/Math/KeySigning.js
  var init_KeySigning = __esm({
    "node_modules/@tideorg/js/dist/Math/KeySigning.js"() {
      init_Ed255192();
      init_Math();
    }
  });

  // node_modules/@tideorg/js/dist/Flow/SigningFlows/dVVKSigningFlow.js
  var init_dVVKSigningFlow = __esm({
    "node_modules/@tideorg/js/dist/Flow/SigningFlows/dVVKSigningFlow.js"() {
      init_Utils();
      init_NodeClient();
      init_KeySigning();
      init_Serialization();
      init_VoucherFlow();
    }
  });

  // node_modules/@tideorg/js/dist/Models/SerializedField.js
  var SerializedField, SerializedField_default;
  var init_SerializedField = __esm({
    "node_modules/@tideorg/js/dist/Models/SerializedField.js"() {
      init_Serialization();
      init_Cryptide();
      init_TideMemory();
      SerializedField = class {
        static create(encData, timestamp, encKey = null, signature = null) {
          const versionByte = numberToUint8Array(this.version, 1);
          const timestampBits = numberToUint8Array(timestamp, 8);
          return TideMemory.CreateFromArray([
            versionByte,
            encData,
            timestampBits,
            encKey == null ? new Uint8Array() : encKey,
            signature == null ? new Uint8Array() : signature
          ]);
        }
        static deserialize(serializedField) {
          const version = Uint8ArrayToNumber(Serialization_exports.GetValue(serializedField, 0));
          if (version != this.version)
            throw Error("Serialized tide data must be version " + this.version);
          const encFieldChk = Serialization_exports.GetValue(serializedField, 1);
          const timestamp = Serialization_exports.GetValue(serializedField, 2);
          const encKey = Serialization_exports.GetValue(serializedField, 3);
          const signature = Serialization_exports.GetValue(serializedField, 4);
          return {
            encFieldChk,
            timestamp,
            encKey: encKey.length == 0 ? null : encKey,
            signature: signature.length == 0 ? null : signature
          };
        }
      };
      SerializedField.version = 1;
      SerializedField_default = SerializedField;
    }
  });

  // node_modules/@tideorg/js/dist/Flow/EncryptionFlows/AuthorizedEncryptionFlow.js
  var init_AuthorizedEncryptionFlow = __esm({
    "node_modules/@tideorg/js/dist/Flow/EncryptionFlows/AuthorizedEncryptionFlow.js"() {
      init_Cryptide();
      init_AES();
      init_Serialization();
      init_Utils();
      init_BaseTideRequest();
      init_dVVKSigningFlow();
      init_SerializedField();
      init_dVVKDecryptionFlow();
    }
  });

  // node_modules/@tideorg/js/dist/Models/PolicyProtectedSerializedField.js
  var PolicyProtectedSerializedField;
  var init_PolicyProtectedSerializedField = __esm({
    "node_modules/@tideorg/js/dist/Models/PolicyProtectedSerializedField.js"() {
      init_Serialization();
      init_Cryptide();
      init_TideMemory();
      PolicyProtectedSerializedField = class {
        static create(encData, timestamp, encKey = null, signature = null) {
          const versionByte = numberToUint8Array(this.version, 1);
          const timestampBits = typeof timestamp === "number" ? numberToUint8Array(timestamp, 8) : timestamp;
          return TideMemory.CreateFromArray([
            versionByte,
            encData,
            timestampBits,
            encKey == null ? new Uint8Array() : encKey,
            signature == null ? new Uint8Array() : signature
          ]);
        }
        static deserialize(serializedField) {
          const version = Uint8ArrayToNumber(Serialization_exports.GetValue(serializedField, 0));
          if (version != this.version)
            throw Error("Serialized tide data must be version " + this.version);
          const encFieldChk = Serialization_exports.GetValue(serializedField, 1);
          const timestamp = Serialization_exports.GetValue(serializedField, 2);
          const encKey = Serialization_exports.GetValue(serializedField, 3);
          const signature = Serialization_exports.GetValue(serializedField, 4);
          return {
            encFieldChk,
            timestamp,
            encKey: encKey.length == 0 ? null : encKey,
            signature: signature.length == 0 ? null : signature
          };
        }
      };
      PolicyProtectedSerializedField.version = 2;
    }
  });

  // node_modules/@tideorg/js/dist/Tools/index.js
  var Tools_exports = {};
  __export(Tools_exports, {
    CurrentTime: () => CurrentTime,
    Max: () => Max,
    Threshold: () => Threshold,
    TideMemory: () => TideMemory,
    WaitForNumberofORKs: () => WaitForNumberofORKs,
    randBetween: () => randBetween,
    randomiseEmails: () => randomiseEmails,
    removeRandomElements: () => removeRandomElements,
    sortORKs: () => sortORKs
  });
  var init_Tools = __esm({
    "node_modules/@tideorg/js/dist/Tools/index.js"() {
      init_Utils();
      init_TideMemory();
    }
  });

  // node_modules/@tideorg/js/dist/Flow/EncryptionFlows/PolicyAuthorizedEncryptionFlow.js
  var init_PolicyAuthorizedEncryptionFlow = __esm({
    "node_modules/@tideorg/js/dist/Flow/EncryptionFlows/PolicyAuthorizedEncryptionFlow.js"() {
      init_Cryptide();
      init_AES();
      init_Serialization();
      init_Utils();
      init_BaseTideRequest();
      init_dVVKSigningFlow();
      init_dVVKDecryptionFlow();
      init_PolicyProtectedSerializedField();
      init_dist();
      init_Tools();
    }
  });

  // node_modules/@tideorg/js/dist/Flow/EncryptionFlows/index.js
  var init_EncryptionFlows = __esm({
    "node_modules/@tideorg/js/dist/Flow/EncryptionFlows/index.js"() {
      init_AuthorizedEncryptionFlow();
      init_PolicyAuthorizedEncryptionFlow();
    }
  });

  // node_modules/@tideorg/js/dist/Flow/SigningFlows/AuthorizedSigningFlow.js
  var init_AuthorizedSigningFlow = __esm({
    "node_modules/@tideorg/js/dist/Flow/SigningFlows/AuthorizedSigningFlow.js"() {
      init_BaseTideRequest();
      init_dVVKSigningFlow();
      init_dist();
    }
  });

  // node_modules/@tideorg/js/dist/Flow/SigningFlows/dTestVVkSigningFlow.js
  var init_dTestVVkSigningFlow = __esm({
    "node_modules/@tideorg/js/dist/Flow/SigningFlows/dTestVVkSigningFlow.js"() {
      init_Cryptide();
      init_BaseTideRequest();
      init_Utils();
      init_NodeClient();
      init_KeySigning();
      init_Serialization();
      init_VoucherFlow();
      init_TideSignature();
    }
  });

  // node_modules/@tideorg/js/dist/Flow/SigningFlows/dVVKSigningFlow2Step.js
  var init_dVVKSigningFlow2Step = __esm({
    "node_modules/@tideorg/js/dist/Flow/SigningFlows/dVVKSigningFlow2Step.js"() {
      init_BaseTideRequest();
      init_Utils();
      init_NodeClient();
      init_KeySigning();
      init_Serialization();
      init_VoucherFlow();
    }
  });

  // node_modules/@tideorg/js/dist/Flow/SigningFlows/index.js
  var init_SigningFlows = __esm({
    "node_modules/@tideorg/js/dist/Flow/SigningFlows/index.js"() {
      init_AuthorizedSigningFlow();
      init_dTestVVkSigningFlow();
      init_dVVKSigningFlow();
      init_dVVKSigningFlow2Step();
    }
  });

  // node_modules/@tideorg/js/dist/Flow/VoucherFlows/index.js
  var init_VoucherFlows = __esm({
    "node_modules/@tideorg/js/dist/Flow/VoucherFlows/index.js"() {
      init_VoucherFlow();
    }
  });

  // node_modules/@tideorg/js/dist/Flow/index.js
  var init_Flow = __esm({
    "node_modules/@tideorg/js/dist/Flow/index.js"() {
      init_DecryptionFlows();
      init_EncryptionFlows();
      init_SigningFlows();
      init_VoucherFlows();
    }
  });

  // node_modules/@tideorg/js/dist/Math/index.js
  var init_Math2 = __esm({
    "node_modules/@tideorg/js/dist/Math/index.js"() {
      init_KeyDecryption();
      init_KeySigning();
    }
  });

  // node_modules/@tideorg/js/dist/Models/AuthRequest.js
  var AuthRequest;
  var init_AuthRequest = __esm({
    "node_modules/@tideorg/js/dist/Models/AuthRequest.js"() {
      init_Serialization();
      AuthRequest = class _AuthRequest {
        constructor(keyId, purpose, keyPub, expiry, sessionId = null, dPopApproval = null) {
          this.keyId = keyId;
          this.purpose = purpose;
          this.keyPub = keyPub;
          this.expiry = expiry;
          this.sessionId = sessionId;
          this.dPoPApproval = dPopApproval;
        }
        toUint8Array() {
          return StringToUint8Array(this.toString());
        }
        toString() {
          const json = {
            "User": this.keyId,
            "Purpose": this.purpose,
            "Key": this.keyPub,
            "Expiry": this.expiry.toString(),
            "SessionId": !this.sessionId ? "" : this.sessionId,
            // SessionId is optional (although mandatory for apps like keycloak)
            "DPoPApproval": this.dPoPApproval ? this.dPoPApproval : ""
          };
          return JSON.stringify(json);
        }
        static new(keyId, purpose, clientKey, expiry, sessionId = null, clientDPoPKey = null) {
          return new _AuthRequest(keyId, purpose, clientKey, expiry, sessionId, clientDPoPKey);
        }
        static from(data) {
          const json = JSON.parse(data);
          return new _AuthRequest(json.User, json.Purpose, json.Key, BigInt(json.Expiry), json.SessionId, json.ClientDPoPKey);
        }
      };
    }
  });

  // node_modules/@tideorg/js/dist/Models/Datum.js
  var Datum;
  var init_Datum = __esm({
    "node_modules/@tideorg/js/dist/Models/Datum.js"() {
      init_Serialization();
      Datum = class _Datum {
        constructor(Data, Tag) {
          this.data = typeof Data == "string" ? base64ToBytes(Data) : Data;
          this.tag = Tag;
        }
        static fromJSON(json) {
          return new _Datum(json.Data, json.Tag);
        }
        toObject() {
          return {
            Data: bytesToBase64(this.data),
            Tag: this.tag
          };
        }
      };
    }
  });

  // node_modules/@tideorg/js/dist/Models/Doken.js
  var DokenPayload, Doken2;
  var init_Doken = __esm({
    "node_modules/@tideorg/js/dist/Models/Doken.js"() {
      init_dist();
      init_BaseComponent();
      init_Ed25519Components();
      init_Serialization();
      init_TideKey();
      init_Utils();
      DokenPayload = class {
        constructor(json) {
          var s = BaseComponent.DeserializeComponent(json["t.ssk"]);
          if (s instanceof Ed25519PublicComponent) {
            this.sessionKey = s;
          } else
            throw Error("Unexpected session key type");
          var u = BaseComponent.DeserializeComponent(json["tideuserkey"]);
          if (u instanceof Ed25519PublicComponent) {
            this.tideuserkey = u;
          } else
            throw Error("Unexpected tide user key type");
          if (typeof json.vuid === "string")
            this.vuid = json.vuid;
          else
            throw Error("Expected vuid to be string");
          if (typeof json["t.uho"] === "string")
            this.homeOrk = json["t.uho"];
          else
            throw Error("Expected user home to be string");
          if (typeof json.exp === "number")
            this.exp = json.exp;
          else
            throw Error("Expected exp to be a number");
          if (typeof json.aud === "string")
            this.aud = json.aud;
          else
            throw Error("Expected aud to be string");
          if (typeof json.realm_access === "object")
            this.realm_access = json.realm_access;
          else if (!json.realm_access)
            this.realm_access = null;
          else
            throw Error("Expected realm_access to be string");
          if (typeof json.resource_access === "object")
            this.resource_access = json.resource_access;
          else if (!json.resource_access)
            this.resource_access = null;
          else
            throw Error("Expected resource_access to be string");
        }
        serialize() {
          return JSON.stringify({
            "tideuserkey": this.tideuserkey.Serialize().ToString(),
            "t.ssk": this.sessionKey.Serialize().ToString(),
            "vuid": this.vuid,
            "t.uho": this.homeOrk,
            "exp": this.exp,
            "aud": this.aud,
            "realm_access": this.realm_access,
            "resource_access": this.resource_access
          });
        }
      };
      Doken2 = class {
        constructor(data) {
          const parts = data.split(".");
          if (parts.length != 3)
            throw Error("Doken must be a 3 part token (including signature)");
          this.parts = parts;
          this.dataRef = data.slice(0);
          this.header = JSON.parse(StringFromUint8Array(base64ToBytes(base64UrlToBase64(parts[0]))));
          this.payload = new DokenPayload(JSON.parse(StringFromUint8Array(base64ToBytes(base64UrlToBase64(parts[1])))));
          this.signature = base64ToBytes(base64UrlToBase64(parts[2]));
        }
        isExpired() {
          return this.payload.exp < CurrentTime();
        }
        setNewSessionKey(sessionKey) {
          const temp = this.dataRef.split(".");
          let payload = StringFromUint8Array(base64ToBytes(base64UrlToBase64(this.parts[1])));
          payload = payload.replace(/("t.ssk"\s*:\s*)"[^"]*"/, `$1"${sessionKey}"`);
          this.dataRef = temp[0] + "." + base64ToBase64Url(bytesToBase64(StringToUint8Array(payload))) + (temp.length > 2 ? "." + temp[2] : "");
          this.payload.sessionKey = BaseComponent.DeserializeComponent(sessionKey);
        }
        setNewSignature(sig) {
          this.signature = sig.slice();
          const temp = this.dataRef.split(".");
          this.dataRef = temp[0] + "." + temp[1] + "." + base64ToBase64Url(bytesToBase64(this.signature));
        }
        validate(sessionKeyToCheck = null) {
          if (this.header.alg != "EdDSA")
            throw Error("Doken header alg expected to be EdDSA but got " + this.header.alg);
          if (this.header.typ != "doken")
            throw Error("Doken header typ expected to be doken but got " + this.header.typ);
          if (Tools_exports.CurrentTime() > this.payload.exp)
            return { success: false, reason: "expired" };
          if (sessionKeyToCheck) {
            if (!sessionKeyToCheck.get_public_component().Equals(this.payload.sessionKey))
              return { success: false, reason: `sessionkey mismatch. actual: ${sessionKeyToCheck.get_public_component().Serialize().ToString()}. expected: ${this.payload.sessionKey.Serialize().ToString()}` };
          }
          return { success: true };
        }
        async verify(vendorPublic) {
          return new TideKey(vendorPublic).verify(StringToUint8Array(this.dataRef), this.signature);
        }
        serialize() {
          return this.dataRef;
        }
      };
    }
  });

  // node_modules/@tideorg/js/dist/Models/EnclaveEntry.js
  var EnclaveEntry;
  var init_EnclaveEntry = __esm({
    "node_modules/@tideorg/js/dist/Models/EnclaveEntry.js"() {
      init_Serialization();
      init_KeyInfo();
      EnclaveEntry = class _EnclaveEntry {
        constructor(username, persona, expired, userInfo, orksBitwise, selfRequesti, sessKey) {
          this.username = username;
          this.persona = persona;
          this.expired = expired;
          this.userInfo = userInfo;
          this.orksBitwise = orksBitwise;
          this.selfRequesti = selfRequesti;
          this.sessKey = sessKey;
        }
        toString() {
          return JSON.stringify({
            username: this.username,
            persona: this.persona,
            expired: this.expired.toString(),
            userInfo: this.userInfo.toNativeTypeObject(),
            orksBitwise: JSON.stringify(this.orksBitwise),
            selfRequesti: this.selfRequesti,
            sessKey: bytesToBase64(this.sessKey)
          });
        }
        static from(data) {
          const json = JSON.parse(data);
          const expired = BigInt(json.expired);
          const userInfo = KeyInfo.fromNativeTypeObject(json.userInfo);
          const orksBitwise = JSON.parse(json.orksBitwise);
          const selfRequesti = json.selfRequesti;
          const sessKey = base64ToBytes(json.sessKey);
          return new _EnclaveEntry(json.username, json.persona, expired, userInfo, orksBitwise, selfRequesti, sessKey);
        }
      };
    }
  });

  // node_modules/@tideorg/js/dist/Models/ModelRegistry.js
  var ModelRegistry, HumanReadableModelBuilder, CustomSignRequestBuilder, HederaSignRequestBuilder, UserContextSignRequestBuilder, OffboardSignRequestBuilder, PolicySignRequestBuilder, PolicyEnabledEncryptionRequestBuilder, PolicyEnabledDecryptionRequestBuilder, LicenseSignRequestBuilder, TestInitSignRequestBuilder, modelBuildersMap;
  var init_ModelRegistry = __esm({
    "node_modules/@tideorg/js/dist/Models/ModelRegistry.js"() {
      init_Serialization();
      init_BaseTideRequest();
      init_Policy();
      init_Cryptide();
      ModelRegistry = class {
        static getHumanReadableModelBuilder(reqId, data) {
          const r = BaseTideRequest.decode(data);
          const nameMatch = r.name.match(/^Custom<(.*)>$/)?.[1];
          const versionMatch = r.version.match(/^Custom<(.*)>$/)?.[1];
          if (nameMatch && versionMatch) {
            return new CustomSignRequestBuilder(data, reqId);
          }
          const c = modelBuildersMap[r.id()];
          if (!c)
            throw Error("Could not find model: " + r.id());
          return c.create(data, reqId);
        }
      };
      HumanReadableModelBuilder = class {
        constructor(data, reqId) {
          this._humanReadableName = null;
          if (data) {
            this._data = data;
            this._draft = GetValue(this._data, 3);
            this.request = BaseTideRequest.decode(data);
          }
          this.reqId = reqId;
        }
        static create(data, reqId) {
          return new this(data, reqId);
        }
        getDetailsMap() {
          return [];
        }
        getRequestDataJson() {
          return {};
        }
        getExpiry() {
          return this.request.expiry;
        }
        async getDataToApprove() {
          return this.request.dataToApprove();
        }
      };
      CustomSignRequestBuilder = class extends HumanReadableModelBuilder {
        get _id() {
          return this._name + ":" + this._version;
        }
        constructor(data, reqId) {
          super(data, reqId);
          this._name = this.request.name.match(/^Custom<(.*)>$/)?.[1];
          this._version = this.request.version.match(/^Custom<(.*)>$/)?.[1];
          this.humanReadableJson = JSON.parse(StringFromUint8Array(GetValue(this.request.draft, 0)));
          this._humanReadableName = this.humanReadableJson["humanReadableName"];
        }
        getRequestDataJson() {
          return this.humanReadableJson["additionalInfo"];
        }
      };
      HederaSignRequestBuilder = class extends HumanReadableModelBuilder {
        get _id() {
          return this._name + ":" + this._version;
        }
        constructor(data, reqId) {
          super(data, reqId);
          this._name = "HederaTx";
          this._version = "1";
          if (data) {
            this.customInfo = JSON.parse(StringFromUint8Array(Serialization_exports.GetValue(this.request.draft, 0)));
            this.additionalInfo = this.customInfo["additionalInfo"];
            this._humanReadableName = `Request to send ${BigInt(this.additionalInfo["Total being spent (tinybar)"]) / BigInt(1e8)} HBAR`;
          }
        }
        getRequestDataJson() {
          return this.additionalInfo;
        }
      };
      UserContextSignRequestBuilder = class extends HumanReadableModelBuilder {
        get _id() {
          return this._name + ":" + this._version;
        }
        constructor(data, reqId) {
          super(data, reqId);
          this._name = "UserContext";
          this._humanReadableName = "User Access Change";
          this._version = "1";
        }
        static create(data, reqId) {
          return super.create(data, reqId);
        }
        getRequestDataJson() {
          let prettyObject = {};
          let draftIndex = 0;
          let cont = true;
          prettyObject.UserContexts = [];
          while (cont) {
            try {
              prettyObject.UserContexts.push(JSON.parse(StringFromUint8Array(GetValue(this._draft, draftIndex))));
              draftIndex++;
            } catch {
              cont = false;
            }
          }
          return prettyObject;
        }
        getDetailsMap() {
          let prettyObject = {};
          let draftIndex = 0;
          let cont = true;
          prettyObject.UserContexts = [];
          while (cont) {
            try {
              prettyObject.UserContexts.push(JSON.parse(StringFromUint8Array(GetValue(this._draft, draftIndex))));
              draftIndex++;
            } catch {
              cont = false;
            }
          }
          let summary = {};
          let clients = [];
          prettyObject.UserContexts.map((c) => {
            if (c.realm_access)
              clients.push("realm_access");
            if (typeof c.resource_access === "object") {
              clients.push(...Object.keys(c.resource_access));
            }
          });
          clients = [...new Set(clients)];
          summary["Applications affected"] = clients.join(", ");
          return summary;
        }
      };
      OffboardSignRequestBuilder = class extends HumanReadableModelBuilder {
        get _id() {
          return this._name + ":" + this._version;
        }
        constructor(data, reqId) {
          super(data, reqId);
          this._name = "Offboard";
          this._version = "1";
          this._humanReadableName = "Cancel Tide Subscription and Protection";
        }
        getDetailsMap() {
          let summary = {};
          summary["WARNING WARNING WARNING"] = "";
          summary["APPROVING THIS REQUEST WILL CRIPPLE YOUR LICENSED TIDE ACCOUNT"] = "";
          summary["ONLY APPROVE THIS REQUEST IF YOU INTEND TO OFFBOARD FROM THE TIDE NETWORK"] = "";
          summary["THIS ACTION IS UNRECOVERABLE"] = "";
          return summary;
        }
        getRequestDataJson() {
          const vrk = Bytes2Hex(GetValue(this._draft, 0));
          let body = {
            "Vendor Rotating Key for Offboarding": vrk
          };
          return body;
        }
      };
      PolicySignRequestBuilder = class extends HumanReadableModelBuilder {
        get _id() {
          return this._name + ":" + this._version;
        }
        constructor(data, expiry) {
          super(data, expiry);
          this._name = "Policy";
          this._version = "1";
          this._humanReadableName = "Approve new policy for use with Tide";
        }
        getDetailsMap() {
          let summary = {};
          const draftBytes = this._draft;
          if (!draftBytes)
            return { error: "No draft data" };
          const policyBytes = GetValue(draftBytes, 0);
          const policy = Policy.from(policyBytes);
          summary["Version"] = policy.version;
          summary["ContractId"] = policy.contractId;
          summary["ModelId"] = policy.modelIds.join(", ");
          summary["KeyId"] = policy.keyId;
          summary["Approval Type"] = ApprovalType[policy.approvalType];
          summary["Execution Type"] = ExecutionType[policy.executionType];
          for (const [key, value] of policy.params.entries.entries()) {
            if (!(value instanceof Uint8Array))
              summary[`Parameter:${key}`] = value;
          }
          let res = {};
          if (TryGetValue(draftBytes, 1, res)) {
            const contractBytes = res.result;
            const contractType = StringFromUint8Array(GetValue(contractBytes, 0));
            summary["Contract To Upload Type"] = contractType;
            summary["Contract Included"] = "Yes - see Request Data for source code";
          }
          return summary;
        }
        getRequestDataJson() {
          let data = {};
          const draftBytes = this._draft;
          if (!draftBytes)
            return data;
          let res = {};
          if (TryGetValue(draftBytes, 1, res)) {
            const contractBytes = res.result;
            let forsetiDataRes = {};
            if (TryGetValue(contractBytes, 1, forsetiDataRes)) {
              const forsetiData = forsetiDataRes.result;
              let innerPayloadRes = {};
              if (TryGetValue(forsetiData, 1, innerPayloadRes)) {
                const innerPayload = innerPayloadRes.result;
                let sourceCodeRes = {};
                if (TryGetValue(innerPayload, 0, sourceCodeRes)) {
                  const contractCode = StringFromUint8Array(sourceCodeRes.result);
                  data["Contract Source Code"] = contractCode;
                }
              }
            }
          }
          return data;
        }
      };
      PolicyEnabledEncryptionRequestBuilder = class extends HumanReadableModelBuilder {
        get _id() {
          return this._name + ":" + this._version;
        }
        constructor(data, expiry) {
          super(data, expiry);
          this._name = "PolicyEnabledEncryption";
          this._version = "1";
          if (data) {
            const timestamp = GetValue(this.request.draft, 0);
            let resultObj = { result: void 0 };
            let i = 1;
            while (TryGetValue(this.request.draft, i, resultObj)) {
              i++;
            }
            const count = i - 1;
            this._humanReadableName = `Encrypt ${count} piece${count != 1 ? "s" : ""} of data`;
          }
        }
      };
      PolicyEnabledDecryptionRequestBuilder = class extends HumanReadableModelBuilder {
        get _id() {
          return this._name + ":" + this._version;
        }
        constructor(data, expiry) {
          super(data, expiry);
          this._name = "PolicyEnabledDecryption";
          this._version = "1";
          if (data) {
            let resultObj = { result: void 0 };
            let i = 0;
            while (TryGetValue(this.request.draft, i, resultObj)) {
              i++;
            }
            this._humanReadableName = `Decrypt ${i} piece${i != 1 ? "s" : ""} of data`;
          }
        }
      };
      LicenseSignRequestBuilder = class extends HumanReadableModelBuilder {
        get _id() {
          return this._name + ":" + this._version;
        }
        constructor(data, expiry) {
          super(data, expiry);
          this._name = "RotateVRK";
          this._version = "1";
          this._humanReadableName = "Renew License with New Permissions";
        }
        getDetailsMap() {
          const authPack = new AuthorizerPack(this._draft);
          let summary = [];
          summary["Signing new license"] = authPack.Authorizer.GVRK.Serialize().ToString();
          summary["Approved Models to Sign"] = authPack.SignModels;
          return summary;
        }
      };
      TestInitSignRequestBuilder = class extends HumanReadableModelBuilder {
        get _id() {
          return this._name + ":" + this._version;
        }
        constructor(data, expiry) {
          super(data, expiry);
          this._name = "TestInit";
          this._version = "1";
          this._humanReadableName = "Test Tide Request";
        }
        getDetailsMap() {
          let summary = [];
          summary["Draft Detail"] = StringFromUint8Array(this._draft);
          return summary;
        }
      };
      modelBuildersMap = {
        [new UserContextSignRequestBuilder(null, null)._id]: UserContextSignRequestBuilder,
        [new OffboardSignRequestBuilder(null, null)._id]: OffboardSignRequestBuilder,
        [new LicenseSignRequestBuilder(null, null)._id]: LicenseSignRequestBuilder,
        [new TestInitSignRequestBuilder(null, null)._id]: TestInitSignRequestBuilder,
        [new PolicySignRequestBuilder(null, null)._id]: PolicySignRequestBuilder,
        [new HederaSignRequestBuilder(null, null)._id]: HederaSignRequestBuilder,
        [new PolicyEnabledEncryptionRequestBuilder(null, null)._id]: PolicyEnabledEncryptionRequestBuilder,
        [new PolicyEnabledDecryptionRequestBuilder(null, null)._id]: PolicyEnabledDecryptionRequestBuilder
      };
    }
  });

  // node_modules/@tideorg/js/dist/Models/VendorData.js
  var VendorData;
  var init_VendorData = __esm({
    "node_modules/@tideorg/js/dist/Models/VendorData.js"() {
      init_Ed25519Components();
      init_AuthRequest();
      VendorData = class _VendorData {
        constructor(VUID, gCMKAuth, blindSig, AuthToken) {
          this.VUID = VUID;
          this.gCMKAuth = gCMKAuth;
          this.blindSig = blindSig;
          this.AuthToken = AuthToken;
        }
        toString() {
          return JSON.stringify({
            "VUID": this.VUID,
            "gCMKAuth": new Ed25519PublicComponent(this.gCMKAuth).Serialize().ToString(),
            "blindSig": this.blindSig,
            "AuthToken": this.AuthToken.toString()
          });
        }
        static from(data) {
          const json = JSON.parse(data);
          return new _VendorData(json.VUID, json.gCMKAuth, json.blindSig, AuthRequest.from(json.AuthToken));
        }
      };
    }
  });

  // node_modules/@tideorg/js/dist/Models/VendorSettings.js
  var VendorSettings;
  var init_VendorSettings = __esm({
    "node_modules/@tideorg/js/dist/Models/VendorSettings.js"() {
      VendorSettings = class {
        constructor(regOn, backupOn, imageURL, logoURL) {
          this.regOn = regOn;
          this.backupOn = backupOn;
          this.imageURL = imageURL;
          this.logoURL = logoURL;
        }
        toString() {
          return JSON.stringify({
            RegOn: this.regOn,
            BackupOn: this.backupOn,
            ImageURL: this.imageURL,
            LogoURL: this.logoURL
          });
        }
      };
    }
  });

  // node_modules/@tideorg/js/dist/Models/Infos/index.js
  var Infos_exports = {};
  __export(Infos_exports, {
    KeyInfo: () => KeyInfo,
    OrkInfo: () => OrkInfo
  });
  var init_Infos = __esm({
    "node_modules/@tideorg/js/dist/Models/Infos/index.js"() {
      init_KeyInfo();
      init_OrkInfo();
    }
  });

  // node_modules/@tideorg/js/dist/Models/Responses/Vendor/index.js
  var Vendor_exports = {};
  __export(Vendor_exports, {
    VoucherResponse: () => VoucherResponse
  });
  var init_Vendor = __esm({
    "node_modules/@tideorg/js/dist/Models/Responses/Vendor/index.js"() {
      init_VoucherResponse();
    }
  });

  // node_modules/@tideorg/js/dist/Models/Responses/index.js
  var Responses_exports = {};
  __export(Responses_exports, {
    Vendor: () => Vendor_exports
  });
  var init_Responses = __esm({
    "node_modules/@tideorg/js/dist/Models/Responses/index.js"() {
      init_Vendor();
    }
  });

  // node_modules/@tideorg/js/dist/Models/index.js
  var Models_exports = {};
  __export(Models_exports, {
    ApprovalType: () => ApprovalType,
    AuthRequest: () => AuthRequest,
    BaseTideRequest: () => BaseTideRequest,
    Datum: () => Datum,
    Doken: () => Doken2,
    EnclaveEntry: () => EnclaveEntry,
    ExecutionType: () => ExecutionType,
    HumanReadableModelBuilder: () => HumanReadableModelBuilder,
    Infos: () => Infos_exports,
    ModelRegistry: () => ModelRegistry,
    OffboardSignRequestBuilder: () => OffboardSignRequestBuilder,
    Policy: () => Policy,
    Responses: () => Responses_exports,
    SerializedField: () => SerializedField_default,
    VendorData: () => VendorData,
    VendorSettings: () => VendorSettings
  });
  var init_Models = __esm({
    "node_modules/@tideorg/js/dist/Models/index.js"() {
      init_AuthRequest();
      init_BaseTideRequest();
      init_Datum();
      init_Doken();
      init_EnclaveEntry();
      init_ModelRegistry();
      init_Policy();
      init_SerializedField();
      init_VendorData();
      init_VendorSettings();
      init_Infos();
      init_Responses();
    }
  });

  // node_modules/@tideorg/js/dist/index.js
  var init_dist = __esm({
    "node_modules/@tideorg/js/dist/index.js"() {
      init_Clients();
      init_Contracts();
      init_Cryptide();
      init_Flow();
      init_Math2();
      init_Models();
      init_Tools();
      init_Tools();
    }
  });

  // node_modules/heimdall-tide/dist/esm/enclaves/RequestEnclave.js
  function decodeToken(token) {
    const [header, payload] = token.split(".");
    if (typeof payload !== "string") {
      throw new Error("Unable to decode token, payload not found.");
    }
    let decoded;
    try {
      decoded = base64UrlDecode2(payload);
    } catch (error) {
      throw new Error("Unable to decode token, payload is not a valid Base64URL value. Error: " + error);
    }
    try {
      return JSON.parse(decoded);
    } catch (error) {
      throw new Error("Unable to decode token, payload is not a valid JSON value. Error: " + error);
    }
  }
  function base64UrlDecode2(input) {
    let output = input.replace(/-/g, "+").replace(/_/g, "/");
    switch (output.length % 4) {
      case 0:
        break;
      case 2:
        output += "==";
        break;
      case 3:
        output += "=";
        break;
      default:
        throw new Error("Input is not of the correct length.");
    }
    try {
      return b64DecodeUnicode2(output);
    } catch (error) {
      return atob(output);
    }
  }
  function b64DecodeUnicode2(input) {
    return decodeURIComponent(atob(input).replace(/(.)/g, (m, p) => {
      let code = p.charCodeAt(0).toString(16).toUpperCase();
      if (code.length < 2) {
        code = "0" + code;
      }
      return "%" + code;
    }));
  }
  var TideMemory2, BaseTideRequest2, State, RequestEnclave;
  var init_RequestEnclave = __esm({
    "node_modules/heimdall-tide/dist/esm/enclaves/RequestEnclave.js"() {
      init_heimdall();
      init_dist();
      TideMemory2 = Tools_exports.TideMemory;
      BaseTideRequest2 = Models_exports.BaseTideRequest;
      (function(State2) {
        State2[State2["Closed"] = 0] = "Closed";
        State2[State2["InitializingIFrame"] = 1] = "InitializingIFrame";
        State2[State2["FailedIFrameInitialization"] = 2] = "FailedIFrameInitialization";
        State2[State2["InitializingPopUp"] = 3] = "InitializingPopUp";
        State2[State2["FailedPopUpInitialization"] = 4] = "FailedPopUpInitialization";
        State2[State2["Ready"] = 5] = "Ready";
      })(State || (State = {}));
      RequestEnclave = class extends Heimdall {
        constructor() {
          super(...arguments);
          this.name = "request";
          this.state = State.Closed;
          this._windowType = windowType.Hidden;
          this.initDone = this.recieve("init done");
        }
        init(data) {
          if (!data.doken)
            throw "Doken not provided";
          if (data.backgroundUrl)
            this.bgUrl = data.backgroundUrl;
          if (data.logoUrl)
            this.logoUrl = data.logoUrl;
          this.doken = data.doken;
          let parsedDoken = decodeToken(this.doken);
          if (parsedDoken["t.uho"])
            this.enclaveOrigin = parsedDoken["t.uho"];
          this.dokenRefreshCallback = data.dokenRefreshCallback;
          this.requireReloginCallback = data.requireReloginCallback;
          this.handleSessionCheck();
          if (this.state !== State.Closed)
            return;
          if (this._windowType === windowType.Hidden) {
            this.recieve("hidden enclave").then((data2) => this.handleHiddenEnclaveResponse(data2));
            this.checkEnclaveOpen();
          }
          return this;
        }
        async handleHiddenEnclaveResponse(msg) {
          if (msg == "session key mismatch") {
            this.close();
            console.log(`[HEIMDALL] Session key mismatch between enclave and doken. Reinitiating login`);
            this.requireReloginCallback();
            this.state = State.Closed;
          } else if (msg == "storage issue") {
            this.close();
            console.log(`[HEIMDALL] Storage issue found on hidden iframe. Trying popup window next`);
            this.state = State.FailedIFrameInitialization;
            this.checkEnclaveOpen();
          }
          this.recieve("hidden enclave").then((data) => this.handleHiddenEnclaveResponse(data));
        }
        getOrkUrl() {
          const url = new URL(this.enclaveOrigin);
          url.searchParams.set("hidden", this._windowType == windowType.Hidden ? "true" : "false");
          url.searchParams.set("vendorId", this.vendorId);
          url.searchParams.set("origin", encodeURIComponent(window.location.origin));
          url.searchParams.set("originsig", encodeURIComponent(this.signed_client_origin));
          url.searchParams.set("voucherURL", encodeURIComponent(this.voucherURL));
          url.searchParams.set("type", this.name);
          this.doken;
          if (this.bgUrl)
            url.searchParams.set("backgroundUrl", this.bgUrl);
          if (this.logoUrl)
            url.searchParams.set("logoUrl", this.logoUrl);
          return url;
        }
        checkEnclaveOpen() {
          if (this.enclaveClosed()) {
            switch (this.state) {
              case State.InitializingIFrame:
              case State.InitializingPopUp:
                return;
              case State.Closed:
                if (this._windowType === windowType.Hidden)
                  this.state = State.InitializingIFrame;
                else if (this._windowType === windowType.Popup)
                  this.state = State.InitializingPopUp;
                break;
              case State.FailedIFrameInitialization:
                this.state = State.InitializingPopUp;
                this._windowType = windowType.Popup;
                break;
              case State.FailedPopUpInitialization:
                console.warn("[HEIMDALL] Failed to initialize the popup enclave");
                window.alert("There was an issue opening the fallback popup on this page. Please enable popups or let the administrator know about this problem. For more information, visit https://tide.org/browserwindow");
                return;
              case State.Ready:
                console.error("[HEIMDALL] State says ready but no enclave open. Trying popup again");
                this.state = State.InitializingPopUp;
                this._windowType = windowType.Popup;
                break;
            }
            this.initDone = this.recieve("init done");
            console.log(`[HEIMDALL] Attempting to open ${windowType[this._windowType]} window`);
            this.open().then((success) => {
              if (success) {
                const session = new Uint32Array(5);
                self.crypto.getRandomValues(session);
                this.sessionId = Array.from(session, (v) => v.toString(16).padStart(8, "0")).join("");
                this.send({
                  type: "init",
                  message: {
                    doken: this.doken,
                    sessionId: this.sessionId
                  }
                });
                console.log(`[HEIMDALL] Successfully opened ${windowType[this._windowType]} window`);
                this.state = State.Ready;
              } else {
                if (this.state === State.InitializingIFrame) {
                  this.state = State.FailedIFrameInitialization;
                  console.error("Error opening enclave of type: " + windowType[this._windowType] + ". Trying popup.");
                  this.checkEnclaveOpen();
                } else if (this.state === State.InitializingPopUp) {
                  this.state = State.FailedIFrameInitialization;
                  console.error("Error opening enclave of type: " + windowType[this._windowType]);
                }
              }
            });
          }
        }
        async initializeRequest(request) {
          const requestToInitialize = BaseTideRequest2.decode(request);
          const requestToInitializeDetails = await requestToInitialize.getRequestInitDetails();
          const initRequest = new BaseTideRequest2("TideRequestInitialization", "1", "Doken:1", TideMemory2.CreateFromArray([
            requestToInitializeDetails.creationTime,
            requestToInitializeDetails.expireTime,
            requestToInitializeDetails.modelId,
            requestToInitializeDetails.draftHash
          ]), new TideMemory2());
          const creationSig = (await this.execute(initRequest.encode()))[0];
          return requestToInitialize.addCreationSignature(requestToInitializeDetails.creationTime, creationSig).encode();
        }
        async execute(data, waitForAll = false) {
          this.checkEnclaveOpen();
          await this.initDone;
          const pre_resp = this.recieve("sign request completed");
          this.send({
            type: "request",
            message: {
              flow: "sign",
              request: data,
              waitForAll
            }
          });
          const resp = await pre_resp;
          if (typeof resp.error === "string") {
            throw Error(resp.error);
          }
          if (!Array.isArray(resp))
            throw "Expecting request completed data to be an array, not" + resp;
          if (!resp.every((d) => d instanceof Uint8Array))
            throw "Expecting all entries in response to be Uint8Arrays";
          return resp;
        }
        async decrypt(data, policy) {
          this.checkEnclaveOpen();
          await this.initDone;
          const pre_resp = this.recieve("decrypt request completed");
          this.send({
            type: "request",
            message: {
              flow: policy ? "policy decrypt" : "decrypt",
              request: data,
              policy
            }
          });
          const resp = await pre_resp;
          if (typeof resp.error === "string") {
            throw Error(resp.error);
          }
          if (!Array.isArray(resp))
            throw "Expecting request completed data to be an array, not" + resp;
          if (!resp.every((d) => d instanceof Uint8Array))
            throw "Expecting all entries in response to be Uint8Arrays";
          return resp;
        }
        async encrypt(data, policy) {
          this.checkEnclaveOpen();
          await this.initDone;
          const pre_resp = this.recieve("encrypt request completed");
          this.send({
            type: "request",
            message: {
              flow: policy ? "policy encrypt" : "encrypt",
              request: data,
              policy
            }
          });
          const resp = await pre_resp;
          if (typeof resp.error === "string") {
            throw Error(resp.error);
          }
          if (!Array.isArray(resp))
            throw "Expecting request completed data to be an array, not" + resp;
          if (!resp.every((d) => d instanceof Uint8Array))
            throw "Expecting all entries in response to be Uint8Arrays";
          return resp;
        }
        async draftEncryption(data) {
          this.checkEnclaveOpen();
          await this.initDone;
          const pre_resp = this.recieve("encrypt request completed");
          this.send({
            type: "request",
            message: {
              flow: "policy encrypt",
              request: data
            }
          });
          const resp = await pre_resp;
          if (typeof resp.error === "string") {
            throw Error(resp.error);
          }
          if (!(resp instanceof Uint8Array))
            throw `Expecting response type to be Uint8Array`;
          return resp;
        }
        async draftDecryption(data) {
          this.checkEnclaveOpen();
          await this.initDone;
          const pre_resp = this.recieve("decrypt request completed");
          this.send({
            type: "request",
            message: {
              flow: "policy decrypt",
              request: data
            }
          });
          const resp = await pre_resp;
          if (typeof resp.error === "string") {
            throw Error(resp.error);
          }
          if (!(resp instanceof Uint8Array))
            throw `Expecting response type to be Uint8Array`;
          return resp;
        }
        async commitEncryption(readyEncryptionRequest, policy) {
          this.checkEnclaveOpen();
          await this.initDone;
          const pre_resp = this.recieve("commit encrypt request completed");
          this.send({
            type: "request",
            message: {
              flow: "commit encrypt",
              request: readyEncryptionRequest,
              policy
            }
          });
          const resp = await pre_resp;
          if (typeof resp.error === "string") {
            throw Error(resp.error);
          }
          if (!Array.isArray(resp))
            throw "Expecting request completed data to be an array, not" + resp;
          if (!resp.every((d) => d instanceof Uint8Array))
            throw "Expecting all entries in response to be Uint8Arrays";
          return resp;
        }
        async commitDecryption(readyDecryptionRequest, policy) {
          this.checkEnclaveOpen();
          await this.initDone;
          const pre_resp = this.recieve("commit decrypt request completed");
          this.send({
            type: "request",
            message: {
              flow: "commit decrypt",
              request: readyDecryptionRequest,
              policy
            }
          });
          const resp = await pre_resp;
          if (typeof resp.error === "string") {
            throw Error(resp.error);
          }
          if (!Array.isArray(resp))
            throw "Expecting request completed data to be an array, not" + resp;
          if (!resp.every((d) => d instanceof Uint8Array))
            throw "Expecting all entries in response to be Uint8Arrays";
          return resp;
        }
        async updateDoken(doken) {
          this.doken = doken;
          this.send({
            type: "doken refresh",
            message: {
              doken: this.doken
            }
          });
        }
        async handleSessionCheck() {
          this.recieve("session check", true).then(() => this.handleSessionCheck());
          this.send({
            type: "current session",
            message: this.sessionId
          });
        }
        async onerror(data) {
          if (typeof data.message === "string") {
            switch (data.message) {
              case "expired":
                if (!this.dokenRefreshCallback) {
                  console.error("[HEIMDALL] Doken on enclave has expired but there is no Doken Refresh Callback registered");
                  return;
                }
                console.log("[HEIMDALL] Refreshing doken");
                this.doken = await this.dokenRefreshCallback();
                this.send({
                  type: "doken refresh",
                  message: {
                    doken: this.doken
                  }
                });
                break;
              default:
                this.close();
                throw new Error("[HEIMDALL] Recieved enclave error: " + data.message);
            }
          }
        }
      };
    }
  });

  // node_modules/heimdall-tide/dist/esm/enclaves/ApprovalEnclaveNEW.js
  var ApprovalEnclaveNew, RequestToApprove, OperatorApprovalResponse, Status;
  var init_ApprovalEnclaveNEW = __esm({
    "node_modules/heimdall-tide/dist/esm/enclaves/ApprovalEnclaveNEW.js"() {
      init_heimdall();
      init_RequestEnclave();
      ApprovalEnclaveNew = class extends RequestEnclave {
        constructor() {
          super(...arguments);
          this.name = "approvalNew";
          this._windowType = windowType.Popup;
        }
        init(data) {
          return super.init(data);
        }
        async approve(requestsToApprove) {
          this.checkEnclaveOpen();
          await this.initDone;
          const pre_resp = this.recieve("approvals");
          this.send({
            type: "approvalRequests",
            message: {
              requests: requestsToApprove
            }
          });
          const resp = await pre_resp;
          if (!Array.isArray(resp))
            throw "Expecting request completed data to be an array, not" + resp;
          if (!resp.every((d) => OperatorApprovalResponse.isOperatorApprovalResponse(d)))
            throw "Expecting all entries in response to be OperatorApprovalResponse";
          this.close();
          return resp;
        }
      };
      RequestToApprove = class {
      };
      OperatorApprovalResponse = class extends RequestToApprove {
        static isOperatorApprovalResponse(object) {
          return object != null && typeof object.id === "string" && (object.request instanceof Uint8Array || object.request == null) && Object.values(Status).includes(object.status);
        }
      };
      (function(Status2) {
        Status2["Approved"] = "approved";
        Status2["Denied"] = "denied";
        Status2["Pending"] = "pending";
      })(Status || (Status = {}));
    }
  });

  // node_modules/heimdall-tide/dist/esm/models/PolicySignRequest.js
  var TideMemory3, BaseTideRequest3, Policy2, GenericResourceAccessThresholdRoleContract2;
  var init_PolicySignRequest = __esm({
    "node_modules/heimdall-tide/dist/esm/models/PolicySignRequest.js"() {
      init_dist();
      TideMemory3 = Tools_exports.TideMemory;
      BaseTideRequest3 = Models_exports.BaseTideRequest;
      Policy2 = Models_exports.Policy;
      GenericResourceAccessThresholdRoleContract2 = Contracts_exports.GenericResourceAccessThresholdRoleContract;
    }
  });

  // node_modules/heimdall-tide/dist/esm/index.js
  var init_esm = __esm({
    "node_modules/heimdall-tide/dist/esm/index.js"() {
      init_ApprovalEnclave();
      init_RequestEnclave();
      init_ApprovalEnclaveNEW();
      init_PolicySignRequest();
    }
  });

  // node_modules/@tidecloak/js/dist/cjs/lib/tidecloak-dpop.js
  var tidecloak_dpop_exports = {};
  __export(tidecloak_dpop_exports, {
    BrowserSignatureAlgs: () => BrowserSignatureAlgs,
    DPoPSignatureProvider: () => DPoPSignatureProvider
  });
  async function createDbName(issuer, clientId) {
    const encoder = new TextEncoder();
    const issuerData = encoder.encode(issuer);
    const issuerHashBuffer = await crypto.subtle.digest("SHA-256", issuerData);
    const issuerHashArray = new Uint8Array(issuerHashBuffer);
    const issuerHash = Array.from(issuerHashArray.slice(0, 8)).map((b) => b.toString(16).padStart(2, "0")).join("");
    const clientData = encoder.encode(clientId);
    const clientHashBuffer = await crypto.subtle.digest("SHA-256", clientData);
    const clientHashArray = new Uint8Array(clientHashBuffer);
    const clientHash = Array.from(clientHashArray.slice(0, 8)).map((b) => b.toString(16).padStart(2, "0")).join("");
    return `dpop:${issuerHash}:${clientHash}`;
  }
  async function sha256Digest(message) {
    const encoder = new TextEncoder();
    const data = encoder.encode(message);
    if (typeof crypto === "undefined" || typeof crypto.subtle === "undefined") {
      throw new Error("Web Crypto API is not available.");
    }
    return await crypto.subtle.digest("SHA-256", data);
  }
  function base64UrlEncodeBuffer(buffer) {
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    const binary = String.fromCharCode(...bytes);
    return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
  }
  var __classPrivateFieldSet, __classPrivateFieldGet, _DPoPStoreManager_instances, _DPoPStoreManager_dbName, _DPoPStoreManager_db, _DPoPStoreManager_useMemoryFallback, _DPoPStoreManager_memoryStore, _DPoPStoreManager_issuer, _DPoPStoreManager_clientId, _DPoPStoreManager_strictStorage, _DPoPStoreManager_openDatabase, _DPoPSignatureProvider_instances, _DPoPSignatureProvider_alg, _DPoPSignatureProvider_store, _DPoPSignatureProvider_serverAllowedAlgorithms, _DPoPSignatureProvider_resourceNonces, _DPoPSignatureProvider_generateKeyPair, _DPoPSignatureProvider_sign, BrowserSignatureAlgs, DB_VERSION, STORE_NAME, STATE_KEY, KEY_GEN_PARAMS, SIGN_PARAMS, ECDSA_FALLBACK_ORDER, DPoPStoreManager, DPoPSignatureProvider;
  var init_tidecloak_dpop = __esm({
    "node_modules/@tidecloak/js/dist/cjs/lib/tidecloak-dpop.js"() {
      __classPrivateFieldSet = function(receiver, state, value, kind, f) {
        if (kind === "m") throw new TypeError("Private method is not writable");
        if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a setter");
        if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot write private member to an object whose class did not declare it");
        return kind === "a" ? f.call(receiver, value) : f ? f.value = value : state.set(receiver, value), value;
      };
      __classPrivateFieldGet = function(receiver, state, kind, f) {
        if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a getter");
        if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot read private member from an object whose class did not declare it");
        return kind === "m" ? f : kind === "a" ? f.call(receiver) : f ? f.value : state.get(receiver);
      };
      BrowserSignatureAlgs = {
        ES256: "ES256",
        ES384: "ES384",
        ES512: "ES512",
        EdDSA: "EdDSA"
      };
      DB_VERSION = 1;
      STORE_NAME = "main";
      STATE_KEY = "dpopState";
      KEY_GEN_PARAMS = {
        ES256: { name: "ECDSA", namedCurve: "P-256" },
        ES384: { name: "ECDSA", namedCurve: "P-384" },
        ES512: { name: "ECDSA", namedCurve: "P-521" },
        EdDSA: { name: "Ed25519" }
      };
      SIGN_PARAMS = {
        ES256: { name: "ECDSA", hash: "SHA-256" },
        ES384: { name: "ECDSA", hash: "SHA-384" },
        ES512: { name: "ECDSA", hash: "SHA-512" },
        EdDSA: { name: "Ed25519" }
      };
      ECDSA_FALLBACK_ORDER = [
        BrowserSignatureAlgs.ES256,
        BrowserSignatureAlgs.ES384,
        BrowserSignatureAlgs.ES512
      ];
      DPoPStoreManager = class {
        /**
         * @param {string} issuer - The authorization server issuer URL
         * @param {string} clientId - The OIDC client identifier
         * @param {boolean} [strictStorage=false] - If true, throws error when IndexedDB is unavailable instead of falling back to memory
         */
        constructor(issuer, clientId, strictStorage = false) {
          _DPoPStoreManager_instances.add(this);
          _DPoPStoreManager_dbName.set(
            this,
            ""
            /** @type {IDBDatabase | null} */
          );
          _DPoPStoreManager_db.set(
            this,
            null
            /** @type {boolean} */
          );
          _DPoPStoreManager_useMemoryFallback.set(
            this,
            false
            /** @type {DPoPState | undefined} */
          );
          _DPoPStoreManager_memoryStore.set(
            this,
            void 0
            /** @type {string} */
          );
          _DPoPStoreManager_issuer.set(this, void 0);
          _DPoPStoreManager_clientId.set(this, void 0);
          _DPoPStoreManager_strictStorage.set(this, void 0);
          __classPrivateFieldSet(this, _DPoPStoreManager_issuer, issuer, "f");
          __classPrivateFieldSet(this, _DPoPStoreManager_clientId, clientId, "f");
          __classPrivateFieldSet(this, _DPoPStoreManager_strictStorage, strictStorage, "f");
        }
        /**
         * Initialize the store manager. Must be called before other operations.
         * @returns {Promise<DPoPStoreManager>}
         */
        async init() {
          if (__classPrivateFieldGet(this, _DPoPStoreManager_db, "f") || __classPrivateFieldGet(this, _DPoPStoreManager_useMemoryFallback, "f")) {
            return this;
          }
          try {
            __classPrivateFieldSet(this, _DPoPStoreManager_dbName, await createDbName(__classPrivateFieldGet(this, _DPoPStoreManager_issuer, "f"), __classPrivateFieldGet(this, _DPoPStoreManager_clientId, "f")), "f");
            __classPrivateFieldSet(this, _DPoPStoreManager_db, await __classPrivateFieldGet(this, _DPoPStoreManager_instances, "m", _DPoPStoreManager_openDatabase).call(this), "f");
          } catch (error) {
            if (__classPrivateFieldGet(this, _DPoPStoreManager_strictStorage, "f")) {
              throw new Error("DPoP requires IndexedDB for secure key storage, but it is unavailable.", { cause: error });
            }
            console.warn("[KEYCLOAK] IndexedDB unavailable, falling back to in-memory storage:", error);
            __classPrivateFieldSet(this, _DPoPStoreManager_useMemoryFallback, true, "f");
          }
          return this;
        }
        /**
         * Retrieve the stored key pair and nonce.
         * @returns {Promise<DPoPState | undefined>}
         */
        async get() {
          if (__classPrivateFieldGet(this, _DPoPStoreManager_useMemoryFallback, "f")) {
            return __classPrivateFieldGet(this, _DPoPStoreManager_memoryStore, "f");
          }
          if (!__classPrivateFieldGet(this, _DPoPStoreManager_db, "f")) {
            throw new Error("DPoPStoreManager not initialized. Call init() first.");
          }
          return new Promise((resolve, reject) => {
            const transaction = (
              /** @type {IDBDatabase} */
              __classPrivateFieldGet(this, _DPoPStoreManager_db, "f").transaction(STORE_NAME, "readonly")
            );
            const store = transaction.objectStore(STORE_NAME);
            const request = store.get(STATE_KEY);
            request.onerror = () => {
              reject(request.error);
            };
            request.onsuccess = () => {
              resolve(request.result);
            };
          });
        }
        /**
         * Store or overwrite the key pair and optional nonce.
         * @param {DPoPState} state - The state to store
         * @returns {Promise<void>}
         */
        async set(state) {
          if (__classPrivateFieldGet(this, _DPoPStoreManager_useMemoryFallback, "f")) {
            __classPrivateFieldSet(this, _DPoPStoreManager_memoryStore, state, "f");
            return;
          }
          if (!__classPrivateFieldGet(this, _DPoPStoreManager_db, "f")) {
            throw new Error("DPoPStoreManager not initialized. Call init() first.");
          }
          return new Promise((resolve, reject) => {
            const transaction = (
              /** @type {IDBDatabase} */
              __classPrivateFieldGet(this, _DPoPStoreManager_db, "f").transaction(STORE_NAME, "readwrite")
            );
            const store = transaction.objectStore(STORE_NAME);
            const request = store.put(state, STATE_KEY);
            request.onerror = () => {
              reject(request.error);
            };
            request.onsuccess = () => {
              resolve();
            };
          });
        }
        /**
         * Delete all stored data. Called on logout.
         * @returns {Promise<void>}
         */
        async flush() {
          if (__classPrivateFieldGet(this, _DPoPStoreManager_useMemoryFallback, "f")) {
            __classPrivateFieldSet(this, _DPoPStoreManager_memoryStore, void 0, "f");
            return;
          }
          if (!__classPrivateFieldGet(this, _DPoPStoreManager_db, "f")) {
            throw new Error("DPoPStoreManager not initialized. Call init() first.");
          }
          return new Promise((resolve, reject) => {
            const transaction = (
              /** @type {IDBDatabase} */
              __classPrivateFieldGet(this, _DPoPStoreManager_db, "f").transaction(STORE_NAME, "readwrite")
            );
            const store = transaction.objectStore(STORE_NAME);
            const request = store.delete(STATE_KEY);
            request.onerror = () => {
              reject(request.error);
            };
            request.onsuccess = () => {
              resolve();
            };
          });
        }
        /**
         * Update only the nonce while preserving existing keys.
         * Convenience method for handling DPoP-Nonce header responses.
         * @param {string} nonce - The new nonce from the authorization server
         * @returns {Promise<void>}
         * @throws {Error} If nonce fails validation
         */
        async updateNonce(nonce) {
          const MAX_NONCE_LENGTH = 512;
          const VALID_NONCE_PATTERN = /^[\x21-\x7E]+$/;
          if (typeof nonce !== "string" || nonce.length === 0) {
            throw new Error("DPoP nonce must be a non-empty string");
          }
          if (nonce.length > MAX_NONCE_LENGTH) {
            throw new Error(`DPoP nonce exceeds maximum length of ${MAX_NONCE_LENGTH} characters`);
          }
          if (!VALID_NONCE_PATTERN.test(nonce)) {
            throw new Error("DPoP nonce contains invalid characters");
          }
          const state = await this.get();
          if (state) {
            state.nonce = nonce;
            await this.set(state);
          }
        }
        /**
         * Close the database connection.
         */
        close() {
          if (__classPrivateFieldGet(this, _DPoPStoreManager_db, "f")) {
            __classPrivateFieldGet(this, _DPoPStoreManager_db, "f").close();
            __classPrivateFieldSet(this, _DPoPStoreManager_db, null, "f");
          }
        }
      };
      _DPoPStoreManager_dbName = /* @__PURE__ */ new WeakMap(), _DPoPStoreManager_db = /* @__PURE__ */ new WeakMap(), _DPoPStoreManager_useMemoryFallback = /* @__PURE__ */ new WeakMap(), _DPoPStoreManager_memoryStore = /* @__PURE__ */ new WeakMap(), _DPoPStoreManager_issuer = /* @__PURE__ */ new WeakMap(), _DPoPStoreManager_clientId = /* @__PURE__ */ new WeakMap(), _DPoPStoreManager_strictStorage = /* @__PURE__ */ new WeakMap(), _DPoPStoreManager_instances = /* @__PURE__ */ new WeakSet(), _DPoPStoreManager_openDatabase = function _DPoPStoreManager_openDatabase2() {
        return new Promise((resolve, reject) => {
          if (typeof indexedDB === "undefined") {
            reject(new Error("IndexedDB is not available"));
            return;
          }
          const request = indexedDB.open(__classPrivateFieldGet(this, _DPoPStoreManager_dbName, "f"), DB_VERSION);
          request.onerror = () => {
            reject(request.error);
          };
          request.onsuccess = () => {
            resolve(request.result);
          };
          request.onupgradeneeded = (event) => {
            const db = (
              /** @type {IDBOpenDBRequest} */
              event.target.result
            );
            const oldVersion = event.oldVersion;
            if (oldVersion < 1) {
              db.createObjectStore(STORE_NAME);
            }
          };
        });
      };
      DPoPSignatureProvider = class {
        /**
         * @param {DPoPSignatureProviderOptions} options
         */
        constructor(options) {
          _DPoPSignatureProvider_instances.add(this);
          _DPoPSignatureProvider_alg.set(this, void 0);
          _DPoPSignatureProvider_store.set(this, void 0);
          _DPoPSignatureProvider_serverAllowedAlgorithms.set(this, void 0);
          _DPoPSignatureProvider_resourceNonces.set(this, /* @__PURE__ */ new Map());
          const { issuerUrl, clientId, serverSupportedAlgorithms, requestedAlgorithm, strictStorage = false } = options;
          if (typeof crypto === "undefined" || !crypto.subtle) {
            throw new Error("DPoP requires Web Crypto API (crypto.subtle) which is not available in this environment.");
          }
          if (!issuerUrl) {
            throw new Error("DPoP requires issuerUrl");
          }
          if (!clientId) {
            throw new Error("DPoP requires clientId");
          }
          if (!serverSupportedAlgorithms || !Array.isArray(serverSupportedAlgorithms)) {
            throw new Error("DPoP requires serverSupportedAlgorithms array");
          }
          __classPrivateFieldSet(this, _DPoPSignatureProvider_serverAllowedAlgorithms, serverSupportedAlgorithms, "f");
          let chosenAlgorithm = BrowserSignatureAlgs.ES256;
          if (requestedAlgorithm !== void 0) {
            if (!__classPrivateFieldGet(this, _DPoPSignatureProvider_serverAllowedAlgorithms, "f").includes(requestedAlgorithm)) {
              throw new Error(`Requested algorithm '${requestedAlgorithm}' is not supported by the server. Server supports: ${__classPrivateFieldGet(this, _DPoPSignatureProvider_serverAllowedAlgorithms, "f").join(", ")}`);
            }
            chosenAlgorithm = requestedAlgorithm;
          }
          __classPrivateFieldSet(this, _DPoPSignatureProvider_alg, chosenAlgorithm, "f");
          __classPrivateFieldSet(this, _DPoPSignatureProvider_store, new DPoPStoreManager(issuerUrl.toString(), clientId, strictStorage), "f");
        }
        async init() {
          await __classPrivateFieldGet(this, _DPoPSignatureProvider_store, "f").init();
          let state = await __classPrivateFieldGet(this, _DPoPSignatureProvider_store, "f").get();
          if (!state) {
            const keys = await __classPrivateFieldGet(this, _DPoPSignatureProvider_instances, "m", _DPoPSignatureProvider_generateKeyPair).call(this);
            state = { keys };
            await __classPrivateFieldGet(this, _DPoPSignatureProvider_store, "f").set(state);
          }
        }
        /**
         * Clear all stored DPoP state (keys and nonce) for this client. Called on logout.
         * Only affects the keys for this specific issuer+clientId combination.
         * @returns {Promise<void>}
         */
        async flush() {
          await __classPrivateFieldGet(this, _DPoPSignatureProvider_store, "f").flush();
        }
        /**
         * Get the stored authorization server nonce.
         * @returns {Promise<string | undefined>}
         */
        async getAuthServerNonce() {
          const state = await __classPrivateFieldGet(this, _DPoPSignatureProvider_store, "f").get();
          return state === null || state === void 0 ? void 0 : state.nonce;
        }
        /**
         * Update the authorization server nonce. Called after receiving DPoP-Nonce header.
         * @param {string} nonce
         * @returns {Promise<void>}
         */
        async updateAuthServerNonce(nonce) {
          await __classPrivateFieldGet(this, _DPoPSignatureProvider_store, "f").updateNonce(nonce);
        }
        /**
         * Get the stored resource server nonce for a given origin.
         * @param {string} origin - The resource server origin (e.g., "https://api.example.com")
         * @returns {string | undefined} The stored nonce, or undefined if none exists
         */
        getResourceServerNonce(origin) {
          return __classPrivateFieldGet(this, _DPoPSignatureProvider_resourceNonces, "f").get(origin);
        }
        /**
         * Update the resource server nonce for a given origin. Called after receiving DPoP-Nonce header.
         * Silently ignores invalid nonces to prevent DoS attacks.
         * @param {string} origin - The resource server origin
         * @param {string} nonce - The nonce from the DPoP-Nonce response header
         */
        updateResourceServerNonce(origin, nonce) {
          const MAX_NONCE_LENGTH = 512;
          const VALID_NONCE_PATTERN = /^[\x21-\x7E]+$/;
          if (typeof nonce !== "string" || nonce.length === 0)
            return;
          if (nonce.length > MAX_NONCE_LENGTH)
            return;
          if (!VALID_NONCE_PATTERN.test(nonce))
            return;
          __classPrivateFieldGet(this, _DPoPSignatureProvider_resourceNonces, "f").set(origin, nonce);
        }
        /**
         * @param {string} url
         * @param {string} httpMethod
         * @param {string} [accessToken] Access token if calling resource server
         * @param {string} [nonce] Server-provided nonce
         * @returns {Promise<string>}
         */
        async generateDPoPProof(url, httpMethod, accessToken, nonce) {
          const payload = {
            jti: crypto.randomUUID(),
            htm: httpMethod,
            htu: (() => {
              const urlObj = new URL(url);
              return urlObj.origin + urlObj.pathname;
            })(),
            iat: Math.floor(Date.now() / 1e3),
            // TODO - Get server time here instead of local time
            ...accessToken !== void 0 && {
              ath: base64UrlEncodeBuffer(await sha256Digest(accessToken))
            },
            ...nonce !== void 0 && { nonce }
          };
          const state = await __classPrivateFieldGet(this, _DPoPSignatureProvider_store, "f").get();
          if (state === void 0)
            throw new Error("DPoP not initialized");
          const exportedJwk = await crypto.subtle.exportKey("jwk", state.keys.publicKey);
          const header = {
            alg: __classPrivateFieldGet(this, _DPoPSignatureProvider_alg, "f"),
            typ: "dpop+jwt",
            // Note: `y` is undefined for EdDSA/OKP keys (RFC 8037) but present for EC keys.
            // JSON.stringify omits undefined values, so this produces valid JWKs for both.
            jwk: {
              crv: exportedJwk.crv,
              kty: exportedJwk.kty,
              x: exportedJwk.x,
              y: exportedJwk.y
            }
          };
          const te = new TextEncoder();
          const unsignedToken = `${base64UrlEncodeBuffer(te.encode(JSON.stringify(header)))}.${base64UrlEncodeBuffer(te.encode(JSON.stringify(payload)))}`;
          const signature = await __classPrivateFieldGet(this, _DPoPSignatureProvider_instances, "m", _DPoPSignatureProvider_sign).call(this, te.encode(unsignedToken), state.keys.privateKey);
          return `${unsignedToken}.${base64UrlEncodeBuffer(signature)}`;
        }
      };
      _DPoPSignatureProvider_alg = /* @__PURE__ */ new WeakMap(), _DPoPSignatureProvider_store = /* @__PURE__ */ new WeakMap(), _DPoPSignatureProvider_serverAllowedAlgorithms = /* @__PURE__ */ new WeakMap(), _DPoPSignatureProvider_resourceNonces = /* @__PURE__ */ new WeakMap(), _DPoPSignatureProvider_instances = /* @__PURE__ */ new WeakSet(), _DPoPSignatureProvider_generateKeyPair = /**
       * @returns {Promise<CryptoKeyPair>}
       */
      async function _DPoPSignatureProvider_generateKeyPair2() {
        const params = KEY_GEN_PARAMS[__classPrivateFieldGet(this, _DPoPSignatureProvider_alg, "f")];
        if (!params) {
          throw new Error(`Unknown signature algorithm: ${__classPrivateFieldGet(this, _DPoPSignatureProvider_alg, "f")}`);
        }
        try {
          return (
            /** @type {CryptoKeyPair} */
            await crypto.subtle.generateKey(params, false, ["sign"])
          );
        } catch (ex) {
          if (!(ex instanceof DOMException && ex.name === "NotSupportedError")) {
            throw ex;
          }
          if (__classPrivateFieldGet(this, _DPoPSignatureProvider_alg, "f") !== BrowserSignatureAlgs.EdDSA) {
            throw ex;
          }
          const fallback = ECDSA_FALLBACK_ORDER.find((alg) => __classPrivateFieldGet(this, _DPoPSignatureProvider_serverAllowedAlgorithms, "f").includes(alg));
          if (!fallback) {
            throw new Error("No supported algorithm available in this browser");
          }
          __classPrivateFieldSet(this, _DPoPSignatureProvider_alg, fallback, "f");
          return __classPrivateFieldGet(this, _DPoPSignatureProvider_instances, "m", _DPoPSignatureProvider_generateKeyPair2).call(this);
        }
      }, _DPoPSignatureProvider_sign = /**
       * @param {Uint8Array<ArrayBuffer>} msg
       * @param {CryptoKey} key
       * @returns {Promise<ArrayBuffer>}
       */
      async function _DPoPSignatureProvider_sign2(msg, key) {
        const params = SIGN_PARAMS[__classPrivateFieldGet(this, _DPoPSignatureProvider_alg, "f")];
        if (!params) {
          throw new Error(`Unknown signature algorithm: ${__classPrivateFieldGet(this, _DPoPSignatureProvider_alg, "f")}`);
        }
        return await crypto.subtle.sign(params, key, msg);
      };
    }
  });

  // node_modules/@tidecloak/js/dist/cjs/lib/tidecloak.js
  function createUUID() {
    if (typeof crypto === "undefined" || typeof crypto.randomUUID === "undefined") {
      throw new Error("Web Crypto API is not available.");
    }
    return crypto.randomUUID();
  }
  function buildClaimsParameter(requestedAcr) {
    return JSON.stringify({
      id_token: {
        acr: requestedAcr
      }
    });
  }
  function generateCodeVerifier(len) {
    return generateRandomString(len, "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789");
  }
  async function generatePkceChallenge(pkceMethod, codeVerifier) {
    if (pkceMethod !== "S256") {
      throw new TypeError(`Invalid value for 'pkceMethod', expected 'S256' but got '${pkceMethod}'.`);
    }
    const hashBytes = new Uint8Array(await sha256Digest2(codeVerifier));
    const encodedHash = bytesToBase642(hashBytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
    return encodedHash;
  }
  function generateRandomString(len, alphabet) {
    const randomData = generateRandomData(len);
    const chars = new Array(len);
    for (let i = 0; i < len; i++) {
      chars[i] = alphabet.charCodeAt(randomData[i] % alphabet.length);
    }
    return String.fromCharCode.apply(null, chars);
  }
  function generateRandomData(len) {
    if (typeof crypto === "undefined" || typeof crypto.getRandomValues === "undefined") {
      throw new Error("Web Crypto API is not available.");
    }
    return crypto.getRandomValues(new Uint8Array(len));
  }
  function applyTimeoutToPromise(promise, timeout, errorMessage) {
    let timeoutHandle;
    const timeoutPromise = new Promise(function(resolve, reject) {
      timeoutHandle = window.setTimeout(function() {
        reject(new Error(errorMessage || "Promise is not settled within timeout of " + timeout + "ms"));
      }, timeout);
    });
    return Promise.race([promise, timeoutPromise]).finally(function() {
      clearTimeout(timeoutHandle);
    });
  }
  function createCallbackStorage() {
    try {
      return new LocalStorage();
    } catch (err2) {
      return new CookieStorage();
    }
  }
  function bytesToBase642(bytes) {
    const binString = String.fromCodePoint(...bytes);
    return btoa(binString);
  }
  function base64ToBytes2(base64) {
    const binString = atob(base64);
    const len = binString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binString.codePointAt(i);
    }
    return bytes;
  }
  function StringToUint8Array2(string) {
    const enc2 = new TextEncoder();
    return enc2.encode(string);
  }
  function StringFromUint8Array2(bytes) {
    const decoder = new TextDecoder("utf-8");
    return decoder.decode(bytes);
  }
  async function sha256Digest2(message) {
    const encoder = new TextEncoder();
    const data = encoder.encode(message);
    if (typeof crypto === "undefined" || typeof crypto.subtle === "undefined") {
      throw new Error("Web Crypto API is not available.");
    }
    return await crypto.subtle.digest("SHA-256", data);
  }
  function decodeToken2(token) {
    const [, payload] = token.split(".");
    if (typeof payload !== "string") {
      throw new Error("Unable to decode token, payload not found.");
    }
    let decoded;
    try {
      decoded = base64UrlDecode3(payload);
    } catch (error) {
      throw new Error("Unable to decode token, payload is not a valid Base64URL value.", { cause: error });
    }
    try {
      return JSON.parse(decoded);
    } catch (error) {
      throw new Error("Unable to decode token, payload is not a valid JSON value.", { cause: error });
    }
  }
  function base64UrlDecode3(input) {
    let output = input.replaceAll("-", "+").replaceAll("_", "/");
    switch (output.length % 4) {
      case 0:
        break;
      case 2:
        output += "==";
        break;
      case 3:
        output += "=";
        break;
      default:
        throw new Error("Input is not of the correct length.");
    }
    try {
      return b64DecodeUnicode3(output);
    } catch (error) {
      return atob(output);
    }
  }
  function b64DecodeUnicode3(input) {
    return decodeURIComponent(atob(input).replace(/(.)/g, (m, p) => {
      let code = p.charCodeAt(0).toString(16).toUpperCase();
      if (code.length < 2) {
        code = "0" + code;
      }
      return "%" + code;
    }));
  }
  function isObject(input) {
    return typeof input === "object" && input !== null;
  }
  async function fetchJsonConfig(url) {
    return await fetchJSON(url);
  }
  async function fetchOpenIdConfig(url) {
    return await fetchJSON(url);
  }
  async function fetchJSON(url, init = {}) {
    const headers = new Headers(init.headers);
    headers.set("Accept", CONTENT_TYPE_JSON);
    const response = await fetchWithErrorHandling(url, {
      ...init,
      headers
    });
    return await response.json();
  }
  async function fetchWithErrorHandling(url, init) {
    const response = await fetch(url, init);
    if (!response.ok) {
      throw new NetworkError("Server responded with an invalid status.", { response });
    }
    return response;
  }
  function buildAuthorizationHeader(token) {
    if (!token) {
      throw new Error("Unable to build authorization header, token is not set, make sure the user is authenticated.");
    }
    return ["Authorization", `bearer ${token}`];
  }
  function stripTrailingSlash(url) {
    return url.endsWith("/") ? url.slice(0, -1) : url;
  }
  var __classPrivateFieldGet2, __classPrivateFieldSet2, _TideCloak_instances, _TideCloak_refreshQueue, _TideCloak_adapter, _TideCloak_useNonce, _TideCloak_callbackStorage, _TideCloak_logInfo, _TideCloak_logWarn, _TideCloak_loginIframe, _TideCloak_dpopProvider, _TideCloak_config, _TideCloak_loadAdapter, _TideCloak_loadDefaultAdapter, _TideCloak_loadCordovaAdapter, _TideCloak_loadCordovaNativeAdapter, _TideCloak_loadConfig, _TideCloak_setupEndpoints, _TideCloak_loadOidcConfig, _TideCloak_setupOidcEndpoints, _TideCloak_getIssuerUrl, _TideCloak_check3pCookiesSupported, _TideCloak_processInit, _TideCloak_setupCheckLoginIframe, _TideCloak_checkLoginIframe, _TideCloak_checkSsoSilently, _TideCloak_parseCallback, _TideCloak_parseCallbackUrl, _TideCloak_parseCallbackParams, _TideCloak_processCallback, _TideCloak_scheduleCheckIframe, _TideCloak_fetchAccessToken, _TideCloak_fetchRefreshToken, _TideCloak_ensureRequestEnclaveOpen, _TideCloak_getVoucherUrl, _TideCloak_setToken, _TideCloak_getRealmUrl, _TideCloak_createLogger, _LocalStorage_instances, _LocalStorage_clearInvalidValues, _LocalStorage_clearAllValues, _LocalStorage_getStoredEntries, _LocalStorage_parseExpiry, _CookieStorage_instances, _CookieStorage_getCookie, _CookieStorage_setCookie, _CookieStorage_cookieExpiration, CONTENT_TYPE_JSON, TideCloak, tidecloak_default, STORAGE_KEY_PREFIX, LocalStorage, CookieStorage, NetworkError, waitForTimeout;
  var init_tidecloak = __esm({
    "node_modules/@tidecloak/js/dist/cjs/lib/tidecloak.js"() {
      init_esm();
      init_esm();
      init_dist();
      __classPrivateFieldGet2 = function(receiver, state, kind, f) {
        if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a getter");
        if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot read private member from an object whose class did not declare it");
        return kind === "m" ? f : kind === "a" ? f.call(receiver) : f ? f.value : state.get(receiver);
      };
      __classPrivateFieldSet2 = function(receiver, state, value, kind, f) {
        if (kind === "m") throw new TypeError("Private method is not writable");
        if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a setter");
        if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot write private member to an object whose class did not declare it");
        return kind === "a" ? f.call(receiver, value) : f ? f.value = value : state.set(receiver, value), value;
      };
      CONTENT_TYPE_JSON = "application/json";
      TideCloak = class {
        /**
         * @param {TideCloakConfig} config
         */
        constructor(config) {
          _TideCloak_instances.add(this);
          _TideCloak_refreshQueue.set(
            this,
            []
            /** @type {TideCloakAdapter} */
          );
          _TideCloak_adapter.set(this, void 0);
          _TideCloak_useNonce.set(
            this,
            true
            /** @type {CallbackStorage} */
          );
          _TideCloak_callbackStorage.set(this, void 0);
          _TideCloak_logInfo.set(this, __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_createLogger).call(this, console.info));
          _TideCloak_logWarn.set(
            this,
            __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_createLogger).call(this, console.warn)
            /** @type {LoginIframe} */
          );
          _TideCloak_loginIframe.set(
            this,
            {
              enable: true,
              callbackList: [],
              interval: 5
            }
            /** @type {import('./tidecloak-dpop.js').DPoPSignatureProvider=} */
          );
          _TideCloak_dpopProvider.set(this, void 0);
          _TideCloak_config.set(this, void 0);
          this.didInitialize = false;
          this.authenticated = false;
          this.loginRequired = false;
          this.responseMode = "fragment";
          this.responseType = "code";
          this.flow = "standard";
          this.timeSkew = null;
          this.silentCheckSsoFallback = true;
          this.pkceMethod = "S256";
          this.enableLogging = false;
          this.logoutMethod = "GET";
          this.messageReceiveTimeout = 1e4;
          this.init = async (initOptions = {}) => {
            var _a2, _b, _c;
            if (this.didInitialize) {
              throw new Error("A 'TideCloak' instance can only be initialized once.");
            }
            this.didInitialize = true;
            __classPrivateFieldSet2(this, _TideCloak_callbackStorage, createCallbackStorage(), "f");
            const adapters = ["default", "cordova", "cordova-native"];
            if (typeof initOptions.adapter === "string" && adapters.includes(initOptions.adapter)) {
              __classPrivateFieldSet2(this, _TideCloak_adapter, __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_loadAdapter).call(this, initOptions.adapter), "f");
            } else if (typeof initOptions.adapter === "object") {
              __classPrivateFieldSet2(this, _TideCloak_adapter, initOptions.adapter, "f");
            } else if ("Cordova" in window || "cordova" in window) {
              __classPrivateFieldSet2(this, _TideCloak_adapter, __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_loadAdapter).call(this, "cordova"), "f");
            } else {
              __classPrivateFieldSet2(this, _TideCloak_adapter, __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_loadAdapter).call(this, "default"), "f");
            }
            if (typeof initOptions.useNonce !== "undefined") {
              __classPrivateFieldSet2(this, _TideCloak_useNonce, initOptions.useNonce, "f");
            }
            if (typeof initOptions.checkLoginIframe !== "undefined") {
              __classPrivateFieldGet2(this, _TideCloak_loginIframe, "f").enable = initOptions.checkLoginIframe;
            }
            if (initOptions.checkLoginIframeInterval) {
              __classPrivateFieldGet2(this, _TideCloak_loginIframe, "f").interval = initOptions.checkLoginIframeInterval;
            }
            if (initOptions.onLoad === "login-required") {
              this.loginRequired = true;
            }
            if (initOptions.responseMode) {
              if (initOptions.responseMode === "query" || initOptions.responseMode === "fragment") {
                this.responseMode = initOptions.responseMode;
              } else {
                throw new Error("Invalid value for responseMode");
              }
            }
            if (initOptions.flow) {
              switch (initOptions.flow) {
                case "standard":
                  this.responseType = "code";
                  break;
                case "implicit":
                  this.responseType = "id_token token";
                  break;
                case "hybrid":
                  this.responseType = "code id_token token";
                  break;
                default:
                  throw new Error("Invalid value for flow");
              }
              this.flow = initOptions.flow;
            }
            if (typeof initOptions.timeSkew === "number") {
              this.timeSkew = initOptions.timeSkew;
            }
            if (initOptions.redirectUri) {
              this.redirectUri = initOptions.redirectUri;
            }
            if (initOptions.silentCheckSsoRedirectUri) {
              this.silentCheckSsoRedirectUri = initOptions.silentCheckSsoRedirectUri;
            }
            if (typeof initOptions.silentCheckSsoFallback === "boolean") {
              this.silentCheckSsoFallback = initOptions.silentCheckSsoFallback;
            }
            if (typeof initOptions.pkceMethod !== "undefined") {
              if (initOptions.pkceMethod !== "S256" && initOptions.pkceMethod !== false) {
                throw new TypeError(`Invalid value for pkceMethod', expected 'S256' or false but got ${initOptions.pkceMethod}.`);
              }
              this.pkceMethod = initOptions.pkceMethod;
            }
            if (typeof initOptions.enableLogging === "boolean") {
              this.enableLogging = initOptions.enableLogging;
            }
            if (initOptions.logoutMethod === "POST") {
              this.logoutMethod = "POST";
            }
            if (typeof initOptions.scope === "string") {
              this.scope = initOptions.scope;
            }
            if (typeof initOptions.messageReceiveTimeout === "number" && initOptions.messageReceiveTimeout > 0) {
              this.messageReceiveTimeout = initOptions.messageReceiveTimeout;
            }
            if (initOptions.useDPoP) {
              this.useDPoP = initOptions.useDPoP;
            }
            await __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_loadConfig).call(this);
            if (((_a2 = this.useDPoP) === null || _a2 === void 0 ? void 0 : _a2.mode) === "strict" && (!this.dpopSigningAlgValuesSupported || this.dpopSigningAlgValuesSupported.length === 0)) {
              throw new Error("DPoP is set to strict mode but the server does not advertise DPoP support (dpop_signing_alg_values_supported is missing or empty).");
            }
            if (this.useDPoP && ((_b = this.dpopSigningAlgValuesSupported) === null || _b === void 0 ? void 0 : _b.length)) {
              const issuerUrl = __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_getIssuerUrl).call(this);
              if (!issuerUrl)
                throw new Error("Cannot initialize DPoP: issuer URL is not available. Ensure authServerUrl and realm are configured, or use OIDC provider mode with a valid issuer.");
              if (!this.clientId)
                throw new Error("Cannot initialize DPoP: clientId is not configured.");
              const { DPoPSignatureProvider: DPoPSignatureProvider2, BrowserSignatureAlgs: BrowserSignatureAlgs2 } = await Promise.resolve().then(() => (init_tidecloak_dpop(), tidecloak_dpop_exports));
              __classPrivateFieldSet2(this, _TideCloak_dpopProvider, new DPoPSignatureProvider2({
                issuerUrl: new URL(issuerUrl),
                clientId: this.clientId,
                serverSupportedAlgorithms: this.dpopSigningAlgValuesSupported,
                requestedAlgorithm: !this.useDPoP.alg ? BrowserSignatureAlgs2.ES256 : BrowserSignatureAlgs2[this.useDPoP.alg]
              }), "f");
              await __classPrivateFieldGet2(this, _TideCloak_dpopProvider, "f").init();
              __classPrivateFieldGet2(this, _TideCloak_logInfo, "f").call(this, "[TIDECLOAK] DPoP initialized");
            }
            await __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_check3pCookiesSupported).call(this);
            await __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_processInit).call(this, initOptions);
            (_c = this.onReady) === null || _c === void 0 ? void 0 : _c.call(this, this.authenticated);
            if (this.doken && initOptions.setupRequestEnclave) {
              this.initRequestEnclave();
              document.addEventListener("click", () => {
                __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_ensureRequestEnclaveOpen).call(this);
              });
            }
            return this.authenticated;
          };
          this.login = (options) => {
            return __classPrivateFieldGet2(this, _TideCloak_adapter, "f").login(options);
          };
          this.createLoginUrl = async (options) => {
            const state = createUUID();
            const nonce = createUUID();
            const redirectUri = __classPrivateFieldGet2(this, _TideCloak_adapter, "f").redirectUri(options);
            const callbackState = {
              state,
              nonce,
              redirectUri,
              loginOptions: options
            };
            if (options === null || options === void 0 ? void 0 : options.prompt) {
              callbackState.prompt = options.prompt;
            }
            const url = (options === null || options === void 0 ? void 0 : options.action) === "register" ? this.endpoints.register() : this.endpoints.authorize();
            let scope = (options === null || options === void 0 ? void 0 : options.scope) || this.scope;
            const scopeValues = scope ? scope.split(" ") : [];
            if (!scopeValues.includes("openid")) {
              scopeValues.unshift("openid");
            }
            scope = scopeValues.join(" ");
            const params = new URLSearchParams([
              [
                "client_id",
                /** @type {string} */
                this.clientId
              ],
              ["redirect_uri", redirectUri],
              ["state", state],
              ["response_mode", this.responseMode],
              ["response_type", this.responseType],
              ["scope", scope]
            ]);
            if (__classPrivateFieldGet2(this, _TideCloak_useNonce, "f")) {
              params.append("nonce", nonce);
            }
            if (options === null || options === void 0 ? void 0 : options.prompt) {
              params.append("prompt", options.prompt);
            }
            if (typeof (options === null || options === void 0 ? void 0 : options.maxAge) === "number") {
              params.append("max_age", options.maxAge.toString());
            }
            if (options === null || options === void 0 ? void 0 : options.loginHint) {
              params.append("login_hint", options.loginHint);
            }
            if (options === null || options === void 0 ? void 0 : options.idpHint) {
              params.append("kc_idp_hint", options.idpHint);
            }
            if ((options === null || options === void 0 ? void 0 : options.action) && options.action !== "register") {
              params.append("kc_action", options.action);
            }
            if (options === null || options === void 0 ? void 0 : options.locale) {
              params.append("ui_locales", options.locale);
            }
            if (options === null || options === void 0 ? void 0 : options.acr) {
              params.append("claims", buildClaimsParameter(options.acr));
            }
            if (options === null || options === void 0 ? void 0 : options.acrValues) {
              params.append("acr_values", options.acrValues);
            }
            if (this.pkceMethod) {
              try {
                const codeVerifier = generateCodeVerifier(96);
                const pkceChallenge = await generatePkceChallenge(this.pkceMethod, codeVerifier);
                callbackState.pkceCodeVerifier = codeVerifier;
                params.append("code_challenge", pkceChallenge);
                params.append("code_challenge_method", this.pkceMethod);
              } catch (error) {
                throw new Error("Failed to generate PKCE challenge.", { cause: error });
              }
            }
            __classPrivateFieldGet2(this, _TideCloak_callbackStorage, "f").add(callbackState);
            return `${url}?${params.toString()}`;
          };
          this.logout = async (options) => {
            var _a2;
            await ((_a2 = __classPrivateFieldGet2(this, _TideCloak_dpopProvider, "f")) === null || _a2 === void 0 ? void 0 : _a2.flush());
            return __classPrivateFieldGet2(this, _TideCloak_adapter, "f").logout(options);
          };
          this.createLogoutUrl = (options) => {
            var _a2;
            const logoutMethod = (_a2 = options === null || options === void 0 ? void 0 : options.logoutMethod) !== null && _a2 !== void 0 ? _a2 : this.logoutMethod;
            const url = this.endpoints.logout();
            if (logoutMethod === "POST") {
              return url;
            }
            const params = new URLSearchParams([
              [
                "client_id",
                /** @type {string} */
                this.clientId
              ],
              ["post_logout_redirect_uri", __classPrivateFieldGet2(this, _TideCloak_adapter, "f").redirectUri(options)]
            ]);
            if (this.idToken) {
              params.append("id_token_hint", this.idToken);
            }
            return `${url}?${params.toString()}`;
          };
          this.register = (options) => {
            return __classPrivateFieldGet2(this, _TideCloak_adapter, "f").register(options);
          };
          this.createRegisterUrl = (options) => {
            return this.createLoginUrl({ ...options, action: "register" });
          };
          this.createAccountUrl = (options) => {
            const url = __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_getRealmUrl).call(this);
            if (!url) {
              throw new Error("Unable to create account URL, make sure the adapter is not configured using a generic OIDC provider.");
            }
            const params = new URLSearchParams([
              [
                "referrer",
                /** @type {string} */
                this.clientId
              ],
              ["referrer_uri", __classPrivateFieldGet2(this, _TideCloak_adapter, "f").redirectUri(options)]
            ]);
            return `${url}/account?${params.toString()}`;
          };
          this.accountManagement = () => {
            return __classPrivateFieldGet2(this, _TideCloak_adapter, "f").accountManagement();
          };
          this.hasRealmRole = (role) => {
            const access = this.realmAccess;
            return !!access && access.roles.indexOf(role) >= 0;
          };
          this.hasResourceRole = (role, resource) => {
            if (!this.resourceAccess) {
              return false;
            }
            const access = this.resourceAccess[resource || /** @type {string} */
            this.clientId];
            return !!access && access.roles.indexOf(role) >= 0;
          };
          this.loadUserProfile = async () => {
            const realmUrl = __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_getRealmUrl).call(this);
            if (!realmUrl) {
              throw new Error("Unable to load user profile, make sure the adapter is not configured using a generic OIDC provider.");
            }
            const url = `${realmUrl}/account`;
            const profile = await fetchJSON(url, {
              headers: [buildAuthorizationHeader(this.token)]
            });
            return this.profile = profile;
          };
          this.loadUserInfo = async () => {
            const url = this.endpoints.userinfo();
            const userInfo = await fetchJSON(url, {
              headers: [buildAuthorizationHeader(this.token)]
            });
            return this.userInfo = userInfo;
          };
          this.isTokenExpired = (minValidity) => {
            if (!this.tokenParsed || !this.refreshToken && this.flow !== "implicit") {
              throw new Error("Not authenticated");
            }
            if (this.timeSkew == null) {
              __classPrivateFieldGet2(this, _TideCloak_logInfo, "f").call(this, "[TIDECLOAK] Unable to determine if token is expired as timeskew is not set");
              return true;
            }
            if (typeof this.tokenParsed.exp !== "number") {
              return false;
            }
            let expiresIn = this.tokenParsed.exp - Math.ceil((/* @__PURE__ */ new Date()).getTime() / 1e3) + this.timeSkew;
            if (minValidity) {
              if (isNaN(minValidity)) {
                throw new Error("Invalid minValidity");
              }
              expiresIn -= minValidity;
            }
            return expiresIn < 0;
          };
          this.updateToken = async (minValidity) => {
            var _a2, _b;
            if (!this.refreshToken) {
              throw new Error("Unable to update token, no refresh token available.");
            }
            minValidity = minValidity || 5;
            if (__classPrivateFieldGet2(this, _TideCloak_loginIframe, "f").enable) {
              await __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_checkLoginIframe).call(this);
            }
            let refreshToken = false;
            if (minValidity === -1) {
              refreshToken = true;
              __classPrivateFieldGet2(this, _TideCloak_logInfo, "f").call(this, "[TIDECLOAK] Refreshing token: forced refresh");
            } else if (!this.tokenParsed || this.isTokenExpired(minValidity)) {
              refreshToken = true;
              __classPrivateFieldGet2(this, _TideCloak_logInfo, "f").call(this, "[TIDECLOAK] Refreshing token: token expired");
            }
            if (!refreshToken) {
              return false;
            }
            const { promise, resolve, reject } = Promise.withResolvers();
            __classPrivateFieldGet2(this, _TideCloak_refreshQueue, "f").push({ resolve, reject });
            if (__classPrivateFieldGet2(this, _TideCloak_refreshQueue, "f").length === 1) {
              const url = this.endpoints.token();
              let timeLocal = (/* @__PURE__ */ new Date()).getTime();
              try {
                const response = await __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_fetchRefreshToken).call(
                  this,
                  url,
                  this.refreshToken,
                  /** @type {string} */
                  this.clientId
                );
                __classPrivateFieldGet2(this, _TideCloak_logInfo, "f").call(this, "[TIDECLOAK] Token refreshed");
                timeLocal = (timeLocal + (/* @__PURE__ */ new Date()).getTime()) / 2;
                __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_setToken).call(this, response.access_token, response.refresh_token, response.id_token, timeLocal, response.doken);
                (_a2 = this.onAuthRefreshSuccess) === null || _a2 === void 0 ? void 0 : _a2.call(this);
                for (let p = __classPrivateFieldGet2(this, _TideCloak_refreshQueue, "f").pop(); p != null; p = __classPrivateFieldGet2(this, _TideCloak_refreshQueue, "f").pop()) {
                  p.resolve(true);
                }
              } catch (error) {
                __classPrivateFieldGet2(this, _TideCloak_logWarn, "f").call(this, "[TIDECLOAK] Failed to refresh token");
                if (error instanceof NetworkError && error.response.status === 400) {
                  this.clearToken();
                }
                (_b = this.onAuthRefreshError) === null || _b === void 0 ? void 0 : _b.call(this);
                for (let p = __classPrivateFieldGet2(this, _TideCloak_refreshQueue, "f").pop(); p != null; p = __classPrivateFieldGet2(this, _TideCloak_refreshQueue, "f").pop()) {
                  p.reject(error);
                }
              }
            }
            return await promise;
          };
          this.clearToken = () => {
            var _a2;
            if (this.token) {
              __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_setToken).call(this);
              (_a2 = this.onAuthLogout) === null || _a2 === void 0 ? void 0 : _a2.call(this);
              if (this.loginRequired) {
                this.login();
              }
            }
          };
          this.secureFetch = async (url, init = {}) => {
            var _a2, _b;
            const dpopProvider = __classPrivateFieldGet2(this, _TideCloak_dpopProvider, "f");
            if (dpopProvider && this.authenticated && this.token) {
              const existingAuth = new Headers(init.headers).get("Authorization");
              const isOurBearerToken = existingAuth === `Bearer ${this.token}`;
              if (!isOurBearerToken) {
                return fetch(url, init);
              }
              const urlString = url instanceof URL ? url.href : url.toString();
              const origin = new URL(urlString).origin;
              const method = (_a2 = init.method) !== null && _a2 !== void 0 ? _a2 : "GET";
              const resourceNonce = dpopProvider.getResourceServerNonce(origin);
              const proof = await dpopProvider.generateDPoPProof(urlString, method, this.token, resourceNonce);
              const headers = new Headers(init.headers);
              headers.set("Authorization", `DPoP ${this.token}`);
              headers.set("DPoP", proof);
              const resp = await fetch(url, { ...init, headers });
              const newNonce = resp.headers.get("DPoP-Nonce");
              if (newNonce) {
                dpopProvider.updateResourceServerNonce(origin, newNonce);
              }
              if (resp.status === 401 && newNonce) {
                const wwwAuth = (_b = resp.headers.get("WWW-Authenticate")) !== null && _b !== void 0 ? _b : "";
                if (wwwAuth.includes("DPoP") && wwwAuth.includes('error="use_dpop_nonce"')) {
                  const retryProof = await dpopProvider.generateDPoPProof(urlString, method, this.token, newNonce);
                  const retryHeaders = new Headers(init.headers);
                  retryHeaders.set("Authorization", `DPoP ${this.token}`);
                  retryHeaders.set("DPoP", retryProof);
                  const retryResp = await fetch(url, { ...init, headers: retryHeaders });
                  const retryNonce = retryResp.headers.get("DPoP-Nonce");
                  if (retryNonce) {
                    dpopProvider.updateResourceServerNonce(origin, retryNonce);
                  }
                  return retryResp;
                }
              }
              return resp;
            } else {
              return fetch(url, init);
            }
          };
          if (typeof config !== "string" && !isObject(config)) {
            throw new Error("The 'TideCloak' constructor must be provided with a configuration object, or a URL to a JSON configuration file.");
          }
          if (isObject(config)) {
            const requiredProperties = "oidcProvider" in config ? ["clientId"] : ["url", "realm", "clientId"];
            for (const property of requiredProperties) {
              if (!(property in config)) {
                throw new Error(`The configuration object is missing the required '${property}' property.`);
              }
            }
          }
          if (!globalThis.isSecureContext) {
            __classPrivateFieldGet2(this, _TideCloak_logWarn, "f").call(this, "[TIDECLOAK] TideCloak JS must be used in a 'secure context' to function properly as it relies on browser APIs that are otherwise not available.\nContinuing to run your application insecurely will lead to unexpected behavior and breakage.\n\nFor more information see: https://developer.mozilla.org/en-US/docs/Web/Security/Secure_Contexts");
          }
          __classPrivateFieldSet2(this, _TideCloak_config, config, "f");
        }
        /**
         * Ensure the access token is valid, refreshing if needed.
         * @returns {Promise<void>}
         */
        async ensureTokenReady() {
          if (!this.tokenParsed)
            return;
          if (this.isTokenExpired()) {
            await this.updateToken(-1);
          }
        }
        /**
         * Initialize Tide RequestEnclave.
         */
        initRequestEnclave() {
          if (!this.doken)
            throw new Error("[TIDECLOAK] No doken found");
          if (!this.dokenParsed)
            throw new Error("[TIDECLOAK] Token not parsed");
          if (!this.requestEnclave) {
            this.requestEnclave = new RequestEnclave({
              homeOrkOrigin: this.dokenParsed["t.uho"],
              signed_client_origin: __classPrivateFieldGet2(this, _TideCloak_config, "f")["clientOriginAuth"],
              vendorId: __classPrivateFieldGet2(this, _TideCloak_config, "f").vendorId,
              voucherURL: __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_getVoucherUrl).call(this),
              isRunningLocal: new URL(__classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_getVoucherUrl).call(this)).hostname === "localhost"
            }).init({
              doken: this.doken,
              dokenRefreshCallback: async () => {
                await this.ensureTokenReady();
                if (!this.doken)
                  throw new Error("[TIDECLOAK] No doken found");
                return this.doken;
              },
              requireReloginCallback: async () => {
                await this.login({
                  idpHint: "tide",
                  prompt: "login",
                  redirectUri: window.location.href
                });
              }
            });
          }
        }
        /**
         * Initialize Tide ApprovalEnclave.
         */
        initApprovalEnclave() {
          if (!this.doken)
            throw new Error("[TIDECLOAK] No doken found");
          if (!this.dokenParsed)
            throw new Error("[TIDECLOAK] Token not parsed");
          if (!this.approvalEnclave) {
            this.approvalEnclave = new ApprovalEnclaveNew({
              homeOrkOrigin: this.dokenParsed["t.uho"],
              signed_client_origin: __classPrivateFieldGet2(this, _TideCloak_config, "f")["clientOriginAuth"],
              vendorId: __classPrivateFieldGet2(this, _TideCloak_config, "f").vendorId,
              voucherURL: __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_getVoucherUrl).call(this)
            }).init({
              backgroundUrl: __classPrivateFieldGet2(this, _TideCloak_config, "f")["backgroundUrl"],
              logoUrl: __classPrivateFieldGet2(this, _TideCloak_config, "f")["logoUrl"],
              doken: this.doken,
              dokenRefreshCallback: async () => {
                await this.ensureTokenReady();
                if (!this.doken)
                  throw new Error("[TIDECLOAK] No doken found");
                return this.doken;
              },
              requireReloginCallback: async () => {
                await this.login({
                  idpHint: "tide",
                  prompt: "login",
                  redirectUri: window.location.href
                });
              }
            });
          }
        }
        /**
         * Role-based encryption via Tide RequestEnclave.
         * @param {{ data: string | Uint8Array, tags: string[] }[]} toEncrypt
         * @param {Uint8Array} decryption_policy If you'd like the data to be protected by a decryption policy
         * @returns {Promise<(string | Uint8Array)[]>}
         */
        async encrypt(toEncrypt, decryption_policy = null) {
          await this.ensureTokenReady();
          if (!Array.isArray(toEncrypt)) {
            throw new Error("Pass array as parameter");
          }
          if (!this.tokenParsed) {
            throw new Error("Not authenticated");
          }
          const dataToSend = toEncrypt.map((e) => {
            if (!isObject(e))
              throw new Error("All entries must be an object to encrypt");
            for (const property of ["data", "tags"]) {
              if (!e[property]) {
                throw new Error(`The configuration object is missing the required '${property}' property.`);
              }
            }
            if (!Array.isArray(e.tags))
              throw new Error("tags must be provided as a string array in object to encrypt");
            if (typeof e.data !== "string" && !(e.data instanceof Uint8Array)) {
              throw new Error("data must be provided as string or Uint8Array in object to encrypt");
            }
            for (const tag of e.tags) {
              if (typeof tag !== "string")
                throw new Error("tags must be provided as an array of strings");
              if (!decryption_policy) {
                const tagAccess = this.hasRealmRole(`_tide_${tag}.selfencrypt`);
                if (!tagAccess)
                  throw new Error(`User has not been given any access to '${tag}'`);
              }
            }
            return {
              data: typeof e.data === "string" ? StringToUint8Array2(e.data) : e.data,
              tags: e.tags,
              isRaw: typeof e.data === "string" ? false : true
            };
          });
          this.initRequestEnclave();
          const encrypted = await this.requestEnclave.encrypt(dataToSend, decryption_policy);
          return encrypted.map((cipher, i) => dataToSend[i].isRaw ? cipher : bytesToBase642(cipher));
        }
        /**
         * Begin the process of drafting a encryption request
         * @param {{ data: string | Uint8Array, tags: string[] }[]} toEncrypt
         * @returns
         */
        async draftEncryption(toEncrypt) {
          await this.ensureTokenReady();
          if (!Array.isArray(toEncrypt)) {
            throw new Error("Pass array as parameter");
          }
          if (!this.tokenParsed) {
            throw new Error("Not authenticated");
          }
          const dataToSend = toEncrypt.map((e) => {
            if (!isObject(e))
              throw new Error("All entries must be an object to encrypt");
            for (const property of ["data", "tags"]) {
              if (!e[property]) {
                throw new Error(`The configuration object is missing the required '${property}' property.`);
              }
            }
            if (!Array.isArray(e.tags))
              throw new Error("tags must be provided as a string array in object to encrypt");
            if (!(e.data instanceof Uint8Array)) {
              throw new Error("data must be provided as Uint8Array in object to encrypt");
            }
            for (const tag of e.tags) {
              if (typeof tag !== "string")
                throw new Error("tags must be provided as an array of strings");
            }
            return {
              data: e.data,
              tags: e.tags
            };
          });
          this.initRequestEnclave();
          return await this.requestEnclave.draftEncryption(dataToSend);
        }
        /**
         * Commit a encryption request with a specified policy
         * @param {Uint8Array} request
         * @param {Uint8Array} decryption_policy
         * @returns {Promise<Uint8Array[]>}
         */
        async commitEncryption(request, decryption_policy) {
          await this.ensureTokenReady();
          this.initRequestEnclave();
          return await this.requestEnclave.commitEncryption(request, decryption_policy);
        }
        /**
         * Begin the process of drafting a encryption request
         * @param {{ encrypted: string | Uint8Array, tags: string[] }[]} toDecrypt
         * @returns {Uint8Array}
         */
        async draftDecryption(toDecrypt) {
          await this.ensureTokenReady();
          if (!Array.isArray(toDecrypt)) {
            throw new Error("Pass array as parameter");
          }
          if (!this.tokenParsed) {
            throw new Error("Not authenticated");
          }
          const dataToSend = toDecrypt.map((e) => {
            if (!isObject(e))
              throw new Error("All entries must be an object to decrypt");
            for (const property of ["encrypted", "tags"]) {
              if (!e[property]) {
                throw new Error(`The configuration object is missing the required '${property}' property.`);
              }
            }
            if (!Array.isArray(e.tags))
              throw new Error("tags must be provided as a string array in object to decrypt");
            if (!(e.encrypted instanceof Uint8Array)) {
              throw new Error("encrypted must be provided as string or Uint8Array");
            }
            for (const tag of e.tags) {
              if (typeof tag !== "string")
                throw new Error("tags must be provided as an array of strings");
            }
            return {
              encrypted: e.encrypted,
              tags: e.tags
            };
          });
          this.initRequestEnclave();
          const decryptionRequest = await this.requestEnclave.draftDecryption(dataToSend);
          return decryptionRequest;
        }
        /**
         * Commit a decryption request with a specified policy
         * @param {Uint8Array} request
         * @param {Uint8Array} decryption_policy
         * @returns {Promise<Uint8Array[]>}
         */
        async commitDecryption(request, decryption_policy) {
          await this.ensureTokenReady();
          this.initRequestEnclave();
          return await this.requestEnclave.commitDecryption(request, decryption_policy);
        }
        /**
         * Initialize a Tide request that requires operator approvals.
         * @param {Uint8Array} encodedRequest
         * @returns {Promise<Uint8Array>}
         */
        async createTideRequest(encodedRequest) {
          await this.ensureTokenReady();
          this.initRequestEnclave();
          return await this.requestEnclave.initializeRequest(encodedRequest);
        }
        /**
         * Request Tide operator approval.
         * @param {{id: string, request: Uint8Array}[]} requests
         * @returns {Promise<{ id: string; request: Uint8Array; status: "approved" | "denied" | "pending" }[]>}
         */
        async requestTideOperatorApproval(requests) {
          await this.ensureTokenReady();
          this.initApprovalEnclave();
          return await this.approvalEnclave.approve(requests);
        }
        /**
         * Execute a Tide Sign Request
         * @param {Uint8Array} request
         * @param {boolean} [waitForAll=false]
         * @returns {Promise<Array>} Array of signatures
         */
        async executeSignRequest(request, waitForAll = false) {
          await this.ensureTokenReady();
          this.initRequestEnclave();
          return this.requestEnclave.execute(request, waitForAll);
        }
        /**
         * Role-based decryption via Tide RequestEnclave.
         * @param {{ encrypted: string | Uint8Array, tags: string[] }[]} toDecrypt
         * @param {Uint8Array} decryption_policy If the data is protected by a decryption policy
         * @returns {Promise<(string | Uint8Array)[]>}
         */
        async decrypt(toDecrypt, decryption_policy = null) {
          await this.ensureTokenReady();
          if (!Array.isArray(toDecrypt)) {
            throw new Error("Pass array as parameter");
          }
          if (!this.tokenParsed) {
            throw new Error("Not authenticated");
          }
          const dataToSend = toDecrypt.map((e) => {
            if (!isObject(e))
              throw new Error("All entries must be an object to decrypt");
            for (const property of ["encrypted", "tags"]) {
              if (!e[property]) {
                throw new Error(`The configuration object is missing the required '${property}' property.`);
              }
            }
            if (!Array.isArray(e.tags))
              throw new Error("tags must be provided as a string array in object to decrypt");
            if (typeof e.encrypted !== "string" && !(e.encrypted instanceof Uint8Array)) {
              throw new Error("encrypted must be provided as string or Uint8Array in object to decrypt");
            }
            for (const tag of e.tags) {
              if (typeof tag !== "string")
                throw new Error("tags must be provided as an array of strings");
              if (!decryption_policy) {
                const tagAccess = this.hasRealmRole(`_tide_${tag}.selfdecrypt`);
                if (!tagAccess)
                  throw new Error(`User has not been given any access to '${tag}'`);
              }
            }
            return {
              encrypted: typeof e.encrypted === "string" ? base64ToBytes2(e.encrypted) : e.encrypted,
              tags: e.tags,
              isRaw: typeof e.encrypted === "string" ? false : true
            };
          });
          this.initRequestEnclave();
          const decrypted = await this.requestEnclave.decrypt(dataToSend, decryption_policy);
          return decrypted.map((d, i) => dataToSend[i].isRaw ? d : StringFromUint8Array2(d));
        }
      };
      _TideCloak_refreshQueue = /* @__PURE__ */ new WeakMap(), _TideCloak_adapter = /* @__PURE__ */ new WeakMap(), _TideCloak_useNonce = /* @__PURE__ */ new WeakMap(), _TideCloak_callbackStorage = /* @__PURE__ */ new WeakMap(), _TideCloak_logInfo = /* @__PURE__ */ new WeakMap(), _TideCloak_logWarn = /* @__PURE__ */ new WeakMap(), _TideCloak_loginIframe = /* @__PURE__ */ new WeakMap(), _TideCloak_dpopProvider = /* @__PURE__ */ new WeakMap(), _TideCloak_config = /* @__PURE__ */ new WeakMap(), _TideCloak_instances = /* @__PURE__ */ new WeakSet(), _TideCloak_loadAdapter = function _TideCloak_loadAdapter2(type) {
        if (type === "default") {
          return __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_loadDefaultAdapter).call(this);
        }
        if (type === "cordova") {
          __classPrivateFieldGet2(this, _TideCloak_loginIframe, "f").enable = false;
          return __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_loadCordovaAdapter).call(this);
        }
        if (type === "cordova-native") {
          __classPrivateFieldGet2(this, _TideCloak_loginIframe, "f").enable = false;
          return __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_loadCordovaNativeAdapter).call(this);
        }
        throw new Error("invalid adapter type: " + type);
      }, _TideCloak_loadDefaultAdapter = function _TideCloak_loadDefaultAdapter2() {
        const redirectUri = (options) => {
          return (options === null || options === void 0 ? void 0 : options.redirectUri) || this.redirectUri || globalThis.location.href;
        };
        return {
          login: async (options) => {
            window.location.assign(await this.createLoginUrl(options));
            return await new Promise(() => {
            });
          },
          logout: async (options) => {
            var _a2;
            const logoutMethod = (_a2 = options === null || options === void 0 ? void 0 : options.logoutMethod) !== null && _a2 !== void 0 ? _a2 : this.logoutMethod;
            if (logoutMethod === "GET") {
              window.location.replace(this.createLogoutUrl(options));
              return;
            }
            const form = document.createElement("form");
            form.setAttribute("method", "POST");
            form.setAttribute("action", this.createLogoutUrl(options));
            form.style.display = "none";
            const data = {
              id_token_hint: this.idToken,
              client_id: this.clientId,
              post_logout_redirect_uri: redirectUri(options)
            };
            for (const [name, value] of Object.entries(data)) {
              const input = document.createElement("input");
              input.setAttribute("type", "hidden");
              input.setAttribute("name", name);
              input.setAttribute(
                "value",
                /** @type {string} */
                value
              );
              form.appendChild(input);
            }
            document.body.appendChild(form);
            form.submit();
          },
          register: async (options) => {
            window.location.assign(await this.createRegisterUrl(options));
            return await new Promise(() => {
            });
          },
          accountManagement: async () => {
            const accountUrl = this.createAccountUrl();
            if (typeof accountUrl !== "undefined") {
              window.location.href = accountUrl;
            } else {
              throw new Error("Not supported by the OIDC server");
            }
            return await new Promise(() => {
            });
          },
          redirectUri
        };
      }, _TideCloak_loadCordovaAdapter = function _TideCloak_loadCordovaAdapter2() {
        const cordovaOpenWindowWrapper = (loginUrl, target, options) => {
          if (window.cordova && window.cordova.InAppBrowser) {
            return window.cordova.InAppBrowser.open(loginUrl, target, options);
          } else {
            return window.open(loginUrl, target, options);
          }
        };
        const shallowCloneCordovaOptions = (userOptions) => {
          if (userOptions && userOptions.cordovaOptions) {
            return Object.keys(userOptions.cordovaOptions).reduce((options, optionName) => {
              options[optionName] = userOptions.cordovaOptions[optionName];
              return options;
            }, {});
          } else {
            return {};
          }
        };
        const formatCordovaOptions = (cordovaOptions) => {
          return Object.keys(cordovaOptions).reduce((options, optionName) => {
            options.push(optionName + "=" + cordovaOptions[optionName]);
            return options;
          }, []).join(",");
        };
        const createCordovaOptions = (userOptions) => {
          const cordovaOptions = shallowCloneCordovaOptions(userOptions);
          cordovaOptions.location = "no";
          if (userOptions && userOptions.prompt === "none") {
            cordovaOptions.hidden = "yes";
          }
          return formatCordovaOptions(cordovaOptions);
        };
        const getCordovaRedirectUri = () => {
          return this.redirectUri || "http://localhost";
        };
        return {
          login: async (options) => {
            const cordovaOptions = createCordovaOptions(options);
            const loginUrl = await this.createLoginUrl(options);
            const ref = cordovaOpenWindowWrapper(loginUrl, "_blank", cordovaOptions);
            let completed = false;
            let closed = false;
            function closeBrowser() {
              closed = true;
              ref.close();
            }
            ;
            return await new Promise((resolve, reject) => {
              ref.addEventListener("loadstart", async (event) => {
                if (event.url.indexOf(getCordovaRedirectUri()) === 0) {
                  const callback = __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_parseCallback).call(this, event.url);
                  try {
                    await __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_processCallback).call(this, callback);
                    resolve();
                  } catch (error) {
                    reject(error);
                  }
                  closeBrowser();
                  completed = true;
                }
              });
              ref.addEventListener("loaderror", async (event) => {
                if (!completed) {
                  if (event.url.indexOf(getCordovaRedirectUri()) === 0) {
                    const callback = __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_parseCallback).call(this, event.url);
                    try {
                      await __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_processCallback).call(this, callback);
                      resolve();
                    } catch (error) {
                      reject(error);
                    }
                    closeBrowser();
                    completed = true;
                  } else {
                    reject(new Error("Unable to process login."));
                    closeBrowser();
                  }
                }
              });
              ref.addEventListener("exit", function(event) {
                if (!closed) {
                  reject(new Error("User closed the login window."));
                }
              });
            });
          },
          logout: async (options) => {
            const logoutUrl = this.createLogoutUrl(options);
            const ref = cordovaOpenWindowWrapper(logoutUrl, "_blank", "location=no,hidden=yes,clearcache=yes");
            let error = false;
            ref.addEventListener("loadstart", (event) => {
              if (event.url.indexOf(getCordovaRedirectUri()) === 0) {
                ref.close();
              }
            });
            ref.addEventListener("loaderror", (event) => {
              if (event.url.indexOf(getCordovaRedirectUri()) === 0) {
                ref.close();
              } else {
                error = true;
                ref.close();
              }
            });
            await new Promise((resolve, reject) => {
              ref.addEventListener("exit", () => {
                if (error) {
                  reject(new Error("User closed the login window."));
                } else {
                  this.clearToken();
                  resolve();
                }
              });
            });
          },
          register: async (options) => {
            const registerUrl = await this.createRegisterUrl();
            const cordovaOptions = createCordovaOptions(options);
            const ref = cordovaOpenWindowWrapper(registerUrl, "_blank", cordovaOptions);
            const promise = new Promise((resolve, reject) => {
              ref.addEventListener("loadstart", async (event) => {
                if (event.url.indexOf(getCordovaRedirectUri()) === 0) {
                  ref.close();
                  const oauth = __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_parseCallback).call(this, event.url);
                  try {
                    await __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_processCallback).call(this, oauth);
                    resolve();
                  } catch (error) {
                    reject(error);
                  }
                }
              });
            });
            await promise;
          },
          accountManagement: async () => {
            const accountUrl = this.createAccountUrl();
            if (typeof accountUrl !== "undefined") {
              const ref = cordovaOpenWindowWrapper(accountUrl, "_blank", "location=no");
              ref.addEventListener("loadstart", function(event) {
                if (event.url.indexOf(getCordovaRedirectUri()) === 0) {
                  ref.close();
                }
              });
            } else {
              throw new Error("Not supported by the OIDC server");
            }
          },
          redirectUri: () => {
            return getCordovaRedirectUri();
          }
        };
      }, _TideCloak_loadCordovaNativeAdapter = function _TideCloak_loadCordovaNativeAdapter2() {
        return {
          login: async (options) => {
            const loginUrl = await this.createLoginUrl(options);
            await new Promise((resolve, reject) => {
              universalLinks.subscribe("keycloak", async (event) => {
                universalLinks.unsubscribe("keycloak");
                window.cordova.plugins.browsertab.close();
                const oauth = __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_parseCallback).call(this, event.url);
                try {
                  await __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_processCallback).call(this, oauth);
                  resolve();
                } catch (error) {
                  reject(error);
                }
              });
              window.cordova.plugins.browsertab.openUrl(loginUrl);
            });
          },
          logout: async (options) => {
            const logoutUrl = this.createLogoutUrl(options);
            await new Promise((resolve) => {
              universalLinks.subscribe("keycloak", () => {
                universalLinks.unsubscribe("keycloak");
                window.cordova.plugins.browsertab.close();
                this.clearToken();
                resolve();
              });
              window.cordova.plugins.browsertab.openUrl(logoutUrl);
            });
          },
          register: async (options) => {
            const registerUrl = await this.createRegisterUrl(options);
            await new Promise((resolve, reject) => {
              universalLinks.subscribe("keycloak", async (event) => {
                universalLinks.unsubscribe("keycloak");
                window.cordova.plugins.browsertab.close();
                const oauth = __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_parseCallback).call(this, event.url);
                try {
                  await __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_processCallback).call(this, oauth);
                  resolve();
                } catch (error) {
                  reject(error);
                }
              });
              window.cordova.plugins.browsertab.openUrl(registerUrl);
            });
          },
          accountManagement: async () => {
            const accountUrl = this.createAccountUrl();
            if (typeof accountUrl !== "undefined") {
              window.cordova.plugins.browsertab.openUrl(accountUrl);
            } else {
              throw new Error("Not supported by the OIDC server");
            }
          },
          redirectUri: (options) => {
            if (options && options.redirectUri) {
              return options.redirectUri;
            } else if (this.redirectUri) {
              return this.redirectUri;
            } else {
              return "http://localhost";
            }
          }
        };
      }, _TideCloak_loadConfig = /**
       * @returns {Promise<void>}
       */
      async function _TideCloak_loadConfig2() {
        if (typeof __classPrivateFieldGet2(this, _TideCloak_config, "f") === "string") {
          const jsonConfig = await fetchJsonConfig(__classPrivateFieldGet2(this, _TideCloak_config, "f"));
          this.authServerUrl = jsonConfig["auth-server-url"];
          this.realm = jsonConfig.realm;
          this.clientId = jsonConfig.resource;
          await __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_setupEndpoints).call(this);
        } else {
          this.clientId = __classPrivateFieldGet2(this, _TideCloak_config, "f").clientId;
          if ("oidcProvider" in __classPrivateFieldGet2(this, _TideCloak_config, "f")) {
            await __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_loadOidcConfig).call(this, __classPrivateFieldGet2(this, _TideCloak_config, "f").oidcProvider);
          } else {
            this.authServerUrl = __classPrivateFieldGet2(this, _TideCloak_config, "f").url;
            this.realm = __classPrivateFieldGet2(this, _TideCloak_config, "f").realm;
            await __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_setupEndpoints).call(this);
          }
        }
      }, _TideCloak_setupEndpoints = /**
       * @returns {Promise<void>}
       */
      async function _TideCloak_setupEndpoints2() {
        if (this.useDPoP) {
          const issuerUrl = __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_getIssuerUrl).call(this);
          if (!issuerUrl) {
            __classPrivateFieldGet2(this, _TideCloak_logWarn, "f").call(this, "[TIDECLOAK] Cannot fetch OIDC metadata: issuer URL is not available");
          } else {
            const url = `${stripTrailingSlash(issuerUrl)}/.well-known/openid-configuration`;
            try {
              const openIdConfig = await fetchOpenIdConfig(url);
              this.dpopSigningAlgValuesSupported = openIdConfig.dpop_signing_alg_values_supported ? openIdConfig.dpop_signing_alg_values_supported : void 0;
            } catch (error) {
              __classPrivateFieldGet2(this, _TideCloak_logWarn, "f").call(this, "[TIDECLOAK] Failed to fetch OIDC metadata for DPoP configuration: " + (error instanceof Error ? error.message : error));
            }
          }
        }
        this.endpoints = {
          authorize: () => {
            return __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_getRealmUrl).call(this) + "/protocol/openid-connect/auth";
          },
          token: () => {
            return __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_getRealmUrl).call(this) + "/protocol/openid-connect/token";
          },
          logout: () => {
            return __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_getRealmUrl).call(this) + "/protocol/openid-connect/logout";
          },
          checkSessionIframe: () => {
            return __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_getRealmUrl).call(this) + "/protocol/openid-connect/login-status-iframe.html";
          },
          thirdPartyCookiesIframe: () => {
            return __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_getRealmUrl).call(this) + "/protocol/openid-connect/3p-cookies/step1.html";
          },
          register: () => {
            return __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_getRealmUrl).call(this) + "/protocol/openid-connect/registrations";
          },
          userinfo: () => {
            return __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_getRealmUrl).call(this) + "/protocol/openid-connect/userinfo";
          }
        };
      }, _TideCloak_loadOidcConfig = /**
       * @param {string | OpenIdProviderMetadata} oidcProvider
       * @returns {Promise<void>}
       */
      async function _TideCloak_loadOidcConfig2(oidcProvider) {
        if (typeof oidcProvider === "string") {
          const url = `${stripTrailingSlash(oidcProvider)}/.well-known/openid-configuration`;
          const openIdConfig = await fetchOpenIdConfig(url);
          __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_setupOidcEndpoints).call(this, openIdConfig);
        } else {
          __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_setupOidcEndpoints).call(this, oidcProvider);
        }
      }, _TideCloak_setupOidcEndpoints = function _TideCloak_setupOidcEndpoints2(config) {
        this.dpopSigningAlgValuesSupported = config.dpop_signing_alg_values_supported;
        this.issuer = config.issuer;
        this.endpoints = {
          authorize() {
            return config.authorization_endpoint;
          },
          token() {
            return config.token_endpoint;
          },
          logout() {
            if (!config.end_session_endpoint) {
              throw new Error("Not supported by the OIDC server");
            }
            return config.end_session_endpoint;
          },
          checkSessionIframe() {
            if (!config.check_session_iframe) {
              throw new Error("Not supported by the OIDC server");
            }
            return config.check_session_iframe;
          },
          register() {
            throw new Error('Redirection to "Register user" page not supported in standard OIDC mode');
          },
          userinfo() {
            if (!config.userinfo_endpoint) {
              throw new Error("Not supported by the OIDC server");
            }
            return config.userinfo_endpoint;
          }
        };
      }, _TideCloak_getIssuerUrl = function _TideCloak_getIssuerUrl2() {
        if (this.issuer)
          return this.issuer;
        const realmUrl = __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_getRealmUrl).call(this);
        return realmUrl || void 0;
      }, _TideCloak_check3pCookiesSupported = /**
       * @returns {Promise<void>}
       */
      async function _TideCloak_check3pCookiesSupported2() {
        if (!__classPrivateFieldGet2(this, _TideCloak_loginIframe, "f").enable && !this.silentCheckSsoRedirectUri || typeof this.endpoints.thirdPartyCookiesIframe !== "function") {
          return;
        }
        const iframe = document.createElement("iframe");
        iframe.setAttribute("src", this.endpoints.thirdPartyCookiesIframe());
        iframe.setAttribute("sandbox", "allow-storage-access-by-user-activation allow-scripts allow-same-origin");
        iframe.setAttribute("title", "keycloak-3p-check-iframe");
        iframe.style.display = "none";
        document.body.appendChild(iframe);
        const promise = new Promise((resolve) => {
          const messageCallback = (event) => {
            if (iframe.contentWindow !== event.source) {
              return;
            }
            if (event.data !== "supported" && event.data !== "unsupported") {
              return;
            } else if (event.data === "unsupported") {
              __classPrivateFieldGet2(this, _TideCloak_logWarn, "f").call(this, "[TIDECLOAK] Your browser is blocking access to 3rd-party cookies, this means:\n\n - It is not possible to retrieve tokens without redirecting to the TideCloak server (a.k.a. no support for silent authentication).\n - It is not possible to automatically detect changes to the session status (such as the user logging out in another tab).\n\nFor more information see: https://www.keycloak.org/securing-apps/javascript-adapter#_modern_browsers");
              __classPrivateFieldGet2(this, _TideCloak_loginIframe, "f").enable = false;
              if (this.silentCheckSsoFallback) {
                this.silentCheckSsoRedirectUri = void 0;
              }
            }
            document.body.removeChild(iframe);
            window.removeEventListener("message", messageCallback);
            resolve();
          };
          window.addEventListener("message", messageCallback, false);
        });
        return await applyTimeoutToPromise(promise, this.messageReceiveTimeout, "Timeout when waiting for 3rd party check iframe message.");
      }, _TideCloak_processInit = /**
       * @param {TideCloakInitOptions} initOptions
       * @returns {Promise<void>}
       */
      async function _TideCloak_processInit2(initOptions) {
        var _a2, _b, _c;
        const callback = __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_parseCallback).call(this, window.location.href);
        if (callback === null || callback === void 0 ? void 0 : callback.newUrl) {
          window.history.replaceState(window.history.state, "", callback.newUrl);
        }
        if (callback && callback.valid) {
          await __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_setupCheckLoginIframe).call(this);
          await __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_processCallback).call(this, callback);
          return;
        }
        const doLogin = async (prompt) => {
          const options = {};
          if (!prompt) {
            options.prompt = "none";
          }
          if (initOptions.locale) {
            options.locale = initOptions.locale;
          }
          await this.login(options);
        };
        const onLoad = async () => {
          switch (initOptions.onLoad) {
            case "check-sso":
              if (__classPrivateFieldGet2(this, _TideCloak_loginIframe, "f").enable) {
                await __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_setupCheckLoginIframe).call(this);
                const unchanged = await __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_checkLoginIframe).call(this);
                if (!unchanged) {
                  this.silentCheckSsoRedirectUri ? await __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_checkSsoSilently).call(this) : await doLogin(false);
                }
              } else {
                this.silentCheckSsoRedirectUri ? await __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_checkSsoSilently).call(this) : await doLogin(false);
              }
              break;
            case "login-required":
              await doLogin(true);
              break;
            default:
              throw new Error("Invalid value for onLoad");
          }
        };
        if (initOptions.token && initOptions.refreshToken) {
          __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_setToken).call(this, initOptions.token, initOptions.refreshToken, initOptions.idToken);
          if (__classPrivateFieldGet2(this, _TideCloak_loginIframe, "f").enable) {
            await __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_setupCheckLoginIframe).call(this);
            const unchanged = await __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_checkLoginIframe).call(this);
            if (unchanged) {
              (_a2 = this.onAuthSuccess) === null || _a2 === void 0 ? void 0 : _a2.call(this);
              __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_scheduleCheckIframe).call(this);
            }
          } else {
            try {
              await this.updateToken(-1);
              (_b = this.onAuthSuccess) === null || _b === void 0 ? void 0 : _b.call(this);
            } catch (error) {
              (_c = this.onAuthError) === null || _c === void 0 ? void 0 : _c.call(this);
              if (initOptions.onLoad) {
                await onLoad();
              } else {
                throw error;
              }
            }
          }
        } else if (initOptions.onLoad) {
          await onLoad();
        }
      }, _TideCloak_setupCheckLoginIframe = /**
       * @returns {Promise<void>}
       */
      async function _TideCloak_setupCheckLoginIframe2() {
        if (!__classPrivateFieldGet2(this, _TideCloak_loginIframe, "f").enable || __classPrivateFieldGet2(this, _TideCloak_loginIframe, "f").iframe) {
          return;
        }
        const iframe = document.createElement("iframe");
        __classPrivateFieldGet2(this, _TideCloak_loginIframe, "f").iframe = iframe;
        iframe.setAttribute("src", this.endpoints.checkSessionIframe());
        iframe.setAttribute("sandbox", "allow-storage-access-by-user-activation allow-scripts allow-same-origin");
        iframe.setAttribute("title", "keycloak-session-iframe");
        iframe.style.display = "none";
        document.body.appendChild(iframe);
        const messageCallback = (event) => {
          var _a2;
          if (event.origin !== __classPrivateFieldGet2(this, _TideCloak_loginIframe, "f").iframeOrigin || ((_a2 = __classPrivateFieldGet2(this, _TideCloak_loginIframe, "f").iframe) === null || _a2 === void 0 ? void 0 : _a2.contentWindow) !== event.source) {
            return;
          }
          if (!(event.data === "unchanged" || event.data === "changed" || event.data === "error")) {
            return;
          }
          if (event.data !== "unchanged") {
            this.clearToken();
          }
          const callbacks = __classPrivateFieldGet2(this, _TideCloak_loginIframe, "f").callbackList;
          __classPrivateFieldGet2(this, _TideCloak_loginIframe, "f").callbackList = [];
          for (const callback of callbacks.reverse()) {
            if (event.data === "error") {
              callback(new Error("Error while checking login iframe"));
            } else {
              callback(null, event.data === "unchanged");
            }
          }
        };
        window.addEventListener("message", messageCallback, false);
        const promise = new Promise((resolve) => {
          iframe.addEventListener("load", () => {
            const authUrl = this.endpoints.authorize();
            if (authUrl.startsWith("/")) {
              __classPrivateFieldGet2(this, _TideCloak_loginIframe, "f").iframeOrigin = globalThis.location.origin;
            } else {
              __classPrivateFieldGet2(this, _TideCloak_loginIframe, "f").iframeOrigin = new URL(authUrl).origin;
            }
            resolve();
          });
        });
        await promise;
      }, _TideCloak_checkLoginIframe = /**
       * @returns {Promise<boolean | undefined>}
       */
      async function _TideCloak_checkLoginIframe2() {
        if (!__classPrivateFieldGet2(this, _TideCloak_loginIframe, "f").iframe || !__classPrivateFieldGet2(this, _TideCloak_loginIframe, "f").iframeOrigin) {
          return;
        }
        const message = `${this.clientId} ${this.sessionId ? this.sessionId : ""}`;
        const origin = __classPrivateFieldGet2(this, _TideCloak_loginIframe, "f").iframeOrigin;
        const promise = new Promise((resolve, reject) => {
          var _a2, _b;
          const callback = (error, result) => error ? reject(error) : resolve(
            /** @type {boolean} */
            result
          );
          __classPrivateFieldGet2(this, _TideCloak_loginIframe, "f").callbackList.push(callback);
          if (__classPrivateFieldGet2(this, _TideCloak_loginIframe, "f").callbackList.length === 1) {
            (_b = (_a2 = __classPrivateFieldGet2(this, _TideCloak_loginIframe, "f").iframe) === null || _a2 === void 0 ? void 0 : _a2.contentWindow) === null || _b === void 0 ? void 0 : _b.postMessage(message, origin);
          }
        });
        return await promise;
      }, _TideCloak_checkSsoSilently = /**
       * @returns {Promise<void>}
       */
      async function _TideCloak_checkSsoSilently2() {
        const iframe = document.createElement("iframe");
        const src = await this.createLoginUrl({ prompt: "none", redirectUri: this.silentCheckSsoRedirectUri });
        iframe.setAttribute("src", src);
        iframe.setAttribute("sandbox", "allow-storage-access-by-user-activation allow-scripts allow-same-origin");
        iframe.setAttribute("title", "keycloak-silent-check-sso");
        iframe.style.display = "none";
        document.body.appendChild(iframe);
        return await new Promise((resolve, reject) => {
          const messageCallback = async (event) => {
            if (event.origin !== window.location.origin || iframe.contentWindow !== event.source) {
              return;
            }
            const oauth = __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_parseCallback).call(this, event.data);
            try {
              await __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_processCallback).call(this, oauth);
              resolve();
            } catch (error) {
              reject(error);
            }
            document.body.removeChild(iframe);
            window.removeEventListener("message", messageCallback);
          };
          window.addEventListener("message", messageCallback);
        });
      }, _TideCloak_parseCallback = function _TideCloak_parseCallback2(url) {
        const oauth = __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_parseCallbackUrl).call(this, url);
        if (!oauth) {
          return;
        }
        const oauthState = __classPrivateFieldGet2(this, _TideCloak_callbackStorage, "f").get(oauth.state);
        if (oauthState) {
          oauth.valid = true;
          oauth.redirectUri = oauthState.redirectUri;
          oauth.storedNonce = oauthState.nonce;
          oauth.prompt = oauthState.prompt;
          oauth.pkceCodeVerifier = oauthState.pkceCodeVerifier;
          oauth.loginOptions = oauthState.loginOptions;
        }
        return oauth;
      }, _TideCloak_parseCallbackUrl = function _TideCloak_parseCallbackUrl2(urlString) {
        let supportedParams = [];
        switch (this.flow) {
          case "standard":
            supportedParams = ["code", "state", "session_state", "kc_action_status", "kc_action", "iss", "doken"];
            break;
          case "implicit":
            supportedParams = ["access_token", "token_type", "id_token", "state", "session_state", "expires_in", "kc_action_status", "kc_action", "iss", "doken"];
            break;
          case "hybrid":
            supportedParams = ["access_token", "token_type", "id_token", "code", "state", "session_state", "expires_in", "kc_action_status", "kc_action", "iss", "doken"];
            break;
        }
        supportedParams.push("error");
        supportedParams.push("error_description");
        supportedParams.push("error_uri");
        const url = new URL(urlString);
        let newUrl = "";
        let parsed;
        if (this.responseMode === "query" && url.searchParams.size > 0) {
          parsed = __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_parseCallbackParams).call(this, url.search, supportedParams);
          url.search = parsed.paramsString;
          newUrl = url.toString();
        } else if (this.responseMode === "fragment" && url.hash.length > 0) {
          parsed = __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_parseCallbackParams).call(this, url.hash.substring(1), supportedParams);
          url.hash = parsed.paramsString;
          newUrl = url.toString();
        }
        if (parsed === null || parsed === void 0 ? void 0 : parsed.oauthParams) {
          if (this.flow === "standard" || this.flow === "hybrid") {
            if ((parsed.oauthParams.code || parsed.oauthParams.error) && parsed.oauthParams.state) {
              parsed.oauthParams.newUrl = newUrl;
              return parsed.oauthParams;
            }
          } else if (this.flow === "implicit") {
            if ((parsed.oauthParams.access_token || parsed.oauthParams.error) && parsed.oauthParams.state) {
              parsed.oauthParams.newUrl = newUrl;
              return parsed.oauthParams;
            }
          }
        }
      }, _TideCloak_parseCallbackParams = function _TideCloak_parseCallbackParams2(paramsString, supportedParams) {
        const params = new URLSearchParams(paramsString);
        const oauthParams = {};
        for (const [key, value] of Array.from(params.entries())) {
          if (supportedParams.includes(key)) {
            oauthParams[key] = value;
            params.delete(key);
          }
        }
        return {
          paramsString: params.toString(),
          oauthParams
        };
      }, _TideCloak_processCallback = async function _TideCloak_processCallback2(oauth) {
        var _a2, _b, _c, _d2;
        const { code, error, prompt, doken } = oauth;
        let timeLocal = (/* @__PURE__ */ new Date()).getTime();
        const authSuccess = (accessToken, refreshToken, idToken, dokenValue) => {
          timeLocal = (timeLocal + (/* @__PURE__ */ new Date()).getTime()) / 2;
          __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_setToken).call(this, accessToken, refreshToken, idToken, timeLocal, dokenValue);
          if (__classPrivateFieldGet2(this, _TideCloak_useNonce, "f") && (this.idTokenParsed && this.idTokenParsed.nonce !== oauth.storedNonce)) {
            __classPrivateFieldGet2(this, _TideCloak_logInfo, "f").call(this, "[TIDECLOAK] Invalid nonce, clearing token");
            this.clearToken();
            throw new Error("Invalid nonce.");
          }
        };
        if (oauth.kc_action_status) {
          this.onActionUpdate && this.onActionUpdate(oauth.kc_action_status, oauth.kc_action);
        }
        if (error) {
          if (prompt !== "none") {
            if (oauth.error_description && oauth.error_description === "authentication_expired") {
              await this.login(oauth.loginOptions);
            } else {
              const errorData = { error, error_description: oauth.error_description };
              (_a2 = this.onAuthError) === null || _a2 === void 0 ? void 0 : _a2.call(this, errorData);
              throw errorData;
            }
          }
          return;
        } else if (this.flow !== "standard" && (oauth.access_token || oauth.id_token)) {
          authSuccess(oauth.access_token, void 0, oauth.id_token, doken);
          (_b = this.onAuthSuccess) === null || _b === void 0 ? void 0 : _b.call(this);
        }
        if (this.flow !== "implicit" && code) {
          try {
            const response = await __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_fetchAccessToken).call(
              this,
              this.endpoints.token(),
              code,
              /** @type {string} */
              this.clientId,
              oauth.redirectUri,
              oauth.pkceCodeVerifier
            );
            authSuccess(response.access_token, response.refresh_token, response.id_token, response.doken);
            if (this.flow === "standard") {
              (_c = this.onAuthSuccess) === null || _c === void 0 ? void 0 : _c.call(this);
            }
            __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_scheduleCheckIframe).call(this);
          } catch (error2) {
            (_d2 = this.onAuthError) === null || _d2 === void 0 ? void 0 : _d2.call(this);
            throw error2;
          }
        }
      }, _TideCloak_scheduleCheckIframe = async function _TideCloak_scheduleCheckIframe2() {
        if (__classPrivateFieldGet2(this, _TideCloak_loginIframe, "f").enable && this.token) {
          await waitForTimeout(__classPrivateFieldGet2(this, _TideCloak_loginIframe, "f").interval * 1e3);
          const unchanged = await __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_checkLoginIframe).call(this);
          if (unchanged) {
            await __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_scheduleCheckIframe2).call(this);
          }
        }
      }, _TideCloak_fetchAccessToken = /**
       * @typedef {Object} AccessTokenResponse The successful token response from the authorization server, based on the {@link https://datatracker.ietf.org/doc/html/rfc6749#section-5.1 OAuth 2.0 Authorization Framework specification}.
       * @property {string} access_token The access token issued by the authorization server.
       * @property {string} token_type The type of the token issued by the authorization server.
       * @property {number} [expires_in] The lifetime in seconds of the access token.
       * @property {string} [refresh_token] The refresh token issued by the authorization server.
       * @property {string} [id_token] The ID token issued by the authorization server, if requested.
       * @property {string} [scope] The scope of the access token.
       * @property {string} [doken] The Tide doken issued by the authorization server.
       */
      /**
       * Fetch the access token from the given URL.
       * @param {string} url
       * @param {string} code
       * @param {string} clientId
       * @param {string} redirectUri
       * @param {string} [pkceCodeVerifier]
       * @returns {Promise<AccessTokenResponse>}
       */
      async function _TideCloak_fetchAccessToken2(url, code, clientId, redirectUri, pkceCodeVerifier) {
        const body = new URLSearchParams([
          ["code", code],
          ["grant_type", "authorization_code"],
          ["client_id", clientId],
          ["redirect_uri", redirectUri]
        ]);
        if (pkceCodeVerifier) {
          body.append("code_verifier", pkceCodeVerifier);
        }
        const headers = {};
        if (__classPrivateFieldGet2(this, _TideCloak_dpopProvider, "f")) {
          const nonce = await __classPrivateFieldGet2(this, _TideCloak_dpopProvider, "f").getAuthServerNonce();
          headers["DPoP"] = await __classPrivateFieldGet2(this, _TideCloak_dpopProvider, "f").generateDPoPProof(url, "POST", void 0, nonce);
        }
        try {
          return await fetchJSON(url, {
            method: "POST",
            credentials: "include",
            headers,
            body
          });
        } catch (error) {
          if (__classPrivateFieldGet2(this, _TideCloak_dpopProvider, "f") && error instanceof NetworkError) {
            const newNonce = error.response.headers.get("DPoP-Nonce");
            if (newNonce) {
              await __classPrivateFieldGet2(this, _TideCloak_dpopProvider, "f").updateAuthServerNonce(newNonce);
              headers["DPoP"] = await __classPrivateFieldGet2(this, _TideCloak_dpopProvider, "f").generateDPoPProof(url, "POST", void 0, newNonce);
              return await fetchJSON(url, {
                method: "POST",
                credentials: "include",
                headers,
                body
              });
            }
          }
          throw error;
        }
      }, _TideCloak_fetchRefreshToken = /**
       * Fetch the refresh token from the given URL.
       * @param {string} url
       * @param {string} refreshToken
       * @param {string} clientId
       * @returns {Promise<AccessTokenResponse>}
       */
      async function _TideCloak_fetchRefreshToken2(url, refreshToken, clientId) {
        const body = new URLSearchParams([
          ["grant_type", "refresh_token"],
          ["refresh_token", refreshToken],
          ["client_id", clientId]
        ]);
        const headers = {};
        if (__classPrivateFieldGet2(this, _TideCloak_dpopProvider, "f")) {
          const nonce = await __classPrivateFieldGet2(this, _TideCloak_dpopProvider, "f").getAuthServerNonce();
          headers["DPoP"] = await __classPrivateFieldGet2(this, _TideCloak_dpopProvider, "f").generateDPoPProof(url, "POST", void 0, nonce);
        }
        try {
          return await fetchJSON(url, {
            method: "POST",
            credentials: "include",
            headers,
            body
          });
        } catch (error) {
          if (__classPrivateFieldGet2(this, _TideCloak_dpopProvider, "f") && error instanceof NetworkError) {
            const newNonce = error.response.headers.get("DPoP-Nonce");
            if (newNonce) {
              await __classPrivateFieldGet2(this, _TideCloak_dpopProvider, "f").updateAuthServerNonce(newNonce);
              headers["DPoP"] = await __classPrivateFieldGet2(this, _TideCloak_dpopProvider, "f").generateDPoPProof(url, "POST", void 0, newNonce);
              return await fetchJSON(url, {
                method: "POST",
                credentials: "include",
                headers,
                body
              });
            }
          }
          throw error;
        }
      }, _TideCloak_ensureRequestEnclaveOpen = function _TideCloak_ensureRequestEnclaveOpen2() {
        if (!this.requestEnclave)
          return;
        this.requestEnclave.checkEnclaveOpen();
      }, _TideCloak_getVoucherUrl = function _TideCloak_getVoucherUrl2() {
        if (!this.tokenParsed)
          throw new Error("User authentication required to access voucher service");
        const sid = this.tokenParsed["sid"];
        const realmUrl = __classPrivateFieldGet2(this, _TideCloak_instances, "m", _TideCloak_getRealmUrl).call(this);
        if (!realmUrl)
          throw new Error("Unable to build voucher URL, realm URL not configured");
        return `${realmUrl}/tidevouchers/fromUserSession?sessionId=${encodeURIComponent(sid)}`;
      }, _TideCloak_setToken = function _TideCloak_setToken2(token, refreshToken, idToken, timeLocal, doken) {
        if (this.tokenTimeoutHandle) {
          clearTimeout(this.tokenTimeoutHandle);
          this.tokenTimeoutHandle = void 0;
        }
        if (refreshToken) {
          this.refreshToken = refreshToken;
          this.refreshTokenParsed = decodeToken2(refreshToken);
        } else {
          delete this.refreshToken;
          delete this.refreshTokenParsed;
        }
        if (idToken) {
          this.idToken = idToken;
          this.idTokenParsed = decodeToken2(idToken);
        } else {
          delete this.idToken;
          delete this.idTokenParsed;
        }
        if (token) {
          this.token = token;
          this.tokenParsed = decodeToken2(token);
          this.sessionId = this.tokenParsed.sid;
          this.authenticated = true;
          this.subject = this.tokenParsed.sub;
          this.realmAccess = this.tokenParsed.realm_access;
          this.resourceAccess = this.tokenParsed.resource_access;
          if (timeLocal) {
            this.timeSkew = Math.floor(timeLocal / 1e3) - this.tokenParsed.iat;
          }
          if (typeof this.timeSkew === "number") {
            __classPrivateFieldGet2(this, _TideCloak_logInfo, "f").call(this, "[TIDECLOAK] Estimated time difference between browser and server is " + this.timeSkew + " seconds");
            if (this.onTokenExpired) {
              const expiresIn = (this.tokenParsed.exp - (/* @__PURE__ */ new Date()).getTime() / 1e3 + this.timeSkew) * 1e3;
              __classPrivateFieldGet2(this, _TideCloak_logInfo, "f").call(this, "[TIDECLOAK] Token expires in " + Math.round(expiresIn / 1e3) + " s");
              if (expiresIn <= 0) {
                this.onTokenExpired();
              } else {
                this.tokenTimeoutHandle = window.setTimeout(this.onTokenExpired, expiresIn);
              }
            }
          }
        } else {
          delete this.token;
          delete this.tokenParsed;
          delete this.subject;
          delete this.realmAccess;
          delete this.resourceAccess;
          this.authenticated = false;
        }
        if (doken) {
          this.doken = doken;
          this.dokenParsed = decodeToken2(doken);
          if (this.requestEnclave && typeof this.requestEnclave.updateDoken === "function") {
            this.requestEnclave.updateDoken(this.doken);
          }
        } else {
          delete this.doken;
          delete this.dokenParsed;
          if (this.requestEnclave && typeof this.requestEnclave.updateDoken === "function") {
            this.requestEnclave.updateDoken(void 0);
          }
        }
      }, _TideCloak_getRealmUrl = function _TideCloak_getRealmUrl2() {
        if (typeof this.authServerUrl === "undefined") {
          return;
        }
        return `${stripTrailingSlash(this.authServerUrl)}/realms/${encodeURIComponent(
          /** @type {string} */
          this.realm
        )}`;
      }, _TideCloak_createLogger = function _TideCloak_createLogger2(fn) {
        return (message) => {
          if (this.enableLogging) {
            fn.call(console, message);
          }
        };
      };
      tidecloak_default = TideCloak;
      STORAGE_KEY_PREFIX = "kc-callback-";
      LocalStorage = class {
        constructor() {
          _LocalStorage_instances.add(this);
          globalThis.localStorage.setItem("kc-test", "test");
          globalThis.localStorage.removeItem("kc-test");
        }
        /**
         * @param {string} [state]
         * @returns {CallbackState | null}
         */
        get(state) {
          if (!state) {
            return null;
          }
          __classPrivateFieldGet2(this, _LocalStorage_instances, "m", _LocalStorage_clearInvalidValues).call(this);
          const key = STORAGE_KEY_PREFIX + state;
          const value = globalThis.localStorage.getItem(key);
          if (value) {
            globalThis.localStorage.removeItem(key);
            return JSON.parse(value);
          }
          return null;
        }
        /**
         * @param {CallbackState} state
         */
        add(state) {
          __classPrivateFieldGet2(this, _LocalStorage_instances, "m", _LocalStorage_clearInvalidValues).call(this);
          const key = STORAGE_KEY_PREFIX + state.state;
          const value = JSON.stringify({
            ...state,
            // Set the expiry time to 1 hour from now.
            expires: Date.now() + 60 * 60 * 1e3
          });
          try {
            globalThis.localStorage.setItem(key, value);
          } catch (error) {
            __classPrivateFieldGet2(this, _LocalStorage_instances, "m", _LocalStorage_clearAllValues).call(this);
            globalThis.localStorage.setItem(key, value);
          }
        }
      };
      _LocalStorage_instances = /* @__PURE__ */ new WeakSet(), _LocalStorage_clearInvalidValues = function _LocalStorage_clearInvalidValues2() {
        const currentTime = Date.now();
        for (const [key, value] of __classPrivateFieldGet2(this, _LocalStorage_instances, "m", _LocalStorage_getStoredEntries).call(this)) {
          const expiry = __classPrivateFieldGet2(this, _LocalStorage_instances, "m", _LocalStorage_parseExpiry).call(this, value);
          if (expiry === null || expiry < currentTime) {
            globalThis.localStorage.removeItem(key);
          }
        }
      }, _LocalStorage_clearAllValues = function _LocalStorage_clearAllValues2() {
        for (const [key] of __classPrivateFieldGet2(this, _LocalStorage_instances, "m", _LocalStorage_getStoredEntries).call(this)) {
          globalThis.localStorage.removeItem(key);
        }
      }, _LocalStorage_getStoredEntries = function _LocalStorage_getStoredEntries2() {
        return Object.entries(globalThis.localStorage).filter(([key]) => key.startsWith(STORAGE_KEY_PREFIX));
      }, _LocalStorage_parseExpiry = function _LocalStorage_parseExpiry2(value) {
        let parsedValue;
        try {
          parsedValue = JSON.parse(value);
        } catch (error) {
          return null;
        }
        if (isObject(parsedValue) && "expires" in parsedValue && typeof parsedValue.expires === "number") {
          return parsedValue.expires;
        }
        return null;
      };
      CookieStorage = class {
        constructor() {
          _CookieStorage_instances.add(this);
        }
        /**
         * @param {string} [state]
         * @returns {CallbackState | null}
         */
        get(state) {
          if (!state) {
            return null;
          }
          const value = __classPrivateFieldGet2(this, _CookieStorage_instances, "m", _CookieStorage_getCookie).call(this, STORAGE_KEY_PREFIX + state);
          __classPrivateFieldGet2(this, _CookieStorage_instances, "m", _CookieStorage_setCookie).call(this, STORAGE_KEY_PREFIX + state, "", __classPrivateFieldGet2(this, _CookieStorage_instances, "m", _CookieStorage_cookieExpiration).call(this, -100));
          if (value) {
            return JSON.parse(value);
          }
          return null;
        }
        /**
         * @param {CallbackState} state
         */
        add(state) {
          __classPrivateFieldGet2(this, _CookieStorage_instances, "m", _CookieStorage_setCookie).call(this, STORAGE_KEY_PREFIX + state.state, JSON.stringify(state), __classPrivateFieldGet2(this, _CookieStorage_instances, "m", _CookieStorage_cookieExpiration).call(this, 60));
        }
      };
      _CookieStorage_instances = /* @__PURE__ */ new WeakSet(), _CookieStorage_getCookie = function _CookieStorage_getCookie2(key) {
        const name = key + "=";
        const ca = document.cookie.split(";");
        for (let i = 0; i < ca.length; i++) {
          let c = ca[i];
          while (c.charAt(0) === " ") {
            c = c.substring(1);
          }
          if (c.indexOf(name) === 0) {
            return c.substring(name.length, c.length);
          }
        }
        return "";
      }, _CookieStorage_setCookie = function _CookieStorage_setCookie2(key, value, expirationDate) {
        const cookie = key + "=" + value + "; expires=" + expirationDate.toUTCString() + "; ";
        document.cookie = cookie;
      }, _CookieStorage_cookieExpiration = function _CookieStorage_cookieExpiration2(minutes) {
        const exp = /* @__PURE__ */ new Date();
        exp.setTime(exp.getTime() + minutes * 60 * 1e3);
        return exp;
      };
      NetworkError = class extends Error {
        /**
         * @param {string} message
         * @param {NetworkErrorOptions} options
         */
        constructor(message, options) {
          super(message, options);
          this.response = options.response;
        }
      };
      waitForTimeout = (delay) => new Promise((resolve) => setTimeout(resolve, delay));
    }
  });

  // node_modules/@tidecloak/js/dist/cjs/src/IAMService.js
  var IAMService, IAMServiceInstance, IAMService_default;
  var init_IAMService = __esm({
    "node_modules/@tidecloak/js/dist/cjs/src/IAMService.js"() {
      init_utils();
      init_tidecloak();
      IAMService = class {
        constructor() {
          this._tc = null;
          this._config = null;
          this._listeners = {};
          this._hybridAuthenticated = false;
          this._hybridReturnUrl = null;
          this._hybridCallbackHandled = false;
          this._hybridCallbackPromise = null;
          this._cachedCallbackData = null;
          this._nativeAdapter = null;
          this._nativeAuthenticated = false;
          this._nativeTokens = null;
          this._nativeCallbackUnsubscribe = null;
          this._nativeCallbackHandled = false;
          this._nativeCallbackPromise = null;
          this._nativeCallbackProcessing = false;
          this._nativeDoken = null;
          this._nativeDokenParsed = null;
          this._nativeVoucher = null;
          this._nativeRequestEnclave = null;
          this._nativeEncryptionCallbackUnsubscribe = null;
          this._pendingEncryptionRequests = /* @__PURE__ */ new Map();
          this._dpopProvider = null;
        }
        /**
         * Register an event listener.
         * @param {'ready'|'initError'|'authSuccess'|'authError'|'authRefreshSuccess'|'authRefreshError'|'logout'|'tokenExpired'} event
         * @param {Function} handler
         * @returns {this}
         */
        on(event, handler) {
          if (!this._listeners[event])
            this._listeners[event] = [];
          this._listeners[event].push(handler);
          return this;
        }
        /**
         * Unregister an event listener.
         * @param {string} event
         * @param {Function} handler
         * @returns {this}
         */
        off(event, handler) {
          if (this._listeners[event]) {
            this._listeners[event] = this._listeners[event].filter((fn) => fn !== handler);
          }
          return this;
        }
        /** @private */
        _emit(event, ...args) {
          (this._listeners[event] || []).forEach((fn) => {
            try {
              fn(event, ...args);
            } catch (e) {
              console.error(`Error in "${event}" handler:`, e);
            }
          });
        }
        /**
         * Check if running in hybrid mode.
         * @returns {boolean}
         */
        isHybridMode() {
          var _a2;
          return (((_a2 = this._config) === null || _a2 === void 0 ? void 0 : _a2.authMode) || "frontchannel").toLowerCase() === "hybrid";
        }
        /**
         * Check if running in native mode.
         * @returns {boolean}
         */
        isNativeMode() {
          var _a2;
          return (((_a2 = this._config) === null || _a2 === void 0 ? void 0 : _a2.authMode) || "frontchannel").toLowerCase() === "native";
        }
        /**
         * Load TideCloak configuration and instantiate the client once.
         * @param {Object} config - TideCloak configuration object.
         * @returns {Promise<Object|null>} The loaded config, or null on failure.
         */
        async loadConfig(config) {
          var _a2;
          if (this._config)
            return this._config;
          if (!config || Object.keys(config).length === 0) {
            console.warn("[loadConfig] empty config");
            return null;
          }
          this._config = config;
          if (this.isHybridMode()) {
            return this._config;
          }
          if (this.isNativeMode()) {
            if (!config.adapter) {
              console.error("[loadConfig] Native mode requires config.adapter with platform-specific functions");
              return null;
            }
            this._nativeAdapter = config.adapter;
            return this._config;
          }
          try {
            this._tc = new tidecloak_default({
              url: config["auth-server-url"],
              realm: config.realm,
              clientId: config.resource,
              vendorId: config.vendorId,
              homeOrkUrl: config.homeOrkUrl,
              clientOriginAuth: config["client-origin-auth-" + window.location.origin],
              backgroundUrl: config["backgroundUrl"],
              logoUrl: config["logoUrl"],
              setupRequestEnclave: (_a2 = config["setupRequestEnclave"]) !== null && _a2 !== void 0 ? _a2 : true
              // set true by default as its most likely for a client to need it
            });
          } catch (err2) {
            console.error("[loadConfig] Failed to initialize TideCloak client:", err2);
            return null;
          }
          this._tc.onReady = (auth) => this._emit("ready", auth);
          this._tc.onAuthSuccess = () => this._emit("authSuccess");
          this._tc.onAuthError = (err2) => this._emit("authError", err2);
          this._tc.onAuthRefreshSuccess = () => this._emit("authRefreshSuccess");
          this._tc.onAuthRefreshError = (err2) => this._emit("authRefreshError", err2);
          this._tc.onAuthLogout = () => this._emit("logout");
          this._tc.onTokenExpired = () => this._emit("tokenExpired");
          return this._config;
        }
        /**
         * Initialize the TideCloak SSO client with silent SSO check.
         * In hybrid mode, handles the redirect callback if present.
         * @param {Object} config - TideCloak configuration object.
         * @param {Function} [onReady] - Optional callback for the 'ready' event.
         * @returns {Promise<boolean>} true if authenticated, else false.
         */
        async initIAM(config, onReady) {
          var _a2, _b, _c;
          console.debug("[IAMService] Initializing IAM...");
          if (typeof onReady === "function") {
            this.on("ready", onReady);
          }
          if (typeof window === "undefined") {
            this._emit("initError", new Error("SSR context: cannot initIAM on server"));
            return false;
          }
          const loaded = await this.loadConfig(config);
          if (!loaded) {
            this._emit("initError", new Error("Failed to load config"));
            return false;
          }
          if (this.isHybridMode()) {
            if (this._hybridCallbackHandled) {
              console.debug("[IAMService] Hybrid callback already handled");
              if (this._hybridCallbackPromise) {
                console.debug("[IAMService] Waiting for pending token exchange...");
                return this._hybridCallbackPromise;
              }
              this._emit("ready", this._hybridAuthenticated);
              return this._hybridAuthenticated;
            }
            const qs = new URLSearchParams(window.location.search);
            if (qs.get("code")) {
              this._hybridCallbackHandled = true;
            }
            this._hybridCallbackPromise = (async () => {
              const { handled, authenticated: authenticated2, returnUrl } = await this._handleHybridRedirectCallback({
                onMissingVerifierRedirectTo: "/login"
              });
              this._hybridReturnUrl = returnUrl || null;
              if (!handled) {
                this._emit("ready", this._hybridAuthenticated);
              }
              this._hybridCallbackPromise = null;
              return authenticated2 || this._hybridAuthenticated;
            })();
            return this._hybridCallbackPromise;
          }
          if (this.isNativeMode()) {
            if (this._nativeCallbackHandled) {
              console.debug("[IAMService] Native callback already handled");
              if (this._nativeCallbackPromise) {
                console.debug("[IAMService] Waiting for pending native token exchange...");
                return this._nativeCallbackPromise;
              }
              this._emit("ready", this._nativeAuthenticated);
              return this._nativeAuthenticated;
            }
            this._nativeCallbackHandled = true;
            this._nativeCallbackPromise = (async () => {
              var _a3, _b2;
              if (((_a3 = this._config) === null || _a3 === void 0 ? void 0 : _a3.useDPoP) && !this._dpopProvider) {
                try {
                  const { authServerUrl, realm, clientId } = this._getNativeOIDCConfig();
                  const issuerUrl = `${authServerUrl}/realms/${encodeURIComponent(realm)}`;
                  const { DPoPSignatureProvider: DPoPSignatureProvider2, BrowserSignatureAlgs: BrowserSignatureAlgs2 } = await Promise.resolve().then(() => (init_tidecloak_dpop(), tidecloak_dpop_exports));
                  const alg = this._config.useDPoP.alg || "ES256";
                  this._dpopProvider = new DPoPSignatureProvider2({
                    issuerUrl: new URL(issuerUrl),
                    clientId,
                    serverSupportedAlgorithms: [alg],
                    requestedAlgorithm: BrowserSignatureAlgs2[alg] || BrowserSignatureAlgs2.ES256
                  });
                  await this._dpopProvider.init();
                  console.debug("[IAMService] DPoP initialized for native mode");
                } catch (err2) {
                  console.warn("[IAMService] Failed to initialize DPoP:", err2);
                  if (this._config.useDPoP.mode === "strict") {
                    throw err2;
                  }
                }
              }
              const storedTokens = await this._nativeAdapter.getTokens();
              const sessionMode = ((_b2 = this._config) === null || _b2 === void 0 ? void 0 : _b2.sessionMode) || "online";
              if (storedTokens) {
                console.debug("[IAMService] Found stored tokens in native mode, sessionMode:", sessionMode);
                if (storedTokens.doken) {
                  this._nativeDoken = storedTokens.doken;
                  this._nativeDokenParsed = this._parseToken(storedTokens.doken);
                  console.debug("[IAMService] Loaded doken from stored tokens");
                }
                if (storedTokens.voucher) {
                  this._nativeVoucher = storedTokens.voucher;
                  console.debug("[IAMService] Loaded voucher from stored tokens");
                }
                if (sessionMode === "offline") {
                  this._nativeTokens = storedTokens;
                  this._nativeAuthenticated = true;
                } else {
                  try {
                    const payload = JSON.parse(atob(storedTokens.accessToken.split(".")[1]));
                    const exp = payload.exp * 1e3;
                    const now = Date.now();
                    if (exp > now) {
                      console.debug("[IAMService] Online mode: token valid, authenticating");
                      this._nativeTokens = storedTokens;
                      this._nativeAuthenticated = true;
                    } else if (storedTokens.refreshToken) {
                      console.debug("[IAMService] Online mode: token expired, attempting refresh");
                      try {
                        const newTokens = await this._refreshNativeToken(storedTokens.refreshToken);
                        this._nativeTokens = newTokens;
                        this._nativeAuthenticated = true;
                        await this._nativeAdapter.saveTokens(newTokens);
                        console.debug("[IAMService] Online mode: token refreshed successfully");
                      } catch (refreshErr) {
                        console.debug("[IAMService] Online mode: refresh failed, user must login", refreshErr);
                        await this._nativeAdapter.deleteTokens();
                        this._nativeAuthenticated = false;
                      }
                    } else {
                      console.debug("[IAMService] Online mode: token expired, no refresh token");
                      await this._nativeAdapter.deleteTokens();
                      this._nativeAuthenticated = false;
                    }
                  } catch (parseErr) {
                    console.error("[IAMService] Online mode: failed to parse token", parseErr);
                    await this._nativeAdapter.deleteTokens();
                    this._nativeAuthenticated = false;
                  }
                }
              }
              this._nativeCallbackUnsubscribe = this._nativeAdapter.onAuthCallback(async ({ code, voucher, error, errorDescription }) => {
                if (this._nativeCallbackProcessing || this._nativeAuthenticated) {
                  console.debug("[IAMService] Ignoring duplicate native callback");
                  return;
                }
                if (error) {
                  console.error("[IAMService] Native auth error:", error, errorDescription);
                  this._emit("authError", new Error(`${error}: ${errorDescription || "Unknown error"}`));
                  return;
                }
                if (code) {
                  await this._handleNativeCallback(code, voucher);
                }
              });
              if (this._nativeAdapter.onEncryptionCallback) {
                this._nativeEncryptionCallbackUnsubscribe = this._nativeAdapter.onEncryptionCallback(({ operation, requestId, result, error }) => {
                  const pending = this._pendingEncryptionRequests.get(requestId);
                  if (pending) {
                    this._pendingEncryptionRequests.delete(requestId);
                    if (error) {
                      pending.reject(new Error(error));
                    } else if (result) {
                      pending.resolve(result);
                    } else {
                      pending.reject(new Error("Empty result from encryption callback"));
                    }
                  } else {
                    console.warn("[IAMService] Received encryption callback for unknown requestId:", requestId);
                  }
                });
              }
              this._emit("ready", this._nativeAuthenticated);
              this._nativeCallbackPromise = null;
              return this._nativeAuthenticated;
            })();
            return this._nativeCallbackPromise;
          }
          if (!this._tc) {
            const err2 = new Error("TideCloak client not available");
            this._emit("initError", err2);
            return false;
          }
          if (this._tc.didInitialize) {
            console.debug("[IAMService] IAM Already initialized once.");
            return !!this._tc.tokenParsed;
          }
          let authenticated = false;
          try {
            authenticated = await this._tc.init({
              setupRequestEnclave: (_a2 = config.setupRequestEnclave) !== null && _a2 !== void 0 ? _a2 : true,
              // true by default because most clients that uses this will need it on
              onLoad: "check-sso",
              silentCheckSsoRedirectUri: `${window.location.origin}/silent-check-sso.html`,
              pkceMethod: "S256",
              ...((_b = this._config) === null || _b === void 0 ? void 0 : _b.useDPoP) && { useDPoP: this._config.useDPoP },
              ...((_c = this._config) === null || _c === void 0 ? void 0 : _c.checkLoginIframe) === false && { checkLoginIframe: false }
            });
            if (authenticated && this._tc.token) {
              document.cookie = `kcToken=${this._tc.token}; path=/;`;
            }
          } catch (err2) {
            console.error("[IAMService] TideCloak init error:", err2);
            this._emit("initError", err2);
          }
          this._emit("ready", authenticated);
          return authenticated;
        }
        /** @private */
        getTideCloakClient() {
          if (!this._tc) {
            throw new Error("TideCloak client not initialized - call initIAM() first");
          }
          return this._tc;
        }
        /** @returns {Object} Loaded config */
        getConfig() {
          if (!this._config) {
            throw new Error("Config not loaded - call initIAM() first");
          }
          return this._config;
        }
        /** @returns {boolean} Whether there's a valid token (or session in hybrid/native mode) */
        isLoggedIn() {
          if (this.isHybridMode())
            return this._hybridAuthenticated;
          if (this.isNativeMode())
            return this._nativeAuthenticated;
          return !!this.getTideCloakClient().token;
        }
        /**
         * Get valid token (refreshing if needed).
         * @returns {Promise<string>}
         * @throws {Error} In hybrid mode (tokens are server-side)
         */
        async getToken() {
          if (this.isHybridMode()) {
            throw new Error("getToken() not available in hybrid mode - tokens are server-side");
          }
          if (this.isNativeMode()) {
            const tokens = await this._nativeAdapter.getTokens();
            if (!tokens)
              return null;
            const now = Date.now();
            const bufferMs = 30 * 1e3;
            if (now >= tokens.expiresAt - bufferMs) {
              console.debug("[IAMService] Native token expired, refreshing...");
              try {
                const newTokens = await this._refreshNativeToken(tokens.refreshToken);
                await this._nativeAdapter.saveTokens(newTokens);
                this._nativeTokens = newTokens;
                return newTokens.accessToken;
              } catch (err2) {
                console.error("[IAMService] Native token refresh failed:", err2);
                return null;
              }
            }
            return tokens.accessToken;
          }
          const exp = this.getTokenExp();
          if (exp < 3)
            await this.updateIAMToken();
          return this.getTideCloakClient().token;
        }
        /**
         * Seconds until token expiry.
         * @returns {number}
         * @throws {Error} In hybrid mode (tokens are server-side)
         */
        getTokenExp() {
          var _a2;
          if (this.isHybridMode()) {
            throw new Error("getTokenExp() not available in hybrid mode - tokens are server-side");
          }
          if (this.isNativeMode()) {
            if (!((_a2 = this._nativeTokens) === null || _a2 === void 0 ? void 0 : _a2.accessToken))
              return 0;
            try {
              const payload = JSON.parse(atob(this._nativeTokens.accessToken.split(".")[1]));
              return Math.round(payload.exp - Date.now() / 1e3);
            } catch (e) {
              console.error("[IAMService] Failed to parse token for expiry:", e);
              return 0;
            }
          }
          const kc = this.getTideCloakClient();
          return Math.round(kc.tokenParsed.exp + kc.timeSkew - Date.now() / 1e3);
        }
        /**
         * Get ID token.
         * @returns {string}
         * @throws {Error} In hybrid mode (tokens are server-side)
         */
        getIDToken() {
          var _a2;
          if (this.isHybridMode()) {
            throw new Error("getIDToken() not available in hybrid mode - tokens are server-side");
          }
          if (this.isNativeMode()) {
            return ((_a2 = this._nativeTokens) === null || _a2 === void 0 ? void 0 : _a2.idToken) || null;
          }
          return this.getTideCloakClient().idToken;
        }
        /**
         * Get username (preferred_username claim).
         * @returns {string}
         * @throws {Error} In hybrid mode (tokens are server-side)
         */
        getName() {
          if (this.isHybridMode()) {
            throw new Error("getName() not available in hybrid mode - tokens are server-side");
          }
          if (this.isNativeMode()) {
            return this.getValueFromToken("preferred_username");
          }
          return this.getTideCloakClient().tokenParsed.preferred_username;
        }
        /**
         * Get the return URL after successful hybrid authentication.
         * Only available in hybrid mode after successful auth.
         * @returns {string|null}
         */
        getReturnUrl() {
          return this._hybridReturnUrl;
        }
        /**
         * Check if user has a realm role.
         * @param {string} role - the name of the role to check
         * @returns {boolean} Whether the user has a given realm role
         * @throws {Error} In hybrid mode (role checks not available client-side)
         */
        hasRealmRole(role) {
          var _a2, _b;
          if (this.isHybridMode()) {
            throw new Error("hasRealmRole() not available in hybrid mode - tokens are server-side");
          }
          if (this.isNativeMode()) {
            if (!((_a2 = this._nativeTokens) === null || _a2 === void 0 ? void 0 : _a2.accessToken))
              return false;
            try {
              const payload = JSON.parse(atob(this._nativeTokens.accessToken.split(".")[1]));
              const realmRoles = ((_b = payload.realm_access) === null || _b === void 0 ? void 0 : _b.roles) || [];
              return realmRoles.includes(role);
            } catch (e) {
              console.error("[IAMService] Failed to parse token for realm role check:", e);
              return false;
            }
          }
          return this.getTideCloakClient().hasRealmRole(role);
        }
        /**
         * Check if user has a client role.
         * @param {string} role - the name of the role to check
         * @param {string} [client] - optional client-ID (defaults to the configured adapter resource)
         * @returns {boolean} - whether the user has that role
         * @throws {Error} In hybrid mode (role checks not available client-side)
         */
        hasClientRole(role, client) {
          var _a2, _b, _c, _d2;
          if (this.isHybridMode()) {
            throw new Error("hasClientRole() not available in hybrid mode - tokens are server-side");
          }
          if (this.isNativeMode()) {
            if (!((_a2 = this._nativeTokens) === null || _a2 === void 0 ? void 0 : _a2.accessToken))
              return false;
            try {
              const payload = JSON.parse(atob(this._nativeTokens.accessToken.split(".")[1]));
              const clientId = client || ((_b = this._config) === null || _b === void 0 ? void 0 : _b.resource);
              const clientRoles = ((_d2 = (_c = payload.resource_access) === null || _c === void 0 ? void 0 : _c[clientId]) === null || _d2 === void 0 ? void 0 : _d2.roles) || [];
              return clientRoles.includes(role);
            } catch (e) {
              console.error("[IAMService] Failed to parse token for client role check:", e);
              return false;
            }
          }
          return this.getTideCloakClient().hasResourceRole(role, client);
        }
        /**
         * Get custom claim from access token.
         * @param {string} key - The name of the claim to retrieve from the Access token's payload.
         * @returns {*} Custom claim from access token
         * @throws {Error} In hybrid mode (tokens are server-side)
         */
        getValueFromToken(key) {
          var _a2, _b;
          if (this.isHybridMode()) {
            throw new Error("getValueFromToken() not available in hybrid mode - tokens are server-side");
          }
          if (this.isNativeMode()) {
            if (!((_a2 = this._nativeTokens) === null || _a2 === void 0 ? void 0 : _a2.accessToken))
              return null;
            try {
              const payload = JSON.parse(atob(this._nativeTokens.accessToken.split(".")[1]));
              return payload[key] !== void 0 ? payload[key] : null;
            } catch (e) {
              console.error("[IAMService] Failed to parse access token:", e);
              return null;
            }
          }
          return (_b = this.getTideCloakClient().tokenParsed[key]) !== null && _b !== void 0 ? _b : null;
        }
        /**
         * Get custom claim from ID token.
         * @param {string} key - The name of the claim to retrieve from the ID token's payload.
         * @returns {*} Custom claim from ID token
         * @throws {Error} In hybrid mode (tokens are server-side)
         */
        getValueFromIDToken(key) {
          var _a2, _b;
          if (this.isHybridMode()) {
            throw new Error("getValueFromIDToken() not available in hybrid mode - tokens are server-side");
          }
          if (this.isNativeMode()) {
            if (!((_a2 = this._nativeTokens) === null || _a2 === void 0 ? void 0 : _a2.idToken))
              return null;
            try {
              const payload = JSON.parse(atob(this._nativeTokens.idToken.split(".")[1]));
              return payload[key] !== void 0 ? payload[key] : null;
            } catch (e) {
              console.error("[IAMService] Failed to parse ID token:", e);
              return null;
            }
          }
          return (_b = this.getTideCloakClient().idTokenParsed[key]) !== null && _b !== void 0 ? _b : null;
        }
        /**
         * Refreshes token if expired or about to expire.
         * @returns {Promise<boolean>}
         * @throws {Error} In hybrid mode (token refresh handled server-side)
         */
        async updateIAMToken() {
          if (this.isHybridMode()) {
            throw new Error("updateIAMToken() not available in hybrid mode - tokens are server-side");
          }
          if (this.isNativeMode()) {
            const exp = this.getTokenExp();
            if (exp < 30) {
              await this.getToken();
            }
            return exp < 30;
          }
          const kc = this.getTideCloakClient();
          const refreshed = await kc.updateToken();
          const expiresIn = this.getTokenExp();
          console.debug(refreshed ? `[updateIAMToken] Refreshed: ${expiresIn}s` : `[updateIAMToken] Still valid: ${expiresIn}s`);
          document.cookie = `kcToken=${kc.token}; path=/;`;
          return refreshed;
        }
        /**
         * Force immediate refresh (min validity = -1).
         * @returns {Promise<boolean>}
         * @throws {Error} In hybrid mode (token refresh handled server-side)
         */
        async forceUpdateToken() {
          var _a2;
          if (this.isHybridMode()) {
            throw new Error("forceUpdateToken() not available in hybrid mode - tokens are server-side");
          }
          if (this.isNativeMode()) {
            if ((_a2 = this._nativeTokens) === null || _a2 === void 0 ? void 0 : _a2.refreshToken) {
              try {
                const newTokens = await this._refreshNativeToken(this._nativeTokens.refreshToken);
                this._nativeTokens = newTokens;
                await this._nativeAdapter.saveTokens(newTokens);
                return true;
              } catch (err2) {
                console.error("[IAMService] Native force refresh failed:", err2);
                return false;
              }
            }
            return false;
          }
          document.cookie = "kcToken=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
          const kc = this.getTideCloakClient();
          const refreshed = await kc.updateToken(-1);
          const expiresIn = this.getTokenExp();
          console.debug(refreshed ? `[updateToken] Immediately refreshed: ${expiresIn}s` : `[updateToken] No refresh needed: ${expiresIn}s`);
          document.cookie = `kcToken=${kc.token}; path=/;`;
          return refreshed;
        }
        /**
         * Start login redirect.
         * In hybrid mode, initiates PKCE flow and redirects to IdP.
         * In native mode, opens external browser with auth URL.
         * @param {string} [returnUrl] - URL to redirect to after successful auth (hybrid/native mode)
         */
        doLogin(returnUrl = "") {
          var _a2, _b;
          console.debug("[IAMService.doLogin] Called with returnUrl:", returnUrl);
          console.debug("[IAMService.doLogin] isHybridMode:", this.isHybridMode());
          console.debug("[IAMService.doLogin] isNativeMode:", this.isNativeMode());
          console.debug("[IAMService.doLogin] authMode config:", (_a2 = this._config) === null || _a2 === void 0 ? void 0 : _a2.authMode);
          if (this.isHybridMode()) {
            return this._startHybridLogin(returnUrl).catch((err2) => {
              console.error("[IAMService.doLogin] Error in hybrid login:", err2);
              throw err2;
            });
          }
          if (this.isNativeMode()) {
            return this._startNativeLogin(returnUrl).catch((err2) => {
              console.error("[IAMService.doLogin] Error in native login:", err2);
              throw err2;
            });
          }
          this.getTideCloakClient().login({
            redirectUri: (_b = this._config["redirectUri"]) !== null && _b !== void 0 ? _b : `${window.location.origin}/auth/redirect`
          });
        }
        /**
         * Encrypt data via adapter.
         * Not available in hybrid mode (encryption requires client-side doken).
         * @param {{ data: string | Uint8Array, tags: string[] }[]} data - Array of objects to encrypt
         * @param {Uint8Array} decryption_policy Optional policy to protect the encrypted data
         * @returns {Promise<(string | Uint8Array)[]>} Array of encrypted values
         */
        async doEncrypt(data, decryption_policy = null) {
          if (this.isHybridMode()) {
            throw new Error("Encrypt not supported in hybrid mode (tokens are server-side)");
          }
          if (this.isNativeMode()) {
            return this._nativeEncrypt(data);
          }
          return this.getTideCloakClient().encrypt(data, decryption_policy);
        }
        /**
         * Decrypt data via adapter.
         * Not available in hybrid mode (decryption requires client-side doken).
         * @param {{ encrypted: string | Uint8Array, tags: string[] }[]} data - Array of objects to decrypt
         * @param {Uint8Array} decryption_policy Optional policy to protect the encrypted data
         * @returns {Promise<(string | Uint8Array)[]>} Array of decrypted values
         */
        async doDecrypt(data, decryption_policy = null) {
          if (this.isHybridMode()) {
            throw new Error("Decrypt not supported in hybrid mode (tokens are server-side)");
          }
          if (this.isNativeMode()) {
            return this._nativeDecrypt(data);
          }
          return this.getTideCloakClient().decrypt(data, decryption_policy);
        }
        /**
         * Draft an encryption request (two-step encryption flow).
         * Not available in hybrid or native mode.
         * @param {{ data: Uint8Array, tags: string[] }[]} data - Array of objects to draft encryption for
         * @returns {Promise<Uint8Array>} Draft encryption request
         */
        async doDraftEncryption(data) {
          if (this.isHybridMode()) {
            throw new Error("draftEncryption not supported in hybrid mode (tokens are server-side)");
          }
          if (this.isNativeMode()) {
            throw new Error("draftEncryption not supported in native mode");
          }
          return this.getTideCloakClient().draftEncryption(data);
        }
        /**
         * Commit a drafted encryption request with a specified policy.
         * Not available in hybrid or native mode.
         * @param {Uint8Array} request - Draft request from doDraftEncryption
         * @param {Uint8Array} decryption_policy - Policy to protect the encrypted data
         * @returns {Promise<Uint8Array[]>} Encrypted data
         */
        async doCommitEncryption(request, decryption_policy) {
          if (this.isHybridMode()) {
            throw new Error("commitEncryption not supported in hybrid mode (tokens are server-side)");
          }
          if (this.isNativeMode()) {
            throw new Error("commitEncryption not supported in native mode");
          }
          return this.getTideCloakClient().commitEncryption(request, decryption_policy);
        }
        /**
         * Draft a decryption request (two-step decryption flow).
         * Not available in hybrid or native mode.
         * @param {{ encrypted: Uint8Array, tags: string[] }[]} data - Array of objects to draft decryption for
         * @returns {Promise<Uint8Array>} Draft decryption request
         */
        async doDraftDecryption(data) {
          if (this.isHybridMode()) {
            throw new Error("draftDecryption not supported in hybrid mode (tokens are server-side)");
          }
          if (this.isNativeMode()) {
            throw new Error("draftDecryption not supported in native mode");
          }
          return this.getTideCloakClient().draftDecryption(data);
        }
        /**
         * Commit a drafted decryption request.
         * Not available in hybrid or native mode.
         * @param {Uint8Array} request - Draft request from doDraftDecryption
         * @param {Uint8Array} decryption_policy - Policy to decrypt the data
         * @returns {Promise<Uint8Array[]>} Decrypted data
         */
        async doCommitDecryption(request, decryption_policy) {
          if (this.isHybridMode()) {
            throw new Error("commitDecryption not supported in hybrid mode (tokens are server-side)");
          }
          if (this.isNativeMode()) {
            throw new Error("commitDecryption not supported in native mode");
          }
          return this.getTideCloakClient().commitDecryption(request, decryption_policy);
        }
        /**
         * Drop-in replacement for fetch that automatically handles DPoP authentication.
         * If the request includes a Bearer token matching the TideCloak-managed token,
         * it's replaced with DPoP authorization and proof. Also manages resource server
         * nonces automatically. Otherwise, behaves like regular fetch.
         *
         * @param {string|URL|RequestInfo} url - The resource URL to fetch
         * @param {RequestInit} [init] - Optional fetch init options (same as standard fetch)
         * @returns {Promise<Response>} A promise that resolves to the fetch Response
         * @throws {Error} In hybrid mode (tokens are server-side)
         *
         * @example
         * ```js
         * const token = await IAMService.getToken();
         * const response = await IAMService.secureFetch('https://api.example.com/data', {
         *   method: 'POST',
         *   headers: {
         *     'Authorization': `Bearer ${token}`,
         *     'Content-Type': 'application/json',
         *   },
         *   body: JSON.stringify({ key: 'value' }),
         * });
         * ```
         */
        async secureFetch(url, init) {
          if (this.isHybridMode()) {
            throw new Error("secureFetch() not available in hybrid mode - tokens are server-side");
          }
          if (this.isNativeMode()) {
            return this._nativeSecureFetch(url, init);
          }
          return this.getTideCloakClient().secureFetch(url, init);
        }
        /**
         * Native mode secure fetch with DPoP support.
         * @private
         */
        async _nativeSecureFetch(url, init = {}) {
          if (!this._dpopProvider) {
            return fetch(url, init);
          }
          const token = await this.getToken();
          if (!token) {
            return fetch(url, init);
          }
          const urlStr = typeof url === "string" ? url : url.toString();
          const method = (init.method || "GET").toUpperCase();
          const origin = new URL(urlStr).origin;
          const headers = new Headers(init.headers || {});
          const authHeader = headers.get("Authorization") || "";
          const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.substring(7) : null;
          if (!bearerToken || bearerToken !== token) {
            return fetch(url, init);
          }
          const nonce = this._dpopProvider.getResourceServerNonce(origin);
          const proof = await this._dpopProvider.generateDPoPProof(urlStr, method, token, nonce);
          headers.set("Authorization", `DPoP ${token}`);
          headers.set("DPoP", proof);
          let response = await fetch(url, { ...init, headers });
          const dpopNonce = response.headers.get("DPoP-Nonce");
          if (dpopNonce) {
            this._dpopProvider.updateResourceServerNonce(origin, dpopNonce);
          }
          if (response.status === 401 && dpopNonce) {
            const retryProof = await this._dpopProvider.generateDPoPProof(urlStr, method, token, dpopNonce);
            headers.set("DPoP", retryProof);
            response = await fetch(url, { ...init, headers });
            const retryNonce = response.headers.get("DPoP-Nonce");
            if (retryNonce) {
              this._dpopProvider.updateResourceServerNonce(origin, retryNonce);
            }
          }
          return response;
        }
        /**
         * Logout, clear cookie/session, then redirect.
         * In hybrid mode, clears local state and emits logout event.
         * In native mode, deletes tokens via adapter and emits logout event.
         */
        async doLogout() {
          var _a2;
          if (this.isHybridMode()) {
            this._hybridAuthenticated = false;
            this._hybridReturnUrl = null;
            this._emit("logout");
            return;
          }
          if (this.isNativeMode()) {
            await this._nativeAdapter.deleteTokens();
            this._nativeTokens = null;
            this._nativeAuthenticated = false;
            this._nativeDoken = null;
            this._nativeDokenParsed = null;
            this._nativeVoucher = null;
            this._nativeCallbackHandled = false;
            this._nativeCallbackProcessing = false;
            this._nativeCallbackPromise = null;
            if (this._nativeCallbackUnsubscribe) {
              this._nativeCallbackUnsubscribe();
              this._nativeCallbackUnsubscribe = null;
            }
            if (this._nativeEncryptionCallbackUnsubscribe) {
              this._nativeEncryptionCallbackUnsubscribe();
              this._nativeEncryptionCallbackUnsubscribe = null;
            }
            if (this._nativeRequestEnclave) {
              try {
                this._nativeRequestEnclave.close();
              } catch (e) {
                console.debug("[IAMService] Error closing request enclave:", e);
              }
              this._nativeRequestEnclave = null;
            }
            this._emit("logout");
            return;
          }
          document.cookie = "kcToken=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
          this.getTideCloakClient().logout({
            redirectUri: (_a2 = this._config["redirectUri"]) !== null && _a2 !== void 0 ? _a2 : `${window.location.origin}/auth/redirect`
          });
        }
        /**
         * Base URL for Tidecloak realm (no trailing slash).
         * In hybrid mode returns empty string.
         */
        getBaseUrl() {
          var _a2, _b;
          if (this.isHybridMode())
            return "";
          return ((_b = (_a2 = this._config) === null || _a2 === void 0 ? void 0 : _a2["auth-server-url"]) === null || _b === void 0 ? void 0 : _b.replace(/\/$/, "")) || "";
        }
        // ---------------------------------------------------------------------------
        // HYBRID MODE SUPPORT (private helpers)
        // ---------------------------------------------------------------------------
        /**
         * Start hybrid login flow: generate PKCE, store verifier, redirect to IdP.
         * @private
         * @param {string} returnUrl - URL to redirect to after successful auth
         */
        async _startHybridLogin(returnUrl = "") {
          var _a2, _b;
          if (typeof window === "undefined") {
            throw new Error("Cannot login in SSR context");
          }
          const oidc = (_a2 = this._config) === null || _a2 === void 0 ? void 0 : _a2.oidc;
          const tokenExchange = (_b = this._config) === null || _b === void 0 ? void 0 : _b.tokenExchange;
          console.debug("[IAMService._startHybridLogin] Config:", {
            authorizationEndpoint: oidc === null || oidc === void 0 ? void 0 : oidc.authorizationEndpoint,
            clientId: oidc === null || oidc === void 0 ? void 0 : oidc.clientId,
            redirectUri: oidc === null || oidc === void 0 ? void 0 : oidc.redirectUri,
            tokenExchangeEndpoint: tokenExchange === null || tokenExchange === void 0 ? void 0 : tokenExchange.endpoint
          });
          if (!(oidc === null || oidc === void 0 ? void 0 : oidc.authorizationEndpoint) || !(oidc === null || oidc === void 0 ? void 0 : oidc.clientId) || !(oidc === null || oidc === void 0 ? void 0 : oidc.redirectUri)) {
            throw new Error("Hybrid mode requires config.oidc.authorizationEndpoint, clientId, and redirectUri");
          }
          if (!(tokenExchange === null || tokenExchange === void 0 ? void 0 : tokenExchange.endpoint)) {
            throw new Error("Hybrid mode requires config.tokenExchange.endpoint");
          }
          console.debug("[IAMService] Generating PKCE...");
          const { verifier, challenge, method } = await makePkce();
          console.debug("[IAMService] PKCE generated, verifier length:", verifier.length);
          sessionStorage.setItem("kc_pkce_verifier", verifier);
          sessionStorage.setItem("kc_return_url", returnUrl || "");
          const storedVerifier = sessionStorage.getItem("kc_pkce_verifier");
          console.debug("[IAMService] Stored verifier in sessionStorage, retrieved length:", storedVerifier === null || storedVerifier === void 0 ? void 0 : storedVerifier.length);
          const state = returnUrl ? `__url_${returnUrl}` : "";
          const scope = oidc.scope || "openid profile email";
          const authUrl = `${oidc.authorizationEndpoint}?client_id=${encodeURIComponent(oidc.clientId)}&redirect_uri=${encodeURIComponent(oidc.redirectUri)}&response_type=code&scope=${encodeURIComponent(scope)}&state=${encodeURIComponent(state)}&code_challenge=${encodeURIComponent(challenge)}&code_challenge_method=${encodeURIComponent(method)}` + (oidc.prompt ? `&prompt=${encodeURIComponent(oidc.prompt)}` : "");
          console.debug("[IAMService] Redirecting to:", authUrl.substring(0, 100) + "...");
          window.location.assign(authUrl);
        }
        /**
         * Get hybrid callback data for custom token exchange.
         * Use this when you need to handle token exchange with your own auth system
         * (e.g., using a custom useLogin hook) instead of IAMService's built-in fetchJson.
         *
         * @param {Object} [opts] - Options
         * @param {boolean} [opts.clearStorage=true] - Whether to clear sessionStorage after reading
         * @param {string} [opts.redirectUri] - Override redirect URI (use when config isn't loaded)
         * @param {string} [opts.provider] - Override provider (defaults to "tidecloak-auth")
         * @returns {{
         *   isCallback: boolean,
         *   code: string,
         *   verifier: string,
         *   redirectUri: string,
         *   returnUrl: string,
         *   provider: string,
         *   error: string|null,
         *   errorDescription: string|null
         * }}
         *
         * @example
         * // With redirectUri override (recommended for callback pages after full navigation)
         * const data = IAMService.getHybridCallbackData({
         *   redirectUri: process.env.KEYCLOAK_REDIRECTURI,
         * });
         * if (data.isCallback && data.code && data.verifier) {
         *   login.execute({
         *     accessToken: JSON.stringify({
         *       code: data.code,
         *       code_verifier: data.verifier,
         *       redirect_uri: data.redirectUri,
         *     }),
         *     provider: data.provider,
         *   });
         * }
         */
        getHybridCallbackData(opts = {}) {
          var _a2, _b, _c, _d2;
          const { clearStorage = true, redirectUri: optsRedirectUri, provider: optsProvider } = opts;
          if (typeof window === "undefined") {
            return {
              isCallback: false,
              code: "",
              verifier: "",
              redirectUri: "",
              returnUrl: "",
              provider: "",
              error: null,
              errorDescription: null
            };
          }
          if (this._cachedCallbackData) {
            console.debug("[IAMService.getHybridCallbackData] Returning cached data");
            return {
              ...this._cachedCallbackData,
              redirectUri: optsRedirectUri || this._cachedCallbackData.redirectUri,
              provider: optsProvider || this._cachedCallbackData.provider
            };
          }
          const qs = new URLSearchParams(window.location.search);
          const error = qs.get("error");
          const errorDescription = qs.get("error_description");
          const code = qs.get("code") || "";
          const state = qs.get("state") || "";
          const stateReturnUrl = state.startsWith("__url_") ? state.substring(6) : "";
          const returnUrl = stateReturnUrl || sessionStorage.getItem("kc_return_url") || "";
          const verifier = sessionStorage.getItem("kc_pkce_verifier") || "";
          const redirectUri = optsRedirectUri || ((_b = (_a2 = this._config) === null || _a2 === void 0 ? void 0 : _a2.oidc) === null || _b === void 0 ? void 0 : _b.redirectUri) || "";
          const provider = optsProvider || ((_d2 = (_c = this._config) === null || _c === void 0 ? void 0 : _c.tokenExchange) === null || _d2 === void 0 ? void 0 : _d2.provider) || "tidecloak-auth";
          const isCallback = !!(code || error);
          console.debug("[IAMService.getHybridCallbackData] code:", code ? code.substring(0, 20) + "..." : "(empty)");
          console.debug("[IAMService.getHybridCallbackData] verifier:", verifier ? `(length: ${verifier.length})` : "(empty)");
          console.debug("[IAMService.getHybridCallbackData] redirectUri:", redirectUri);
          console.debug("[IAMService.getHybridCallbackData] returnUrl:", returnUrl);
          console.debug("[IAMService.getHybridCallbackData] clearStorage:", clearStorage, "isCallback:", isCallback);
          const data = {
            isCallback,
            code,
            verifier,
            redirectUri,
            returnUrl,
            provider,
            error,
            errorDescription
          };
          if (isCallback && verifier) {
            this._cachedCallbackData = data;
            console.debug("[IAMService.getHybridCallbackData] Cached callback data");
          }
          if (clearStorage && isCallback) {
            sessionStorage.removeItem("kc_pkce_verifier");
            sessionStorage.removeItem("kc_return_url");
            console.debug("[IAMService.getHybridCallbackData] Cleared sessionStorage");
          }
          return data;
        }
        /**
         * Handle hybrid redirect callback: exchange code for tokens via backend endpoint.
         * @private
         * @param {Object} opts - Options
         * @param {string} [opts.onMissingVerifierRedirectTo] - URL to redirect if verifier is missing
         * @returns {Promise<{handled: boolean, authenticated: boolean, returnUrl: string}>}
         */
        async _handleHybridRedirectCallback(opts = {}) {
          var _a2, _b, _c, _d2, _e;
          if (typeof window === "undefined") {
            return { handled: false, authenticated: false, returnUrl: "" };
          }
          const qs = new URLSearchParams(window.location.search);
          const error = qs.get("error");
          const errorDescription = qs.get("error_description") || "An error occurred";
          const code = qs.get("code") || "";
          const state = qs.get("state") || "";
          const stateReturnUrl = state.startsWith("__url_") ? state.substring(6) : "";
          const returnUrl = stateReturnUrl || sessionStorage.getItem("kc_return_url") || "";
          if (error) {
            this._emit("authError", new Error(`${error}: ${errorDescription}`));
            this._emit("ready", false);
            return { handled: true, authenticated: false, returnUrl };
          }
          if (!code) {
            console.debug("[IAMService] No code in URL, not a callback page");
            return { handled: false, authenticated: false, returnUrl: "" };
          }
          console.debug("[IAMService] Code found in URL, checking for PKCE verifier...");
          const verifier = sessionStorage.getItem("kc_pkce_verifier") || "";
          const redirectUri = ((_b = (_a2 = this._config) === null || _a2 === void 0 ? void 0 : _a2.oidc) === null || _b === void 0 ? void 0 : _b.redirectUri) || "";
          console.debug("[IAMService] Retrieved verifier from sessionStorage, length:", verifier.length);
          console.debug("[IAMService] Current origin:", window.location.origin);
          if (code && verifier) {
            const provider2 = ((_d2 = (_c = this._config) === null || _c === void 0 ? void 0 : _c.tokenExchange) === null || _d2 === void 0 ? void 0 : _d2.provider) || "tidecloak-auth";
            this._cachedCallbackData = {
              isCallback: true,
              code,
              verifier,
              redirectUri,
              returnUrl,
              provider: provider2,
              error: null,
              errorDescription: null
            };
            console.debug("[IAMService] Cached callback data from _handleHybridRedirectCallback");
          }
          if (code.length > 0 && verifier.length === 0) {
            console.error("[IAMService] PKCE verifier missing! Code present but no verifier in sessionStorage.");
            console.debug("[IAMService] All sessionStorage keys:", Object.keys(sessionStorage));
            if (opts.onMissingVerifierRedirectTo) {
              window.location.assign(opts.onMissingVerifierRedirectTo);
            }
            this._emit("authError", new Error("Missing PKCE verifier (likely page refresh after it was consumed)"));
            this._emit("ready", false);
            return { handled: true, authenticated: false, returnUrl };
          }
          sessionStorage.removeItem("kc_pkce_verifier");
          sessionStorage.removeItem("kc_return_url");
          const tokenExchange = (_e = this._config) === null || _e === void 0 ? void 0 : _e.tokenExchange;
          const exchangeEndpoint = tokenExchange === null || tokenExchange === void 0 ? void 0 : tokenExchange.endpoint;
          const provider = (tokenExchange === null || tokenExchange === void 0 ? void 0 : tokenExchange.provider) || "tidecloak-auth";
          const customHeaders = typeof (tokenExchange === null || tokenExchange === void 0 ? void 0 : tokenExchange.headers) === "function" ? tokenExchange.headers() : (tokenExchange === null || tokenExchange === void 0 ? void 0 : tokenExchange.headers) || {};
          console.debug("[IAMService] Token exchange endpoint:", exchangeEndpoint);
          console.debug("[IAMService] Custom headers:", customHeaders);
          try {
            await fetchJson(exchangeEndpoint, {
              method: "POST",
              headers: customHeaders,
              body: JSON.stringify({
                accessToken: JSON.stringify({
                  code,
                  code_verifier: verifier,
                  redirect_uri: redirectUri
                }),
                provider
              })
            });
            this._hybridAuthenticated = true;
            this._hybridReturnUrl = returnUrl || null;
            this._emit("authSuccess");
            const url = new URL(window.location.href);
            ["code", "state", "session_state", "iss", "error", "error_description"].forEach((k) => url.searchParams.delete(k));
            window.history.replaceState({}, document.title, url.toString());
            this._emit("ready", true);
            return { handled: true, authenticated: true, returnUrl };
          } catch (err2) {
            this._hybridAuthenticated = false;
            this._emit("authError", err2);
            this._emit("ready", false);
            return { handled: true, authenticated: false, returnUrl };
          }
        }
        // ---------------------------------------------------------------------------
        // NATIVE MODE SUPPORT (private helpers)
        // ---------------------------------------------------------------------------
        /**
         * Get OIDC configuration from the native config.
         * @private
         * @returns {{ authServerUrl: string, realm: string, clientId: string, scope: string }}
         */
        _getNativeOIDCConfig() {
          const config = this._config;
          return {
            authServerUrl: config["auth-server-url"],
            realm: config.realm,
            clientId: config.resource,
            scope: config.scope || "openid profile email"
          };
        }
        /**
         * Get encryption configuration from the native config.
         * Automatically selects clientOriginAuth based on window.location.origin.
         * @private
         * @returns {{ vendorId: string, homeOrkUrl: string, clientOriginAuth: string } | null}
         */
        _getNativeEncryptionConfig() {
          const config = this._config;
          if (!config.vendorId) {
            return null;
          }
          const origin = typeof window !== "undefined" ? window.location.origin : "";
          const clientOriginAuthKey = `client-origin-auth-${origin}`;
          const clientOriginAuth = config[clientOriginAuthKey];
          return {
            vendorId: config.vendorId,
            homeOrkUrl: config.homeOrkUrl,
            clientOriginAuth
          };
        }
        /**
         * Start native login flow: generate PKCE, open external browser with auth URL.
         * @private
         * @param {string} returnUrl - URL to redirect to after successful auth
         */
        async _startNativeLogin(returnUrl = "") {
          console.debug("[IAMService._startNativeLogin] Starting native login flow");
          this._nativeAuthenticated = false;
          this._nativeCallbackProcessing = false;
          const adapter = this._nativeAdapter;
          if (!adapter) {
            throw new Error("Native adapter not configured");
          }
          const { authServerUrl, realm, clientId, scope } = this._getNativeOIDCConfig();
          const { verifier, challenge, method } = await makePkce();
          console.debug("[IAMService._startNativeLogin] PKCE generated, verifier length:", verifier.length);
          sessionStorage.setItem("kc_pkce_verifier", verifier);
          if (returnUrl) {
            sessionStorage.setItem("kc_return_url", returnUrl);
          }
          const redirectUri = await Promise.resolve(adapter.getRedirectUri());
          sessionStorage.setItem("kc_redirect_uri", redirectUri);
          const authUrl = `${authServerUrl}/realms/${encodeURIComponent(realm)}/protocol/openid-connect/auth?client_id=${encodeURIComponent(clientId)}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${encodeURIComponent(scope)}&code_challenge=${encodeURIComponent(challenge)}&code_challenge_method=${encodeURIComponent(method)}&prompt=login`;
          console.debug("[IAMService._startNativeLogin] Opening auth URL in external browser");
          await adapter.openExternalUrl(authUrl);
        }
        /**
         * Handle native auth callback: exchange code for tokens.
         * @private
         * @param {string} code - Authorization code from IdP
         * @param {string} [voucher] - Optional voucher fetched during login (for encryption)
         */
        async _handleNativeCallback(code, voucher) {
          if (this._nativeCallbackProcessing) {
            console.debug("[IAMService._handleNativeCallback] Already processing callback, ignoring duplicate");
            return;
          }
          this._nativeCallbackProcessing = true;
          this._nativeCallbackHandled = true;
          console.debug("[IAMService._handleNativeCallback] Handling native callback with code");
          const adapter = this._nativeAdapter;
          const { authServerUrl, realm, clientId } = this._getNativeOIDCConfig();
          const verifier = sessionStorage.getItem("kc_pkce_verifier");
          const redirectUri = sessionStorage.getItem("kc_redirect_uri") || await Promise.resolve(adapter.getRedirectUri());
          const returnUrl = sessionStorage.getItem("kc_return_url") || "";
          sessionStorage.removeItem("kc_pkce_verifier");
          sessionStorage.removeItem("kc_redirect_uri");
          sessionStorage.removeItem("kc_return_url");
          if (!verifier) {
            console.debug("[IAMService._handleNativeCallback] PKCE verifier not found, callback already processed");
            this._nativeCallbackProcessing = false;
            return;
          }
          try {
            const tokenUrl = `${authServerUrl}/realms/${encodeURIComponent(realm)}/protocol/openid-connect/token`;
            const body = new URLSearchParams({
              grant_type: "authorization_code",
              client_id: clientId,
              code,
              redirect_uri: redirectUri,
              code_verifier: verifier
            });
            const headers = {
              "Content-Type": "application/x-www-form-urlencoded"
            };
            if (this._dpopProvider) {
              const nonce = await this._dpopProvider.getAuthServerNonce();
              headers["DPoP"] = await this._dpopProvider.generateDPoPProof(tokenUrl, "POST", void 0, nonce);
            }
            let response = await fetch(tokenUrl, {
              method: "POST",
              headers,
              body: body.toString()
            });
            if (!response.ok && this._dpopProvider) {
              const dpopNonce = response.headers.get("DPoP-Nonce");
              if (dpopNonce) {
                await this._dpopProvider.updateAuthServerNonce(dpopNonce);
                headers["DPoP"] = await this._dpopProvider.generateDPoPProof(tokenUrl, "POST", void 0, dpopNonce);
                response = await fetch(tokenUrl, {
                  method: "POST",
                  headers,
                  body: body.toString()
                });
              }
            }
            if (!response.ok) {
              const errorText = await response.text();
              throw new Error(`Token exchange failed: ${errorText}`);
            }
            const data = await response.json();
            console.debug("[IAMService._handleNativeCallback] Token exchange successful");
            const tokens = {
              accessToken: data.access_token,
              refreshToken: data.refresh_token,
              idToken: data.id_token,
              doken: data.doken,
              // Tide doken for encryption/decryption
              expiresAt: Date.now() + data.expires_in * 1e3
            };
            await adapter.saveTokens(tokens);
            this._nativeTokens = tokens;
            this._nativeDoken = data.doken;
            this._nativeDokenParsed = data.doken ? this._parseToken(data.doken) : null;
            this._nativeAuthenticated = true;
            this._nativeCallbackProcessing = false;
            this._emit("authSuccess");
            console.debug("[IAMService._handleNativeCallback] Native auth complete, returnUrl:", returnUrl);
          } catch (err2) {
            console.error("[IAMService._handleNativeCallback] Token exchange error:", err2);
            this._nativeAuthenticated = false;
            this._nativeCallbackProcessing = false;
            this._emit("authError", err2);
          }
        }
        /**
         * Refresh native token using refresh token.
         * @private
         * @param {string} refreshToken - The refresh token
         * @returns {Promise<Object>} New token data
         */
        async _refreshNativeToken(refreshToken) {
          const { authServerUrl, realm, clientId } = this._getNativeOIDCConfig();
          const tokenUrl = `${authServerUrl}/realms/${encodeURIComponent(realm)}/protocol/openid-connect/token`;
          const body = new URLSearchParams({
            grant_type: "refresh_token",
            client_id: clientId,
            refresh_token: refreshToken
          });
          const response = await fetch(tokenUrl, {
            method: "POST",
            headers: {
              "Content-Type": "application/x-www-form-urlencoded"
            },
            body: body.toString()
          });
          if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Token refresh failed: ${errorText}`);
          }
          const data = await response.json();
          if (data.doken) {
            this._nativeDoken = data.doken;
            this._nativeDokenParsed = this._parseToken(data.doken);
            console.debug("[IAMService] Updated doken from token refresh");
          }
          return {
            accessToken: data.access_token,
            refreshToken: data.refresh_token,
            idToken: data.id_token,
            doken: data.doken,
            expiresAt: Date.now() + data.expires_in * 1e3
          };
        }
        // ---------------------------------------------------------------------------
        // NATIVE MODE ENCRYPTION SUPPORT (private helpers)
        // ---------------------------------------------------------------------------
        /**
         * Initialize the native RequestEnclave for encryption/decryption.
         * @private
         * @param {string} voucherDataUrl - Pre-fetched voucher as data URL
         */
        _initNativeRequestEnclave(voucherDataUrl) {
          if (!this._nativeDoken) {
            throw new Error("[IAMService] No doken available for encryption - user must be authenticated with Tide");
          }
          if (!this._nativeDokenParsed) {
            throw new Error("[IAMService] Doken not parsed");
          }
          const encryptionConfig = this._getNativeEncryptionConfig();
          if (!encryptionConfig || !encryptionConfig.vendorId || !encryptionConfig.clientOriginAuth) {
            throw new Error("[IAMService] Native encryption requires vendorId and client-origin-auth-{origin} in config");
          }
          if (this._nativeRequestEnclave) {
            console.debug("[IAMService] Reusing existing RequestEnclave");
            return;
          }
          const homeOrkOrigin = this._nativeDokenParsed["t.uho"] || encryptionConfig.homeOrkUrl;
          if (!homeOrkOrigin) {
            throw new Error("[IAMService] Home ORK URL not available - check doken or config.homeOrkUrl");
          }
          console.debug("[IAMService] Initializing native RequestEnclave", {
            homeOrkOrigin,
            vendorId: encryptionConfig.vendorId,
            voucherURL: voucherDataUrl
          });
          this._nativeRequestEnclave = new RequestEnclave({
            homeOrkOrigin,
            signed_client_origin: encryptionConfig.clientOriginAuth,
            vendorId: encryptionConfig.vendorId,
            voucherURL: voucherDataUrl,
            isRunningLocal: false
          }).init({
            doken: this._nativeDoken,
            dokenRefreshCallback: async () => {
              await this.forceUpdateToken();
              if (!this._nativeDoken) {
                throw new Error("[IAMService] No doken available after token refresh");
              }
              return this._nativeDoken;
            },
            requireReloginCallback: async () => {
              console.warn("[IAMService] Re-authentication required for encryption");
              this._emit("authError", new Error("Re-authentication required"));
            }
          });
        }
        /**
         * Build the encryption page URL for external browser.
         * This page is hosted on the TideCloak server and has session cookies.
         * @private
         * @param {string} operation - 'encrypt' or 'decrypt'
         * @param {string} requestId - Unique request ID
         * @param {string} dataBase64 - Base64-encoded data to process
         * @param {string} tagsJson - JSON-encoded tags array
         * @param {string} callbackUrl - URL to redirect with result
         * @returns {string} URL to open in external browser
         */
        _buildEncryptionPageUrl(operation, requestId, dataBase64, tagsJson, callbackUrl) {
          const { authServerUrl, realm, clientId } = this._getNativeOIDCConfig();
          const encryptionConfig = this._getNativeEncryptionConfig();
          const baseUrl = `${authServerUrl}/realms/${encodeURIComponent(realm)}/tide-encrypt`;
          const url = new URL(baseUrl);
          url.searchParams.set("operation", operation);
          url.searchParams.set("requestId", requestId);
          url.searchParams.set("data", dataBase64);
          url.searchParams.set("tags", tagsJson);
          url.searchParams.set("callback", callbackUrl);
          url.searchParams.set("vendorId", (encryptionConfig === null || encryptionConfig === void 0 ? void 0 : encryptionConfig.vendorId) || "");
          url.searchParams.set("clientId", clientId);
          return url.toString();
        }
        /**
         * Perform an encryption operation via external browser.
         * @private
         * @param {'encrypt' | 'decrypt'} operation - The operation to perform
         * @param {string} dataBase64 - Base64-encoded data to process
         * @param {string[]} tags - Tags for the operation
         * @returns {Promise<string>} Base64-encoded result
         */
        async _doExternalBrowserOperation(operation, dataBase64, tags) {
          const adapter = this._nativeAdapter;
          const requestId = `${operation}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
          let callbackUrl;
          if (adapter.getEncryptionRedirectUri) {
            callbackUrl = await Promise.resolve(adapter.getEncryptionRedirectUri());
          } else {
            const authRedirectUri = await Promise.resolve(adapter.getRedirectUri());
            if (authRedirectUri.endsWith("/callback")) {
              callbackUrl = authRedirectUri.replace("/callback", "/encrypt/callback");
            } else {
              callbackUrl = authRedirectUri + "/encrypt/callback";
            }
          }
          const tagsJson = JSON.stringify(tags);
          const encryptionUrl = this._buildEncryptionPageUrl(operation, requestId, dataBase64, tagsJson, callbackUrl);
          console.debug(`[IAMService] Opening external browser for ${operation}:`, {
            requestId,
            callbackUrl,
            urlLength: encryptionUrl.length
          });
          const resultPromise = new Promise((resolve, reject) => {
            this._pendingEncryptionRequests.set(requestId, { resolve, reject });
            const timeout = setTimeout(() => {
              if (this._pendingEncryptionRequests.has(requestId)) {
                this._pendingEncryptionRequests.delete(requestId);
                reject(new Error(`Encryption ${operation} timed out after 60 seconds`));
              }
            }, 6e4);
            const pending = this._pendingEncryptionRequests.get(requestId);
            const originalResolve = pending.resolve;
            const originalReject = pending.reject;
            pending.resolve = (result) => {
              clearTimeout(timeout);
              originalResolve(result);
            };
            pending.reject = (error) => {
              clearTimeout(timeout);
              originalReject(error);
            };
          });
          await adapter.openExternalUrl(encryptionUrl);
          return resultPromise;
        }
        /**
         * Get the voucher URL for native mode.
         * @private
         * @returns {string} Voucher URL
         */
        _getNativeVoucherUrl() {
          var _a2;
          if (!((_a2 = this._nativeTokens) === null || _a2 === void 0 ? void 0 : _a2.accessToken)) {
            throw new Error("[IAMService] No access token available for voucher URL");
          }
          const tokenPayload = this._parseToken(this._nativeTokens.accessToken);
          if (!tokenPayload) {
            throw new Error("[IAMService] Failed to parse access token for voucher URL");
          }
          const sid = tokenPayload.sid;
          if (!sid) {
            throw new Error("[IAMService] No session ID in access token for voucher URL");
          }
          const { authServerUrl, realm } = this._getNativeOIDCConfig();
          return `${authServerUrl}/realms/${encodeURIComponent(realm)}/tidevouchers/fromUserSession?sessionId=${encodeURIComponent(sid)}`;
        }
        /**
         * Check if user has a realm role (native mode helper).
         * @private
         * @param {string} role - Role to check
         * @returns {boolean}
         */
        _nativeHasRealmRole(role) {
          var _a2, _b;
          if (!((_a2 = this._nativeTokens) === null || _a2 === void 0 ? void 0 : _a2.accessToken))
            return false;
          try {
            const payload = this._parseToken(this._nativeTokens.accessToken);
            const realmRoles = ((_b = payload === null || payload === void 0 ? void 0 : payload.realm_access) === null || _b === void 0 ? void 0 : _b.roles) || [];
            return realmRoles.includes(role);
          } catch (e) {
            return false;
          }
        }
        /**
         * Native mode encryption using RequestEnclave.
         * Uses either a pre-fetched voucher (as data URL) or the live voucherURL
         * that the ORK iframe will fetch with session cookies.
         * @private
         * @param {{ data: string | Uint8Array, tags: string[] }[]} toEncrypt
         * @returns {Promise<(string | Uint8Array)[]>}
         */
        async _nativeEncrypt(toEncrypt) {
          await this.updateIAMToken();
          if (!Array.isArray(toEncrypt)) {
            throw new Error("Pass array as parameter");
          }
          if (!this._nativeAuthenticated) {
            throw new Error("Not authenticated");
          }
          const dataToSend = toEncrypt.map((e) => {
            if (typeof e !== "object" || e === null) {
              throw new Error("All entries must be an object to encrypt");
            }
            for (const property of ["data", "tags"]) {
              if (!e[property]) {
                throw new Error(`The object is missing the required '${property}' property.`);
              }
            }
            if (!Array.isArray(e.tags)) {
              throw new Error("tags must be provided as a string array");
            }
            if (typeof e.data !== "string" && !(e.data instanceof Uint8Array)) {
              throw new Error("data must be provided as string or Uint8Array");
            }
            for (const tag of e.tags) {
              if (typeof tag !== "string") {
                throw new Error("tags must be provided as an array of strings");
              }
              const tagAccess = this._nativeHasRealmRole(`_tide_${tag}.selfencrypt`);
              if (!tagAccess) {
                throw new Error(`User has not been given any access to '${tag}'`);
              }
            }
            return {
              data: typeof e.data === "string" ? this._stringToUint8Array(e.data) : e.data,
              tags: e.tags,
              isRaw: typeof e.data === "string" ? false : true
            };
          });
          const voucherUrl = this._getNativeVoucherUrl();
          console.debug("[IAMService._nativeEncrypt] Using voucherURL:", voucherUrl);
          this._initNativeRequestEnclave(voucherUrl);
          const encrypted = await this._nativeRequestEnclave.encrypt(dataToSend);
          return encrypted.map((cipher, i) => dataToSend[i].isRaw ? cipher : this._bytesToBase64(cipher));
        }
        /**
         * Native mode decryption using RequestEnclave.
         * Uses either a pre-fetched voucher (as data URL) or the live voucherURL
         * that the ORK iframe will fetch with session cookies.
         * @private
         * @param {{ encrypted: string | Uint8Array, tags: string[] }[]} toDecrypt
         * @returns {Promise<(string | Uint8Array)[]>}
         */
        async _nativeDecrypt(toDecrypt) {
          await this.updateIAMToken();
          if (!Array.isArray(toDecrypt)) {
            throw new Error("Pass array as parameter");
          }
          if (!this._nativeAuthenticated) {
            throw new Error("Not authenticated");
          }
          const dataToSend = toDecrypt.map((e) => {
            if (typeof e !== "object" || e === null) {
              throw new Error("All entries must be an object to decrypt");
            }
            for (const property of ["encrypted", "tags"]) {
              if (!e[property]) {
                throw new Error(`The object is missing the required '${property}' property.`);
              }
            }
            if (!Array.isArray(e.tags)) {
              throw new Error("tags must be provided as a string array");
            }
            if (typeof e.encrypted !== "string" && !(e.encrypted instanceof Uint8Array)) {
              throw new Error("encrypted must be provided as string or Uint8Array");
            }
            for (const tag of e.tags) {
              if (typeof tag !== "string") {
                throw new Error("tags must be provided as an array of strings");
              }
              const tagAccess = this._nativeHasRealmRole(`_tide_${tag}.selfdecrypt`);
              if (!tagAccess) {
                throw new Error(`User has not been given any access to '${tag}'`);
              }
            }
            return {
              encrypted: typeof e.encrypted === "string" ? this._base64ToBytes(e.encrypted) : e.encrypted,
              tags: e.tags,
              isRaw: typeof e.encrypted === "string" ? false : true
            };
          });
          const voucherUrl = this._getNativeVoucherUrl();
          console.debug("[IAMService._nativeDecrypt] Using voucherURL:", voucherUrl);
          this._initNativeRequestEnclave(voucherUrl);
          const decrypted = await this._nativeRequestEnclave.decrypt(dataToSend);
          return decrypted.map((d, i) => dataToSend[i].isRaw ? d : this._stringFromUint8Array(d));
        }
        /**
         * Convert string to Uint8Array.
         * @private
         */
        _stringToUint8Array(str) {
          return new TextEncoder().encode(str);
        }
        /**
         * Convert Uint8Array to string.
         * @private
         */
        _stringFromUint8Array(bytes) {
          return new TextDecoder("utf-8").decode(bytes);
        }
        /**
         * Convert bytes to base64.
         * @private
         */
        _bytesToBase64(bytes) {
          const binString = String.fromCodePoint(...bytes);
          return btoa(binString);
        }
        /**
         * Convert base64 to bytes.
         * @private
         */
        _base64ToBytes(base64) {
          const binString = atob(base64);
          const len = binString.length;
          const bytes = new Uint8Array(len);
          for (let i = 0; i < len; i++) {
            bytes[i] = binString.codePointAt(i);
          }
          return bytes;
        }
        /**
         * Parse a JWT token and return its payload.
         * @private
         * @param {string} token - JWT token string
         * @returns {Object|null} Parsed token payload or null on error
         */
        _parseToken(token) {
          if (!token)
            return null;
          try {
            const payload = JSON.parse(atob(token.split(".")[1]));
            return payload;
          } catch (e) {
            console.error("[IAMService] Failed to parse token:", e);
            return null;
          }
        }
        /**
         * Cleanup native mode resources.
         */
        destroy() {
          if (this._nativeCallbackUnsubscribe) {
            this._nativeCallbackUnsubscribe();
            this._nativeCallbackUnsubscribe = null;
          }
          if (this._nativeEncryptionCallbackUnsubscribe) {
            this._nativeEncryptionCallbackUnsubscribe();
            this._nativeEncryptionCallbackUnsubscribe = null;
          }
          for (const [requestId, pending] of this._pendingEncryptionRequests) {
            pending.reject(new Error("IAMService destroyed"));
          }
          this._pendingEncryptionRequests.clear();
          if (this._nativeRequestEnclave) {
            try {
              this._nativeRequestEnclave.close();
            } catch (e) {
              console.debug("[IAMService] Error closing request enclave:", e);
            }
            this._nativeRequestEnclave = null;
          }
        }
      };
      IAMServiceInstance = new IAMService();
      IAMService_default = IAMServiceInstance;
    }
  });

  // node_modules/@tidecloak/js/dist/cjs/src/AdminAPI.js
  var AdminAPI, adminAPI, AdminAPI_default;
  var init_AdminAPI = __esm({
    "node_modules/@tidecloak/js/dist/cjs/src/AdminAPI.js"() {
      init_IAMService();
      AdminAPI = class {
        constructor(realm) {
          this.realm = realm;
        }
        /**
         * Set the realm for API calls
         */
        setRealm(realm) {
          this.realm = realm;
        }
        /**
         * Get the current realm
         */
        getRealm() {
          if (this.realm)
            return this.realm;
          const config = IAMService_default.getConfig();
          return (config === null || config === void 0 ? void 0 : config.realm) || "master";
        }
        /**
         * Make an authenticated fetch request
         */
        async fetch(endpoint, options = {}) {
          const token = await IAMService_default.getToken();
          const baseURL = IAMService_default.getBaseUrl();
          const url = endpoint.startsWith("http") ? endpoint : `${baseURL}${endpoint}`;
          const response = await fetch(url, {
            ...options,
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${token}`,
              ...options.headers
            }
          });
          if (!response.ok) {
            const errorText = await response.text().catch(() => "");
            throw new Error(`API error ${response.status}: ${errorText || response.statusText}`);
          }
          const text = await response.text();
          return text ? JSON.parse(text) : null;
        }
        /**
         * Make an authenticated fetch request with FormData (no Content-Type header)
         */
        async fetchWithFormData(endpoint, formData) {
          const token = await IAMService_default.getToken();
          const baseURL = IAMService_default.getBaseUrl();
          const url = endpoint.startsWith("http") ? endpoint : `${baseURL}${endpoint}`;
          const response = await fetch(url, {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${token}`
            },
            body: formData
          });
          if (!response.ok) {
            const errorText = await response.text().catch(() => "");
            throw new Error(`API error ${response.status}: ${errorText || response.statusText}`);
          }
          const text = await response.text();
          return text ? JSON.parse(text) : null;
        }
        // ==========================================================================
        // Roles
        // ==========================================================================
        async getRoles() {
          const realm = this.getRealm();
          return this.fetch(`/admin/realms/${realm}/roles`);
        }
        async getRole(roleName) {
          const realm = this.getRealm();
          return this.fetch(`/admin/realms/${realm}/roles/${encodeURIComponent(roleName)}`);
        }
        async createRole(role) {
          const realm = this.getRealm();
          return this.fetch(`/admin/realms/${realm}/roles`, {
            method: "POST",
            body: JSON.stringify(role)
          });
        }
        async updateRole(roleName, role) {
          const realm = this.getRealm();
          return this.fetch(`/admin/realms/${realm}/roles/${encodeURIComponent(roleName)}`, {
            method: "PUT",
            body: JSON.stringify(role)
          });
        }
        async deleteRole(roleName) {
          const realm = this.getRealm();
          return this.fetch(`/admin/realms/${realm}/roles/${encodeURIComponent(roleName)}`, {
            method: "DELETE"
          });
        }
        // ==========================================================================
        // Client Roles
        // ==========================================================================
        /**
         * Get the client UUID from the client_id (resource) in the config
         */
        async getClientUUID(clientId) {
          if (!clientId) {
            const config = IAMService_default.getConfig();
            clientId = (config === null || config === void 0 ? void 0 : config.resource) || (config === null || config === void 0 ? void 0 : config.clientId);
          }
          if (!clientId) {
            throw new Error("No client ID available");
          }
          const realm = this.getRealm();
          const clients = await this.fetch(`/admin/realms/${realm}/clients?clientId=${encodeURIComponent(clientId)}`);
          if (!clients || clients.length === 0) {
            throw new Error(`Client not found: ${clientId}`);
          }
          return clients[0].id;
        }
        async getClientRoles(clientId) {
          const realm = this.getRealm();
          const clientUUID = await this.getClientUUID(clientId);
          return this.fetch(`/admin/realms/${realm}/clients/${clientUUID}/roles`);
        }
        async getClientRole(roleName, clientId) {
          const realm = this.getRealm();
          const clientUUID = await this.getClientUUID(clientId);
          return this.fetch(`/admin/realms/${realm}/clients/${clientUUID}/roles/${encodeURIComponent(roleName)}`);
        }
        async createClientRole(role, clientId) {
          const realm = this.getRealm();
          const clientUUID = await this.getClientUUID(clientId);
          return this.fetch(`/admin/realms/${realm}/clients/${clientUUID}/roles`, {
            method: "POST",
            body: JSON.stringify(role)
          });
        }
        async updateClientRole(roleName, role, clientId) {
          const realm = this.getRealm();
          const clientUUID = await this.getClientUUID(clientId);
          return this.fetch(`/admin/realms/${realm}/clients/${clientUUID}/roles/${encodeURIComponent(roleName)}`, {
            method: "PUT",
            body: JSON.stringify(role)
          });
        }
        async deleteClientRole(roleName, clientId) {
          const realm = this.getRealm();
          const clientUUID = await this.getClientUUID(clientId);
          return this.fetch(`/admin/realms/${realm}/clients/${clientUUID}/roles/${encodeURIComponent(roleName)}`, {
            method: "DELETE"
          });
        }
        // ==========================================================================
        // Users
        // ==========================================================================
        async getUsers(params = {}) {
          const realm = this.getRealm();
          const query = new URLSearchParams();
          if (params.first !== void 0)
            query.set("first", String(params.first));
          if (params.max !== void 0)
            query.set("max", String(params.max));
          if (params.search)
            query.set("search", params.search);
          const qs = query.toString();
          return this.fetch(`/admin/realms/${realm}/users${qs ? `?${qs}` : ""}`);
        }
        async getUser(userId) {
          const realm = this.getRealm();
          return this.fetch(`/admin/realms/${realm}/users/${userId}`);
        }
        async createUser(user) {
          const realm = this.getRealm();
          return this.fetch(`/admin/realms/${realm}/users`, {
            method: "POST",
            body: JSON.stringify(user)
          });
        }
        async updateUser(userId, user) {
          const realm = this.getRealm();
          return this.fetch(`/admin/realms/${realm}/users/${userId}`, {
            method: "PUT",
            body: JSON.stringify(user)
          });
        }
        async deleteUser(userId) {
          const realm = this.getRealm();
          return this.fetch(`/admin/realms/${realm}/users/${userId}`, {
            method: "DELETE"
          });
        }
        async setUserEnabled(userId, enabled) {
          const realm = this.getRealm();
          return this.fetch(`/admin/realms/${realm}/users/${userId}`, {
            method: "PUT",
            body: JSON.stringify({ enabled })
          });
        }
        /**
         * Get a Tide link URL for a user to link their Tide account
         * @param {string} userId - The user ID
         * @param {string} redirectUri - The redirect URI after linking
         * @param {number} [lifespan=43200] - Link lifespan in seconds (default: 12 hours)
         * @returns {Promise<string>} The Tide link URL
         */
        async getTideLinkUrl(userId, redirectUri, lifespan = 43200) {
          const token = await IAMService_default.getToken();
          const baseURL = IAMService_default.getBaseUrl();
          const realm = this.getRealm();
          const config = IAMService_default.getConfig();
          const clientId = (config === null || config === void 0 ? void 0 : config.resource) || (config === null || config === void 0 ? void 0 : config.clientId);
          const params = new URLSearchParams({
            userId,
            lifespan: String(lifespan),
            redirect_uri: redirectUri,
            client_id: clientId
          });
          const url = `${baseURL}/admin/realms/${realm}/tideAdminResources/get-required-action-link?${params.toString()}`;
          const response = await fetch(url, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify(["link-tide-account-action"])
          });
          if (!response.ok) {
            const errorText = await response.text().catch(() => "");
            throw new Error(`API error ${response.status}: ${errorText || response.statusText}`);
          }
          return response.text();
        }
        // ==========================================================================
        // User Roles
        // ==========================================================================
        async getUserRoles(userId) {
          const realm = this.getRealm();
          return this.fetch(`/admin/realms/${realm}/users/${userId}/role-mappings/realm`);
        }
        async addUserRoles(userId, roles) {
          const realm = this.getRealm();
          return this.fetch(`/admin/realms/${realm}/users/${userId}/role-mappings/realm`, {
            method: "POST",
            body: JSON.stringify(roles)
          });
        }
        async removeUserRoles(userId, roles) {
          const realm = this.getRealm();
          return this.fetch(`/admin/realms/${realm}/users/${userId}/role-mappings/realm`, {
            method: "DELETE",
            body: JSON.stringify(roles)
          });
        }
        // ==========================================================================
        // Policy Templates (Tide Admin) - Read only, templates managed elsewhere
        // ==========================================================================
        async getTemplates() {
          const realm = this.getRealm();
          try {
            return await this.fetch(`/admin/realms/${realm}/tide-admin/policy-templates`);
          } catch {
            return [];
          }
        }
        // ==========================================================================
        // Change Sets / Approvals (Tide Admin)
        // ==========================================================================
        /**
         * Get pending user change requests
         * @returns {Promise<Array>} Array of user change request objects
         */
        async getUserChangeRequests() {
          const realm = this.getRealm();
          try {
            const data = await this.fetch(`/admin/realms/${realm}/tide-admin/change-set/users/requests`);
            return (data || []).map((d) => ({
              ...d,
              changeSetId: d.draftRecordId,
              changeSetType: d.changeSetType,
              actionType: d.actionType
            }));
          } catch {
            return [];
          }
        }
        /**
         * Get pending role change requests
         * @returns {Promise<Array>} Array of role change request objects
         */
        async getRoleChangeRequests() {
          const realm = this.getRealm();
          try {
            const data = await this.fetch(`/admin/realms/${realm}/tide-admin/change-set/roles/requests`);
            return (data || []).map((d) => ({
              ...d,
              changeSetId: d.draftRecordId,
              changeSetType: d.changeSetType,
              actionType: d.actionType
            }));
          } catch {
            return [];
          }
        }
        /**
         * Get all pending change sets (users + roles)
         * @deprecated Use getUserChangeRequests() and getRoleChangeRequests() separately
         */
        async getPendingChangeSets() {
          const [users, roles] = await Promise.all([
            this.getUserChangeRequests(),
            this.getRoleChangeRequests()
          ]);
          return [...users, ...roles];
        }
        /**
         * Add approval to a change request
         * @param {Object} changeSet - Change set object with changeSetId, actionType, changeSetType
         */
        async approveChangeSet(changeSet) {
          const realm = this.getRealm();
          const formData = new FormData();
          formData.append("changeSetId", changeSet.changeSetId);
          formData.append("actionType", changeSet.actionType);
          formData.append("changeSetType", changeSet.changeSetType);
          return this.fetchWithFormData(`/admin/realms/${realm}/tideAdminResources/add-review`, formData);
        }
        /**
         * Add rejection to a change request
         * @param {Object} changeSet - Change set object with changeSetId, actionType, changeSetType
         */
        async rejectChangeSet(changeSet) {
          const realm = this.getRealm();
          const formData = new FormData();
          formData.append("changeSetId", changeSet.changeSetId);
          formData.append("actionType", changeSet.actionType);
          formData.append("changeSetType", changeSet.changeSetType);
          return this.fetchWithFormData(`/admin/realms/${realm}/tideAdminResources/add-rejection`, formData);
        }
        /**
         * Commit a change request
         * @param {Object} changeSet - Change set object with changeSetId, actionType, changeSetType
         */
        async commitChangeSet(changeSet) {
          const realm = this.getRealm();
          return this.fetch(`/admin/realms/${realm}/tide-admin/change-set/commit`, {
            method: "POST",
            body: JSON.stringify({
              changeSetId: changeSet.changeSetId,
              actionType: changeSet.actionType,
              changeSetType: changeSet.changeSetType
            })
          });
        }
        /**
         * Cancel a change request
         * @param {Object} changeSet - Change set object with changeSetId, actionType, changeSetType
         */
        async cancelChangeSet(changeSet) {
          const realm = this.getRealm();
          return this.fetch(`/admin/realms/${realm}/tide-admin/change-set/cancel`, {
            method: "POST",
            body: JSON.stringify({
              changeSetId: changeSet.changeSetId,
              actionType: changeSet.actionType,
              changeSetType: changeSet.changeSetType
            })
          });
        }
        /**
         * Get raw change set requests for signing
         * @param {Object} changeSet - Change set object with changeSetId, actionType, changeSetType
         * @returns {Promise<Array>} Array of raw change set responses for signing
         */
        async getRawChangeSetRequest(changeSet) {
          const realm = this.getRealm();
          return this.fetch(`/admin/realms/${realm}/tide-admin/change-set/sign/batch`, {
            method: "POST",
            body: JSON.stringify({ changeSets: [changeSet] })
          });
        }
        /**
         * Add approval with a signed request
         * @param {Object} changeSet - Change set object with changeSetId, actionType, changeSetType
         * @param {string} signedRequest - The signed request string
         */
        async approveChangeSetWithSignature(changeSet, signedRequest) {
          const realm = this.getRealm();
          const formData = new FormData();
          formData.append("changeSetId", changeSet.changeSetId);
          formData.append("actionType", changeSet.actionType);
          formData.append("changeSetType", changeSet.changeSetType);
          formData.append("requests", signedRequest);
          return this.fetchWithFormData(`/admin/realms/${realm}/tideAdminResources/add-review`, formData);
        }
        // ==========================================================================
        // Logs
        // ==========================================================================
        async getAccessLogs(params = {}) {
          const realm = this.getRealm();
          const query = new URLSearchParams();
          if (params.first !== void 0)
            query.set("first", String(params.first));
          if (params.max !== void 0)
            query.set("max", String(params.max));
          const qs = query.toString();
          return this.fetch(`/admin/realms/${realm}/events${qs ? `?${qs}` : ""}`);
        }
      };
      adminAPI = new AdminAPI();
      AdminAPI_default = adminAPI;
    }
  });

  // node_modules/@tidecloak/js/dist/cjs/src/index.js
  var src_exports = {};
  __export(src_exports, {
    AdminAPI: () => AdminAPI_default,
    AdminAPIClass: () => AdminAPI,
    ApprovalEnclaveNew: () => ApprovalEnclaveNew,
    IAMService: () => IAMService_default,
    Models: () => Models_exports,
    RequestEnclave: () => RequestEnclave,
    TideCloak: () => tidecloak_default,
    Tools: () => Tools_exports
  });
  var init_src = __esm({
    "node_modules/@tidecloak/js/dist/cjs/src/index.js"() {
      init_IAMService();
      init_tidecloak();
      init_tidecloak();
      init_dist();
      init_AdminAPI();
    }
  });

  // src/tide-entry.js
  var require_tide_entry = __commonJS({
    "src/tide-entry.js"(exports, module) {
      var tidecloakJS = (init_src(), __toCommonJS(src_exports));
      module.exports = {
        IAMService: tidecloakJS.IAMService,
        Models: tidecloakJS.Models,
        Tools: tidecloakJS.Tools,
        TideCloak: tidecloakJS.TideCloak
      };
    }
  });
  return require_tide_entry();
})();
