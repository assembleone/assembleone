/* FittersIQ Studio: simpler Panel Check (Mads, 6 Dec 2026).
   1. Hides three cards that the Quote Builder now replaces: Panel checklist, Hardware & extras, and the Shopping List.
   2. Moves the "View cutting list" strip underneath the panel cards, so the next step comes after the checking.
   3. QR labels page: hides the Smart QR note and the Mobile app web address box while that address is empty.
   4. Makes the little (i) in the blue "Double-click the large warning" banner white: it was blue on blue and looked like something hidden underneath.
   Only hides and moves: nothing is deleted or changed, and no saved data is touched. Remove this file's line in Studio.html
   (or the file itself) and everything is back as it was. Its own file; the Studio core is untouched by it. */
(function () {
  if (window.__fiqSimplify) return; window.__fiqSimplify = true;
  var s = document.createElement('style'); s.id = 'fiq-simplify-style';
  s.textContent = '.app>.sidebar .nav-btn.nav-btn{height:auto!important;min-height:54px!important;width:100%!important;max-width:none!important;padding:6px 2px 8px!important;box-sizing:border-box!important;overflow:visible!important}.app>.sidebar.sidebar{scrollbar-width:none!important;padding-left:4px!important;padding-right:4px!important}.app>.sidebar::-webkit-scrollbar{display:none!important}.app>.sidebar .nav-btn .nav-word{max-width:none!important;white-space:normal!important;overflow-wrap:anywhere}[data-checklist-block],.fiq-cl-card,.fiq-hw-card,.build-checklist-card,.hardware-checklist-card,#customerSheetEstimateCard{display:none!important}#panelCheckCuttingListStrip{margin-top:18px}#screen-parts #partsSummary .panel-review-instruction:before{border-color:#fff!important;color:#fff!important}html.fiq-qr-simple #screen-qr > .notice,html.fiq-qr-simple #screen-qr > .card:has(#mobileAppUrl){display:none!important}';
  (document.head || document.documentElement).appendChild(s);
  function place() {
    var scr = document.getElementById('screen-parts'), strip = document.getElementById('panelCheckCuttingListStrip');
    if (scr && strip && (strip.parentNode !== scr || scr.lastElementChild !== strip)) scr.appendChild(strip);
  }
  // QR labels page: the green Smart QR note and the Mobile app web address box are hidden while that address is empty
  // (the normal case: the fitter scans inside FittersIQ Mobile). If an address was ever typed in, the box stays visible so it can be seen and cleared.
  function qrTidy() { try { var v = (localStorage.getItem('assembleone_mobile_app_url') || '').trim(); document.documentElement.classList.toggle('fiq-qr-simple', !v); } catch (e) { } }
  qrTidy(); setInterval(qrTidy, 1500);
  place(); setInterval(place, 800);
  document.addEventListener('DOMContentLoaded', place);
})();
