// The OctoShaper Studio Pro download page (octoshaper/pro/). The access code comes from the link
// (?access=…, after a purchase or from our email) or from this browser, which keeps it; the store
// worker (store/ in this repository) checks it and serves the files. Without one, the page offers
// to email the buyer their link.
(function () {
  var STORE = (document.querySelector('meta[name="ct-store"]') || {}).content || 'https://store.curioustrove.com';
  var KEY = 'ct-octoshaper-pro-access';
  var $ = function (id) { return document.getElementById(id); };
  var show = function (id) { ['pro-loading', 'pro-downloads', 'pro-ask'].forEach(function (x) { $(x).hidden = x !== id; }); };
  var store = {
    get: function () { try { return localStorage.getItem(KEY); } catch (e) { return null; } },
    set: function (v) { try { localStorage.setItem(KEY, v); } catch (e) { /* private window: the link still works */ } },
    clear: function () { try { localStorage.removeItem(KEY); } catch (e) { /* nothing kept */ } },
  };
  var track = function (name, data) { try { if (window.umami) window.umami.track(name, data); } catch (e) { /* analytics is optional */ } };

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function size(bytes) { return bytes > 1048576 ? (bytes / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(bytes / 1024)) + ' KB'; }

  var params = new URLSearchParams(location.search);
  var fromLink = params.get('access');
  var access = fromLink || store.get();

  function ask(message) {
    show('pro-ask');
    if (message) { $('pro-error').textContent = message; $('pro-error').hidden = false; }
  }

  function render(data) {
    var a = data.access;
    var who = a.kind === 'grant' ? 'OctoShaper Studio Pro, granted to ' : 'OctoShaper Studio Pro, bought by ';
    $('pro-who').textContent = who + (a.email || 'you') + (a.since ? ' on ' + a.since : '') + '. Every ' + a.major + '.x release is yours.';
    if (!data.releases.length) {
      $('pro-releases').innerHTML = '<div class="ct-card ct-pro__card"><p class="ct-body">The first release is on its way: come back to this page soon (we will email you too).</p></div>';
      return;
    }
    $('pro-releases').innerHTML = data.releases.map(function (r, i) {
      var files = r.files.map(function (f) {
        var url = STORE + '/pro/file/' + encodeURIComponent(r.version) + '/' + encodeURIComponent(f.name) + '?access=' + encodeURIComponent(access);
        return '<li class="ct-pro__file"><a class="ct-pro__dl" href="' + esc(url) + '" data-kind="' + esc(f.kind) + '" data-version="' + esc(r.version) + '">' +
          '<span class="ct-pro__file-title">' + esc(f.title) + '</span><span class="ct-pro__file-meta">' + esc(f.name) + ' · ' + size(f.bytes) + '</span></a>' +
          '<details class="ct-pro__sha"><summary>SHA-256</summary><code>' + esc(f.sha256) + '</code></details></li>';
      }).join('');
      var head = '<h2 class="ct-h3">' + (i === 0 ? 'Newest: ' : '') + esc(r.version) + '</h2><p class="ct-studio__note">Released ' + esc(r.released || '') + '</p>';
      return i === 0
        ? '<div class="ct-card ct-pro__card">' + head + '<ul class="ct-pro__files ct-list-reset">' + files + '</ul></div>'
        : '<details class="ct-card ct-pro__card ct-pro__older"><summary>' + esc(r.version) + '</summary><ul class="ct-pro__files ct-list-reset">' + files + '</ul></details>';
    }).join('');
    Array.prototype.forEach.call(document.querySelectorAll('.ct-pro__dl'), function (a) {
      a.addEventListener('click', function () { track('Pro Download', { kind: a.dataset.kind, version: a.dataset.version }); });
    });
  }

  function open() {
    show('pro-loading');
    fetch(STORE + '/pro/releases?access=' + encodeURIComponent(access))
      .then(function (res) { return res.json().then(function (body) { return { ok: res.ok, status: res.status, body: body }; }); })
      .then(function (r) {
        if (!r.ok) {
          if (r.status === 401 || r.status === 403) store.clear();
          return ask(r.body.error || 'We could not open these downloads.');
        }
        store.set(access);
        // keep the code out of the address bar and shared screenshots, once this browser remembers it
        if (fromLink && store.get() === access) history.replaceState(null, '', location.pathname);
        show('pro-downloads');
        render(r.body);
      })
      .catch(function () { ask('We could not reach the store. Check your connection and reload this page.'); });
  }

  $('pro-forget').addEventListener('click', function () { store.clear(); access = null; $('pro-error').hidden = true; ask(); });

  $('pro-recover').addEventListener('submit', function (e) {
    e.preventDefault();
    var button = e.target.querySelector('button');
    button.disabled = true;
    fetch(STORE + '/pro/recover', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: $('pro-email').value }) })
      .then(function (res) { return res.json(); })
      .then(function (body) { $('pro-sent').textContent = body.message || body.error; $('pro-sent').hidden = false; track('Pro Recover'); })
      .catch(function () { $('pro-sent').textContent = 'We could not reach the store. Try again in a minute.'; $('pro-sent').hidden = false; })
      .then(function () { button.disabled = false; });
  });

  if (access) open(); else ask();
})();
