/* MarketView 2.6 - on-device encryption, API-key vault and biometric unlock.
 * Nothing in this file talks to any server.
 *
 *  Secure.crypto  AES-GCM-256 with a PBKDF2-SHA256 (310 000 rounds) passphrase key; passphrase envelopes for
 *                 encrypted backup files (optionally gzip-compressed before encryption).
 *  Secure.vault   the API-key vault: a random data key (DEK) encrypts the secrets; the DEK itself is wrapped
 *                 by the passphrase key and, optionally, by a key derived from the fingerprint / face credential
 *                 (WebAuthn PRF extension, where the browser supports it). Stored in localStorage 'fp_secure_v1'.
 *                 While unlocked the DEK lives only in memory; reload or "Lock" forgets it.
 *  Secure.bio     WebAuthn platform authenticator (fingerprint / Face ID / Windows Hello), userVerification
 *                 'required'. Device-bound record in localStorage 'fp_bio_v1' (never in backups). The assertion is
 *                 checked on the device: challenge, origin, rpId hash, user-present + user-verified flags and,
 *                 when the browser exposed the public key at enrolment, the signature itself.
 *                 Biometrics are always an add-on: the app PIN / vault passphrase keeps working as the fallback.
 */
((() => {
  'use strict';
  const SECURE_KEY = 'fp_secure_v1';
  const BIO_KEY = 'fp_bio_v1';
  const ITER = 310000;
  const cr = window.crypto || window.msCrypto;
  const subtle = cr && cr.subtle;
  const te = new TextEncoder();
  const td = new TextDecoder();

  // ---------- encoding helpers ----------
  function u8(x) { return x instanceof Uint8Array ? x : new Uint8Array(x); }
  function b64(buf) {
    const a = u8(buf);
    let s = '';
    const CH = 0x8000;
    for (let i = 0; i < a.length; i += CH) s += String.fromCharCode.apply(null, a.subarray(i, i + CH));
    return btoa(s);
  }
  function unb64(s) {
    const bin = atob(String(s || ''));
    const a = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);return a;
  }
  function b64url(buf) { return b64(buf).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64url(s) { s = String(s || '').replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return unb64(s); }
  function rand(n) { const a = new Uint8Array(n); cr.getRandomValues(a); return a; }
  function concat(a, b) { a = u8(a); b = u8(b); const o = new Uint8Array(a.length + b.length); o.set(a, 0); o.set(b, a.length); return o; }
  function eq(a, b) { a = u8(a); b = u8(b); if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; }
  function need() { if (!subtle) throw new Error('Encryption needs a secure page (https or localhost) and a modern browser'); }
  function sha256(bytes) { return subtle.digest('SHA-256', u8(bytes)); }
  function sha256Hex(str) { return sha256(te.encode(str)).then(h => { return Array.prototype.map.call(new Uint8Array(h), b => { return (`0${b.toString(16)}`).slice(-2); }).join(''); }); }

  // ---------- AES-GCM ----------
  function deriveKey(pass, salt, iter) {
    need();
    return subtle.importKey('raw', te.encode(String(pass)), { name: 'PBKDF2' }, false, ['deriveKey']).then(k => {
      return subtle.deriveKey({ name: 'PBKDF2', salt: u8(salt), iterations: iter || ITER, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
  }
  function importAes(raw) { need(); return subtle.importKey('raw', u8(raw), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']); }
  function aesEnc(key, bytes) {
    const iv = rand(12);
    return subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, u8(bytes)).then(ct => { return { iv: b64(iv), ct: b64(ct) }; });
  }
  function aesDec(key, box) {
    return subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, key, unb64(box.ct)).then(pt => { return new Uint8Array(pt); });
  }
  // gzip when the browser can (backups with documents get much smaller); plain otherwise
  function streamThrough(bytes, ctor) {
    const s = new Blob([bytes]).stream().pipeThrough(ctor);
    return new Response(s).arrayBuffer().then(b => { return new Uint8Array(b); });
  }
  function gzip(bytes) { if (typeof CompressionStream === 'undefined') return Promise.resolve(null); try { return streamThrough(bytes, new CompressionStream('gzip')).catch(() => { return null; }); } catch (e) { return Promise.resolve(null); } }
  function gunzip(bytes) { if (typeof DecompressionStream === 'undefined') return Promise.reject(new Error('This browser cannot unpack compressed backups')); return streamThrough(bytes, new DecompressionStream('gzip')); }

  // Passphrase envelope: { fmt:'dugar-enc', v:1, alg, kdf, iter, salt, iv, ct, z } (z = 'gzip' when compressed)
  function encryptText(text, pass, meta) {
    if (!pass || String(pass).length < 8) return Promise.reject(new Error('Use a passphrase of at least 8 characters'));
    const salt = rand(16);
    const raw = te.encode(String(text));
    return Promise.all([deriveKey(pass, salt, ITER), gzip(raw)]).then(r => {
      const z = r[1] && r[1].length < raw.length ? r[1] : null;
      return aesEnc(r[0], z || raw).then(box => {
        return Object.assign({ fmt: 'dugar-enc', v: 1, alg: 'AES-GCM-256', kdf: 'PBKDF2-SHA256', iter: ITER, salt: b64(salt), iv: box.iv, ct: box.ct, z: z ? 'gzip' : '' }, meta || {});
      });
    });
  }
  function decryptText(env, pass) {
    if (!isEnvelope(env)) return Promise.reject(new Error('Not an encrypted MarketView file'));
    return deriveKey(pass, unb64(env.salt), env.iter || ITER).then(k => { return aesDec(k, env); })
      .catch(() => { throw new Error('Wrong passphrase (or the file is damaged)'); })
      .then(pt => { return env.z === 'gzip' ? gunzip(pt) : pt; })
      .then(pt => { return td.decode(pt); });
  }
  function isEnvelope(o) { return !!(o && typeof o === 'object' && o.fmt === 'dugar-enc' && o.ct && o.iv && o.salt); }

  // ---------- API-key vault ----------
  // record: { v:1, created, iter, salt, wp:{iv,ct} (DEK under passphrase key), wb:{cred,salt,iv,ct}? (DEK under biometric PRF key), d:{iv,ct} }
  const mem = { dek: null, raw: null, data: null };
  function readRec() { try { const r = JSON.parse(localStorage.getItem(SECURE_KEY) || 'null'); return r && r.v && r.wp && r.d ? r : null; } catch (e) { return null; } }
  function writeRec(r) { localStorage.setItem(SECURE_KEY, JSON.stringify(r)); }
  function emptyData() { return { keys: [], dropbox: {} }; }
  function normData(d) { d = d && typeof d === 'object' ? d : {}; if (!Array.isArray(d.keys)) d.keys = []; if (!d.dropbox || typeof d.dropbox !== 'object') d.dropbox = {}; return d; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  const listeners = [];
  function emit() { listeners.forEach(f => { try { f(vaultApi.isUnlocked()); } catch (e) { } }); }
  function openWithRaw(raw, rec) {
    return importAes(raw).then(dek => {
      return aesDec(dek, rec.d).then(pt => {
        mem.dek = dek; mem.raw = u8(raw); mem.data = normData(JSON.parse(td.decode(pt))); emit(); return true;
      });
    });
  }
  var vaultApi = {
    exists: () => { return !!readRec(); },
    isUnlocked: () => { return !!mem.dek; },
    hasBio: () => {
      const r = readRec();
      const b = bioApi.info();
      return !!(r && r.wb && b && r.wb.cred === b.id);
    },
    onChange: f => { listeners.push(f); },
    setup: pass => {
      if (readRec()) return Promise.reject(new Error('A key vault already exists'));
      if (!pass || String(pass).length < 8) return Promise.reject(new Error('Use a passphrase of at least 8 characters'));
      const raw = rand(32);
      const salt = rand(16);
      return Promise.all([deriveKey(pass, salt, ITER), importAes(raw)]).then(k => {
        return Promise.all([aesEnc(k[0], raw), aesEnc(k[1], te.encode(JSON.stringify(emptyData())))]).then(b => {
          writeRec({ v: 1, created: Date.now(), iter: ITER, salt: b64(salt), wp: b[0], d: b[1] });
          mem.dek = k[1]; mem.raw = raw; mem.data = emptyData(); emit(); return true;
        });
      });
    },
    unlock: pass => {
      const rec = readRec(); if (!rec) return Promise.reject(new Error('No key vault on this device yet'));
      return deriveKey(pass, unb64(rec.salt), rec.iter || ITER).then(kek => { return aesDec(kek, rec.wp); })
        .catch(() => { throw new Error('Wrong passphrase'); })
        .then(raw => { return openWithRaw(raw, rec); });
    },
    // fingerprint / face: works only when the credential supports PRF and was linked to this vault
    unlockWithBio: () => {
      const rec = readRec(); if (!rec || !rec.wb) return Promise.reject(new Error('Fingerprint unlock is not linked to the key vault'));
      return bioApi.verify({ prfSalt: unb64(rec.wb.salt) }).then(r => {
        if (!r.prf) throw new Error('This browser did not return the fingerprint key; use the passphrase');
        return prfKey(r.prf).then(k => { return aesDec(k, rec.wb); }).catch(() => { throw new Error('Fingerprint key did not match; use the passphrase'); });
      }).then(raw => { return openWithRaw(raw, rec); });
    },
    lock: () => { mem.dek = null; mem.raw = null; mem.data = null; emit(); },
    get: () => { if (!mem.data) throw new Error('Key vault is locked'); return clone(mem.data); },
    put: data => {
      if (!mem.dek) return Promise.reject(new Error('Key vault is locked'));
      const rec = readRec(); if (!rec) return Promise.reject(new Error('Key vault missing'));
      data = normData(clone(data));
      return aesEnc(mem.dek, te.encode(JSON.stringify(data))).then(box => { rec.d = box; rec.updated = Date.now(); writeRec(rec); mem.data = data; emit(); return true; });
    },
    changePassphrase: pass => {
      if (!mem.raw) return Promise.reject(new Error('Unlock the key vault first'));
      if (!pass || String(pass).length < 8) return Promise.reject(new Error('Use a passphrase of at least 8 characters'));
      const rec = readRec();
      const salt = rand(16);
      return deriveKey(pass, salt, ITER).then(kek => { return aesEnc(kek, mem.raw); }).then(box => { rec.salt = b64(salt); rec.iter = ITER; rec.wp = box; writeRec(rec); return true; });
    },
    // link / unlink the fingerprint credential (needs the vault unlocked + PRF support)
    linkBio: () => {
      if (!mem.raw) return Promise.reject(new Error('Unlock the key vault first'));
      const b = bioApi.info(); if (!b) return Promise.reject(new Error('Turn on fingerprint / Face ID unlock first (Security)'));
      const salt = rand(32);
      return bioApi.verify({ prfSalt: salt }).then(r => {
        if (!r.prf) throw new Error('This browser / device cannot derive a key from the fingerprint (WebAuthn PRF). The passphrase stays in use.');
        return prfKey(r.prf).then(k => { return aesEnc(k, mem.raw); }).then(box => {
          const rec = readRec(); rec.wb = { cred: b.id, salt: b64(salt), iv: box.iv, ct: box.ct }; writeRec(rec); return true;
        });
      });
    },
    unlinkBio: () => { const rec = readRec(); if (rec && rec.wb) { delete rec.wb; writeRec(rec); } },
    // the encrypted record as-is (for encrypted backups: it stays protected by its own passphrase)
    exportRecord: () => { let r = readRec(); if (!r) return null; r = clone(r); delete r.wb; return r; },
    importRecord: r => {
      if (!r || !r.v || !r.wp || !r.d || !r.salt) throw new Error('Not a key-vault record');
      r = clone(r); delete r.wb; writeRec(r); vaultApi.lock(); return true;
    },
    reset: () => { localStorage.removeItem(SECURE_KEY); vaultApi.lock(); }
  };
  function prfKey(prfOut) {
    return subtle.importKey('raw', u8(prfOut), 'HKDF', false, ['deriveKey']).then(k => {
      return subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: te.encode('dugar-portfolio-vault'), info: te.encode('dek-wrap-v1') }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
  }

  // ---------- biometric unlock (WebAuthn platform authenticator) ----------
  function bioRec() { try { const r = JSON.parse(localStorage.getItem(BIO_KEY) || 'null'); return r && r.id ? r : null; } catch (e) { return null; } }
  function rpId() { return location.hostname; }
  function hasWebAuthn() { return !!(window.PublicKeyCredential && navigator.credentials && navigator.credentials.create && navigator.credentials.get && window.isSecureContext); }
  function friendly(e) {
    const n = e && e.name;
    if (n === 'NotAllowedError') return 'Fingerprint / Face ID was cancelled or timed out';
    if (n === 'InvalidStateError') return 'This device already has a credential for the app';
    if (n === 'NotSupportedError') return 'This device does not offer fingerprint / Face ID to websites';
    if (n === 'SecurityError') return 'Biometrics need the app opened from its https address';
    return (e && e.message) || 'Fingerprint / Face ID failed';
  }
  // DER ECDSA signature -> raw r||s (64 bytes) for WebCrypto
  function derToRaw(der) {
    der = u8(der);
    if (der[0] !== 0x30) return der;
    let i = 2;if (der[1] & 0x80) i = 2 + (der[1] & 0x7f);
    function int() { if (der[i] !== 0x02) throw new Error('bad sig'); const len = der[i + 1]; let v = der.subarray(i + 2, i + 2 + len); i += 2 + len; while (v.length > 32 && v[0] === 0) v = v.subarray(1); const o = new Uint8Array(32); o.set(v, 32 - v.length); return o; }
    const r = int();
    const s = int();
    return concat(r, s);
  }
  var bioApi = {
    info: bioRec,
    enrolled: () => { return !!bioRec(); },
    // true when the device has a fingerprint / face / PIN-backed platform authenticator usable by websites
    supported: () => {
      if (!hasWebAuthn()) return Promise.resolve(false);
      const f = window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable;
      if (!f) return Promise.resolve(false);
      return f.call(window.PublicKeyCredential).catch(() => { return false; });
    },
    enrol: opts => {
      opts = opts || {};
      if (!hasWebAuthn()) return Promise.reject(new Error('This browser does not support fingerprint / Face ID for websites'));
      const uid = rand(16);
      const challenge = rand(32);
      const pub = {
        rp: { name: 'Dugar Portfolio', id: rpId() },
        user: { id: uid, name: opts.userName || 'dugar-portfolio', displayName: opts.displayName || 'Dugar Portfolio (this device)' },
        challenge: challenge,
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged', requireResidentKey: false },
        timeout: 60000, attestation: 'none',
        extensions: { prf: {} }
      };
      const old = bioRec();
      if (old) pub.excludeCredentials = [{ type: 'public-key', id: unb64url(old.id), transports: ['internal'] }];
      return navigator.credentials.create({ publicKey: pub }).then(cred => {
        if (!cred) throw new Error('No credential created');
        const resp = cred.response;
        let pk = null;
        let alg = -7;
        try { if (resp.getPublicKey) { const k = resp.getPublicKey(); if (k) pk = b64(k); } } catch (e) { pk = null; }
        try { if (resp.getPublicKeyAlgorithm) alg = resp.getPublicKeyAlgorithm(); } catch (e) { }
        let ext = {};try { ext = cred.getClientExtensionResults() || {}; } catch (e) { }
        const rec = { id: b64url(cred.rawId), pk: pk, alg: alg, rpId: rpId(), created: Date.now(), prf: !!(ext.prf && ext.prf.enabled) };
        localStorage.setItem(BIO_KEY, JSON.stringify(rec));
        return rec;
      }, e => { throw new Error(friendly(e)); });
    },
    // resolves { ok:true, prf?:Uint8Array } after on-device checks; rejects with a readable message
    verify: opts => {
      opts = opts || {};
      const rec = bioRec(); if (!rec) return Promise.reject(new Error('Fingerprint / Face ID is not set up'));
      if (!hasWebAuthn()) return Promise.reject(new Error('This browser does not support fingerprint / Face ID'));
      const challenge = rand(32);
      const pub = { challenge: challenge, rpId: rec.rpId || rpId(), allowCredentials: [{ type: 'public-key', id: unb64url(rec.id), transports: ['internal', 'hybrid'] }], userVerification: 'required', timeout: 60000 };
      if (opts.prfSalt) pub.extensions = { prf: { eval: { first: u8(opts.prfSalt) } } };
      return navigator.credentials.get({ publicKey: pub }).then(a => {
        if (!a) throw new Error('No response from the authenticator');
        const r = a.response;
        const cdjRaw = u8(r.clientDataJSON);
        const auth = u8(r.authenticatorData);
        var cd;
        try { cd = JSON.parse(td.decode(cdjRaw)); } catch (e) { throw new Error('Bad authenticator response'); }
        if (cd.type !== 'webauthn.get') throw new Error('Bad authenticator response type');
        if (cd.challenge !== b64url(challenge)) throw new Error('Authenticator answered a different challenge');
        if (cd.origin !== location.origin) throw new Error('Authenticator origin mismatch');
        if (b64url(a.rawId) !== rec.id) throw new Error('Unexpected credential');
        if (auth.length < 37) throw new Error('Bad authenticator data');
        const flags = auth[32];
        if (!(flags & 0x01)) throw new Error('User presence not confirmed');
        if (!(flags & 0x04)) throw new Error('Fingerprint / face was not verified');
        return sha256(te.encode(rec.rpId || rpId())).then(h => {
          if (!eq(new Uint8Array(h), auth.subarray(0, 32))) throw new Error('Authenticator is for a different site');
          if (!rec.pk) return true;
          return sha256(cdjRaw).then(cdh => {
            const signed = concat(auth, new Uint8Array(cdh));
            const sig = u8(r.signature);
            if (rec.alg === -257) return subtle.importKey('spki', unb64(rec.pk), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']).then(k => { return subtle.verify('RSASSA-PKCS1-v1_5', k, sig, signed); });
            return subtle.importKey('spki', unb64(rec.pk), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']).then(k => { return subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, derToRaw(sig), signed); });
          });
        }).then(ok => {
          if (!ok) throw new Error('Fingerprint signature check failed');
          const out = { ok: true };
          let ext = {};
          try { ext = a.getClientExtensionResults() || {}; } catch (e) { }
          if (ext.prf && ext.prf.results && ext.prf.results.first) out.prf = u8(ext.prf.results.first);
          return out;
        });
      }, e => { throw new Error(friendly(e)); });
    },
    remove: () => { localStorage.removeItem(BIO_KEY); vaultApi.unlinkBio(); }
  };

  window.Secure = {
    crypto: { encryptText: encryptText, decryptText: decryptText, isEnvelope: isEnvelope, sha256Hex: sha256Hex, b64: b64, unb64: unb64, b64url: b64url, unb64url: unb64url, rand: rand, ITER: ITER,
      // 2.9.0: primitives for the account key ring + Drive sync envelope (js/account.js)
      deriveKey: deriveKey, importAes: importAes, aesEnc: aesEnc, aesDec: aesDec, gzip: gzip, gunzip: gunzip },
    vault: vaultApi,
    bio: bioApi
  };
}))();
