// „💬 Frage oder Kommentar?“ (_includes/comment-button.html). The dialog itself is opened by assets/js/abo.js.
// The form goes to our own endpoint (_server/comment/comment.php, address in the form's action):
// - as soon as someone opens the dialog or starts typing, fetch a signed challenge and solve the proof of work
//   (sha256("<challenge>:<nonce>") with `difficulty` leading zero bits) – usually done before the text is written
// - on submit: send the fields plus the page's Microdata (_includes/microdata.html) as JSON, the challenge and the
//   nonce as a simple form-urlencoded POST (no CORS preflight); show the thank-you note or an error
// - on page load: the approved public comments of this page (?action=comments&uuid=…) → list at the top of the dialog
//   and the count badge at the top of the page (_includes/comment-count.html); again on opening if that failed.
//   The answer carries the endpoint's version; if it differs from data-version on the form (the hash of
//   _server/comment/comment.php in this build) the console says so – the uploaded script is not the current one.
//   of the dialog and the count at the top of the page (both come from the build; this only brings them up to date)
// Without fetch/crypto.subtle the form stays hidden and only the GitHub way is offered.
(function () {
  if (window.ifsmbComment) return;
  window.ifsmbComment = true;
  // browser features the form needs; without them it shows why instead of staying hidden
  var missing = [
    ['fetch', window.fetch], ['crypto.subtle', window.crypto && window.crypto.subtle],
    ['TextEncoder', window.TextEncoder], ['URLSearchParams', window.URLSearchParams], ['AbortController', window.AbortController]
  ].filter(function (f) { return !f[1]; }).map(function (f) { return f[0]; });

  var t = function (key, fallback, params) {
    var s = window.I18n ? window.I18n.t(key, params) : null;
    if (s && s !== key) return s;
    return String(fallback).replace(/\{(\w+)\}/g, function (m, k) { return params && k in params ? params[k] : m; });
  };
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  // Reads the first Microdata item of the page: { type, id, properties: { name: value | [values] } }
  function microdata() {
    var root = document.querySelector('.microdata[itemscope]');
    if (!root) return null;
    var props = {};
    root.querySelectorAll('[itemprop]').forEach(function (el) {
      var name = el.getAttribute('itemprop');
      var value = el.getAttribute('content') || el.getAttribute('href') || el.textContent.trim();
      if (!(name in props)) props[name] = value;
      else props[name] = [].concat(props[name], value);
    });
    return { type: root.getAttribute('itemtype'), id: root.getAttribute('itemid'), properties: props };
  }

  function zeroBits(bytes) {
    var bits = 0;
    for (var i = 0; i < bytes.length; i++) {
      if (bytes[i] === 0) { bits += 8; continue; }
      for (var mask = 0x80; (bytes[i] & mask) === 0; mask >>= 1) bits++;
      break;
    }
    return bits;
  }

  // Finds a nonce for the challenge; hashes in batches so the page stays responsive
  async function solve(challenge, difficulty) {
    var enc = new TextEncoder();
    for (var start = 0; start < 1e9; start += 512) {
      var batch = [];
      for (var n = start; n < start + 512; n++) batch.push(crypto.subtle.digest('SHA-256', enc.encode(challenge + ':' + n)));
      var hashes = await Promise.all(batch);
      for (var i = 0; i < hashes.length; i++) {
        if (zeroBits(new Uint8Array(hashes[i])) >= difficulty) return String(start + i);
      }
    }
    throw new Error('no nonce');
  }

  // fetch with a time limit: a hanging server must end in a visible error, not an endless „Wird gesendet …“
  function fetchTimed(url, options, ms) {
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, ms);
    return fetch(url, Object.assign({ signal: ctrl.signal }, options))
      .catch(function (e) { var err = new Error(e && e.name === 'AbortError' ? 'timeout' : 'network'); err.code = err.message; throw err; })
      .finally(function () { clearTimeout(timer); });
  }

  document.querySelectorAll('form.comment-form').forEach(function (form) {
    var part = form.closest('.comment-form-part');
    if (part) part.hidden = false;
    var dialog = form.closest('dialog');
    // read on use, not once: the address can change after loading (E2E tests point it to a local server)
    var endpoint = function () { return form.getAttribute('action'); };
    var errorBox = form.querySelector('.comment-error');
    var button = form.querySelector('button[type=submit]');
    var job = null;

    // diagnostics for „ℹ️ Was ist passiert?“: every step with time and result – never name, e-mail or message
    var started = Date.now();
    var diag = [];
    var diagBox = part && part.querySelector('.comment-diag');
    function log(step, detail) {
      diag.push({ ms: Date.now() - started, step: step, detail: detail == null ? '' : String(detail) });
      if (diagBox && diagBox.open) renderDiag();
    }
    function explain(code) {
      var m = /^http_(\d+)$/.exec(code || '');
      if (m) return t('comment.diag.code.http', 'Der Server antwortete mit HTTP {status} statt mit einer Antwort des Kommentar-Skripts.', { status: m[1] });
      return t('comment.diag.code.' + code, t('comment.diag.code.unknown', 'Unbekannter Fehler.'));
    }
    function report() {
      var uuid = form.querySelector('input[name=uuid]');
      var head = [
        t('comment.diag.page', 'Seite') + ': ' + location.origin + location.pathname,
        t('comment.diag.uuid', 'Kennung (uuid)') + ': ' + (uuid ? uuid.value : '–'),
        t('comment.diag.endpoint', 'Kommentar-Server') + ': ' + endpoint(),
        t('comment.diag.version', 'Erwartete Version') + ': ' + (form.getAttribute('data-version') || '–'),
        t('comment.diag.browser', 'Browser') + ': ' + navigator.userAgent,
        t('comment.diag.online', 'Online') + ': ' + (navigator.onLine ? '✓' : '✗'),
        t('comment.diag.features', 'Fehlende Browser-Funktionen') + ': ' + (missing.length ? missing.join(', ') : '–'),
        t('comment.diag.time', 'Zeitpunkt') + ': ' + new Date(started).toISOString(),
        ''
      ];
      var steps = diag.map(function (d) { return '+' + (d.ms / 1000).toFixed(1) + ' s  ' + d.step + (d.detail ? ' – ' + d.detail : ''); });
      return head.concat(steps.length ? steps : [t('comment.diag.no_steps', '(noch keine Schritte – Fenster öffnen oder ins Formular tippen)')]).join('\n');
    }
    function renderDiag() {
      var pre = diagBox.querySelector('.comment-diag-log');
      if (pre) pre.textContent = report();
    }
    if (diagBox) {
      diagBox.addEventListener('toggle', function () { if (diagBox.open) renderDiag(); });
      var copy = diagBox.querySelector('.comment-diag-copy');
      if (copy) copy.addEventListener('click', function () {
        var done = function () { copy.textContent = t('comment.diag.copied', '✓ Kopiert'); };
        if (navigator.clipboard) navigator.clipboard.writeText(report()).then(done, function () {});
      });
    }

    // „Issue auf GitHub anlegen“: takes over what is already typed in the form (name and message, never the e-mail –
    // an issue is public) and, after an error, the report of „ℹ️ Was ist passiert?“. GitHub shows everything before saving.
    var github = dialog && dialog.querySelector('a.comment-github');
    var githubBase = github && github.getAttribute('href');
    var failed = ''; // error code of the last failed attempt
    function updateGithub() {
      if (!github || !githubBase) return;
      var url = new URL(githubBase);
      var body = url.searchParams.get('body') || '';
      if (failed) body += t('comment.issue_tried', 'Ich habe es zuerst über das Formular versucht – das hat nicht geklappt (Fehler: {code}).', { code: failed }) + '\n\n';
      var name = form.elements.name && form.elements.name.value.trim();
      var message = form.elements.message && form.elements.message.value.trim();
      if (name) body += t('comment.issue_name', 'Name: {name}', { name: name }) + '\n\n';
      if (message) body += message + '\n';
      if (failed) {
        // GitHub accepts URLs up to about 8000 characters – the report goes last and is cut if needed
        var room = Math.max(0, 6000 - encodeURIComponent(body).length);
        var rep = report();
        while (rep && encodeURIComponent(rep).length > room) rep = rep.slice(0, Math.floor(rep.length * 0.8));
        if (rep) body += '\n<details><summary>' + t('comment.issue_report', 'Bericht des Formulars (ℹ️ Was ist passiert?)') + '</summary>\n\n```\n' + rep + '\n```\n</details>\n';
      }
      url.searchParams.set('body', body);
      github.setAttribute('href', url.toString());
    }
    form.addEventListener('input', updateGithub);
    form.addEventListener('reset', function () { setTimeout(updateGithub, 0); });
    if (github) github.addEventListener('click', updateGithub);

    if (missing.length) {
      // old or restricted browser: say so instead of a form that cannot work
      log(t('comment.diag.step.features', 'Browser prüfen'), '✗ ' + missing.join(', '));
      errorBox.textContent = t('comment.unsupported', 'Dein Browser kann das Formular nicht senden (es fehlt: {list}). Bitte einen aktuellen Browser nehmen – oder über GitHub schreiben.', { list: missing.join(', ') });
      errorBox.hidden = false;
      button.disabled = true;
      failed = 'unsupported';
      updateGithub();
      return;
    }

    function prepare() {
      if (job) return job;
      var url = new URL(endpoint(), location.href);
      url.searchParams.set('action', 'challenge');
      var t0 = Date.now();
      log(t('comment.diag.step.challenge', 'Aufgabe abholen'), url.toString());
      job = fetchTimed(url.toString(), { mode: 'cors', credentials: 'omit', cache: 'no-store' }, 15000)
        .then(function (r) {
          log(t('comment.diag.step.challenge_answer', 'Aufgabe: Antwort'), 'HTTP ' + r.status + ', ' + (Date.now() - t0) + ' ms');
          if (!r.ok) { var e = new Error('http_' + r.status); e.code = e.message; throw e; }
          return r.json();
        })
        .then(function (d) {
          var t1 = Date.now();
          return solve(d.challenge, d.difficulty).then(function (nonce) {
            log(t('comment.diag.step.solved', 'Aufgabe gelöst'), t('comment.diag.solved_detail', 'Schwierigkeit {d}, {ms} ms', { d: d.difficulty, ms: Date.now() - t1 }));
            return { challenge: d.challenge, nonce: nonce };
          });
        });
      job.catch(function (e) {
        log(t('comment.diag.step.challenge_failed', 'Aufgabe: Fehler'), (e && e.code ? e.code + ' – ' + explain(e.code) : String(e)));
        job = null;
      });
      return job;
    }

    // approved public comments of this page – once per page view (on load, retried when the dialog opens)
    var listJob = null, listUrl = '';
    function loadComments() {
      var list = dialog && dialog.querySelector('.comment-list');
      var uuid = form.querySelector('input[name=uuid]');
      if (!list || !uuid) return;
      var url = new URL(endpoint(), location.href);
      url.searchParams.set('action', 'comments');
      url.searchParams.set('uuid', uuid.value);
      if (listJob && listUrl === url.toString()) return; // asked already (a changed address asks again)
      listUrl = url.toString();
      listJob = fetchTimed(url.toString(), { mode: 'cors', credentials: 'omit', cache: 'no-store' }, 15000)
        .then(function (r) {
          log(t('comment.diag.step.list', 'Kommentare laden'), 'HTTP ' + r.status);
          return r.ok ? r.json() : null;
        })
        .then(function (d) {
          if (!d || !d.ok || !Array.isArray(d.comments)) throw new Error(d && d.error ? d.error : 'comments');
          log(t('comment.diag.step.list_ok', 'Kommentare geladen'), d.comments.length + (d.version ? ', ' + t('comment.diag.server_version', 'Server-Version') + ' ' + d.version : ''));
          renderComments(list, d.comments);
          showCount(d.comments.length);
          checkVersion(d.version);
        })
        .catch(function (e) { // try again when the dialog is opened
          log(t('comment.diag.step.list_failed', 'Kommentare: Fehler'), e && e.message);
          listJob = null;
        });
    }

    // „💬 n Kommentare“ at the top of the page – only from one comment on
    function showCount(n) {
      document.querySelectorAll('.comment-count').forEach(function (box) {
        var a = box.querySelector('a');
        if (a) {
          a.setAttribute('data-i18n-params', JSON.stringify({ n: n }));
          var s = window.I18n ? window.I18n.t('comment.count', { n: n }) : null;
          a.textContent = s && s !== 'comment.count' ? s : '💬 ' + n + (n === 1 ? ' Kommentar' : ' Kommentare');
        }
        box.hidden = n === 0;
        var line = box.closest('.comment-count-line');
        if (line) line.hidden = n === 0;
      });
    }

    // the uploaded endpoint should be the script from this build (_plugins/comment_version.rb)
    function checkVersion(version) {
      var want = form.getAttribute('data-version');
      if (!want || want === version) return; // no version at all = endpoint older than API 2.0.0
      document.documentElement.setAttribute('data-comment-endpoint', 'outdated');
      if (window.console) console.warn('Kommentar-Endpunkt: Version ' + (version || '(keine – älter als API 2.0.0)') + ' auf dem Server, erwartet ' + want +
        ' – _server/comment/comment.php als index.php neu hochladen (COMMENTS.md, „Version prüfen“).');
    }

    function renderComments(list, comments) {
      var ol = list.querySelector('.comment-items');
      ol.textContent = '';
      comments.forEach(function (c) {
        var li = document.createElement('li');
        li.className = 'comment-item';
        li.id = 'kommentar-' + c.id;
        var meta = document.createElement('p');
        meta.className = 'comment-meta';
        var who = document.createElement('strong');
        who.textContent = c.name || t('comment.anonymous', 'Ohne Namen');
        var time = document.createElement('time');
        var day = String(c.date).slice(0, 10);
        time.setAttribute('datetime', day);
        time.setAttribute('data-i18n-date', '');
        time.textContent = day.split('-').reverse().join('.');
        meta.append(who, ' · ', time);
        var text = document.createElement('p');
        text.className = 'comment-text';
        String(c.message).split('\n').forEach(function (line, i) { if (i) text.appendChild(document.createElement('br')); text.appendChild(document.createTextNode(line)); });
        li.append(meta, text);
        ol.appendChild(li);
      });
      list.hidden = comments.length === 0;
      var n = list.querySelector('.comment-list-n');
      if (n) n.textContent = comments.length;
      if (window.I18n && window.I18n.apply) window.I18n.apply(list);
    }

    function showError(code) {
      var text = code === 'rate_limited'
        ? t('comment.rate_limited', 'Gerade kamen zu viele Nachrichten von hier – bitte in einer Stunde noch einmal versuchen.')
        : code === 'timeout'
          ? t('comment.timeout', 'Der Kommentar-Server antwortet nicht. Bitte später noch einmal versuchen – oder über GitHub schreiben.')
          : t('comment.error', 'Das hat leider nicht geklappt. Bitte später noch einmal versuchen – oder über GitHub schreiben.');
      errorBox.textContent = text + ' ' + t('comment.error_code', '(Fehler: {code} – Details unter „ℹ️ Was ist passiert?“)', { code: code || 'server' });
      errorBox.hidden = false;
      log(t('comment.diag.step.error', 'Fehler angezeigt'), (code || 'server') + ' – ' + explain(code || 'server'));
      failed = code || 'server';
      updateGithub();
    }

    async function send() {
      var solved = await prepare();
      var body = new URLSearchParams(new FormData(form));
      var md = microdata();
      if (md) body.set('microdata', JSON.stringify(md, null, 2));
      body.set('challenge', solved.challenge);
      body.set('nonce', solved.nonce);
      // the hidden trap field: a browser or password manager may have autofilled it – then the server would
      // silently drop the message as spam. People cannot see the field, so empty it.
      var honey = form.querySelector('.comment-honey');
      if (honey && honey.value) {
        log(t('comment.diag.step.honeypot', 'Verstecktes Feld'), t('comment.diag.code.honeypot', 'war automatisch ausgefüllt (Autofill/Passwortmanager) – geleert'));
        body.set('website', '');
        honey.value = '';
      }
      var t0 = Date.now();
      log(t('comment.diag.step.send', 'Nachricht senden'), endpoint());
      var res = await fetchTimed(endpoint(), { method: 'POST', mode: 'cors', credentials: 'omit', body: body }, 30000);
      var data = await res.json().catch(function () { return { ok: false, error: res.ok ? 'server' : 'http_' + res.status }; });
      log(t('comment.diag.step.sent', 'Senden: Antwort'), 'HTTP ' + res.status + ', ' + (Date.now() - t0) + ' ms, ' + (data.ok ? 'ok' : (data.error || '?') + ' – ' + explain(data.error)));
      return data;
    }

    // start early: opening the dialog or typing
    document.querySelectorAll('[data-abo="' + (dialog ? dialog.id : '') + '"]').forEach(function (a) { a.addEventListener('click', function () { prepare(); loadComments(); }); });
    form.addEventListener('focusin', function () { prepare(); });
    loadComments();
    if (dialog && dialog.open) prepare();

    form.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      errorBox.hidden = true;
      var label = button.textContent;
      button.disabled = true;
      button.textContent = t('comment.sending', 'Wird gesendet …');
      try {
        var data = await send();
        if (!data.ok && data.error === 'too_fast') {
          // sent within seconds of opening: the server keeps the challenge unused – wait and send it again
          await sleep(3500);
          data = await send();
        } else if (!data.ok && (data.error === 'expired' || data.error === 'invalid')) {
          // challenge too old or not accepted: fetch a fresh one, which is only valid after a few seconds
          job = null;
          prepare();
          await sleep(3500);
          data = await send();
        }
        job = null; // a challenge counts only once – the next message gets a new one
        if (data.ok) {
          var pending = form.elements.publish && form.elements.publish.checked;
          form.reset();
          if (part) part.hidden = true;
          var thanks = dialog && dialog.querySelector(pending ? '.comment-thanks-pending' : '.comment-thanks');
          if (thanks) { thanks.hidden = false; thanks.scrollIntoView({ block: 'nearest' }); }
        } else {
          showError(data.error);
        }
      } catch (e) {
        job = null;
        showError(e && e.code ? e.code : 'network');
      } finally {
        button.disabled = false;
        button.textContent = label;
      }
    });
  });
})();
