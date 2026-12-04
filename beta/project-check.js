/* FittersIQ PROJECT CHECK (BETA first version).
   Remember everything a furniture job needs, then check the cutting list for it.
   - Lives inside Design: a PROJECT CHECK button next to "Delete drawing".
   - Data is kept on the job itself: project.projectCheck (units -> carcasses -> components, plus room extras).
   - Panel Check shows a comparison card (green found / amber check / red missing, with quantities).
   - Nothing here changes, removes or replaces existing Studio, Panel Check, Estimator or Shopping List code.
   - Estimator is not touched: window.fiqProjectCheckForEstimator(jobId) offers what it will need later. */
(function () {
  'use strict';
  if (window.__fiqProjectCheck) return; window.__fiqProjectCheck = true;

  // ---------- Studio access (same pattern as the Estimator) ----------
  function st() { try { return (0, eval)('state'); } catch (e) { return null; } }
  function jobs() { var s = st(); return (s && s.projects) || []; }
  function jobById(id) { return jobs().find(function (p) { return p.id === id; }) || null; }
  function canWrite() { var g = window.fiqEditor; return !(g && g.role && g.role !== 'editor'); }
  function saveNow() { try { if (typeof save === 'function') save(); else (0, eval)('save()'); } catch (e) { console.error('Project Check: save', e); } }
  var idn = 0;
  function nid(p) { idn++; return (p || 'pc') + Date.now().toString(36) + idn.toString(36) + Math.random().toString(36).slice(2, 5); }
  function esc(v) { return String(v === null || v === undefined ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(v, d) { var n = Number(v); return isFinite(n) ? n : (d || 0); }

  // ---------- Catalogue ----------
  // kind 'panel'  : a board that should be in the cutting list (compared by name and quantity).
  // kind 'item'   : bought-in item; checked against Hardware & extras (or drawer-box panels).
  var COMPS = [
    { k: 'side',       l: 'Sides',         kind: 'panel', base: 1 },
    { k: 'top',        l: 'Top',           kind: 'panel', base: 1 },
    { k: 'bottom',     l: 'Bottom',        kind: 'panel', base: 1 },
    { k: 'back',       l: 'Back',          kind: 'panel', base: 1 },
    { k: 'shelf',      l: 'Shelves',       kind: 'panel', max: 12 },
    { k: 'divider',    l: 'Dividers',      kind: 'panel', max: 4 },
    { k: 'door',       l: 'Doors',         kind: 'panel', max: 4 },
    { k: 'drawerfront',l: 'Drawer fronts', kind: 'panel', max: 8 },
    { k: 'drawer',     l: 'Drawers',       kind: 'item',  max: 8, unit: 'each', hw: /runner|drawer/i },
    { k: 'pole',       l: 'Hanging pole',  kind: 'item',  max: 4, unit: 'each', hw: /rail|pole/i },
    { k: 'led',        l: 'LED lighting',  kind: 'item',  max: 4, unit: 'each', hw: /led\s*light|^led$|led strip/i }
  ];
  var COMP = {}; COMPS.forEach(function (c) { COMP[c.k] = c; });
  var BASE_DEFAULT = { side: 2, top: 1, bottom: 1, back: 1 };

  // Things around the furniture. 'panel' ones are looked for in the cutting list; the others are noted for ordering.
  var EXTRAS = [
    { k: 'plinth',     l: 'Plinth / kickboard', kind: 'panel', ask: true },
    { k: 'infill',     l: 'Infill panels',      kind: 'panel' },
    { k: 'cover',      l: 'Cover panels',       kind: 'panel' },
    { k: 'filler',     l: 'Filler pieces',      kind: 'panel' },
    { k: 'flooring',   l: 'Flooring',           kind: 'note' },
    { k: 'lighting',   l: 'Other lighting',     kind: 'note' },
    { k: 'electrical', l: 'Electrical',         kind: 'note' },
    { k: 'finishing',  l: 'Other finishing',    kind: 'note' }
  ];
  var EXTRA = {}; EXTRAS.forEach(function (c) { EXTRA[c.k] = c; });

  var KINDS = {
    wardrobe: { l: 'Wardrobe',    h: 2400, w: 800, d: 0.55, defaults: { shelf: 4, pole: 1 } },
    kbase:    { l: 'Kitchen base',h: 720,  w: 600, d: 0.62, defaults: { shelf: 1, door: 1 } },
    kwall:    { l: 'Kitchen wall',h: 720,  w: 600, d: 0.35, defaults: { shelf: 1, door: 1 } },
    ktall:    { l: 'Tall unit',   h: 2200, w: 600, d: 0.62, defaults: { shelf: 4, door: 2 } },
    utility:  { l: 'Utility / other', h: 2000, w: 600, d: 0.55, defaults: { shelf: 2 } }
  };
  var WIDTHS = [300, 400, 450, 500, 600, 800, 900, 1000, 1200];

  // Cutting-list part name -> component key (first rule that matches wins).
  var RULES = [
    [/drawer.*front|front.*drawer|drawer\s*fascia/i, 'drawerfront'],
    [/drawer/i, 'drawer'],
    [/plinth|kick\s*-?board|toe\s*-?kick/i, 'plinth'],
    [/in\s*-?fill|scribe/i, 'infill'],
    [/cover|end\s*cap|fascia|cornice|pelmet|bulkhead/i, 'cover'],
    [/filler/i, 'filler'],
    [/door/i, 'door'],
    [/shel(f|ves)/i, 'shelf'],
    [/divider|partition|upright/i, 'divider'],
    [/back/i, 'back'],
    [/\btop\b|roof/i, 'top'],
    [/bottom|\bbase\b|floor/i, 'bottom'],
    [/side|gable|\bend\b|left|right/i, 'side']
  ];
  function classify(name) { var n = String(name || ''); for (var i = 0; i < RULES.length; i++) if (RULES[i][0].test(n)) return RULES[i][1]; return null; }

  // ---------- Data on the job ----------
  function peek(p) { return p && p.projectCheck && typeof p.projectCheck === 'object' ? p.projectCheck : null; }
  function data(p) {
    if (!p.projectCheck || typeof p.projectCheck !== 'object') p.projectCheck = { v: 1, units: [], extras: {} };
    var d = p.projectCheck; if (!Array.isArray(d.units)) d.units = []; if (!d.extras || typeof d.extras !== 'object') d.extras = {};
    return d;
  }
  function rooms(p) { return Array.isArray(p.rooms) ? p.rooms : []; }
  function cabs(p) { return Array.isArray(p.cabinets) ? p.cabinets : []; }
  function roomName(p, id) { var r = rooms(p).find(function (x) { return x.id === id; }); return r ? r.name : (id ? 'Room' : 'No room'); }
  function newCarcass(unit, base) {
    var k = KINDS[unit.kind] || KINDS.wardrobe, comps = {};
    var src = base || null;
    COMPS.forEach(function (c) { comps[c.k] = src ? num(src.comps[c.k]) : (BASE_DEFAULT[c.k] || 0) + 0; });
    if (!src) Object.keys(k.defaults).forEach(function (kk) { comps[kk] = k.defaults[kk]; });
    return { id: nid('car'), w: src ? src.w : k.w, comps: comps };
  }
  function newUnit(p, roomId, cabinetId, kind) {
    var u = { id: nid('unit'), roomId: roomId || null, cabinetId: cabinetId || null, kind: kind || 'wardrobe', name: '', carcasses: [] };
    var d = data(p), n = d.units.filter(function (x) { return x.roomId === u.roomId && x.kind === u.kind; }).length + 1;
    u.name = (KINDS[u.kind] || KINDS.wardrobe).l + ' ' + n;
    u.carcasses.push(newCarcass(u)); d.units.push(u); return u;
  }
  function unitsOfRoom(p, roomId) { var d = peek(p); return d ? d.units.filter(function (u) { return (u.roomId || null) === (roomId || null); }) : []; }
  function extraOf(p, roomId, k) { var d = peek(p); var r = d && d.extras[roomId || '_']; return (r && r[k]) || null; }

  // ---------- Expected vs cutting list ----------
  // Cutting-list parts of the cabinets a unit is tied to (its own drawing; if none, every drawing in its room).
  function scopeCabs(p, unit) {
    if (unit.cabinetId) { var c = cabs(p).find(function (x) { return x.id === unit.cabinetId; }); return c ? [c] : []; }
    return cabs(p).filter(function (c) { return (c.roomId || null) === (unit.roomId || null); });
  }
  function foundCounts(cabList) {
    var out = {}, other = {};
    cabList.forEach(function (c) { (c.parts || []).forEach(function (pt) {
      var q = Math.max(0, num(pt.qty, 1)); if (!(String(pt.name || '').trim() || pt.length || pt.width)) return;
      var k = classify(pt.name); if (k) out[k] = (out[k] || 0) + q; else other[String(pt.name || 'Unnamed').trim()] = (other[String(pt.name || 'Unnamed').trim()] || 0) + q;
    }); });
    return { by: out, other: other };
  }
  function hwFind(cabList, re) {
    var best = null;
    cabList.forEach(function (c) { (c.hardwareChecklist || []).forEach(function (h) { if (re.test(String(h.name || '')) && (!best || (h.done && !best.done))) best = h; }); });
    return best;
  }
  function expectedOf(unit) { var e = {}; unit.carcasses.forEach(function (c) { COMPS.forEach(function (k) { var n = Math.max(0, Math.floor(num(c.comps && c.comps[k.k]))); if (n) e[k.k] = (e[k.k] || 0) + n; }); }); return e; }

  // status: ok (green) | check (amber) | missing (red) | info (not checkable) | none (confirmed not needed)
  function compare(p, units) {
    // Group the units by the drawings they are checked against, so one drawing is counted once.
    var rows = [], expAll = {}, cabSet = {};
    units.forEach(function (u) { var e = expectedOf(u); Object.keys(e).forEach(function (k) { expAll[k] = (expAll[k] || 0) + e[k]; }); scopeCabs(p, u).forEach(function (c) { cabSet[c.id] = c; }); });
    var cabList = Object.keys(cabSet).map(function (id) { return cabSet[id]; });
    var f = foundCounts(cabList);
    COMPS.forEach(function (c) {
      var exp = expAll[c.k] || 0, found = f.by[c.k] || 0;
      if (!exp && !(c.kind === 'panel' && found)) return;
      var row = { k: c.k, label: c.l, exp: exp, found: found, status: 'ok', note: '' };
      if (c.kind === 'panel') {
        if (!exp) { row.status = 'check'; row.note = 'In the cutting list but not in Project Check'; }
        else if (found === exp) row.status = 'ok';
        else if (found === 0) { row.status = 'missing'; row.note = 'Not in the cutting list'; }
        else { row.status = 'check'; row.note = found < exp ? 'Only ' + found + ' of ' + exp + ' found' : found + ' found, ' + exp + ' expected'; }
      } else {
        var h = hwFind(cabList, c.hw), boxes = c.k === 'drawer' ? (f.by.drawer || 0) : 0;
        row.found = h ? (h.done ? (num(h.qty) || 1) : 0) : (boxes ? boxes : 0);
        if (c.k === 'drawer' && boxes && !(h && h.done)) { row.status = 'ok'; row.note = 'Drawer parts in the cutting list'; row.found = exp; }
        else if (!h) { row.status = 'missing'; row.note = 'Not in Hardware & extras'; }
        else if (!h.done) { row.status = 'check'; row.note = 'In Hardware & extras but not ticked yet'; }
        else if (num(h.qty) && num(h.qty) !== exp) { row.status = 'check'; row.found = num(h.qty); row.note = num(h.qty) + ' in Hardware & extras, ' + exp + ' expected'; }
        else { row.found = exp; }
      }
      rows.push(row);
    });
    return { rows: rows, cabs: cabList, other: f.other, found: f.by };
  }
  function compareExtras(p, roomId) {
    var d = peek(p), out = [], roomCabs = cabs(p).filter(function (c) { return (c.roomId || null) === (roomId || null); });
    var f = foundCounts(roomCabs);
    EXTRAS.forEach(function (e) {
      var x = extraOf(p, roomId, e.k), found = f.by[e.k] || 0;
      if (!x) { if (e.kind === 'panel' && (e.ask || found)) out.push({ k: e.k, label: e.l, status: found ? 'check' : 'check', exp: 0, found: found, note: found ? 'In the cutting list but not answered in Project Check' : 'Not answered yet. Is it needed?' }); return; }
      if (x.state === 'no') { out.push({ k: e.k, label: e.l, status: 'none', exp: 0, found: found, note: 'Confirmed not required' }); return; }
      var exp = Math.max(1, Math.floor(num(x.qty, 1)));
      if (e.kind === 'note') { out.push({ k: e.k, label: e.l, status: 'info', exp: exp, found: null, note: 'Noted for ordering' + (x.note ? ': ' + x.note : '') }); return; }
      var row = { k: e.k, label: e.l, exp: exp, found: found, status: 'ok', note: '' };
      if (found === exp) row.status = 'ok'; else if (!found) { row.status = 'missing'; row.note = 'Not in the cutting list'; } else { row.status = 'check'; row.note = found + ' found, ' + exp + ' expected'; }
      out.push(row);
    });
    return out;
  }
  // Per carcass: which of its components are covered. Found pieces are handed out carcass by carcass in order.
  function carcassStatus(unit, rows) {
    var left = {}, byK = {}; rows.forEach(function (r) { byK[r.k] = r; left[r.k] = Math.max(0, r.found || 0); if (r.status === 'ok') left[r.k] = Math.max(left[r.k], r.exp); });
    return unit.carcasses.map(function (c) {
      var o = {};
      COMPS.forEach(function (k) {
        var n = Math.max(0, Math.floor(num(c.comps && c.comps[k.k]))); if (!n) return;
        var r = byK[k.k]; if (!r) return;
        if (r.status === 'info') { o[k.k] = 'ok'; return; }
        if (k.kind === 'item' && r.status !== 'ok') { o[k.k] = r.status; return; }
        var give = Math.min(n, left[k.k] || 0); left[k.k] = (left[k.k] || 0) - give;
        o[k.k] = give >= n ? 'ok' : (give === 0 ? 'missing' : 'check');
      });
      return o;
    });
  }

  // ---------- Pictures: an isometric 3D carcass drawn from its components ----------
  var C_NAVY = '#061a33', C_BLUE = '#174E98', C_GREEN = '#2f7d16';
  var STAT = { ok: ['#bbf7d0', '#15803d'], check: ['#fde68a', '#b45309'], missing: ['#fecaca', '#b91c1c'] };
  // opts: w (mm), h (mm), d (depth ratio), comps {k:n}, stat {k:'ok'|'check'|'missing'}, accent (component key to highlight), mini
  function carcassSvg(o) {
    var comps = o.comps || {}, stat = o.stat || null, accent = o.accent || null;
    var W = Math.max(0.25, num(o.w, 600) / 600), H = Math.max(0.3, num(o.h, 2000) / 1200), D = num(o.d, 0.55) * 1.0;
    var c30 = 0.866, s30 = 0.5;
    function P(x, y, z) { return [(x - z) * c30, (x + z) * s30 - y]; }
    // bounding box of the outer cuboid to fit the picture
    var corners = [P(0, 0, 0), P(W, 0, 0), P(0, 0, D), P(W, 0, D), P(0, H, 0), P(W, H, 0), P(0, H, D), P(W, H, D)];
    var minX = Math.min.apply(null, corners.map(function (c) { return c[0]; })), maxX = Math.max.apply(null, corners.map(function (c) { return c[0]; }));
    var minY = Math.min.apply(null, corners.map(function (c) { return c[1]; })), maxY = Math.max.apply(null, corners.map(function (c) { return c[1]; }));
    var pad = 0.08, bw = maxX - minX + pad * 2, bh = maxY - minY + pad * 2;
    var vb = (minX - pad).toFixed(3) + ' ' + (minY - pad).toFixed(3) + ' ' + bw.toFixed(3) + ' ' + bh.toFixed(3);
    var sw = (Math.max(bw, bh) / (o.mini ? 38 : 70)).toFixed(4);
    function pts(a) { return a.map(function (q) { return q[0].toFixed(3) + ',' + q[1].toFixed(3); }).join(' '); }
    function col(k, base) { var s = stat && stat[k]; if (s && STAT[s]) return STAT[s]; if (accent === k) return ['#bfdbfe', C_BLUE]; return base; }
    function poly(a, fill, stroke, extra) { return '<polygon points="' + pts(a) + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '" stroke-linejoin="round"' + (extra || '') + '/>'; }
    function line(a, b, stroke, w, extra) { var p1 = a, p2 = b; return '<line x1="' + p1[0].toFixed(3) + '" y1="' + p1[1].toFixed(3) + '" x2="' + p2[0].toFixed(3) + '" y2="' + p2[1].toFixed(3) + '" stroke="' + stroke + '" stroke-width="' + w + '" stroke-linecap="round"' + (extra || '') + '/>'; }
    var T = 0.035; // board thickness in picture units
    var n = function (k) { return Math.max(0, Math.floor(num(comps[k]))); };
    var g = [];
    var back = col('back', ['#dbe5f8', C_NAVY]), side = col('side', ['#e6edfb', C_NAVY]), bot = col('bottom', ['#eef3fd', C_NAVY]), topc = col('top', ['#f6f8fe', C_NAVY]);
    var dashed = ' stroke-dasharray="' + (Number(sw) * 2).toFixed(3) + ' ' + (Number(sw) * 2).toFixed(3) + '" opacity="0.55"';
    // back panel (plane z = 0)
    g.push(poly([P(0, 0, 0), P(W, 0, 0), P(W, H, 0), P(0, H, 0)], n('back') || accent === 'back' ? back[0] : '#f8fafc', n('back') || accent === 'back' ? back[1] : '#94a3b8', n('back') ? '' : dashed));
    // left side, inside face (plane x = 0)
    g.push(poly([P(0, 0, 0), P(0, 0, D), P(0, H, D), P(0, H, 0)], n('side') ? side[0] : '#f1f5f9', n('side') ? side[1] : '#94a3b8', n('side') ? '' : dashed));
    // bottom inside (plane y = T)
    g.push(poly([P(0, T, 0), P(W, T, 0), P(W, T, D), P(0, T, D)], n('bottom') ? bot[0] : '#f1f5f9', n('bottom') ? bot[1] : '#94a3b8', n('bottom') ? '' : dashed));
    // dividers (vertical boards)
    var nd = n('divider');
    for (var i = 1; i <= nd; i++) { var x = W * i / (nd + 1); var dc = col('divider', ['#e6edfb', C_NAVY]); g.push(poly([P(x, T, 0), P(x, T, D), P(x, H - T, D), P(x, H - T, 0)], dc[0], dc[1])); }
    // drawers occupy the bottom; shelves share what is left above
    var nDr = Math.max(n('drawer'), n('drawerfront')), drH = nDr ? Math.min(0.6 * H, nDr * 0.16 * H) : 0, one = nDr ? drH / nDr : 0;
    var shelfTop = H - T, shelfBot = T + drH, ns = n('shelf');
    for (var s = 1; s <= ns; s++) {
      var y = shelfBot + (shelfTop - shelfBot) * s / (ns + 1), sc = col('shelf', ['#ffffff', C_NAVY]);
      g.push(poly([P(0, y, 0.02), P(W, y, 0.02), P(W, y, D - 0.01), P(0, y, D - 0.01)], sc[0], sc[1]));
      g.push(poly([P(0, y - T, D - 0.01), P(W, y - T, D - 0.01), P(W, y, D - 0.01), P(0, y, D - 0.01)], sc[1] === C_NAVY ? '#d5e0f6' : sc[0], sc[1]));
    }
    // hanging pole(s)
    var np = n('pole');
    for (var q = 0; q < np; q++) { var py = (shelfTop - 0.14 * H) - q * 0.0, pc = stat && stat.pole ? STAT[stat.pole][1] : (accent === 'pole' ? C_BLUE : '#64748b'); g.push(line(P(0.02, py, D * 0.5), P(W - 0.02, py, D * 0.5), pc, (Number(sw) * 3.2).toFixed(3))); g.push(line(P(0.02, py + 0.05, D * 0.5), P(0.02, py, D * 0.5), pc, sw)); g.push(line(P(W - 0.02, py + 0.05, D * 0.5), P(W - 0.02, py, D * 0.5), pc, sw)); }
    // LED strip along the front of the top
    if (n('led')) { var lc = stat && stat.led ? STAT[stat.led][1] : '#f59e0b'; g.push(line(P(0.03, H - T - 0.02, D - 0.03), P(W - 0.03, H - T - 0.02, D - 0.03), lc, (Number(sw) * 7).toFixed(3), ' opacity="0.28"')); g.push(line(P(0.03, H - T - 0.02, D - 0.03), P(W - 0.03, H - T - 0.02, D - 0.03), lc, (Number(sw) * 2.4).toFixed(3))); }
    // drawer boxes and fronts (stacked at the bottom, on the front plane z = D)
    for (var r = 0; r < nDr; r++) {
      var y0 = T + r * one + 0.012, y1 = T + (r + 1) * one - 0.012;
      var hasF = r < n('drawerfront'), hasB = r < n('drawer');
      if (hasB) { var bc = col('drawer', ['#e0e7ff', C_BLUE]); g.push(poly([P(0.04, y0, D - 0.05), P(W - 0.04, y0, D - 0.05), P(W - 0.04, y1 - 0.02, D - 0.05), P(0.04, y1 - 0.02, D - 0.05)], bc[0], bc[1])); }
      if (hasF) { var fc = col('drawerfront', ['#ffffff', C_NAVY]); g.push(poly([P(0.005, y0, D + 0.01), P(W - 0.005, y0, D + 0.01), P(W - 0.005, y1, D + 0.01), P(0.005, y1, D + 0.01)], fc[0], fc[1])); g.push(line(P(W * 0.4, y1 - one * 0.3, D + 0.012), P(W * 0.6, y1 - one * 0.3, D + 0.012), fc[1], (Number(sw) * 2.4).toFixed(3))); }
    }
    // doors (on the front plane, a little see-through so the inside still shows)
    var ndo = n('door');
    for (var m = 0; m < ndo; m++) {
      var dx0 = W * m / ndo + 0.006, dx1 = W * (m + 1) / ndo - 0.006, doc = col('door', ['#ffffff', C_NAVY]);
      g.push(poly([P(dx0, drH + T, D + 0.02), P(dx1, drH + T, D + 0.02), P(dx1, H - T, D + 0.02), P(dx0, H - T, D + 0.02)], doc[0], doc[1], ' fill-opacity="0.62"'));
      var hx = m % 2 === 0 ? dx1 - 0.05 : dx0 + 0.05; g.push(line(P(hx, (drH + H) / 2 - 0.07, D + 0.025), P(hx, (drH + H) / 2 + 0.07, D + 0.025), doc[1], (Number(sw) * 2.4).toFixed(3)));
    }
    // right side, outside (plane x = W) and top (plane y = H) so it reads as a solid carcass
    g.push(poly([P(W, 0, 0), P(W, 0, D), P(W, H, D), P(W, H, 0)], n('side') ? side[0] : 'none', n('side') ? side[1] : '#94a3b8', n('side') ? ' fill-opacity="0.9"' : dashed));
    g.push(poly([P(0, H, 0), P(W, H, 0), P(W, H, D), P(0, H, D)], n('top') ? topc[0] : 'none', n('top') ? topc[1] : '#94a3b8', n('top') ? '' : dashed));
    return '<svg viewBox="' + vb + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true" preserveAspectRatio="xMidYMax meet">' + g.join('') + '</svg>';
  }
  // Small pictures for the choices (one component highlighted on a plain carcass, or a drawing for the extras).
  function iconSvg(k) {
    if (COMP[k]) {
      var comps = { side: 2, top: 1, bottom: 1, back: 1 }; if (k !== 'side' && k !== 'top' && k !== 'bottom' && k !== 'back') comps[k] = k === 'shelf' ? 3 : k === 'drawer' || k === 'drawerfront' ? 2 : k === 'door' ? 2 : 1;
      if (k === 'side' || k === 'top' || k === 'bottom' || k === 'back') comps[k] = comps[k];
      return carcassSvg({ w: 800, h: 1100, d: 0.55, comps: comps, accent: k, mini: true });
    }
    var s = '<svg viewBox="0 0 64 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" fill="none" stroke="' + C_NAVY + '" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">';
    if (k === 'plinth') s += '<path d="M6 30 L30 40 L58 28 L58 34 L30 46 L6 36 Z" fill="#bfdbfe" stroke="' + C_BLUE + '"/><path d="M6 30 L30 18 L58 28 L30 40 Z" fill="#fff" opacity=".7"/><path d="M30 40 L30 46"/>';
    else if (k === 'infill') s += '<path d="M10 40 L10 10 L20 6 L20 36 Z" fill="#e6edfb"/><path d="M20 36 L20 6 L54 14 L54 44 Z" fill="#bfdbfe" stroke="' + C_BLUE + '"/><path d="M20 36 L54 44"/>';
    else if (k === 'cover') s += '<path d="M12 40 L12 8 L22 4 L22 36 Z" fill="#bfdbfe" stroke="' + C_BLUE + '"/><path d="M22 36 L22 4 L52 10 L52 42 Z" fill="#fff"/>';
    else if (k === 'filler') s += '<path d="M26 42 L26 8 L32 6 L32 40 Z" fill="#bfdbfe" stroke="' + C_BLUE + '"/><path d="M8 38 L8 12 L24 8 L24 36 Z" fill="#fff"/><path d="M34 40 L34 10 L56 14 L56 42 Z" fill="#fff"/>';
    else if (k === 'flooring') s += '<path d="M6 30 L30 18 L58 30 L34 44 Z" fill="#fde7c3" stroke="#92400e"/><path d="M18 24 L42 38 M30 18 L50 33 M12 28 L34 44" stroke="#92400e" stroke-width="1.2"/>';
    else if (k === 'lighting') s += '<path d="M32 6 C22 6 18 14 22 21 C24 25 26 27 26 31 L38 31 C38 27 40 25 42 21 C46 14 42 6 32 6 Z" fill="#fde68a" stroke="#b45309"/><path d="M27 35 H37 M28 39 H36"/><path d="M32 1 V3 M12 10 L14 12 M52 10 L50 12" stroke="#b45309"/>';
    else if (k === 'electrical') s += '<rect x="14" y="8" width="36" height="32" rx="6" fill="#e6edfb" stroke="' + C_BLUE + '"/><circle cx="26" cy="24" r="2.4" fill="' + C_NAVY + '"/><circle cx="38" cy="24" r="2.4" fill="' + C_NAVY + '"/><path d="M32 12 V16" /><path d="M32 32 V36"/>';
    else s += '<path d="M8 20 L32 8 L56 20 L32 32 Z" fill="#fff"/><path d="M8 20 L8 36 L32 46 L32 32 Z" fill="#e6edfb"/><path d="M56 20 L56 36 L32 46 L32 32 Z" fill="#bfdbfe" stroke="' + C_BLUE + '"/>';
    return s + '</svg>';
  }
  function projectCheckIcon() {
    return '<svg viewBox="0 0 32 32" width="20" height="20" aria-hidden="true" style="vertical-align:-4px;margin-right:6px" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M4 10 L14 5 L24 10 L24 24 L14 29 L4 24 Z"/><path d="M4 10 L14 15 L24 10 M14 15 L14 29"/><path d="M19 19 l3 3 l6 -7" stroke="#2f7d16" stroke-width="2.6"/></svg>';
  }

  // ---------- Styles ----------
  var STYLE_ID = 'fiqpc-style';
  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement('style'); s.id = STYLE_ID;
    s.textContent = [
      '#projectCheckBtn{display:inline-flex;align-items:center;font-weight:800;white-space:nowrap;border:2px solid ' + C_NAVY + ';color:' + C_NAVY + ';background:#fff;grid-area:auto}',
      '#projectCheckBtn:hover{background:#eaf1ff}',
      '#fiqpc{position:fixed;inset:0;z-index:2147483000;background:rgba(6,26,51,.55);display:none;align-items:stretch;justify-content:center;font-family:Inter,Segoe UI,Arial,sans-serif;color:' + C_NAVY + '}',
      '#fiqpc.open{display:flex}',
      '#fiqpc .win{background:#f4f7fc;width:min(1280px,100%);margin:0 auto;overflow:auto;display:flex;flex-direction:column;max-height:100vh}',
      '#fiqpc .bar{position:sticky;top:0;z-index:5;display:flex;gap:10px;align-items:center;padding:10px 16px;background:#fff;border-bottom:2px solid #dbe5f8;flex-wrap:wrap}',
      '#fiqpc .bar h2{margin:0;font-size:20px;font-weight:900;letter-spacing:.02em;flex:1;min-width:200px}',
      '#fiqpc .bar h2 small{display:block;font-size:12px;font-weight:600;color:#475f86;letter-spacing:0}',
      '#fiqpc button,.fiqpc-card button{font:inherit;cursor:pointer}',
      '.fiqpc-btn{border:2px solid ' + C_NAVY + ';background:#fff;color:' + C_NAVY + ';border-radius:10px;padding:8px 14px;font-weight:800;font-size:15px}',
      '.fiqpc-btn:hover{background:#eaf1ff}.fiqpc-btn.pri{background:' + C_BLUE + ';border-color:' + C_BLUE + ';color:#fff}.fiqpc-btn.sm{padding:4px 10px;font-size:13px;border-radius:8px}.fiqpc-btn.danger{border-color:#b91c1c;color:#b91c1c}',
      '.fiqpc-btn:disabled{opacity:.45;cursor:default}',
      '#fiqpc .tabs{display:flex;gap:8px;flex-wrap:wrap;padding:12px 16px 0}',
      '#fiqpc .tab{border:2px solid #b9c9e8;background:#fff;color:' + C_NAVY + ';border-radius:999px;padding:7px 16px;font-weight:800}',
      '#fiqpc .tab.on{background:' + C_NAVY + ';border-color:' + C_NAVY + ';color:#fff}',
      '#fiqpc .body{padding:14px 16px 40px;display:flex;flex-direction:column;gap:14px}',
      '.fiqpc-sec{background:#fff;border:2px solid #dbe5f8;border-radius:16px;padding:14px}',
      '.fiqpc-sec h3{margin:0 0 10px;font-size:15px;font-weight:900;letter-spacing:.04em;text-transform:uppercase;color:' + C_BLUE + '}',
      '.fiqpc-unithead{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px}',
      '.fiqpc-unithead input,.fiqpc-unithead select{font:inherit;font-weight:800;border:2px solid #b9c9e8;border-radius:8px;padding:6px 10px;color:' + C_NAVY + ';background:#fff;max-width:100%}',
      '.fiqpc-unithead input.nm{min-width:150px;flex:1;font-size:17px;width:auto}','.fiqpc-unithead select{width:auto!important;flex:0 0 auto}',
      '.fiqpc-scene{display:flex;align-items:flex-end;gap:6px;overflow-x:auto;padding:8px 4px 10px;background:linear-gradient(#f4f7fc,#e8eefb);border-radius:12px;min-height:150px}',
      '.fiqpc-car{flex:0 0 auto;cursor:pointer;border:3px solid transparent;border-radius:12px;padding:2px 2px 0;position:relative;background:transparent;text-align:center}',
      '.fiqpc-car svg{display:block;height:var(--ch,190px);width:auto;max-width:240px}',
      '.fiqpc-car.sel{border-color:' + C_BLUE + ';background:rgba(23,78,152,.08)}',
      '.fiqpc-car .no{display:block;font-size:12px;font-weight:900;color:' + C_NAVY + ';margin-top:2px}',
      '.fiqpc-add{flex:0 0 auto;align-self:center;border:3px dashed #8fa8df;border-radius:12px;background:#fff;color:' + C_BLUE + ';font-weight:900;padding:18px 14px;min-width:92px;font-size:15px}',
      '.fiqpc-pick{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-top:10px}',
      '.fiqpc-tile{border:2px solid #b9c9e8;border-radius:14px;background:#fff;padding:6px 8px 8px;display:flex;flex-direction:column;align-items:center;gap:2px}',
      '.fiqpc-tile.has{border-color:' + C_BLUE + ';background:#f1f6ff}',
      '.fiqpc-tile svg{width:100%;height:78px}',
      '.fiqpc-tile b{font-size:14px}',
      '.fiqpc-step{display:flex;align-items:center;gap:6px;margin-top:2px}',
      '.fiqpc-step button{width:42px;height:42px;border-radius:10px;border:2px solid ' + C_NAVY + ';background:#fff;font-size:24px;font-weight:900;line-height:1;color:' + C_NAVY + ';padding:0}',
      '.fiqpc-step button.p{background:' + C_BLUE + ';border-color:' + C_BLUE + ';color:#fff}',
      '.fiqpc-step output{min-width:34px;text-align:center;font-size:22px;font-weight:900}',
      '.fiqpc-chips{display:flex;gap:6px;flex-wrap:wrap;align-items:center}',
      '.fiqpc-chip{border:2px solid #b9c9e8;background:#fff;border-radius:999px;padding:4px 12px;font-weight:800;font-size:14px;color:' + C_NAVY + '}',
      '.fiqpc-chip.on{background:' + C_NAVY + ';border-color:' + C_NAVY + ';color:#fff}',
      '.fiqpc-ask{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}',
      '.fiqpc-ex{border:3px solid #b9c9e8;border-radius:14px;background:#fff;padding:8px;display:flex;flex-direction:column;align-items:center;gap:4px}',
      '.fiqpc-ex.open{border-color:#f59e0b;background:#fffbeb}.fiqpc-ex.yes{border-color:' + C_GREEN + ';background:#f0fdf4}.fiqpc-ex.no{border-color:#94a3b8;background:#f8fafc}',
      '.fiqpc-ex svg{width:100%;height:70px}.fiqpc-ex b{font-size:15px}',
      '.fiqpc-ex .ans{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}',
      '.fiqpc-ex input.note{width:100%;font:inherit;font-size:13px;border:2px solid #b9c9e8;border-radius:8px;padding:4px 8px}',
      '.fiqpc-empty{padding:26px;text-align:center;color:#475f86;font-weight:700}',
      '.fiqpc-sum{display:flex;gap:8px;flex-wrap:wrap}',
      '.fiqpc-pill{border:2px solid #dbe5f8;border-radius:999px;background:#fff;padding:4px 12px;font-weight:800;font-size:14px;display:flex;gap:6px;align-items:center}',
      '.fiqpc-pill i{font-style:normal;color:' + C_BLUE + '}',
      /* Panel Check card */
      '.fiqpc-card{background:#fff;border:2px solid #dbe5f8;border-radius:16px;padding:14px;margin:0 0 12px;color:' + C_NAVY + '}',
      '.fiqpc-card h3{margin:0;font-size:16px;font-weight:900;display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
      '.fiqpc-card .sub{font-size:13px;color:#475f86;font-weight:600;margin:2px 0 10px}',
      '.fiqpc-rows{display:flex;flex-direction:column;gap:6px;margin-top:10px}',
      '.fiqpc-row{display:grid;grid-template-columns:34px minmax(110px,1.2fr) 70px 70px minmax(120px,2fr);gap:8px;align-items:center;border-radius:12px;padding:6px 10px;border:2px solid}',
      '.fiqpc-row.ok{background:#f0fdf4;border-color:#86efac}.fiqpc-row.check{background:#fffbeb;border-color:#fcd34d}.fiqpc-row.missing{background:#fef2f2;border-color:#fca5a5}.fiqpc-row.info{background:#eff6ff;border-color:#bfdbfe}.fiqpc-row.none{background:#f8fafc;border-color:#cbd5e1}',
      '.fiqpc-row .ic{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-weight:900;color:#fff;font-size:17px}',
      '.fiqpc-row.ok .ic{background:#15803d}.fiqpc-row.check .ic{background:#d97706}.fiqpc-row.missing .ic{background:#b91c1c}.fiqpc-row.info .ic{background:#2563eb}.fiqpc-row.none .ic{background:#64748b}',
      '.fiqpc-row b{font-size:15px}.fiqpc-row .q{font-weight:800;text-align:center;font-size:15px}.fiqpc-row .q small{display:block;font-size:10px;font-weight:700;color:#475f86;text-transform:uppercase}',
      '.fiqpc-row .nt{font-size:13px;font-weight:700;color:#334155}',
      '.fiqpc-legend{display:flex;gap:10px;flex-wrap:wrap;font-size:12px;font-weight:800}.fiqpc-legend span::before{content:"";display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:5px;vertical-align:-1px}',
      '.fiqpc-legend .g::before{background:#15803d}.fiqpc-legend .a::before{background:#d97706}.fiqpc-legend .r::before{background:#b91c1c}',
      '.fiqpc-tot{display:flex;gap:8px;flex-wrap:wrap}.fiqpc-tot span{border-radius:999px;padding:3px 12px;font-weight:900;font-size:14px}',
      '.fiqpc-tot .g{background:#dcfce7;color:#166534}.fiqpc-tot .a{background:#fef3c7;color:#92400e}.fiqpc-tot .r{background:#fee2e2;color:#991b1b}',
      '@media (max-width:640px){.fiqpc-row{grid-template-columns:30px 1fr 58px 58px}.fiqpc-row .nt{grid-column:1 / -1}#fiqpc .bar{padding:8px 10px}}'
    ].join('\n');
    document.head.appendChild(s);
  }

  // ---------- The Project Check window ----------
  var ui = { jobId: null, roomId: null, unitId: null, carId: null, addingRoom: false, from: 'design' };
  var root = null, saveTimer = null;
  function ro() { return !canWrite(); }
  function queueSave() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 250); }
  function jobTitle(p) { return p ? (p.customer || p.name || 'Untitled job') + (p.customer && p.name && p.name !== p.customer ? ' · ' + p.name : '') : 'Job'; }
  function curJob() { return jobById(ui.jobId); }
  function openQuestions(p) {
    var n = 0; rooms(p).concat(rooms(p).length ? [] : [{ id: null }]).forEach(function (r) {
      if (!unitsOfRoom(p, r.id).length) return;
      EXTRAS.forEach(function (e) { if (e.ask && !extraOf(p, r.id, e.k)) n++; });
    }); return n;
  }
  function roomList(p) { var r = rooms(p).map(function (x) { return { id: x.id, name: x.name || 'Room' }; }); var d = peek(p); if (d) d.units.forEach(function (u) { if (u.roomId && !r.some(function (x) { return x.id === u.roomId; })) r.push({ id: u.roomId, name: 'Room' }); if (!u.roomId && !r.some(function (x) { return x.id === null; })) r.push({ id: null, name: 'No room' }); }); if (!r.length) r.push({ id: null, name: 'No room' }); return r; }

  function ensureRoot() {
    if (root && document.body.contains(root)) return root;
    ensureStyle(); root = document.createElement('div'); root.id = 'fiqpc'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Project Check');
    root.addEventListener('click', onClick); root.addEventListener('change', onChange); root.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePC(); if (e.key === 'Enter' && e.target && e.target.id === 'fiqpcNewRoom') { var b = root.querySelector('[data-a="roomsave"]'); if (b) b.click(); } });
    document.body.appendChild(root); return root;
  }
  function openPC(jobId, roomId, cabinetId, from) {
    var s = st(), p = jobById(jobId || (s && s.currentProject)); if (!p) return;
    ui.jobId = p.id; ui.from = from || 'design'; ui.addingRoom = false;
    var cab = cabs(p).find(function (c) { return c.id === (cabinetId || (s && s.currentCabinet)); });
    ui.roomId = roomId !== undefined ? roomId : (cab ? (cab.roomId || null) : null);
    var rl = roomList(p); if (!rl.some(function (r) { return r.id === ui.roomId; })) ui.roomId = rl[0].id;
    ui.cabinetId = cab ? cab.id : null;
    var us = unitsOfRoom(p, ui.roomId); ui.unitId = us.length ? us[0].id : null; ui.carId = us.length ? us[0].carcasses[0].id : null;
    ensureRoot().classList.add('open'); renderPC();
  }
  function closePC() { if (root) root.classList.remove('open'); saveNow(); lastSig = ''; setTimeout(refreshAll, 50); }

  function tileHtml(k, n, dis) {
    var c = COMP[k], has = n > 0, lim = c.max || 6;
    return '<div class="fiqpc-tile' + (has ? ' has' : '') + '">' + iconSvg(k) + '<b>' + esc(c.l) + '</b><div class="fiqpc-step"><button type="button" data-a="comp" data-k="' + k + '" data-d="-1"' + (dis || n <= 0 ? ' disabled' : '') + ' aria-label="One less ' + esc(c.l) + '">−</button><output>' + n + '</output><button type="button" class="p" data-a="comp" data-k="' + k + '" data-d="1"' + (dis || n >= lim ? ' disabled' : '') + ' aria-label="One more ' + esc(c.l) + '">+</button></div></div>';
  }
  function unitHtml(p, u, dis) {
    var car = u.carcasses.find(function (c) { return c.id === ui.carId; }) || u.carcasses[0];
    var kind = KINDS[u.kind] || KINDS.wardrobe, sel = u.id === ui.unitId;
    var cabOpts = '<option value="">Any drawing in this room</option>' + cabs(p).map(function (c) { return '<option value="' + esc(c.id) + '"' + (u.cabinetId === c.id ? ' selected' : '') + '>' + esc((c.name || 'Drawing') + (c.roomId ? ' · ' + roomName(p, c.roomId) : '')) + '</option>'; }).join('');
    var kindOpts = Object.keys(KINDS).map(function (k) { return '<option value="' + k + '"' + (u.kind === k ? ' selected' : '') + '>' + esc(KINDS[k].l) + '</option>'; }).join('');
    var scene = u.carcasses.map(function (c, i) {
      return '<button type="button" class="fiqpc-car' + (sel && car && c.id === car.id ? ' sel' : '') + '" data-a="selcar" data-u="' + u.id + '" data-c="' + c.id + '" aria-label="Carcass ' + (i + 1) + '" style="--ch:' + (kind.h > 1500 ? 200 : 130) + 'px">' + carcassSvg({ w: c.w, h: kind.h, d: kind.d, comps: c.comps }) + '<span class="no">' + (i + 1) + ' · ' + c.w + '</span></button>';
    }).join('') + (dis ? '' : '<button type="button" class="fiqpc-add" data-a="addcar" data-u="' + u.id + '">+ Carcass</button>');
    var picker = '';
    if (sel && car) {
      var idx = u.carcasses.indexOf(car) + 1;
      picker = '<div style="margin-top:12px"><div class="fiqpc-unithead"><b style="font-size:16px">Carcass ' + idx + '</b><span class="fiqpc-chips">' + WIDTHS.map(function (w) { return '<button type="button" class="fiqpc-chip' + (car.w === w ? ' on' : '') + '" data-a="width" data-w="' + w + '"' + (dis ? ' disabled' : '') + '>' + w + '</button>'; }).join('') + '<small style="font-weight:700;color:#475f86">mm wide</small></span></div>' +
        '<div class="fiqpc-unithead">' + (dis ? '' : '<button type="button" class="fiqpc-btn sm" data-a="copycar">Copy this carcass</button><button type="button" class="fiqpc-btn sm" data-a="applyall">Same for all carcasses in this unit</button>' + (u.carcasses.length > 1 ? '<button type="button" class="fiqpc-btn sm danger" data-a="delcar">Remove carcass</button>' : '')) + '</div>' +
        '<div class="fiqpc-pick">' + COMPS.map(function (c) { return tileHtml(c.k, Math.floor(num(car.comps[c.k])), dis); }).join('') + '</div></div>';
    }
    return '<section class="fiqpc-sec"><div class="fiqpc-unithead"><input class="nm" data-a="uname" data-u="' + u.id + '" value="' + esc(u.name) + '" aria-label="Name"' + (dis ? ' disabled' : '') + '><select data-a="ukind" data-u="' + u.id + '" aria-label="Type"' + (dis ? ' disabled' : '') + '>' + kindOpts + '</select><select data-a="ucab" data-u="' + u.id + '" aria-label="Checked against drawing"' + (dis ? ' disabled' : '') + '>' + cabOpts + '</select>' + (dis ? '' : '<button type="button" class="fiqpc-btn sm danger" data-a="delunit" data-u="' + u.id + '">Delete unit</button>') + '</div><div class="fiqpc-scene" data-sel-unit="' + u.id + '">' + scene + '</div>' + picker + '</section>';
  }
  function extrasHtml(p, dis) {
    var tiles = EXTRAS.map(function (e) {
      var x = extraOf(p, ui.roomId, e.k), cls = !x ? (e.ask ? ' open' : '') : (x.state === 'yes' ? ' yes' : ' no');
      var body;
      if (x && x.state === 'yes') body = '<div class="fiqpc-step"><button type="button" data-a="exq" data-k="' + e.k + '" data-d="-1"' + (dis ? ' disabled' : '') + '>−</button><output>' + Math.max(1, num(x.qty, 1)) + '</output><button type="button" class="p" data-a="exq" data-k="' + e.k + '" data-d="1"' + (dis ? ' disabled' : '') + '>+</button></div>' + (e.kind === 'note' ? '<input class="note" data-a="exnote" data-k="' + e.k + '" value="' + esc(x.note || '') + '" placeholder="Note, e.g. 12 m of 2.5 mm cable"' + (dis ? ' disabled' : '') + '>' : '') + '<div class="ans"><button type="button" class="fiqpc-btn sm" data-a="exno" data-k="' + e.k + '"' + (dis ? ' disabled' : '') + '>Not required</button><button type="button" class="fiqpc-btn sm" data-a="exclear" data-k="' + e.k + '"' + (dis ? ' disabled' : '') + '>Undo</button></div>';
      else if (x && x.state === 'no') body = '<div class="ans"><span style="font-weight:800;color:#475f86">✓ Not required</span><button type="button" class="fiqpc-btn sm" data-a="exclear" data-k="' + e.k + '"' + (dis ? ' disabled' : '') + '>Change</button></div>';
      else body = '<div class="ans"><button type="button" class="fiqpc-btn sm pri" data-a="exyes" data-k="' + e.k + '"' + (dis ? ' disabled' : '') + '>Needed</button><button type="button" class="fiqpc-btn sm" data-a="exno" data-k="' + e.k + '"' + (dis ? ' disabled' : '') + '>Not required</button></div>';
      return '<div class="fiqpc-ex' + cls + '">' + iconSvg(e.k) + '<b>' + esc(e.l) + '</b>' + body + '</div>';
    }).join('');
    return '<section class="fiqpc-sec"><h3>Around the furniture</h3><div class="fiqpc-ask">' + tiles + '</div></section>';
  }
  function summaryHtml(p) {
    var d = peek(p), tot = {}, cars = 0, units = 0; if (d) d.units.forEach(function (u) { units++; cars += u.carcasses.length; var e = expectedOf(u); Object.keys(e).forEach(function (k) { tot[k] = (tot[k] || 0) + e[k]; }); });
    if (!units) return '';
    return '<div class="fiqpc-sum"><span class="fiqpc-pill">Whole job <i>' + units + ' unit' + (units === 1 ? '' : 's') + ' · ' + cars + ' carcass' + (cars === 1 ? '' : 'es') + '</i></span>' + COMPS.filter(function (c) { return tot[c.k]; }).map(function (c) { return '<span class="fiqpc-pill">' + esc(c.l) + ' <i>' + tot[c.k] + '</i></span>'; }).join('') + '</div>';
  }
  function renderPC() {
    var p = curJob(); if (!root || !p) return;
    var dis = ro(), scroll = root.querySelector('.win'), top = scroll ? scroll.scrollTop : 0;
    var rl = roomList(p), us = unitsOfRoom(p, ui.roomId), q = openQuestions(p);
    var tabs = rl.map(function (r) { return '<button type="button" class="tab' + (r.id === ui.roomId ? ' on' : '') + '" data-a="room" data-r="' + (r.id === null ? '' : esc(r.id)) + '">' + esc(r.name) + '</button>'; }).join('') +
      (dis ? '' : (ui.addingRoom ? '<span style="display:inline-flex;gap:6px"><input id="fiqpcNewRoom" placeholder="Room name" style="font:inherit;border:2px solid #b9c9e8;border-radius:999px;padding:6px 12px"><button type="button" class="fiqpc-btn sm pri" data-a="roomsave">Add</button></span>' : '<button type="button" class="tab" data-a="roomadd">+ Room</button>'));
    var kindsRow = dis ? '' : '<section class="fiqpc-sec"><h3>' + (us.length ? 'Add another unit to ' : 'What is in ') + esc(roomName(p, ui.roomId)) + '?</h3><div class="fiqpc-ask">' + Object.keys(KINDS).map(function (k) { var kk = KINDS[k]; return '<button type="button" class="fiqpc-ex" data-a="addunit" data-k="' + k + '" style="cursor:pointer;font:inherit;color:inherit">' + carcassSvg({ w: kk.w, h: kk.h, d: kk.d, comps: Object.assign({ side: 2, top: 1, bottom: 1, back: 1 }, kk.defaults), mini: true }) + '<b>' + esc(kk.l) + '</b><span class="fiqpc-btn sm pri">+ Add</span></button>'; }).join('') + '</div></section>';
    root.innerHTML = '<div class="win"><div class="bar"><button type="button" class="fiqpc-btn" data-a="close">← ' + (ui.from === 'panelcheck' ? 'Back to Panel Check' : 'Back to drawing') + '</button><h2>PROJECT CHECK<small>' + esc(jobTitle(p)) + '</small></h2>' + (q ? '<span class="fiqpc-pill" style="border-color:#f59e0b;background:#fffbeb">' + q + ' question' + (q === 1 ? '' : 's') + ' open</span>' : '') + '<button type="button" class="fiqpc-btn pri" data-a="close">Done</button></div>' +
      '<div class="tabs">' + tabs + '</div><div class="body">' + (dis ? '<div class="fiqpc-sec">View only. You do not have permission to change this job.</div>' : '') +
      summaryHtml(p) +
      (us.length ? us.map(function (u) { return unitHtml(p, u, dis); }).join('') : '<div class="fiqpc-sec fiqpc-empty">Nothing added to this room yet. Pick what is going in below.</div>') +
      kindsRow + (us.length ? extrasHtml(p, dis) : '') + '</div></div>';
    var w = root.querySelector('.win'); if (w) w.scrollTop = top;
  }

  function onClick(e) {
    var t = e.target.closest && e.target.closest('[data-a]'); if (!t || !root.contains(t)) return;
    var a = t.getAttribute('data-a'), p = curJob(); if (!p) return;
    if (a === 'close') { e.preventDefault(); closePC(); return; }
    if (a === 'room') { ui.roomId = t.getAttribute('data-r') || null; var us = unitsOfRoom(p, ui.roomId); ui.unitId = us.length ? us[0].id : null; ui.carId = us.length ? us[0].carcasses[0].id : null; ui.addingRoom = false; renderPC(); return; }
    if (a === 'roomadd') { ui.addingRoom = true; renderPC(); var inp = root.querySelector('#fiqpcNewRoom'); if (inp) inp.focus(); return; }
    if (a === 'selcar') { ui.unitId = t.getAttribute('data-u'); ui.carId = t.getAttribute('data-c'); renderPC(); return; }
    if (ro()) return;
    var d = data(p), u = d.units.find(function (x) { return x.id === (t.getAttribute('data-u') || ui.unitId); }) || null;
    var car = u && (u.carcasses.find(function (c) { return c.id === ui.carId; }) || u.carcasses[0]);
    var k = t.getAttribute('data-k');
    if (a === 'roomsave') {
      var inp2 = root.querySelector('#fiqpcNewRoom'), nm = inp2 ? inp2.value.trim() : ''; if (!nm) return;
      if (!Array.isArray(p.rooms)) p.rooms = []; var r = { id: nid('room'), name: nm }; p.rooms.push(r); ui.roomId = r.id; ui.unitId = null; ui.carId = null; ui.addingRoom = false;
    } else if (a === 'addunit') { var nu = newUnit(p, ui.roomId, ui.cabinetId && (cabs(p).find(function (c) { return c.id === ui.cabinetId; }) || {}).roomId === ui.roomId ? ui.cabinetId : null, k); ui.unitId = nu.id; ui.carId = nu.carcasses[0].id; }
    else if (a === 'delunit' && u) { d.units = d.units.filter(function (x) { return x !== u; }); var rest = unitsOfRoom(p, ui.roomId); ui.unitId = rest.length ? rest[0].id : null; ui.carId = rest.length ? rest[0].carcasses[0].id : null; }
    else if (a === 'addcar' && u) { var nc = newCarcass(u, u.carcasses[u.carcasses.length - 1]); u.carcasses.push(nc); ui.unitId = u.id; ui.carId = nc.id; }
    else if (a === 'copycar' && u && car) { var cp = newCarcass(u, car); u.carcasses.splice(u.carcasses.indexOf(car) + 1, 0, cp); ui.carId = cp.id; }
    else if (a === 'delcar' && u && car && u.carcasses.length > 1) { var ix = u.carcasses.indexOf(car); u.carcasses.splice(ix, 1); ui.carId = u.carcasses[Math.max(0, ix - 1)].id; }
    else if (a === 'applyall' && u && car) { u.carcasses.forEach(function (c) { if (c !== car) { c.comps = JSON.parse(JSON.stringify(car.comps)); } }); }
    else if (a === 'width' && car) car.w = num(t.getAttribute('data-w'), car.w);
    else if (a === 'comp' && car && COMP[k]) { var c0 = COMP[k], nv = Math.max(0, Math.min(c0.max || 6, Math.floor(num(car.comps[k])) + num(t.getAttribute('data-d')))); car.comps[k] = nv; }
    else if (a === 'exyes' || a === 'exno' || a === 'exclear' || a === 'exq' || a === 'exnote') {
      var rk = ui.roomId || '_', ex = d.extras[rk] = d.extras[rk] || {};
      if (a === 'exyes') ex[k] = { state: 'yes', qty: 1 }; else if (a === 'exno') ex[k] = { state: 'no' }; else if (a === 'exclear') delete ex[k];
      else if (a === 'exq' && ex[k]) ex[k].qty = Math.max(1, Math.min(99, Math.floor(num(ex[k].qty, 1)) + num(t.getAttribute('data-d'))));
    } else return;
    p.updatedAt = Date.now(); queueSave(); renderPC();
  }
  function onChange(e) {
    var t = e.target, a = t.getAttribute && t.getAttribute('data-a'); if (!a || ro()) return; var p = curJob(); if (!p) return; var d = data(p);
    var u = d.units.find(function (x) { return x.id === t.getAttribute('data-u'); }), k = t.getAttribute('data-k');
    if (a === 'uname' && u) u.name = t.value.trim() || u.name;
    else if (a === 'ukind' && u) u.kind = t.value;
    else if (a === 'ucab' && u) u.cabinetId = t.value || null;
    else if (a === 'exnote') { var rk = ui.roomId || '_'; if (d.extras[rk] && d.extras[rk][k]) d.extras[rk][k].note = t.value.trim(); }
    else return;
    p.updatedAt = Date.now(); queueSave(); renderPC();
  }

  // ---------- Panel Check card ----------
  var lastSig = '';
  function statIcon(s) { return s === 'ok' ? '✓' : s === 'missing' ? '✕' : s === 'check' ? '!' : s === 'info' ? 'i' : '–'; }
  function rowHtml(r) {
    var q = r.found === null || r.status === 'none' ? '<div class="q">–</div><div class="q">–</div>' : '<div class="q"><small>Expected</small>' + r.exp + '</div><div class="q"><small>Found</small>' + (r.found === null ? '–' : r.found) + '</div>';
    return '<div class="fiqpc-row ' + r.status + '"><span class="ic">' + statIcon(r.status) + '</span><b>' + esc(r.label) + '</b>' + q + '<span class="nt">' + esc(r.note || (r.status === 'ok' ? 'Found' : '')) + '</span></div>';
  }
  function cardHtml(p) {
    var d = peek(p), units = d ? d.units : [];
    if (!units.length) return '<div class="fiqpc-card" data-fiqpc-card><h3>' + projectCheckIcon() + 'PROJECT CHECK</h3><div class="sub">Tell Project Check what is going in, and Panel Check will check the cutting list for it.</div><button type="button" class="fiqpc-btn pri" data-pc-open>Start Project Check</button></div>';
    var counts = { ok: 0, check: 0, missing: 0 }, body = '';
    roomList(p).forEach(function (r) {
      var us = unitsOfRoom(p, r.id); if (!us.length) return;
      var cmp = compare(p, us), ex = compareExtras(p, r.id);
      cmp.rows.concat(ex).forEach(function (x) { if (counts[x.status] !== undefined) counts[x.status]++; });
      body += '<div style="margin-top:12px"><b style="font-size:15px">' + esc(r.name) + '</b>';
      us.forEach(function (u) {
        var cs = carcassStatus(u, cmp.rows), kind = KINDS[u.kind] || KINDS.wardrobe;
        body += '<div style="margin:6px 0 2px;font-weight:800;color:#475f86;font-size:13px">' + esc(u.name) + (u.cabinetId ? '' : ' · checked against all drawings in this room') + '</div><div class="fiqpc-scene">' + u.carcasses.map(function (c, i) { return '<div class="fiqpc-car" style="--ch:' + (kind.h > 1500 ? 150 : 100) + 'px">' + carcassSvg({ w: c.w, h: kind.h, d: kind.d, comps: c.comps, stat: cs[i] }) + '<span class="no">' + (i + 1) + '</span></div>'; }).join('') + '</div>';
      });
      body += '<div class="fiqpc-rows">' + cmp.rows.map(rowHtml).join('') + ex.map(rowHtml).join('') + '</div>';
      var oth = Object.keys(cmp.other); if (oth.length) body += '<div class="sub" style="margin-top:6px">Other parts in the cutting list (not matched): ' + esc(oth.slice(0, 8).join(', ')) + (oth.length > 8 ? '…' : '') + '</div>';
      body += '</div>';
    });
    return '<div class="fiqpc-card" data-fiqpc-card><h3>' + projectCheckIcon() + 'PROJECT CHECK <span class="fiqpc-tot"><span class="g">' + counts.ok + ' found</span><span class="a">' + counts.check + ' to check</span><span class="r">' + counts.missing + ' missing</span></span><button type="button" class="fiqpc-btn sm" data-pc-open style="margin-left:auto">Open Project Check</button></h3><div class="sub">What you said the job needs, checked against the cutting list.</div><div class="fiqpc-legend"><span class="g">Found</span><span class="a">Needs checking</span><span class="r">Missing</span></div>' + body + '</div>';
  }
  function sigOf(p, host) {
    var parts = [];
    cabs(p).forEach(function (c) { parts.push(c.id + ':' + (c.parts || []).map(function (x) { return (x.name || '') + '/' + (x.qty || '') + '/' + (x.length || '') + '/' + (x.width || ''); }).join(',') + ':' + (c.hardwareChecklist || []).map(function (h) { return h.name + (h.done ? 1 : 0) + (h.qty || ''); }).join(',')); });
    return p.id + '|' + JSON.stringify(peek(p) || 0) + '|' + parts.join(';') + '|' + (host ? 1 : 0);
  }
  function injectCard() {
    var scr = document.getElementById('screen-parts'); if (!scr) return;
    var s = st(), p = s && jobById(s.currentProject), cur = scr.querySelector('[data-fiqpc-card]');
    if (!p) { if (cur) cur.remove(); return; }
    var sg = sigOf(p, cur); if (cur && sg === lastSig) return;
    var html = cardHtml(p), div = document.createElement('div'); div.innerHTML = html; var node = div.firstChild;
    if (cur) cur.replaceWith(node); else { var anchor = scr.querySelector('#panelCheckStatusBanner'); if (anchor && anchor.parentNode === scr) anchor.after(node); else scr.insertBefore(node, scr.firstElementChild ? scr.firstElementChild.nextSibling : null); }
    lastSig = sigOf(p, true);
  }
  function injectButton() {
    var del = document.getElementById('deleteDrawingBtn'); if (!del || document.getElementById('projectCheckBtn')) return;
    ensureStyle(); var b = document.createElement('button'); b.type = 'button'; b.id = 'projectCheckBtn'; b.className = del.className.replace(/\b(danger|delete|red)\b/g, '').trim(); b.title = 'Project Check: remember everything the job needs';
    b.innerHTML = projectCheckIcon() + 'PROJECT CHECK'; del.after(b);
  }
  function refreshAll() { try { injectButton(); injectCard(); } catch (e) { console.error('Project Check', e); } }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('#projectCheckBtn,[data-pc-open]'); if (!t) return;
    e.preventDefault(); openPC(null, undefined, undefined, t.id === 'projectCheckBtn' ? 'design' : 'panelcheck');
  });

  // ---------- For the Estimator later (nothing in the Estimator changes today) ----------
  // Returns what Project Check knows the job needs that is NOT already in the cutting list.
  function forEstimator(jobId) {
    var p = jobById(jobId || (st() || {}).currentProject), out = { items: [], notes: [] }; if (!p) return out;
    var d = peek(p); if (!d) return out;
    roomList(p).forEach(function (r) {
      var us = unitsOfRoom(p, r.id); if (!us.length) return; var cmp = compare(p, us);
      cmp.rows.forEach(function (x) {
        var c = COMP[x.k]; if (!c) return;
        if (c.kind === 'item') { if (x.exp > 0 && x.status !== 'ok') out.items.push({ room: r.name, key: x.k, label: c.l, qty: x.exp }); }
        else if (x.exp > x.found) out.items.push({ room: r.name, key: x.k, label: c.l + ' (not yet in cutting list)', qty: x.exp - x.found, panel: true });
      });
      EXTRAS.forEach(function (e) { var x = extraOf(p, r.id, e.k); if (x && x.state === 'yes') { var f = e.kind === 'panel' ? (foundCounts(cabs(p).filter(function (c) { return (c.roomId || null) === (r.id || null); })).by[e.k] || 0) : 0, q = Math.max(1, num(x.qty, 1)) - f; if (q > 0) out.items.push({ room: r.name, key: e.k, label: e.l, qty: q, note: x.note || '' }); } });
    });
    return out;
  }
  window.fiqProjectCheck = { open: openPC, close: closePC, compare: function (jobId) { var p = jobById(jobId); return p ? roomList(p).map(function (r) { var us = unitsOfRoom(p, r.id); return { room: r.name, rows: us.length ? compare(p, us).rows.concat(compareExtras(p, r.id)) : [] }; }) : []; }, classify: classify };
  window.fiqProjectCheckForEstimator = forEstimator;

  // ---------- Start-up ----------
  var pend = 0;
  function schedule() { if (pend) return; pend = setTimeout(function () { pend = 0; refreshAll(); }, 120); }
  function boot() {
    ensureStyle(); refreshAll();
    try { new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true }); } catch (e) { setInterval(refreshAll, 1500); }
    setInterval(refreshAll, 2500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
