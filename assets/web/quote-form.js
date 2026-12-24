/* Positive Lifting quote form — sends quote requests (with optional photos) to the quote handler. */
(function () {
  var ENDPOINT = 'https://positiveliftingny-quote-api.onrender.com/api/quote';
  var MAX_FILES = 5;
  var MAX_TOTAL = 15 * 1024 * 1024;
  var MSG_SENDING = 'Sending request\u2026';
  var MSG_OK = 'Quote request sent \u2014 our estimating team will get back to you shortly, or call 347-844-7160 for urgent lifts.';
  var MSG_ERR = 'Couldn\u2019t send online right now \u2014 please call 347-844-7160 or email office@positivelifting.com.';

  var form = document.querySelector('form.quote-card');
  if (!form) return;
  var btn = document.getElementById('quoteBtn');
  var note = document.getElementById('formNote');
  var input = document.getElementById('photos');
  var box = document.getElementById('photoPreviews');
  var dropText = document.querySelector('.photo-drop span');
  var photos = [];
  var sending = false;

  if (dropText) dropText.textContent = 'Optional. Up to 5 photos, 15 MB total. They are sent with your request.';
  if (note) { note.textContent = 'Prefer to talk? Call or text 347-844-7160.'; note.removeAttribute('style'); }
  if (btn) { btn.type = 'submit'; btn.disabled = false; }

  // Hidden honeypot field for spam bots (kept off-screen and out of the tab order).
  var hp = document.createElement('input');
  hp.type = 'text';
  hp.name = 'company_website';
  hp.id = 'company_website';
  hp.tabIndex = -1;
  hp.autocomplete = 'off';
  hp.setAttribute('aria-hidden', 'true');
  hp.style.cssText = 'position:absolute;left:-10000px;top:auto;width:1px;height:1px;overflow:hidden;opacity:0;';
  form.appendChild(hp);

  if (note) { note.setAttribute('role', 'status'); note.setAttribute('aria-live', 'polite'); }
  function setNote(text, kind) {
    if (!note) return;
    note.textContent = text;
    note.classList.remove('is-ok', 'is-error', 'is-sending');
    if (kind) note.classList.add('is-' + kind);
  }

  function fmtSize(n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
  function totalSize() { return photos.reduce(function (s, p) { return s + p.file.size; }, 0); }

  function paint() {
    if (!box) return;
    box.hidden = photos.length === 0;
    box.innerHTML = '';
    photos.forEach(function (item, i) {
      var d = document.createElement('div');
      d.className = 'thumb';
      var img = document.createElement('img');
      img.src = item.url;
      img.alt = item.file.name || 'Selected photo';
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Remove photo');
      b.textContent = '\u00d7';
      b.addEventListener('click', function () {
        URL.revokeObjectURL(item.url);
        photos.splice(i, 1);
        paint();
      });
      d.appendChild(img);
      d.appendChild(b);
      box.appendChild(d);
    });
  }

  if (input) {
    input.setAttribute('accept', 'image/*,application/pdf,.heic,.heif');
    input.addEventListener('change', function () {
      var problem = '';
      Array.prototype.forEach.call(input.files || [], function (f) {
        var isImg = (f.type && f.type.indexOf('image/') === 0) || /\.(heic|heif|jpe?g|png|webp|gif)$/i.test(f.name || '');
        var isPdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name || '');
        if (!isImg && !isPdf) { problem = 'Only photos or PDF files can be attached.'; return; }
        if (photos.length >= MAX_FILES) { problem = 'You can attach up to 5 photos.'; return; }
        if (totalSize() + f.size > MAX_TOTAL) { problem = 'Photos must total 15 MB or less.'; return; }
        photos.push({ file: f, url: URL.createObjectURL(f) });
      });
      input.value = '';
      paint();
      if (problem) setNote(problem, 'error');
    });
  }

  // Prefill from Crane Picker links, e.g. /quote/?load=...&weight=...
  try {
    var params = new URLSearchParams(location.search);
    ['load', 'weight', 'height', 'address', 'setup'].forEach(function (k) {
      var v = params.get(k);
      var el = form.elements[k];
      if (v && el && !el.value) el.value = v.slice(0, 300);
    });
    var crane = params.get('crane') || params.get('machine');
    if (crane) form.setAttribute('data-crane-picker', crane.slice(0, 200));
  } catch (e) {}

  function val(name) {
    var el = form.elements[name];
    return el && typeof el.value === 'string' ? el.value.trim() : '';
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending) return;
    if (!val('name') && !val('phone')) { setNote('Please add your name and phone number so we can reach you.', 'error'); return; }
    if (!val('phone')) { setNote('Please add a phone number so we can reach you.', 'error'); return; }

    var fd = new FormData();
    ['name', 'phone', 'email', 'address', 'load', 'weight', 'height', 'date', 'setup', 'permits'].forEach(function (k) {
      var v = val(k);
      if (v) fd.append(k, v);
    });
    fd.append('company_website', hp.value || '');
    fd.append('page', location.href.slice(0, 500));
    var crane = form.getAttribute('data-crane-picker');
    if (crane) fd.append('crane_picker', crane);
    photos.forEach(function (p) { fd.append('photos', p.file, p.file.name); });

    sending = true;
    if (btn) { btn.disabled = true; btn.setAttribute('aria-busy', 'true'); }
    var btnLabel = btn ? btn.textContent : '';
    if (btn) btn.textContent = MSG_SENDING;
    setNote(MSG_SENDING, 'sending');

    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 90000) : null;

    fetch(ENDPOINT, { method: 'POST', body: fd, signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok && j && j.ok, status: r.status, j: j }; });
      })
      .then(function (res) {
        if (res.ok) {
          setNote(MSG_OK, 'ok');
          ['name', 'phone', 'email', 'address', 'load', 'weight', 'height', 'date', 'setup', 'permits'].forEach(function (k) {
            var el = form.elements[k];
            if (el) el.value = '';
          });
          photos.forEach(function (p) { URL.revokeObjectURL(p.url); });
          photos = [];
          paint();
        } else if (res.status === 400 || res.status === 413) {
          setNote((res.j && res.j.error) ? res.j.error + ' Or call 347-844-7160.' : MSG_ERR, 'error');
        } else {
          setNote(MSG_ERR, 'error');
        }
      })
      .catch(function () { setNote(MSG_ERR, 'error'); })
      .then(function () {
        if (timer) clearTimeout(timer);
        sending = false;
        if (btn) { btn.disabled = false; btn.removeAttribute('aria-busy'); btn.textContent = btnLabel; }
      });
  });
})();
