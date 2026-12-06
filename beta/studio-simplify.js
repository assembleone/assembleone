/* FittersIQ Studio: simpler Panel Check (Mads, 6 Dec 2026).
   1. Hides three cards that the Quote Builder now replaces: Panel checklist, Hardware & extras, and the Shopping List.
   2. Moves the "View cutting list" strip underneath the panel cards, so the next step comes after the checking.
   3. Makes the little (i) in the blue "Double-click the large warning" banner white: it was blue on blue and looked like something hidden underneath.
   Only hides and moves: nothing is deleted or changed, and no saved data is touched. Remove this file's line in Studio.html
   (or the file itself) and everything is back as it was. Its own file; the Studio core is untouched by it. */
(function () {
  if (window.__fiqSimplify) return; window.__fiqSimplify = true;
  var s = document.createElement('style'); s.id = 'fiq-simplify-style';
  s.textContent = '[data-checklist-block],.fiq-cl-card,.fiq-hw-card,.build-checklist-card,.hardware-checklist-card,#customerSheetEstimateCard{display:none!important}#panelCheckCuttingListStrip{margin-top:18px}#screen-parts #partsSummary .panel-review-instruction:before{border-color:#fff!important;color:#fff!important}';
  (document.head || document.documentElement).appendChild(s);
  function place() {
    var scr = document.getElementById('screen-parts'), strip = document.getElementById('panelCheckCuttingListStrip');
    if (scr && strip && (strip.parentNode !== scr || scr.lastElementChild !== strip)) scr.appendChild(strip);
  }
  place(); setInterval(place, 800);
  document.addEventListener('DOMContentLoaded', place);
})();
