/* FittersIQ Studio: "Send to AssembleIQ" (Mads, 28 Dec 2026). Its own file; the Studio core is untouched.
   One button in Panel Check. It downloads ONE small file for the unit that is open: the drawing, the panel
   references, sizes in mm, material, edging, quantities, notes, label numbers, panel dots and hardware names.
   Nothing else goes in the file: no customer, no job name, no address, no prices, no other jobs or units.
   It makes no online connection and changes no Studio data (read only). AssembleIQ opens the file with Import. */
(function () {
  'use strict';
  if (window.__fiqAssembleIQ) return; window.__fiqAssembleIQ = true;

  var num = function (v) { var n = Number(v); return isFinite(n) ? n : null; };
  var str = function (v, max) { return (v == null ? '' : typeof v === 'object' ? String(v.name || v.label || '') : String(v)).trim().slice(0, max || 200); };
  var hasPos = function (m) { return !!m && m.x != null && m.y != null && m.x !== '' && m.y !== '' && isFinite(Number(m.x)) && isFinite(Number(m.y)); };
  function job() { try { return typeof project === 'function' ? project() : null; } catch (e) { return null; } }
  function unit() { try { return typeof cabinet === 'function' ? cabinet() : null; } catch (e) { return null; } }
  function materialOf(pt) { try { if (typeof materialForPanel === 'function') return materialForPanel(pt) || pt.material; } catch (e) {} return pt.material; }

  // The stored drawing of a unit (the same place the Studio backup reads it from).
  function storedDrawing(key) {
    return new Promise(function (resolve) {
      var req; try { req = indexedDB.open('assembleone_stable_v1'); } catch (e) { return resolve(null); }
      req.onupgradeneeded = function () { try { req.transaction.abort(); } catch (e) {} };
      req.onerror = function () { resolve(null); };
      req.onsuccess = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains('drawings')) { db.close(); return resolve(null); }
        var g = db.transaction('drawings', 'readonly').objectStore('drawings').get(key);
        g.onsuccess = function () { db.close(); resolve(g.result || null); };
        g.onerror = function () { db.close(); resolve(null); };
      };
    });
  }

  async function buildFile(p, c) {
    var d = c.drawing ? { drawing: c.drawing, drawingType: c.drawingType, drawingName: c.drawingName } : await storedDrawing(p.id + ':' + c.id);
    var parts = (c.parts || []).map(function (pt) {
      return {
        id: String(pt.id), code: str(pt.code, 30), name: str(pt.name, 120),
        length: num(pt.length), width: num(pt.width), thickness: num(pt.thickness), qty: num(pt.qty),
        material: str(materialOf(pt), 120), edgeLong: num(pt.edgeLong), edgeShort: num(pt.edgeShort),
        notes: str(pt.notes, 1000), labelNo: num(pt.labelNo),
        x: hasPos(pt) ? Number(pt.x) : null, y: hasPos(pt) ? Number(pt.y) : null,
        copies: (pt.copies || []).filter(hasPos).map(function (k) { return { x: Number(k.x), y: Number(k.y) }; })
      };
    });
    return {
      kind: 'fittersiq-assembleiq-unit', version: 1, app: 'FittersIQ Studio', createdAt: new Date().toISOString(),
      jobId: String(p.id),
      unit: {
        id: String(c.id), name: str(c.name, 120),
        drawing: d && typeof d.drawing === 'string' && d.drawing.indexOf('data:') === 0 ? d.drawing : null,
        drawingType: str(d && d.drawingType, 20), drawingName: str(d && d.drawingName, 160),
        parts: parts,
        hardware: (c.hardwareChecklist || []).map(function (h) { return str(h && (h.name || h.label || h), 80); }).filter(Boolean)
      }
    };
  }

  function say(text, bad) {
    var m = document.getElementById('fiqAiqMsg'); if (!m) return;
    m.textContent = text; m.style.color = bad ? '#b91c1c' : '#166534';
  }

  async function send(btn) {
    var p = job(), c = unit();
    if (!p || !c) return say('Open a unit first, then press Send to AssembleIQ.', true);
    if (!(c.parts || []).length) return say('This unit has no panels yet.', true);
    btn.disabled = true;
    try {
      var file = await buildFile(p, c);
      var safe = (file.unit.name || 'Unit').replace(/[^A-Za-z0-9 _-]+/g, '').trim().replace(/\s+/g, '-') || 'Unit';
      var day = new Date().toISOString().slice(0, 10);
      var url = URL.createObjectURL(new Blob([JSON.stringify(file)], { type: 'application/json' }));
      var a = document.createElement('a'); a.href = url; a.download = 'AssembleIQ-' + safe + '-' + day + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      say('Downloaded: ' + (file.unit.name || 'this unit') + ', ' + file.unit.parts.length + ' panels' + (file.unit.drawing ? '' : ', no drawing') + '. Open AssembleIQ and choose this file.', !file.unit.drawing);
    } catch (e) { console.error(e); say('The file could not be made. Please try again.', true); }
    finally { btn.disabled = false; }
  }

  function place() {
    var screen = document.getElementById('screen-parts');
    var row = screen && screen.querySelector('.title-row');
    if (!row || document.getElementById('fiqAiqBtn')) return !!row;
    var box = document.createElement('div');
    box.id = 'fiqAiqBox';
    box.style.cssText = 'display:flex;flex-direction:column;align-items:flex-end;gap:4px;margin-left:auto';
    box.innerHTML = '<button class="btn" type="button" id="fiqAiqBtn" title="Downloads one file with only this unit (drawing, panels and sizes) for AssembleIQ. No customer details.">Send to AssembleIQ</button><small id="fiqAiqMsg" style="font-weight:700;max-width:340px;text-align:right"></small>';
    row.style.display = 'flex'; row.style.alignItems = 'flex-start'; row.style.gap = '12px';
    row.appendChild(box);
    box.querySelector('#fiqAiqBtn').addEventListener('click', function (e) { send(e.currentTarget); });
    return true;
  }
  window.fiqAssembleIQFile = function () { var p = job(), c = unit(); return p && c ? buildFile(p, c) : Promise.resolve(null); };
  // Only for the FittersIQ team (Mads, 31 Dec 2026): customers do not know what AssembleIQ is.
  (function wait(n) {
    var again = function () { if (n < 240) setTimeout(function () { wait(n + 1); }, 500); }, u = window.fiqAuth && window.fiqAuth.currentUser;
    if (!u || !u.getIdTokenResult) return again();
    u.getIdTokenResult().then(function (r) { if (r && r.claims && r.claims.fittersiq_admin === true) { if (!place()) again(); } }, again);
  })(0);
})();
