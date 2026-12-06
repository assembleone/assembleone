/* FittersIQ Studio: simpler Panel Check (Mads, 6 Dec 2026).
   Hides three cards that the Quote Builder now replaces: Panel checklist, Hardware & extras, and the Shopping List.
   Only hides them: nothing is deleted or changed, and no saved data is touched. Delete this file's line in Studio.html
   (or the file itself) and all three come straight back. Its own file; the Studio core is untouched. */
(function () {
  if (window.__fiqSimplify) return; window.__fiqSimplify = true;
  var s = document.createElement('style'); s.id = 'fiq-simplify-style';
  s.textContent = '[data-checklist-block],.fiq-cl-card,.fiq-hw-card,.build-checklist-card,.hardware-checklist-card,#customerSheetEstimateCard{display:none!important}';
  (document.head || document.documentElement).appendChild(s);
})();
