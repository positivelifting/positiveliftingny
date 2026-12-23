/* Positive Lifting — Day / Night view toggle.
   Default: Day. Remembers only the chosen view ("pl-view") — never form inputs. */
(function () {
  var KEY = 'pl-view';
  var root = document.documentElement;
  var script = document.currentScript;
  var base = script ? script.src.replace(/theme\.js.*$/, '') : 'assets/web/';

  function saved() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function save(v) {
    try { localStorage.setItem(KEY, v); } catch (e) {}
  }
  var q = /[?&]view=(day|night)\b/.exec(location.search);
  var view = q ? q[1] : (saved() === 'night' ? 'night' : 'day');

  function apply(v) {
    view = v;
    if (v === 'night') root.setAttribute('data-theme', 'dark');
    else root.removeAttribute('data-theme');
    var file = v === 'night' ? 'logo-night.png' : 'logo-day.png';
    var logos = document.querySelectorAll('.logo img');
    for (var i = 0; i < logos.length; i++) {
      var img = logos[i];
      if (!img.getAttribute('data-logo-src')) img.setAttribute('data-logo-src', img.getAttribute('src'));
      img.setAttribute('src', base + file);
    }
    var btns = document.querySelectorAll('.theme-toggle');
    for (var j = 0; j < btns.length; j++) {
      var b = btns[j];
      var night = v === 'night';
      b.setAttribute('aria-pressed', night ? 'true' : 'false');
      b.setAttribute('aria-label', night ? 'Switch to day view' : 'Switch to night view');
      b.querySelector('.lbl').textContent = night ? 'Day view' : 'Night view';
    }
    var rows = document.querySelectorAll('.theme-toggle-row > span');
    for (var k = 0; k < rows.length; k++) rows[k].textContent = v === 'night' ? 'Night view' : 'Day view';
  }

  var moon = '<svg class="ico-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  var sun = '<svg class="ico-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';

  function makeBtn() {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'theme-toggle';
    b.innerHTML = moon + sun + '<span class="lbl"></span>';
    b.addEventListener('click', function () {
      var next = view === 'night' ? 'day' : 'night';
      save(next);
      apply(next);
    });
    return b;
  }

  function init() {
    var inner = document.querySelector('.nav-inner');
    if (inner && !inner.querySelector('.theme-toggle')) {
      var cta = inner.querySelector('.nav-cta');
      var toggle = inner.querySelector('.menu-toggle');
      var b = makeBtn();
      if (cta) inner.insertBefore(b, cta);
      else if (toggle) inner.insertBefore(b, toggle);
      else inner.appendChild(b);
      // on mobile the button should sit before the hamburger
      if (toggle) {
        var mq = window.matchMedia('(max-width: 799px)');
        var place = function () { if (mq.matches) inner.insertBefore(b, toggle); else if (cta) inner.insertBefore(b, cta); };
        place();
        if (mq.addEventListener) mq.addEventListener('change', place);
      }
    }
    var panel = document.getElementById('mobilePanel');
    if (panel && !panel.querySelector('.theme-toggle-row')) {
      var row = document.createElement('div');
      row.className = 'theme-toggle-row';
      var label = document.createElement('span');
      row.appendChild(label);
      row.appendChild(makeBtn());
      panel.insertBefore(row, panel.firstChild);
    }
    apply(view);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
