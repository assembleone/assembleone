/* FittersIQ sign-up: Terms and Privacy open ON TOP of the page, with a clear "Back to sign up" button (30 Dec 2026).
   Before, they opened as a separate page with no way back, and people had to type everything again. The page underneath is never left,
   so nothing typed is lost. If this file cannot load, the links simply open in a new tab as before. */
(function () {
  var box = null, last = null;
  function close() {
    if (!box) return;
    box.remove(); box = null; document.documentElement.style.overflow = "";
    if (last) last.focus();
  }
  function open(link) {
    last = link;
    box = document.createElement("div");
    box.id = "legalView"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", link.textContent);
    box.style.cssText = "position:fixed;inset:0;z-index:1000;background:#f5f8fb;display:flex;flex-direction:column";
    box.innerHTML = '<div style="padding:calc(env(safe-area-inset-top) + 12px) 16px 12px;background:#fff;border-bottom:1px solid #e3e8ef">' +
      '<button type="button" id="legalBack" style="min-height:48px;padding:12px 22px;border:0;border-radius:12px;background:#65c536;color:#0b2545;font:800 16px Arial,sans-serif;cursor:pointer">&larr; Back to sign up</button></div>' +
      '<iframe style="flex:1;width:100%;border:0;background:#f5f8fb"></iframe>';
    var frame = box.querySelector("iframe"); frame.title = link.textContent; frame.src = link.getAttribute("href");
    document.body.appendChild(box); document.documentElement.style.overflow = "hidden";
    box.querySelector("#legalBack").onclick = close; box.querySelector("#legalBack").focus();
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('.accept a[href="terms.html"],.accept a[href="privacy.html"]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); open(a);
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
})();
