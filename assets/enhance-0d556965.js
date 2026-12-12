/* منهاج — تحسينات صغيرة على الواجهة بعد رسمها، دون لمس منطق التطبيق. */
(function () {
  'use strict';
  var ZERO = /^[\s٠0]*$/;
  function setText(el, value) {
    if (!el) return;
    var n = el.firstChild;
    if (n && n.nodeType === 3) { if (n.nodeValue !== value) n.nodeValue = value; }
  }
  function apply() {
    var titles = document.querySelectorAll('.dn-section-title');
    for (var i = 0; i < titles.length; i++) {
      var t = titles[i];
      if (t.textContent === 'كل ما في التطبيق' || t.getAttribute('data-mx') === 'hub') {
        t.setAttribute('data-mx', 'hub');
        setText(t, 'أقسام أخرى');
        var sec = t.closest('.dn-section');
        if (sec && !sec.classList.contains('mx-hub')) sec.classList.add('mx-hub');
        var note = sec && sec.querySelector('.dn-section-note');
        if (note) note.style.display = 'none';
      }
    }
    var months = document.querySelectorAll('.dn-month');
    for (var m = 0; m < months.length; m++) {
      var vals = months[m].querySelectorAll('.dn-month-value');
      var empty = vals.length > 0;
      for (var v = 0; v < vals.length; v++) if (!ZERO.test(vals[v].textContent)) { empty = false; break; }
      months[m].classList.toggle('mx-empty', empty);
    }
  }
  var queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; try { apply(); } catch (e) { /* لا شيء */ } });
  }
  function start() {
    var root = document.getElementById('root');
    if (!root) return;
    new MutationObserver(schedule).observe(root, { childList: true, subtree: true, characterData: true });
    schedule();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
