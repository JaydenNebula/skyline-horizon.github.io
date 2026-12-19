/* ==========================================================================
   Horizon Code - homepage "Agent loop" stepper
   Three moments of one conversation (read -> edit -> verify). Panels live in
   a stacked grid so the dark card never jumps; switching is direction-aware:
   the outgoing panel leaves the way the incoming one came from.
   ========================================================================== */
(function () {
  'use strict';
  var H = window.HorizonUI;
  if (!H) return;

  function initLoop() {
    var steps = H.qsa('.loop-step');
    var panels = H.qsa('[data-loop-panel]');
    if (!steps.length || steps.length !== panels.length) return;
    var cur = 0, seq = 0;

    function go(i) {
      i = H.clamp(i, 0, steps.length - 1);
      if (i === cur) return;
      var dir = i > cur ? 1 : -1;
      var prev = cur;
      cur = i;
      var my = ++seq;

      steps.forEach(function (s, k) {
        var on = k === i;
        s.classList.toggle('is-active', on);
        s.setAttribute('aria-selected', on ? 'true' : 'false');
        s.tabIndex = on ? 0 : -1;
      });

      var out = panels[prev], inn = panels[i];
      if (H.reduce || !H.canAnimate) {
        out.classList.remove('is-active');
        inn.classList.add('is-active');
        return;
      }

      out.style.pointerEvents = 'none';
      var a = out.animate([
        { opacity: 1, transform: 'translateY(0)' },
        { opacity: 0, transform: 'translateY(' + (-8 * dir) + 'px)' }
      ], { duration: 170, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
      a.onfinish = function () {
        if (my !== seq) return;
        out.classList.remove('is-active');
        out.style.opacity = '';
        out.style.transform = '';
        out.style.pointerEvents = '';
        inn.classList.add('is-active');
        inn.animate([
          { opacity: 0, transform: 'translateY(' + (12 * dir) + 'px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ], { duration: 460, easing: 'cubic-bezier(.22,1,.36,1)' });
      };
    }

    steps.forEach(function (s, i) {
      s.addEventListener('click', function () { go(i); });
      s.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
          e.preventDefault();
          var n = (i + 1) % steps.length;
          go(n);
          steps[n].focus();
        } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
          e.preventDefault();
          var p = (i - 1 + steps.length) % steps.length;
          go(p);
          steps[p].focus();
        }
      });
    });
  }

  document.addEventListener('DOMContentLoaded', initLoop);
})();
