// Catches errors from the very first moment the page loads, before the game's own reporter (anim/error-report.mjs,
// set up near the end of the game code) exists. The game takes these over when its reporter starts.
// If the game never finishes starting (the worst kind of crash: a blank screen), this file sends what it caught itself,
// straight to the same errors/<day> list, plus one "did not finish starting" report.
// Same privacy as the main reporter: no names, room codes, profile ids or account ids (the same clean-up list as anim/error-report.mjs, kept in step by verify-error-report.mjs).
(function () {
  var DB = 'https://measuring-game-default-rtdb.firebaseio.com';
  var WAIT_MS = window.__earlyErrorsWaitMs || 25000, MAX = 5;   // (tests shorten the wait)
  var caught = [], started = false, hidden = document.visibilityState === 'hidden';
  var dev = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && !/[?&]errlog\b/.test(location.search);
  function onError(e) {
    if (started) return;
    var t = e && e.target;
    if (t && t !== window && t.tagName) {
      // A script file that failed to load (the error does not reach window, so it is caught on the way down).
      if (t.tagName === 'SCRIPT') caught.push({ message: 'Script failed to load: ' + String(t.src || '').split('/').pop(), filename: String(t.src || '') });
      return;
    }
    if (caught.length < 20) caught.push(e);
  }
  window.addEventListener('error', onError, true);
  window.addEventListener('unhandledrejection', onError);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') hidden = true; });
  // The game calls this once its reporter is ready and reports whatever was caught so far itself.
  window.__earlyErrors = { take: function () { started = true; return caught.splice(0); } };

  var PRIVATE = [
    [/\b(rooms|roomReactions|publicMatchState\/games)(\/|%2F)[A-Za-z0-9_-]+/gi, '$1$2<room>'],
    [/\b([Rr]oom(?: code)?[\s:="'#]+)[A-Z0-9]{4}\b/g, '$1<room>'],
    [/O_[a-f0-9]{8,}/g, '<room>'],
    [/\b(profiles|owners|members)(\/|%2F)[A-Za-z0-9_-]+/gi, '$1$2<id>'],
    [/\b((?:daily|monthly|survivalDays|rapidfireDays)\/\d[\w-]*\/|(?:survival|rapidfire)\/)[A-Za-z0-9]{20,}/g, '$1<id>'],
    [/\b(?=[A-Za-z]*\d)(?=[A-Z0-9]*[a-z])(?=[a-z0-9]*[A-Z])[A-Za-z0-9]{28}\b/g, '<id>']
  ];
  function clean(text, max) {
    var out = String(text == null ? '' : text).replace(/[a-f0-9]{32}/gi, '<id>').replace(/\?[^\s)"']*/g, '');
    PRIVATE.forEach(function (rule) { out = out.replace(rule[0], rule[1]); });
    return out.replace(/\s+/g, ' ').trim().slice(0, max);
  }
  function record(raw, version) {
    var err = raw && raw.reason !== undefined ? raw.reason : raw && raw.error;
    var message = clean((err && err.message) || (raw && raw.message) || (typeof err === 'string' ? err : ''), 300);
    var stack = clean((err && err.stack) || '', 700);
    var where = clean(raw && raw.filename ? String(raw.filename).split('?')[0].split('/').pop() + ':' + (raw.lineno || 0) + ':' + (raw.colno || 0) : stack.split(' at ')[1] || '', 200);
    var native = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
    var screen = document.querySelector('[id$="-screen"].active, #hud.active');
    return { m: message, s: stack, w: where, k: raw && raw.reason !== undefined ? 'promise' : 'error', v: clean(version, 40), p: native ? 'app' : 'web',
      a: clean(screen ? screen.id : '', 40), d: 'startup', u: clean(navigator.userAgent, 120), i: '', t: Date.now() };
  }
  setTimeout(function () {
    if (started || dev) return;
    var list = caught.splice(0);
    // Only call it a failed start if the phone showed the page the whole time (a phone put away while loading is just slow).
    if (!hidden) list.push({ message: 'The game did not finish starting within ' + WAIT_MS / 1000 + ' seconds' });
    if (!list.length) return;
    var send = function (version) {
      var day = new Date().toISOString().slice(0, 10);
      list.slice(0, MAX).forEach(function (raw) {
        var rec = record(raw, version);
        if (!rec.m) return;
        try { fetch(DB + '/errors/' + day + '.json', { method: 'POST', body: JSON.stringify(rec), keepalive: true }).catch(function () {}); } catch (e) {}
      });
    };
    fetch('app-version.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { send(String(j.version || '')); }, function () { send(''); });
  }, WAIT_MS);
})();
