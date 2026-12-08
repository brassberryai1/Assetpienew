/* MarketView · app lock: PIN / fingerprint prompt, password prompt, masked values
 * Split from the old single js/app.js in 3.13. Classic script: its top-level functions and variables are globals shared with
 * the other js/app/*.js files (load order is in index.html; screens marked "on demand" are loaded by js/app/lazy.js). */
'use strict';
// ---------------- profiles (sensitive; optional PIN) ----------------
var unlockedUntil = 0;
document.addEventListener('visibilitychange', () => { if (document.hidden) unlockedUntil = Math.min(unlockedUntil, Date.now() + 60000); });
function bioAvailable() { return !!(window.Secure && Secure.bio.enrolled() && S.settings.pin && S.settings.pin.hash); }
function requirePin(reason, cb, o) {
  o = o || {};
  const rec = S.settings.pin;
  if (!rec || !rec.hash || (!o.pinOnly && Date.now() < unlockedUntil)) return cb();
  const ok = () => { unlockedUntil = Date.now() + 5 * 60000; cb(); };
  pinPrompt('Enter app PIN', reason, (pin, done) => {
    Vault.checkPin(pin, rec).then(good => {
      if (!good) return done('Wrong PIN');
      done(); ok();
    }).catch(e => { done(e.message); });
  }, { bio: !o.pinOnly && bioAvailable() ? () => { return Secure.bio.verify(); } : null, autoBio: true, bioDone: ok });
}
// opts: { bio: fn -> Promise (fingerprint / face), autoBio, bioDone, lockScreen (full screen, cannot be dismissed) }
function pinPrompt(title, sub, onEnter, opts) {
  opts = opts || {};
  const bg = document.createElement('div'); bg.className = `modal-bg${(opts.lockScreen ? ' lock-screen' : '')}`;
  bg.innerHTML = `<div class="modal pin-modal" role="dialog" aria-modal="true">${(opts.lockScreen ? '<img class="lock-logo" src="icons/icon-192.png" alt="">' : '<div class="pin-ic">🔒</div>')}<h3>${esc(title)}</h3><div class="hint">${esc(sub || '')}</div>${(opts.bio ? '<button class="btn block bio-btn" id="pinBio" type="button">👆 Use fingerprint / Face ID</button><div class="hint">or enter your PIN</div>' : '')}<input id="pinIn" type="password" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="••••" aria-label="PIN"><div class="pin-err" id="pinErr"></div><div class="row">${(opts.lockScreen ? '' : '<button class="btn ghost grow" id="pinCancel" type="button">Cancel</button>')}<button class="btn grow" id="pinOk" type="button">Unlock</button></div>${(opts.lockScreen ? '<div class="lock-help">Forgot the PIN? Clearing this site\'s data in the browser removes the lock and the data on this device; restore it from your backup.</div>' : '')}</div>`;
  document.body.appendChild(bg);
  const entry = { modal: true, close: () => { bg.remove(); } };
  if (!opts.lockScreen) sheetStack.push(entry);
  function close() { const i = sheetStack.indexOf(entry); if (i >= 0) sheetStack.splice(i, 1); bg.remove(); }
  const input = $('#pinIn', bg); setTimeout(() => { if (!opts.bio) input.focus(); }, 50);
  function go() {
    const v = input.value.trim(); if (!/^\d{4,8}$/.test(v)) { $('#pinErr', bg).textContent = 'PIN is 4–8 digits'; return; }
    $('#pinOk', bg).disabled = true;
    onEnter(v, err => { $('#pinOk', bg).disabled = false; if (err) { $('#pinErr', bg).textContent = err; input.value = ''; input.focus(); } else close(); });
  }
  let bioBusy = false;
  function tryBio(auto) {
    if (!opts.bio || bioBusy) return;
    bioBusy = true; $('#pinErr', bg).textContent = '';
    opts.bio().then(() => { bioBusy = false; close(); if (opts.bioDone) opts.bioDone(); }, e => {
      bioBusy = false;
      if (!document.body.contains(bg)) return;
      $('#pinErr', bg).textContent = auto && /cancel|timed out/i.test(e.message) ? 'Tap 👆 to try again, or enter your PIN' : e.message + ' · use your PIN';
      input.focus();
    });
  }
  if (opts.bio) { $('#pinBio', bg).onclick = () => { tryBio(false); }; if (opts.autoBio) setTimeout(() => { tryBio(true); }, 250); }
  $('#pinOk', bg).onclick = go;
  input.onkeydown = e => { if (e.key === 'Enter') go(); };
  if (!opts.lockScreen) { $('#pinCancel', bg).onclick = close; bg.onclick = e => { if (e.target === bg) close(); }; }
  return { close: close, el: bg };
}
// 2.6: optional lock when the app opens (and after 5 minutes in the background). PIN always works; fingerprint optional.
var appLocked = false, hiddenAt = 0;
function showAppLock() {
  if (appLocked || ACC || !(S.settings.lockOnOpen && S.settings.pin && S.settings.pin.hash)) return; // 2.9.0: the account sign-in replaces the PIN lock
  appLocked = true; document.body.classList.add('app-locked');
  const unlock = () => { appLocked = false; document.body.classList.remove('app-locked'); unlockedUntil = Date.now() + 5 * 60000; };
  pinPrompt(APP_NAME + ' is locked', bioAvailable() ? 'Use your fingerprint / Face ID or enter the app PIN' : 'Enter your app PIN', (pin, done) => {
    Vault.checkPin(pin, S.settings.pin).then(good => { if (!good) return done('Wrong PIN'); done(); unlock(); }).catch(e => { done(e.message); });
  }, { bio: bioAvailable() ? () => { return Secure.bio.verify(); } : null, autoBio: true, bioDone: unlock, lockScreen: true });
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hiddenAt = Date.now();
  else if (hiddenAt && Date.now() - hiddenAt > 5 * 60000 && S && S.settings.lockOnOpen) showAppLock();
});
// generic passphrase / text prompt. opts: { confirm, min, placeholder, bio, autoBio, bioDone, okText, note }
function passPrompt(title, sub, opts, onEnter) {
  opts = opts || {};
  const bg = document.createElement('div');bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal text-modal" role="dialog" aria-modal="true"><div class="pin-ic">🔑</div><h3>${esc(title)}</h3><div class="hint">${esc(sub || '')}</div>${(opts.bio ? '<button class="btn block bio-btn" id="ppBio" type="button">👆 Use fingerprint / Face ID</button>' : '')}<input id="ppIn" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(opts.placeholder || 'Passphrase')}" aria-label="Passphrase">${(opts.confirm ? '<input id="ppIn2" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Same passphrase again" aria-label="Confirm passphrase">' : '')}${(opts.note ? `<div class="hint">${esc(opts.note)}</div>` : '')}<div class="pin-err" id="ppErr"></div><div class="row"><button class="btn ghost grow" id="ppCancel" type="button">Cancel</button><button class="btn grow" id="ppOk" type="button">${esc(opts.okText || 'OK')}</button></div></div>`;
  document.body.appendChild(bg);
  const entry = { modal: true, close: () => { bg.remove(); } };
  sheetStack.push(entry);
  function close() { const i = sheetStack.indexOf(entry); if (i >= 0) sheetStack.splice(i, 1); bg.remove(); }
  const input = $('#ppIn', bg);
  const err = $('#ppErr', bg);
  setTimeout(() => { if (!opts.bio) input.focus(); }, 50);
  function go() {
    const v = input.value;
    const min = opts.min || 1;
    if (v.length < min) { err.textContent = `At least ${min} characters`; return; }
    if (opts.confirm && $('#ppIn2', bg).value !== v) { err.textContent = 'The two passphrases do not match'; return; }
    $('#ppOk', bg).disabled = true;err.textContent = '…';
    onEnter(v, e => { $('#ppOk', bg).disabled = false; if (e) { err.textContent = e; input.select(); } else close(); });
  }
  if (opts.bio) {
    const run = auto => { err.textContent = ''; opts.bio().then(() => { close(); if (opts.bioDone) opts.bioDone(); }, e => { if (document.body.contains(bg)) err.textContent = auto && /cancel|timed out/i.test(e.message) ? 'Tap 👆 to try again, or type the passphrase' : e.message; }); };
    $('#ppBio', bg).onclick = () => { run(false); };
    if (opts.autoBio) setTimeout(() => { run(true); }, 250);
  }
  $('#ppOk', bg).onclick = go;
  input.onkeydown = e => { if (e.key === 'Enter' && !opts.confirm) go(); };
  if (opts.confirm) $('#ppIn2', bg).onkeydown = e => { if (e.key === 'Enter') go(); };
  $('#ppCancel', bg).onclick = () => { close(); if (opts.onCancel) opts.onCancel(); };
  bg.onclick = e => { if (e.target === bg) close(); };
}
// unlock the API-key vault (passphrase, or fingerprint when linked), then cb()
function unlockKeys(cb) {
  if (!window.Secure) return toast('Encryption is not available in this browser');
  if (Secure.vault.isUnlocked()) return cb && cb();
  if (!Secure.vault.exists()) { setTab('apikeys'); return; }
  const bio = Secure.vault.hasBio() && Secure.bio.enrolled();
  passPrompt('Unlock API keys', `Your API keys are encrypted on this device. Enter the key-vault passphrase${(bio ? ' or use your fingerprint' : '')}.`, { bio: bio ? () => { return Secure.vault.unlockWithBio(); } : null, autoBio: bio, bioDone: () => { toast('API keys unlocked'); if (cb) cb(); }, okText: 'Unlock' }, (pass, done) => {
    Secure.vault.unlock(pass).then(() => { done(); toast('API keys unlocked'); if (cb) cb(); }, e => { done(e.message); });
  });
}
function maskVal(v, kind) {
  v = String(v || ''); if (!v) return '';
  const s = v.replace(/\s+/g, '');
  if (kind === 'aadhaar') return `•••• •••• ${s.slice(-4)}`;
  if (kind === 'pan') return `•••••${s.slice(-5)}`;
  return `••••${s.slice(-4)}`;
}
function maskedHtml(v, kind) {
  if (!v) return '<span class="muted">—</span>';
  return `<button type="button" class="mask" data-full="${esc(v)}" data-masked="${esc(maskVal(v, kind))}" aria-label="Tap to reveal">${esc(maskVal(v, kind))} <span class="eye">👁</span></button>`;
}
function bindMasks(el) {
  $$('.mask', el).forEach(b => {
    b.onclick = () => {
      const on = b.classList.toggle('shown');
      b.innerHTML = esc(on ? b.getAttribute('data-full') : b.getAttribute('data-masked')) + ' <span class="eye">' + (on ? '🙈' : '👁') + '</span>';
      clearTimeout(b._t); if (on) b._t = setTimeout(() => { if (b.classList.contains('shown')) b.click(); }, 20000);
    };
  });
}
function kv(label, val) { return `<div class="kv"><small>${esc(label)}</small><div>${val}</div></div>`; }
function txt(v) { return v ? esc(v) : '<span class="muted">—</span>'; }
function fmtSize(n) { return n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
