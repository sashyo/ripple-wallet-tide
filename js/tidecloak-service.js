/**
 * AngularJS service wrapping TideCloak IAMService.
 *
 * Provides authentication (threshold PRISM login), role checks (UI gating only),
 * and E2EE self-encryption for wallet secrets.
 *
 * Requires: lib/tidecloak-bundle.js loaded first (exposes window.TideSDK).
 */

walletApp.factory('TideCloakService', ['$rootScope', '$q', function ($rootScope, $q) {
  // TideSDK.IAMService is already a singleton instance (not a class).
  // No getInstance() call needed — it IS the instance.
  var iam = TideSDK.IAMService;
  var _authenticated = false;
  var _initialized = false;
  var _userInfo = null;

  var service = {
    authenticated: false,
    initialized: false,
    username: null,
    roles: [],

    /**
     * Initialize IAMService from tidecloak.json config.
     * Returns a promise that resolves when init is complete.
     */
    init: function () {
      var deferred = $q.defer();

      // Fetch config from tidecloak.json in the app root
      var xhr = new XMLHttpRequest();
      xhr.open('GET', 'tidecloak.json', true);
      xhr.onload = function () {
        if (xhr.status !== 200) {
          console.error('[TideCloak] Failed to load tidecloak.json:', xhr.status);
          deferred.reject('Failed to load tidecloak.json');
          return;
        }

        try {
          var config = JSON.parse(xhr.responseText);
        } catch (e) {
          console.error('[TideCloak] Invalid tidecloak.json:', e);
          deferred.reject('Invalid tidecloak.json');
          return;
        }

        // Pass the full adapter JSON — IAMService.loadConfig reads
        // config["auth-server-url"], config.realm, config.resource, etc.
        // Set redirectUri to app root (this is a single-page static app, no /auth/redirect route)
        config.redirectUri = window.location.origin + window.location.pathname;
        iam.initIAM(config).then(function () {
          _initialized = true;
          service.initialized = true;

          if (iam.isLoggedIn && iam.isLoggedIn()) {
            _authenticated = true;
            service.authenticated = true;
            service._updateUserInfo();
          }

          // Listen for token events
          if (iam.on) {
            iam.on('authRefreshSuccess', function () {
              service.authenticated = true;
              service._updateUserInfo();
              $rootScope.$applyAsync();
            });
            iam.on('authRefreshError', function () {
              service.authenticated = false;
              service.username = null;
              service.roles = [];
              $rootScope.$applyAsync();
            });
            iam.on('tokenExpired', function () {
              service.authenticated = false;
              service.username = null;
              service.roles = [];
              $rootScope.$applyAsync();
            });
          }

          $rootScope.$applyAsync();
          deferred.resolve();
        }).catch(function (err) {
          console.error('[TideCloak] Init failed:', err);
          _initialized = true;
          service.initialized = true;
          $rootScope.$applyAsync();
          deferred.resolve(); // resolve anyway so the app can show login
        });
      };
      xhr.onerror = function () {
        console.error('[TideCloak] Network error loading tidecloak.json');
        service.initialized = true;
        $rootScope.$applyAsync();
        deferred.reject('Network error');
      };
      xhr.send();

      return deferred.promise;
    },

    _updateUserInfo: function () {
      if (!iam) return;
      try {
        var token = iam.getTokenParsed ? iam.getTokenParsed() : null;
        if (token) {
          service.username = token.preferred_username || token.sub || 'User';
          service.roles = (token.realm_access && token.realm_access.roles) || [];
        }
      } catch (e) {
        // Token parsing not available; fall back
        service.username = 'User';
        service.roles = [];
      }
    },

    login: function () {
      if (!iam) return;
      iam.doLogin({ redirectUri: window.location.origin + window.location.pathname });
    },

    logout: function () {
      if (!iam) return;
      iam.doLogout({ redirectUri: window.location.origin + window.location.pathname });
    },

    /**
     * UI gating only - NOT real authorization.
     * Use server-side JWT verification for actual security.
     */
    hasRealmRole: function (role) {
      if (!iam || !iam.hasRealmRole) return false;
      return iam.hasRealmRole(role);
    },

    /**
     * Get the raw access token (for API calls with server-side verification).
     */
    getToken: function () {
      if (!iam || !iam.getToken) return null;
      return iam.getToken();
    },

    /**
     * E2EE self-encrypt a value. Requires _tide_{tag}.selfencrypt role.
     * Used to encrypt wallet secrets before storing them.
     */
    encrypt: function (tag, plaintext) {
      var deferred = $q.defer();
      if (!iam || !iam.doEncrypt) {
        deferred.reject('IAMService not initialized or E2EE not available');
        return deferred.promise;
      }
      iam.doEncrypt(tag, plaintext).then(function (ciphertext) {
        deferred.resolve(ciphertext);
      }).catch(function (err) {
        deferred.reject(err);
      });
      return deferred.promise;
    },

    /**
     * E2EE self-decrypt a value. Requires _tide_{tag}.selfdecrypt role.
     * Used to decrypt wallet secrets from storage.
     */
    decrypt: function (tag, ciphertext) {
      var deferred = $q.defer();
      if (!iam || !iam.doDecrypt) {
        deferred.reject('IAMService not initialized or E2EE not available');
        return deferred.promise;
      }
      iam.doDecrypt(tag, ciphertext).then(function (plaintext) {
        deferred.resolve(plaintext);
      }).catch(function (err) {
        deferred.reject(err);
      });
      return deferred.promise;
    }
  };

  return service;
}]);
