/* FittersIQ PANEL PLAN (BETA first version).
   Remember everything a furniture job needs, then check the cutting list for it.
   - Lives inside Design: a PANEL PLAN button next to "Delete drawing".
   - Data is kept on the job itself: project.projectCheck (units -> carcasses -> components, plus room extras).
   - Panel Check shows a comparison card (green found / amber check / red missing, with quantities).
   - Nothing here changes, removes or replaces existing Studio, Panel Check, Estimator or Shopping List code.
   - Estimator is not touched: window.fiqProjectCheckForEstimator(jobId) offers what it will need later. */
(function () {
  'use strict';
  if (window.__fiqProjectCheck) return; window.__fiqProjectCheck = true;

  var SRC = (document.currentScript && document.currentScript.src) || '', BASE3 = SRC.replace(/[?#].*$/, '').replace(/[^\/]*$/, ''), QS3 = (SRC.split('?')[1] || '');
  // ---------- Studio access (same pattern as the Estimator) ----------
  function st() { try { return (0, eval)('state'); } catch (e) { return null; } }
  function jobs() { var s = st(); return (s && s.projects) || []; }
  function jobById(id) { return jobs().find(function (p) { return p.id === id; }) || null; }
  function canWrite() { var g = window.fiqEditor; return !(g && g.role && g.role !== 'editor'); }
  function saveNow() { try { if (typeof save === 'function') save(); else (0, eval)('save()'); } catch (e) { console.error('Panel Plan: save', e); } }
  var idn = 0;
  function nid(p) { idn++; return (p || 'pc') + Date.now().toString(36) + idn.toString(36) + Math.random().toString(36).slice(2, 5); }
  function esc(v) { return String(v === null || v === undefined ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(v, d) { var n = Number(v); return isFinite(n) ? n : (d || 0); }

  // ---------- Catalogue ----------
  // kind 'panel'  : a board that should be in the cutting list (compared by name and quantity).
  // kind 'item'   : bought-in item; checked against Hardware & extras (or drawer-box panels).
  var COMPS = [
    { k: 'side',       l: 'Sides',          kind: 'panel', max: 6, cat: 'panels' },
    { k: 'topbottom',  l: 'Top & bottom',   kind: 'panel', max: 6, cat: 'panels' },
    { k: 'back',       l: 'Backs',          kind: 'panel', max: 3, cat: 'panels' },
    { k: 'shelf',      l: 'Shelves',        kind: 'panel', max: 12, cat: 'panels' },
    { k: 'divider',    l: 'Dividers',       kind: 'panel', max: 4, cat: 'panels' },
    { k: 'endpanel',   l: 'End side panels', kind: 'panel', max: 2, cat: 'panels' },
    { k: 'plinthset',  l: 'Plinth',          kind: 'panel', max: 2, cat: 'panels' },
    { k: 'sideplinth', l: 'Side plinths',    kind: 'panel', max: 4, cat: 'panels' },   // the plinth return at the end of a run (Mads, 19 Dec 2026)
    { k: 'drawer',     l: 'Drawers (metal sides)', kind: 'item',  max: 8, cat: 'drawers', also: ['hardware'], hw: /runner|drawer/i },
    { k: 'drawerfront',l: 'Drawer fronts',  kind: 'panel', max: 8, cat: 'drawers' },
    { k: 'drawertop',  l: 'Drawer top panels', kind: 'panel', max: 3, cat: 'drawers' },
    { k: 'drawerbottom', l: 'Drawer bottoms', kind: 'panel', max: 8, cat: 'drawers' },
    { k: 'drawerback', l: 'Drawer backs',   kind: 'panel', max: 8, cat: 'drawers' },
    { k: 'drawerplinth', l: 'Drawer plinths', kind: 'panel', max: 3, cat: 'drawers' },
    { k: 'pole',       l: 'Hanging rails',  kind: 'item',  max: 4, cat: 'hanging', hw: /rail|pole/i },
    { k: 'support',    l: 'Rail supports',  kind: 'item',  max: 12, cat: 'hanging', hw: /support|bracket|socket/i },
    { k: 'door',       l: 'Hinged doors',   kind: 'panel', max: 4, cat: 'doors' },
    { k: 'slidedoor',  l: 'Sliding doors',  kind: 'panel', max: 4, cat: 'doors' },
    { k: 'tracktop',   l: 'Top track',      kind: 'item',  max: 4, cat: 'doors', also: ['hardware'], hw: /top\s*track/i },
    { k: 'trackbottom',l: 'Bottom track',   kind: 'item',  max: 4, cat: 'doors', also: ['hardware'], hw: /bottom\s*track|floor\s*track/i },
    { k: 'topwheels',  l: 'Top wheels',     kind: 'item',  max: 8, cat: 'doors', also: ['hardware'], hw: /top\s*(wheel|roller)/i },
    { k: 'bottomwheels', l: 'Bottom wheels', kind: 'item', max: 8, cat: 'doors', also: ['hardware'], hw: /bottom\s*(wheel|roller)/i },
    { k: 'softclose',  l: 'Soft-close',     kind: 'item',  max: 8, cat: 'doors', also: ['hardware'], hw: /soft/i },
    { k: 'hinge',      l: 'Hinges',         kind: 'item',  max: 24, cat: 'hardware', hw: /hinge/i },
    { k: 'led',        l: 'LED strips',     kind: 'item',  max: 6, cat: 'lighting', hw: /led\s*light|^led$|led strip/i },
    { k: 'ledprofile', l: 'Aluminium LED profiles', kind: 'item', max: 6, cat: 'lighting', hw: /profile|channel/i },
    { k: 'transformer',l: 'Transformers',   kind: 'item',  max: 6, cat: 'lighting', hw: /driver|transformer/i },
    { k: 'sensor',     l: 'Sensors / switches', kind: 'item', max: 6, cat: 'lighting', hw: /sensor|switch/i },
    // Kitchens and bars (17 Dec 2026, Jo)
    { k: 'worktop',    l: 'Worktops',       kind: 'panel', max: 6, cat: 'panels' },
    { k: 'splashback', l: 'Splashbacks',    kind: 'panel', max: 6, cat: 'panels' },
    { k: 'cornice',    l: 'Cornice / pelmet', kind: 'panel', max: 6, cat: 'panels' },
    { k: 'lightpelmet',l: 'Light pelmets',  kind: 'panel', max: 6, cat: 'panels' },
    { k: 'rail',       l: 'Rails / stretchers', kind: 'panel', max: 8, cat: 'panels' },
    { k: 'desktop',    l: 'Desk tops',      kind: 'panel', max: 3, cat: 'panels' },
    { k: 'bartop',     l: 'Bar tops',       kind: 'panel', max: 6, cat: 'panels' },
    { k: 'barfront',   l: 'Bar fronts',     kind: 'panel', max: 6, cat: 'panels' },
    { k: 'upstand',    l: 'Upstands / raised ledge', kind: 'panel', max: 6, cat: 'panels' },
    { k: 'footrail',   l: 'Foot rails',     kind: 'item',  max: 4, cat: 'hardware', hw: /foot\s*-?\s*rail/i }
  ];
  var CATS = [
    { k: 'panels', l: 'PANELS', t: 'Sides, tops, bottoms, backs, shelves, dividers, end side panels, plinths, worktops, bar tops and more' },
    { k: 'drawers', l: 'DRAWERS', t: 'Drawer fronts, bottoms, backs, top panels and plinths. The metal drawer sides count as hardware.' },
    { k: 'hanging', l: 'HANGING', t: 'Rails, supports, fittings' },
    { k: 'doors', l: 'DOORS', t: 'Hinged and sliding doors, tracks and soft-close' },
    { k: 'hardware', l: 'HARDWARE', t: 'Hinges, tracks, soft-close, metal drawer sides and foot rails' },
    { k: 'lighting', l: 'LIGHTING', t: 'LED strips, transformers, sensors' },
    { k: 'accessories', l: 'ACCESSORIES', t: 'Infill, cover and filler panels' }
  ];
  var COMP = {}; COMPS.forEach(function (c) { COMP[c.k] = c; });
  var BASE_DEFAULT = { side: 2, top: 1, bottom: 1, back: 1 };

  // Things around the furniture. 'panel' ones are looked for in the cutting list; the others are noted for ordering.
  var EXTRAS = [
    { k: 'infill',     l: 'Infill panels',      kind: 'panel' },
    { k: 'cover',      l: 'Cover panels',       kind: 'panel' },
    { k: 'filler',     l: 'Filler pieces',      kind: 'panel' }
  ];
  var EXTRA = {}; EXTRAS.forEach(function (c) { EXTRA[c.k] = c; });

  var KINDS = {
    wardrobe: { l: 'Wardrobe',    h: 2400, w: 800, d: 0.55, defaults: {} },
    kbase:    { l: 'Kitchen base',h: 720,  w: 600, d: 0.62, defaults: {} },
    kwall:    { l: 'Kitchen wall',h: 720,  w: 600, d: 0.35, defaults: {} },
    ktall:    { l: 'Tall unit',   h: 2200, w: 600, d: 0.62, defaults: {} },
    utility:  { l: 'Utility / other', h: 2000, w: 600, d: 0.55, defaults: {} }
  };
  var WIDTHS = [300, 400, 450, 500, 600, 800, 900, 1000, 1200];

  // Cutting-list part name -> component key (first rule that matches wins).
  var RULES = [
    [/top\s*(wheel|roller)/i, 'topwheels'],
    [/bottom\s*(wheel|roller)/i, 'bottomwheels'],
    [/top\s*track|upper\s*track|head\s*track/i, 'tracktop'],
    [/bottom\s*track|floor\s*track|lower\s*track/i, 'trackbottom'],
    [/soft\s*-?\s*clos/i, 'softclose'],
    [/splash\s*-?\s*back/i, 'splashback'], // a splashback is not a carcass back (15 Dec 2026); counted on its own (17 Dec 2026)
    [/\bbase\s+side\b/i, 'side'],          // "Base side" is a side, not a bottom (15 Dec 2026)
    [/drawer.*front|front.*drawer|drawer\s*fascia/i, 'drawerfront'],
    [/drawer.*plinth|plinth.*drawer/i, 'drawerplinth'],
    [/side\s*-?\s*plinth|plinth\s*(side|return|end)|(return|end)\s*plinth/i, 'sideplinth'],   // before the plain plinth and side rules (19 Dec 2026)
    [/drawer.*top|top.*drawer/i, 'drawertop'],
    [/drawer.*bottom|bottom.*drawer/i, 'drawerbottom'],
    [/drawer.*back|back.*drawer/i, 'drawerback'],
    // Kitchens and bars (17 Dec 2026, Jo)
    [/foot\s*-?\s*rail/i, 'footrail'],
    [/bar\s*-?\s*front/i, 'barfront'],
    [/bar\s*-?\s*top|bar\s*counter/i, 'bartop'],
    [/up\s*-?\s*stand|raised\s*(ledge|shelf|counter)|bar\s*ledge/i, 'upstand'],
    [/work\s*-?\s*top|counter\s*-?\s*top/i, 'worktop'],
    [/desk/i, 'desktop'],
    [/light\s*pelmet|led\s*pelmet|pelmet.*(light|led)/i, 'lightpelmet'],
    [/cornice|pelmet/i, 'cornice'],
    [/stretcher|^(?!.*hang).*\brails?\b/i, 'rail'],   // not a hanging rail (metal, ordered)
    [/plinth|kick\s*-?board|toe\s*-?kick/i, 'plinthset'],
    [/end\s*(side\s*)?panel|exposed\s*(end|side)/i, 'endpanel'],
    [/slid/i, 'slidedoor'],
    [/led.*profile|alu.*profile|aluminium.*profile/i, 'ledprofile'],
    [/drawer/i, 'drawer'],
    [/plinth|kick\s*-?board|toe\s*-?kick/i, 'plinth'],
    [/in\s*-?fill|scribe/i, 'infill'],
    [/cover|end\s*cap|fascia|cornice|pelmet|bulkhead/i, 'cover'],
    [/filler/i, 'filler'],
    [/door/i, 'door'],
    [/shel(f|ves)/i, 'shelf'],
    [/divider|partition|upright/i, 'divider'],
    [/back/i, 'back'],
    [/\btop\b|roof/i, 'topbottom'],
    [/bottom|\bbase\b|floor/i, 'topbottom'],
    [/side|gable|\bend\b|left|right/i, 'side']
  ];
  function classify(name) { var n = String(name || ''); for (var i = 0; i < RULES.length; i++) if (RULES[i][0].test(n)) return RULES[i][1]; return null; }

  // ---------- Data on the job ----------
  function peek(p) { return p && p.projectCheck && typeof p.projectCheck === 'object' ? p.projectCheck : null; }
  function data(p) {
    if (!p.projectCheck || typeof p.projectCheck !== 'object') p.projectCheck = { v: 1, units: [], extras: {} };
    var d = p.projectCheck; if (!Array.isArray(d.units)) d.units = []; if (!d.extras || typeof d.extras !== 'object') d.extras = {};
    d.units.forEach(function (u) { (u.carcasses || []).forEach(function (c) {
      var m = c.comps || (c.comps = {});
      if (m.topbottom === undefined && (m.top !== undefined || m.bottom !== undefined)) m.topbottom = num(m.top) + num(m.bottom);
      if (m.plinthset === undefined && (m.plinthb !== undefined || m.plinthtop !== undefined)) m.plinthset = (num(m.plinthb) > 0 ? 1 : 0) + (num(m.plinthtop) > 0 ? 1 : 0);
      delete m.top; delete m.bottom; delete m.plinthb; delete m.plinthtop;
    }); });
    return d;
  }
  function rooms(p) { return Array.isArray(p.rooms) ? p.rooms : []; }
  function cabs(p) { return Array.isArray(p.cabinets) ? p.cabinets : []; }
  function roomName(p, id) { var r = rooms(p).find(function (x) { return x.id === id; }); return r ? r.name : (id ? 'Room' : 'No room'); }
  var SHAPES = { tall: { l: 'Tall carcass', sub: 'about 240 cm high', h: 240 }, low: { l: 'Low carcass', sub: 'about 100 cm high', h: 100 }, sloped: { l: 'Sloped carcass', sub: 'for sloping ceilings', h: 240, h2: 140 }, slopedr: { l: 'Sloped carcass, other way', sub: 'slopes the other way', h: 140, h2: 240 }, tallslim: { l: 'Tall slim carcass', sub: 'about 240 cm high, 30 cm wide', h: 240, w: 30 }, lowslim: { l: 'Low slim carcass', sub: 'about 100 cm high, 30 cm wide', h: 100, w: 30 }, tallmid: { l: 'Tall medium carcass', sub: 'about 240 cm high, 60 cm wide', h: 240, w: 60 }, lowmid: { l: 'Low medium carcass', sub: 'about 100 cm high, 60 cm wide', h: 100, w: 60 }, topbox: { l: 'Top box', sub: 'landscape, about 90 cm wide, 40 cm high', h: 40, w: 90 }, widelow: { l: 'Wide low carcass', sub: 'landscape, about 120 cm wide, 60 cm high', h: 60, w: 120 } };
  var SHAPE_KEYS = ['tall', 'tallmid', 'tallslim', 'low', 'lowmid', 'lowslim', 'topbox', 'widelow', 'sloped', 'slopedr'];
  function newCarcass(unit, base, shape) {
    var comps = {}; COMPS.forEach(function (c) { comps[c.k] = base ? num(base.comps[c.k]) : 0; });
    // a new carcass comes with its box already on: 2 sides, top, bottom, back. Everything else starts at zero.
    if (!base) { comps.side = 2; comps.topbottom = 2; comps.back = 1; }
    return { id: nid('car'), shape: base ? (base.shape || 'tall') : (shape || 'tall'), comps: comps };
  }
  function newUnit(p, roomId, cabinetId, kind) {
    var u = { id: nid('unit'), roomId: roomId || null, cabinetId: cabinetId || null, kind: 'wardrobe', name: '', carcasses: [] };
    var d = data(p), n = d.units.filter(function (x) { return x.roomId === u.roomId; }).length + 1;
    var before = d.units[d.units.length - 1]; if (before && before.thk) u.thk = Object.assign({}, before.thk);   // the next furniture starts with the same thicknesses
    u.name = 'Furniture ' + n; d.units.push(u); return u;
  }
  function unitsOfRoom(p, roomId) { var d = peek(p); return d ? d.units.filter(function (u) { return (u.roomId || null) === (roomId || null); }) : []; }
  function extraOf(p, roomId, k) { var d = peek(p); var r = d && d.extras[roomId || '_']; return (r && r[k]) || null; }

  // ---------- Expected vs cutting list ----------
  // Cutting-list parts of the cabinets a unit is tied to (its own drawing; if none, every drawing in its room).
  // One piece of furniture can have more than one drawing (turned round, 31 Dec 2026, Mads): the later ones carry viewOf = the first drawing.
  function firstSide(p, id) { var c = cabs(p).find(function (x) { return x.id === id; }); return c && c.viewOf && cabs(p).some(function (x) { return x.id === c.viewOf; }) ? c.viewOf : id; }
  function sidesOf(p, id) { var r = firstSide(p, id); return cabs(p).filter(function (x) { return x.id === r || x.viewOf === r; }); }
  function scopeCabs(p, unit) {
    if (unit.cabinetId) return sidesOf(p, unit.cabinetId);
    var rc = roomCabs(p, unit.roomId);
    if (!rc.length && cabs(p).length === 1) return cabs(p);   // one drawing in the job: that is the one (15 Dec 2026)
    return rc;
  }
  // Drawings of a room. If no drawing has been put in that room, the drawings with no room are used, so a drawing that was never given a room still counts.
  function roomCabs(p, roomId) {
    var r = roomId || null, own = cabs(p).filter(function (c) { return (c.roomId || null) === r; });
    if (own.length || !r) return own;
    return cabs(p).filter(function (c) { return !c.roomId; });
  }
  // ---------- Thickness (2 Jan 2027, Mads) ----------
  // Optional: a part in Panel Plan can have a thickness (unit.thk[kind], mm). Choosing that part name in Drawing fills it in.
  // Drawing always decides: a thickness typed there is kept for that kind on that drawing (cabinet.thkTyped[kind]) until the plan is changed again.
  function thkKey(name) { return classify(name) || String(name || '').trim().toLowerCase(); }
  function planThickness(p, cabId, name) {
    var d = peek(p), k = classify(name), seen = []; if (!d || !k) return 0;
    (d.units || []).forEach(function (u) { var v = num(u.thk && u.thk[k]); if (v > 0 && seen.indexOf(v) < 0 && scopeCabs(p, u).some(function (c) { return c.id === cabId; })) seen.push(v); });
    return seen.length === 1 ? seen[0] : 0;   // two pieces of furniture on one drawing that disagree: nothing is filled in
  }
  // typed in Drawing for this kind, else the plan, else the last panel of this kind on this drawing; 0 = nothing known
  function thicknessFor(p, cabId, name) {
    var key = thkKey(name); if (!p || !key) return 0;
    var cs = sidesOf(p, cabId), v = 0;
    cs.forEach(function (c) { v = num(c.thkTyped && c.thkTyped[key]) || v; }); if (v > 0) return v;
    v = planThickness(p, cabId, name); if (v > 0) return v;
    cs.forEach(function (c) { (c.parts || []).forEach(function (x) { if (num(x.thickness) > 0 && num(x.length) > 0 && num(x.width) > 0 && thkKey(x.name) === key) v = num(x.thickness); }); });
    return v;
  }
  function typedThickness(p, cabId, name, mm) { var key = thkKey(name), c = cabs(p).find(function (x) { return x.id === cabId; }); if (!c || !key || !(num(mm) > 0)) return; sidesOf(p, cabId).forEach(function (x) { if (x.thkTyped) delete x.thkTyped[key]; }); (c.thkTyped = c.thkTyped || {})[key] = num(mm); }
  function setPlanThickness(p, u, k, mm) {
    u.thk = u.thk || {}; if (num(mm) > 0) u.thk[k] = num(mm); else delete u.thk[k];
    scopeCabs(p, u).forEach(function (c) { if (c.thkTyped) delete c.thkTyped[k]; });   // the plan was changed last, so the plan counts
  }
  // accessories (infill, cover, filler) belong to the whole room, so their thickness does too
  function setThk(p, u, k, mm) { (EXTRA[k] ? unitsOfRoom(p, u.roomId) : [u]).forEach(function (x) { setPlanThickness(p, x, k, mm); }); }
  window.fiqThickness = { suggest: thicknessFor, plan: planThickness, typed: typedThickness };
  var THK = [10, 19, 30];
  function thkHtml(u, k, dis) {
    var v = num(u && u.thk && u.thk[k]), on = ui.thk === k, l = (COMP[k] || EXTRA[k]).l;   // on every panel (Mads, 2 Jan 2027)
    var out = '<button type="button" class="fiqpc-thkb' + (v ? ' set' : '') + '" data-a="thk" data-k="' + k + '"' + (dis ? ' disabled' : '') + ' aria-label="Thickness of ' + esc(l) + '" title="Thickness (optional)">' + (v ? v + ' mm' : '+ mm') + '</button>';
    if (!on || dis) return out;
    var all = THK.slice(); if (v && all.indexOf(v) < 0) all.push(v);
    return out + '<div class="fiqpc-thkp" data-a="thkstay"><b>' + esc(l) + ': thickness</b><div class="ch">' + all.map(function (n) { return '<button type="button" data-a="thkset" data-k="' + k + '" data-d="' + n + '" class="' + (n === v ? 'on' : '') + '">' + n + '</button>'; }).join('') + '</div><label><input type="number" min="1" max="200" step="0.1" inputmode="decimal" data-a="thkin" data-k="' + k + '" placeholder="Other"> mm</label><div class="en">' + (v ? '<button type="button" data-a="thkset" data-k="' + k + '" data-d="0">Remove</button>' : '') + '<button type="button" data-a="thk" data-k="' + k + '">Close</button></div></div>';
  }
  function foundCounts(cabList) {
    var out = {}, other = {};
    cabList.forEach(function (c) { (c.parts || []).forEach(function (pt) {
      // count a panel exactly like Studio does (fiqGroupQty): an empty quantity is 1, and each copy placed counts (15 Dec 2026)
      var q = Math.max(1, Number(pt.qty) || 1, 1 + ((pt.copies) || []).length); if (!(String(pt.name || '').trim() || pt.length || pt.width)) return;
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
  function rowsFrom(expAll, foundBy) {
    var rows = [];
    COMPS.forEach(function (c) {
      var exp = expAll[c.k] || 0, found = foundBy[c.k] || 0;
      if (!exp && !(c.kind === 'panel' && found)) return;
      var row = { k: c.k, label: c.l, exp: exp, found: found, status: 'ok', note: '' };
      if (c.kind === 'panel') {
        if (!exp) { row.status = 'check'; row.note = 'In the cutting list but not in Panel Plan'; }
        else if (found === exp) row.status = 'ok';
        else if (found === 0) { row.status = 'missing'; row.note = 'Not in the cutting list'; }
        else { row.status = 'check'; row.note = found < exp ? 'Only ' + found + ' of ' + exp + ' found' : found + ' found, ' + exp + ' expected'; }
      } else {
        // bought-in items are not checked here: they go to the Quote Builder
        row.status = 'info'; row.found = null; row.note = 'Goes to the Quote Builder';
      }
      rows.push(row);
    });
    return rows;
  }
  // Furniture is checked only against its own drawing(s) (15 Dec 2026, Jo): two wardrobes in one room never mix.
  // Furniture that shares the same drawing(s) is checked together, so one drawing is counted once.
  function compare(p, units) {
    var groups = {}, order = [], unitKey = {};
    units.forEach(function (u) {
      var cl = scopeCabs(p, u), key = cl.map(function (c) { return c.id; }).sort().join(',') || ('none:' + u.id);
      if (!groups[key]) { groups[key] = { units: [], cabs: cl }; order.push(key); }
      groups[key].units.push(u); unitKey[u.id] = key;
    });
    var expT = {}, foundT = {}, other = {}, cabSet = {}, unitRows = {}, pools = {};
    order.forEach(function (key) {
      var g = groups[key], e = {};
      g.units.forEach(function (u) { var x = expectedOf(u); Object.keys(x).forEach(function (k) { e[k] = (e[k] || 0) + x[k]; }); });
      var f = foundCounts(g.cabs); g.cabs.forEach(function (c) { cabSet[c.id] = c; });
      var gr = rowsFrom(e, f.by); g.units.forEach(function (u) { unitRows[u.id] = gr; });
      Object.keys(e).forEach(function (k) { expT[k] = (expT[k] || 0) + e[k]; });
      Object.keys(f.by).forEach(function (k) { foundT[k] = (foundT[k] || 0) + f.by[k]; });
      Object.keys(f.other).forEach(function (k) { other[k] = (other[k] || 0) + f.other[k]; });
    });
    var cabList = Object.keys(cabSet).map(function (id) { return cabSet[id]; });
    return { rows: rowsFrom(expT, foundT), cabs: cabList, other: other, found: foundT, unitRows: unitRows,
      pool: function (uid) { var k = unitKey[uid]; return pools[k] || (pools[k] = {}); } };
  }
  function compareExtras(p, roomId) {
    var d = peek(p), out = [], rc = roomCabs(p, roomId);
    var f = foundCounts(rc);
    EXTRAS.forEach(function (e) {
      var x = extraOf(p, roomId, e.k), found = f.by[e.k] || 0;
      if (!x) { if (e.kind === 'panel' && (e.ask || found)) out.push({ k: e.k, label: e.l, status: found ? 'check' : 'check', exp: 0, found: found, note: found ? 'In the cutting list but not answered in Panel Plan' : 'Not answered yet. Is it needed?' }); return; }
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
  function carcassStatus(unit, rows, shared) {
    var left = shared && shared.left ? shared.left : {}, byK = {}, fresh = !(shared && shared.left); rows.forEach(function (r) { byK[r.k] = r; if (fresh) { left[r.k] = Math.max(0, r.found || 0); if (r.status === 'ok') left[r.k] = Math.max(left[r.k], r.exp); } }); if (shared) shared.left = left;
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

  // ---------- Room textures (wood floor, wall plaster), generated once ----------
  function roomTextures() {
    var seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var W = 1400, rows = 12, rh = 36, H = rows * rh, pl = '';
    var tones = ['#c9a06a', '#c19660', '#cfa873', '#b98d58', '#c7a26f', '#bf9560', '#d2ab78', '#b8895a'];
    for (var r = 0; r < rows; r++) {
      var x = -rnd() * 480;
      while (x < W) {
        var len = 380 + rnd() * 420, tone = tones[Math.floor(rnd() * tones.length)];
        pl += '<rect x="' + x.toFixed(1) + '" y="' + (r * rh) + '" width="' + len.toFixed(1) + '" height="' + rh + '" fill="' + tone + '"/>';
        pl += '<rect x="' + x.toFixed(1) + '" y="' + (r * rh) + '" width="1.6" height="' + rh + '" fill="#6b4524" opacity=".55"/>';
        x += len;
      }
      pl += '<rect x="0" y="' + (r * rh) + '" width="' + W + '" height="1.6" fill="#6b4524" opacity=".5"/><rect x="0" y="' + (r * rh + 1.6) + '" width="' + W + '" height="1" fill="#ecd0a0" opacity=".35"/>';
    }
    var floor = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '"><defs><filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.35" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 0.30  0 0 0 0 0.18  0 0 0 0 0.07  0 0 0 1.1 -0.38"/></filter></defs>' + pl + '<rect width="' + W + '" height="' + H + '" filter="url(#g)" opacity=".55"/></svg>';
    var wall = '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="2"/><feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.36  0 0 0 0 0.35  0 0 0 0.5 -0.1"/></filter><rect width="300" height="300" filter="url(#n)" opacity=".5"/></svg>';
    return { floor: 'url("data:image/svg+xml,' + encodeURIComponent(floor) + '")', wall: 'url("data:image/svg+xml,' + encodeURIComponent(wall) + '")' };
  }

  // perspective wood floor drawn on a 2D canvas (no CSS 3D, so it never paints over the carcasses)
  function floorCanvas() {
    try {
      var W = 1600, H = 130, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var cx = cv.getContext('2d');
      var seed = 11, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      var tones = [[190,138,78],[178,126,68],[198,148,90],[170,118,62],[194,143,84],[183,131,73],[201,152,95],[174,122,66]];
      var N = 8, ys = []; for (var i = 0; i <= N; i++) ys.push(H * Math.pow(i / N, 1.7));
      var sc = function (y) { return .5 + 1.1 * (y / H); };
      for (var r = 0; r < N; r++) {
        var y0 = ys[r], y1 = ys[r + 1], s0 = sc(y0), s1 = sc(y1), xw = -rnd() * 900 - 200;
        while (xw < W * 1.4) {
          var len = 700 + rnd() * 800, t = tones[Math.floor(rnd() * tones.length)], k = .94 + rnd() * .12;
          var xa = xw, xb = xw + len, X = function (x, s) { return W / 2 + (x - W / 2) * s; };
          cx.beginPath(); cx.moveTo(X(xa, s0), y0); cx.lineTo(X(xb, s0), y0); cx.lineTo(X(xb, s1), y1); cx.lineTo(X(xa, s1), y1); cx.closePath();
          cx.fillStyle = 'rgb(' + Math.round(t[0] * k) + ',' + Math.round(t[1] * k) + ',' + Math.round(t[2] * k) + ')'; cx.fill();
          cx.strokeStyle = 'rgba(70,40,14,.55)'; cx.lineWidth = 1.3; cx.beginPath(); cx.moveTo(X(xa, s0), y0); cx.lineTo(X(xa, s1), y1); cx.stroke();
          cx.save(); cx.clip();
          for (var g = 0; g < 22; g++) { var gy = y0 + (y1 - y0) * rnd(); cx.strokeStyle = 'rgba(' + (rnd() < .5 ? '90,52,18' : '235,190,130') + ',' + (.14 + rnd() * .2).toFixed(2) + ')'; cx.lineWidth = .6 + rnd() * .9; cx.beginPath(); cx.moveTo(0, gy + (rnd() - .5) * 1.5); cx.bezierCurveTo(W * .3, gy + (rnd() - .5) * 3, W * .6, gy + (rnd() - .5) * 3, W, gy + (rnd() - .5) * 2); cx.stroke(); }
          cx.restore();
          xw += len;
        }
        cx.fillStyle = 'rgba(70,40,14,.5)'; cx.fillRect(0, y0 - .7, W, 1.3); cx.fillStyle = 'rgba(245,210,150,.35)'; cx.fillRect(0, y0 + .7, W, 1);
      }
      return 'url(' + cv.toDataURL('image/png') + ')';
    } catch (e) { return RT.floor; }
  }
  var RT = roomTextures(); RT.floorP = floorCanvas();


  // ---------- Pictures: melamine carcasses, straight on ----------
  var C_NAVY = '#061a33', C_BLUE = '#174E98', C_GREEN = '#2f7d16';
  var STAT = { ok: ['#86efac', '#15803d'], check: ['#fcd34d', '#b45309'], missing: ['#fca5a5', '#b91c1c'] };
  var gid = 0;
  // opts: shape, comps {k:n}, stat {k:status}, accent (one component highlighted, rest greyed), px (pixels per cm)
  function carcassSvgFallback(o) {
    var sh = SHAPES[o.shape] || SHAPES.tall, W = sh.w || 90, HL = sh.h, HR = sh.h2 || sh.h, H = Math.max(HL, HR), T = 5, id = 'pcg' + (++gid);
    var comps = o.comps || {}, stat = o.stat || null, accent = o.accent || null, n = function (k) { return Math.max(0, Math.floor(num(comps[k]))); };
    var yl = H - HL, yr = H - HR, topAt = function (x) { return yl + (yr - yl) * x / W; };
    var innerTop = Math.max(yl, yr) + T, innerBot = H - T, openTop = Math.min(yl, yr) + T; // shelves live below the lower edge
    var defs = '<defs>' +
      '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf8f1"/><stop offset="1" stop-color="#e8e1d1"/></linearGradient>' +
      '<linearGradient id="' + id + 'f" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#f3eee2"/><stop offset="1" stop-color="#e6dfcf"/></linearGradient>' +
      '<linearGradient id="' + id + 'k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7ccb2"/><stop offset="1" stop-color="#c1b392"/></linearGradient>' +
      '<linearGradient id="' + id + 'l" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".34"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="' + id + 'r" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="' + id + 't" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".3"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="' + id + 'm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d96a3"/><stop offset=".45" stop-color="#e5e9ee"/><stop offset="1" stop-color="#7b8593"/></linearGradient>' +
      '<clipPath id="' + id + 'c"><polygon points="0,' + yl + ' ' + W + ',' + yr + ' ' + W + ',' + H + ' 0,' + H + '"/></clipPath>' +
      '<filter id="' + id + 's" x="-10%" y="-5%" width="120%" height="115%"><feDropShadow dx="0" dy="2.4" stdDeviation="2.4" flood-color="#0b1b33" flood-opacity=".38"/></filter></defs>';
    function fillOf(k, kind) { // kind: 'b' board, 'f' front
      var s = stat && stat[k]; if (s && STAT[s]) return STAT[s];
      if (accent) return accent === k ? ['#93c5fd', C_BLUE] : ['#e5e7eb', '#9ca3af'];
      return ['url(#' + id + (kind || 'b') + ')', '#a99d82'];
    }
    function rect(x, y, w, h, c, extra) { return '<rect x="' + x.toFixed(2) + '" y="' + y.toFixed(2) + '" width="' + w.toFixed(2) + '" height="' + h.toFixed(2) + '" fill="' + c[0] + '" stroke="' + c[1] + '" stroke-width=".9" stroke-linejoin="round"' + (extra || '') + '/>'; }
    function poly(a, c, extra) { return '<polygon points="' + a.map(function (q) { return q[0].toFixed(2) + ',' + q[1].toFixed(2); }).join(' ') + '" fill="' + c[0] + '" stroke="' + c[1] + '" stroke-width=".9" stroke-linejoin="round"' + (extra || '') + '/>'; }
    function ghost(x, y, w, h) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="none" stroke="#b6c2d6" stroke-width=".9" stroke-dasharray="3 3"/>'; }
    var g = [], back = n('back') ? fillOf('back', 'k') : ['#f1f5f9', '#e2e8f0'];
    g.push(poly([[0, yl], [W, yr], [W, H], [0, H]], back));
    // depth: shade down the left, right and under the top
    g.push('<rect x="' + T + '" y="' + Math.min(yl, yr) + '" width="16" height="' + H + '" fill="url(#' + id + 'l)"/><rect x="' + (W - T - 12) + '" y="' + Math.min(yl, yr) + '" width="12" height="' + H + '" fill="url(#' + id + 'r)"/>');
    g.push('<polygon points="' + T + ',' + (topAt(T) + T) + ' ' + (W - T) + ',' + (topAt(W - T) + T) + ' ' + (W - T) + ',' + (topAt(W - T) + T + 14) + ' ' + T + ',' + (topAt(T) + T + 14) + '" fill="url(#' + id + 't)"/>');
    // dividers
    var nd = n('divider'); for (var i = 1; i <= nd; i++) { var dx = T + (W - 2 * T) * i / (nd + 1) - 2; g.push(rect(dx, Math.min(yl, yr), 4, H, fillOf('divider'))); }
    // drawers stack at the bottom
    var nDr = Math.max(n('drawer'), n('drawerfront')), avail = innerBot - openTop, drH = nDr ? Math.min(0.62 * avail, nDr * 22) : 0, one = nDr ? drH / nDr : 0, dTop = innerBot - drH;
    for (var r = 0; r < nDr; r++) {
      var y0 = dTop + r * one + 1, hh = one - 2;
      if (r < n('drawer')) g.push(rect(T + 3, y0 + 2, W - 2 * T - 6, hh - 4, fillOf('drawer', 'k')));
      if (r < n('drawerfront')) { var fc = fillOf('drawerfront', 'f'); g.push(rect(T + 0.6, y0, W - 2 * T - 1.2, hh, fc)); g.push('<rect x="' + (W / 2 - 9) + '" y="' + (y0 + hh / 2 - 1.3) + '" width="18" height="2.6" rx="1.3" fill="url(#' + id + 'm)" stroke="#5b6471" stroke-width=".4"/>'); }
    }
    // shelves
    var ns = n('shelf'), sTop = openTop, sBot = dTop;
    for (var q = 1; q <= ns; q++) { var y = sTop + (sBot - sTop) * q / (ns + 1) - 1.8; g.push(rect(T, y, W - 2 * T, 3.6, fillOf('shelf'))); }
    // hanging rail + hangers
    var np = n('pole');
    for (var p = 0; p < np; p++) {
      var py = sTop + 14 + p * 0, pc = stat && stat.pole ? [STAT[stat.pole][0], STAT[stat.pole][1]] : (accent ? (accent === 'pole' ? ['#93c5fd', C_BLUE] : ['#e5e7eb', '#9ca3af']) : ['url(#' + id + 'm)', '#5b6471']);
      g.push('<rect x="' + (T + 1) + '" y="' + (py - 1.6) + '" width="' + (W - 2 * T - 2) + '" height="3.2" rx="1.6" fill="' + pc[0] + '" stroke="' + pc[1] + '" stroke-width=".5"/>');
      for (var h = 0; h < 5; h++) { var hx = T + 12 + h * ((W - 2 * T - 24) / 4); g.push('<path d="M' + hx + ' ' + py + ' l-7 12 h14 z" fill="#d6c9ac" fill-opacity=".55" stroke="' + pc[1] + '" stroke-width=".7" stroke-linejoin="round"/>'); }
    }
    // LED strip under the top
    if (n('led')) { var lc = stat && stat.led ? STAT[stat.led][1] : (accent && accent !== 'led' ? '#9ca3af' : '#f59e0b'), ly = openTop + 1.5; g.push('<rect x="' + (T + 2) + '" y="' + (ly - 4) + '" width="' + (W - 2 * T - 4) + '" height="9" rx="4" fill="' + lc + '" opacity=".25"/><rect x="' + (T + 2) + '" y="' + (ly - 1) + '" width="' + (W - 2 * T - 4) + '" height="2.6" rx="1.3" fill="' + lc + '"/>'); }
    // frame boards
    var sideC = fillOf('side', 'f');
    g.push(n('side') ? rect(0, yl, T, H - yl, sideC) + rect(W - T, yr, T, H - yr, sideC) : ghost(0, yl, T, H - yl) + ghost(W - T, yr, T, H - yr));
    g.push((n('top') || n('topbottom')) ? poly([[T, topAt(T)], [W - T, topAt(W - T)], [W - T, topAt(W - T) + T], [T, topAt(T) + T]], fillOf('top')) : '');
    g.push((n('bottom') || n('topbottom')) ? rect(T, H - T, W - 2 * T, T, fillOf('bottom')) : ghost(T, H - T, W - 2 * T, T));
    // doors (hinged) and sliding doors, see-through so the inside still reads
    var ndo = n('door');
    for (var m = 0; m < ndo; m++) {
      var dw = W / ndo, x0 = dw * m + 0.8, x1 = dw * (m + 1) - 0.8, c = fillOf('door', 'f'), hx2 = m % 2 === 0 ? x1 - 6 : x0 + 3;
      g.push(poly([[x0, topAt(x0) + 0.8], [x1, topAt(x1) + 0.8], [x1, H - 0.8], [x0, H - 0.8]], c, ' fill-opacity=".62"')); g.push('<rect x="' + hx2 + '" y="' + (H / 2 - 9) + '" width="2.8" height="18" rx="1.4" fill="url(#' + id + 'm)" stroke="#5b6471" stroke-width=".4"/>');
    }
    var nsd = n('slidedoor');
    for (var z = 0; z < nsd; z++) {
      var sw = W / nsd + 6, sx = z * (W - sw) / Math.max(1, nsd - 1), c2 = fillOf('slidedoor', 'f'); if (nsd === 1) sx = 0;
      g.push(poly([[sx, topAt(sx) + 1.5], [sx + sw, topAt(sx + sw) + 1.5], [sx + sw, H - 1.5], [sx, H - 1.5]], c2, ' fill-opacity="' + (z % 2 ? '.78' : '.55') + '"'));
      g.push('<rect x="' + (z % 2 ? sx + 4 : sx + sw - 6.5) + '" y="' + (H / 2 - 12) + '" width="2.4" height="24" rx="1.2" fill="url(#' + id + 'm)" stroke="#5b6471" stroke-width=".4"/>');
    }
    if (nsd) g.push('<rect x="0" y="' + (topAt(W / 2) + 0.2) + '" width="' + W + '" height="1.6" fill="#7b8593"/><rect x="0" y="' + (H - 1.8) + '" width="' + W + '" height="1.6" fill="#7b8593"/>');
    var px = num(o.px, 1), vbH = H + 12;
    return '<svg viewBox="-5 -4 ' + (W + 10) + ' ' + vbH + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true" style="height:' + Math.round(vbH * px) + 'px">' + defs + '<ellipse cx="' + (W / 2) + '" cy="' + (H + 2.5) + '" rx="' + (W / 2 + 3) + '" ry="3.4" fill="#0b1b33" opacity=".18"/><g filter="url(#' + id + 's)"><g clip-path="url(#' + id + 'c)">' + g.join('') + '</g></g></svg>';
  }
  // 3D renders (pc-3d.js) when available, drawn pictures otherwise.
  var D3 = { state: 'idle', api: null };
  function load3d() {
    if (D3.state !== 'idle' || !BASE3) return; D3.state = 'loading';
    var el = document.createElement('script'); el.src = BASE3 + 'pc-3d.js' + (QS3 ? '?' + QS3 : '');
    el.onload = function () { try { D3.state = window.FiqPC3D && window.FiqPC3D.ok() ? 'ready' : 'failed'; D3.api = D3.state === 'ready' ? window.FiqPC3D : null; } catch (e) { D3.state = 'failed'; }
      if (D3.state === 'ready') { lastSig = ''; try { if (root && root.classList.contains('open')) renderPC(); refreshAll(); } catch (e2) { console.error('Panel Plan 3D', e2); } } };
    el.onerror = function () { D3.state = 'failed'; }; document.head.appendChild(el);
  }
  function carcassSvg(o) {
    if (D3.api) { try { var r = D3.api.carcass({ shape: o.shape, comps: o.comps, stat: o.stat || null }, 2), px = num(o.px, 1); return '<img class="fiqpc-pic" alt="" draggable="false" src="' + r.url + '" style="height:' + Math.round(r.cmH * px) + 'px;width:' + Math.round(r.cmW * px) + 'px">'; } catch (e) { console.error('Panel Plan 3D carcass', e); } }
    return carcassSvgFallback(o);
  }
  function carcassPersp(o) {
    if (D3.api) { try { var r = D3.api.carcassPersp({ shape: o.shape, comps: o.comps }, 560, 700); return '<img class="fiqpc-pic" alt="" draggable="false" src="' + r.url + '" style="height:' + Math.round({ tall: 400, sloped: 380, slopedr: 380, tallslim: 400, tallmid: 400, low: 190, lowslim: 190, lowmid: 190, topbox: 110, widelow: 150 }[o.shape] || 380) + 'px;max-height:none">'; } catch (e) { console.error('Panel Plan 3D', e); } }
    return carcassSvgFallback({ shape: o.shape, comps: o.comps, px: 1.05 });
  }
  function pic(k, cls) { if (D3.api && D3.api.has(k)) { try { var r = D3.api.icon(k); if (r) return '<img class="' + cls + '" alt="" draggable="false" src="' + r.url + '">'; } catch (e) { console.error('Panel Plan 3D icon', e); } } return null; }
  // Pictures for the choices.
  var METAL = '<linearGradient id="mt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9edf2"/><stop offset=".5" stop-color="#a3adba"/><stop offset="1" stop-color="#6b7684"/></linearGradient>';
  function iconSvgFallback(k) {
    var c0 = COMP[k];
    if (c0 && c0.kind === 'panel' || k === 'drawer' || k === 'pole') {
      var comps = { side: 2, top: 1, bottom: 1, back: 1 }; comps[k] = k === 'shelf' ? 3 : (k === 'drawer' || k === 'drawerfront' || k === 'door') ? 2 : (k === 'slidedoor' ? 2 : (comps[k] || 1));
      return carcassSvgFallback({ shape: 'low', comps: comps, accent: k, px: 0.9 });
    }
    var s = '<svg viewBox="0 0 80 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke="' + C_NAVY + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><defs>' + METAL + '</defs>';
    if (k === 'support') s += '<rect x="8" y="14" width="64" height="8" rx="4" fill="url(#mt)"/><path d="M22 22 V48 H42" fill="none" stroke="url(#mt)" stroke-width="7"/><circle cx="26" cy="50" r="3" fill="#475569"/>';
    else if (k === 'hinge') s += '<rect x="14" y="10" width="24" height="44" rx="4" fill="url(#mt)"/><rect x="42" y="10" width="24" height="44" rx="4" fill="url(#mt)"/><rect x="34" y="8" width="12" height="48" rx="6" fill="#cbd5e1"/><circle cx="24" cy="20" r="2.2" fill="#334155"/><circle cx="24" cy="44" r="2.2" fill="#334155"/><circle cx="56" cy="20" r="2.2" fill="#334155"/><circle cx="56" cy="44" r="2.2" fill="#334155"/>';
    else if (k === 'runner') s += '<rect x="6" y="22" width="68" height="9" rx="2" fill="url(#mt)"/><rect x="14" y="32" width="58" height="8" rx="2" fill="#cbd5e1"/><circle cx="20" cy="46" r="4" fill="#475569"/><circle cx="58" cy="46" r="4" fill="#475569"/>';
    else if (k === 'handle') s += '<path d="M16 22 H64 A4 4 0 0 1 68 26 V30 A4 4 0 0 1 64 34 H16 A4 4 0 0 1 12 30 V26 A4 4 0 0 1 16 22Z" fill="url(#mt)"/><rect x="20" y="34" width="6" height="12" fill="#6b7684"/><rect x="54" y="34" width="6" height="12" fill="#6b7684"/>';
    else if (k === 'led') s += '<rect x="6" y="26" width="68" height="11" rx="5" fill="#fde68a" stroke="#b45309"/><path d="M14 31.5 H66" stroke="#f59e0b" stroke-width="4"/><path d="M14 14 V20 M40 10 V18 M66 14 V20 M14 44 V50 M40 46 V54 M66 44 V50" stroke="#f59e0b" stroke-width="2.4"/>';
    else if (k === 'transformer') s += '<rect x="14" y="14" width="40" height="30" rx="5" fill="#334155"/><rect x="20" y="20" width="14" height="6" rx="1" fill="#94a3b8" stroke="none"/><circle cx="46" cy="23" r="3" fill="#4ade80" stroke="none"/><path d="M54 29 C66 29 62 46 74 46" fill="none" stroke="#475569" stroke-width="3"/><path d="M24 44 V52 M44 44 V52" stroke="#475569"/>';
    else if (k === 'sensor') s += '<circle cx="34" cy="32" r="16" fill="url(#mt)"/><circle cx="34" cy="32" r="6" fill="#1e293b"/><path d="M56 22 C62 28 62 36 56 42 M62 16 C72 26 72 38 62 48" fill="none" stroke="' + C_BLUE + '" stroke-width="2.6"/>';
    else if (k === 'plinth') s += '<rect x="6" y="26" width="68" height="16" fill="url(#pb)"/><path d="M6 42 H74 V48 H6Z" fill="#d6cdb8"/><defs><linearGradient id="pb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf8f1"/><stop offset="1" stop-color="#e2dac8"/></linearGradient></defs>';
    else if (k === 'infill') s += '<rect x="6" y="8" width="14" height="48" fill="#e6dfcf"/><rect x="22" y="8" width="26" height="48" fill="#bfdbfe" stroke="' + C_BLUE + '"/><rect x="50" y="8" width="24" height="48" fill="#e6dfcf"/>';
    else if (k === 'cover') s += '<rect x="22" y="6" width="36" height="52" fill="#fbf8f1"/><rect x="12" y="6" width="10" height="52" fill="#bfdbfe" stroke="' + C_BLUE + '"/>';
    else if (k === 'filler') s += '<rect x="6" y="8" width="26" height="48" fill="#e6dfcf"/><rect x="34" y="8" width="12" height="48" fill="#bfdbfe" stroke="' + C_BLUE + '"/><rect x="48" y="8" width="26" height="48" fill="#e6dfcf"/>';
    else if (k === 'flooring') s += '<path d="M6 40 L30 22 H74 L50 40Z" fill="#fde7c3" stroke="#92400e"/><path d="M6 40 H50 V50 H6Z" fill="#e9c995" stroke="#92400e"/><path d="M26 28 L18 40 M42 28 L34 40 M58 28 L50 40" stroke="#92400e" stroke-width="1.2"/>';
    else if (k === 'lighting') s += '<path d="M40 6 C28 6 24 16 28 24 C31 29 33 31 33 36 H47 C47 31 49 29 52 24 C56 16 52 6 40 6Z" fill="#fde68a" stroke="#b45309"/><path d="M34 41 H46 M35 46 H45" stroke="#475569"/>';
    else if (k === 'electrical') s += '<rect x="16" y="8" width="48" height="48" rx="8" fill="#f1f5f9"/><circle cx="32" cy="32" r="3.4" fill="' + C_NAVY + '"/><circle cx="48" cy="32" r="3.4" fill="' + C_NAVY + '"/><path d="M40 16 V22 M40 42 V48"/>';
    else s += '<path d="M10 26 L40 10 L70 26 L40 42Z" fill="#fff"/><path d="M10 26 V44 L40 58 V42Z" fill="#e6dfcf"/><path d="M70 26 V44 L40 58 V42Z" fill="#bfdbfe" stroke="' + C_BLUE + '"/>';
    return s + '</svg>';
  }
  function catIconFallback(k) {
    var a = 'stroke="#061a33" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"', b = '#174E98';
    var s = '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" ' + a + '>';
    if (k === 'panels') s += '<path d="M8 40 L32 50 L56 40 L32 30Z" fill="#e8e1d1"/><path d="M8 30 L32 40 L56 30 L32 20Z" fill="#fbf8f1"/><path d="M8 20 L32 30 L56 20 L32 10Z" fill="' + b + '" stroke="#061a33"/>';
    else if (k === 'drawers') s += '<rect x="8" y="10" width="48" height="44" rx="3" fill="#fbf8f1"/><path d="M8 25 H56 M8 40 H56"/><rect x="24" y="15" width="16" height="4" rx="2" fill="' + b + '"/><rect x="24" y="30" width="16" height="4" rx="2" fill="' + b + '"/><rect x="24" y="45" width="16" height="4" rx="2" fill="' + b + '"/>';
    else if (k === 'hanging') s += '<path d="M6 14 H58" stroke="' + b + '" stroke-width="4"/><path d="M20 14 V10 M20 14 L10 38 H30Z M44 14 L34 38 H54Z" fill="#fbf8f1"/><path d="M44 14 V10"/>';
    else if (k === 'doors') s += '<rect x="10" y="6" width="44" height="54" rx="2" fill="#fbf8f1"/><path d="M32 6 V60"/><rect x="26" y="30" width="3" height="10" rx="1.5" fill="' + b + '"/><rect x="35" y="30" width="3" height="10" rx="1.5" fill="' + b + '"/>';
    else if (k === 'hardware') s += '<rect x="8" y="10" width="20" height="44" rx="3" fill="#cbd5e1"/><rect x="36" y="10" width="20" height="44" rx="3" fill="#cbd5e1"/><rect x="26" y="8" width="12" height="48" rx="6" fill="' + b + '"/><circle cx="18" cy="22" r="2" fill="#061a33"/><circle cx="18" cy="42" r="2" fill="#061a33"/><circle cx="46" cy="22" r="2" fill="#061a33"/><circle cx="46" cy="42" r="2" fill="#061a33"/>';
    else if (k === 'lighting') s += '<path d="M32 6 C20 6 16 18 21 26 C24 31 26 33 26 38 H38 C38 33 40 31 43 26 C48 18 44 6 32 6Z" fill="#fde68a" stroke="#b45309"/><path d="M27 43 H37 M28 49 H36"/><path d="M32 0 V2 M8 12 L10 14 M56 12 L54 14" stroke="#b45309"/>';
    else s += '<path d="M6 36 L32 48 L58 36 L58 44 L32 58 L6 44Z" fill="#e8e1d1"/><path d="M6 36 L32 24 L58 36 L32 48Z" fill="#fbf8f1"/><path d="M14 18 L32 8 L50 18 L32 28Z" fill="' + b + '"/>';
    return s + '</svg>';
  }
  function hingeSvg() {
    return '<svg class="fiqpc-ico" viewBox="0 0 160 110" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Hinge"><defs><linearGradient id="fpcH1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef1f5"/><stop offset="1" stop-color="#aeb7c2"/></linearGradient><linearGradient id="fpcH2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6f7f9"/><stop offset="1" stop-color="#8e98a5"/></linearGradient></defs>' +
      '<rect x="8" y="30" width="52" height="50" rx="6" fill="url(#fpcH1)" stroke="#6b7684" stroke-width="2.5"/><circle cx="22" cy="42" r="4.5" fill="#6b7684"/><circle cx="22" cy="68" r="4.5" fill="#6b7684"/><rect x="34" y="50" width="20" height="10" rx="5" fill="#d7dce3" stroke="#6b7684" stroke-width="2"/>' +
      '<path d="M56 46 H98 V64 H56Z" fill="url(#fpcH1)" stroke="#6b7684" stroke-width="2.5"/><circle cx="66" cy="55" r="4" fill="#6b7684"/><circle cx="88" cy="55" r="4" fill="#6b7684"/>' +
      '<circle cx="118" cy="55" r="34" fill="url(#fpcH2)" stroke="#5b6572" stroke-width="3"/><circle cx="118" cy="55" r="24" fill="#cfd5dd" stroke="#6b7684" stroke-width="2.5"/><circle cx="118" cy="55" r="9" fill="#8a94a1" stroke="#5b6572" stroke-width="2"/></svg>';
  }
  function iconSvg(k) { if (k === 'hinge') return hingeSvg(); return pic(k, 'fiqpc-ico') || iconSvgFallback(k); }
  function catIcon(k) { if (k === 'hardware') return hingeSvg(); return pic('cat:' + k, 'fiqpc-ico') || catIconFallback(k); }
  // The puzzle piece with a small pencil: the pair of Panel Check's puzzle piece with a tick (Mads, 31 Dec 2026; "Project Check" became "Panel Plan").
  // The look (.fiq-pz) is in Studio-Recovery.html, shared with the Panel Check button and the How It Works guide.
  function projectCheckIcon() { return '<span class="fiq-pz fiq-pz-plan" aria-hidden="true" style="font-size:20px;margin-right:9px">\u{1F9E9}</span>'; }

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
      '#fiqpc .body{padding:22px 24px 60px;display:flex;flex-direction:column;gap:24px}',
      '.fiqpc-sec{background:#fff;border:2px solid #dbe5f8;border-radius:18px;padding:24px}',
      '.fiqpc-sec h3{margin:0 0 10px;font-size:15px;font-weight:900;letter-spacing:.04em;text-transform:uppercase;color:' + C_BLUE + '}',
      '.fiqpc-unithead{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px}',
      '.fiqpc-unithead input,.fiqpc-unithead select{font:inherit;font-weight:800;border:2px solid #b9c9e8;border-radius:8px;padding:6px 10px;color:' + C_NAVY + ';background:#fff;max-width:100%}',
      '.fiqpc-unithead input.nm{min-width:150px;flex:1;font-size:17px;width:auto}','.fiqpc-unithead select{width:auto!important;flex:0 0 auto}',
      '.fiqpc-scene{display:flex;align-items:flex-end;gap:0;overflow-x:auto;padding:34px 28px 0;background:linear-gradient(to top,#d8d1c4 0,#cdc5b5 52px,#a39b8c 52px,#a39b8c 54px,#f5f3ee 54px,#ebe8e1 100%);border:1px solid #e1ddd3;border-radius:14px;min-height:200px}',
      '.fiqpc-car{flex:0 0 auto;cursor:pointer;border:3px solid transparent;border-radius:12px;padding:2px 0 0;margin:0 -1px;position:relative;background:transparent;text-align:center}',
      '.fiqpc-car svg{display:block;width:auto;margin:0 auto}',
      '.fiqpc-car.sel{border-color:' + C_BLUE + ';background:rgba(23,78,152,.08)}',
      '.fiqpc-car .no{display:block;font-size:16px;font-weight:900;color:' + C_NAVY + ';margin:4px 0 2px}',
      '.fiqpc-add{flex:0 0 auto;align-self:center;border:3px dashed #8fa8df;border-radius:12px;background:#fff;color:' + C_BLUE + ';font-weight:900;padding:18px 14px;min-width:92px;font-size:15px}',
      '.fiqpc-pick{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:22px;margin-top:16px}',
      '.fiqpc-tile{border:2px solid #b9c9e8;border-radius:14px;background:#fff;padding:6px 8px 8px;display:flex;flex-direction:column;align-items:center;gap:2px}',
      '.fiqpc-tile.has{border-color:' + C_BLUE + ';background:#f1f6ff}',
      '.fiqpc-tile svg{width:auto;max-width:100%;height:120px!important}','.fiqpc-ex svg{height:90px!important;width:auto!important;max-width:100%}','.fiqpc-sec .fiqpc-scene{gap:14px}','.fiqpc-sec .fiqpc-car{margin:0}','.fiqpc-tile{padding:12px 10px 14px;gap:6px}',
      '.fiqpc-tile b{font-size:14px}',
      '.fiqpc-step{display:flex;align-items:center;gap:6px;margin-top:2px}',
      '.fiqpc-step button{width:42px;height:42px;border-radius:10px;border:2px solid ' + C_NAVY + ';background:#fff;font-size:24px;font-weight:900;line-height:1;color:' + C_NAVY + ';padding:0}',
      '.fiqpc-step button.p{background:' + C_BLUE + ';border-color:' + C_BLUE + ';color:#fff}',
      '.fiqpc-step output{min-width:34px;text-align:center;font-size:22px;font-weight:900}',
      '.fiqpc-chips{display:flex;gap:6px;flex-wrap:wrap;align-items:center}',
      '#fiqpc .bar{background:#0b1b33;border-bottom:0;color:#fff;padding:12px 20px}#fiqpc .bar h2{color:#fff}#fiqpc .bar h2 small{color:#9db4d8}',
      '#fiqpc .bar .brand{white-space:nowrap;flex:0 0 auto;font-size:26px;font-weight:900;letter-spacing:-.02em;color:#fff;margin-right:8px}#fiqpc .bar .brand em{display:inline!important;font-style:normal;color:#35c75a}#fiqpc .bar .brand{display:inline-block;line-height:1.1;min-width:128px;margin-right:18px}',
      '#fiqpc .bar .hb{font:inherit;font-weight:800;font-size:15px;background:transparent;color:#fff;border:2px solid #3a5380;border-radius:10px;padding:8px 16px}#fiqpc .bar .hb:hover{background:#17315a}#fiqpc .bar .hb.x{background:#1f6fe0;border-color:#1f6fe0}',
      '.fiqpc-helpbox{background:#fff;border:2px solid #174E98;border-radius:14px;margin:14px 16px 0;padding:14px 18px;font-size:16px;line-height:1.45;color:#061a33}',
      '.fiqpc-trio{display:grid;grid-template-columns:196px minmax(0,1fr) 270px;gap:16px;align-items:stretch;margin-top:10px}.fiqpc-centre{min-width:0}.fiqpc-centre .fiqpc-rm{margin-top:0;height:100%}',
      '.fiqpc-left,.fiqpc-right{background:#fff;border:2px solid #dbe5f8;border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:8px}.fiqpc-left h4,.fiqpc-right h4{margin:0 0 4px;font-size:15px;font-weight:900;color:#061a33}',
      '.fiqpc-lc{border:2px solid #dbe5f8;background:#f8fafd;border-radius:12px;padding:8px;display:grid;grid-template-columns:62px 1fr;grid-template-rows:auto auto;column-gap:10px;align-items:center;text-align:left;color:#061a33}.fiqpc-lc .th{grid-row:1 / 3;height:84px;display:flex;align-items:flex-end;justify-content:center}.fiqpc-lc .th img,.fiqpc-lc .th svg{max-width:60px;max-height:84px;width:auto;height:auto}.fiqpc-lc b{font-size:15px;align-self:end}.fiqpc-lc small{font-size:12px;color:#475f86;align-self:start}',
      '#fiqpc .fiqpc-lc.on,#fiqpc .fiqpc-right .ov.on{background:#1f6fe0!important;border-color:#0d4fb5!important;color:#fff!important;box-shadow:0 0 0 3px rgba(31,111,224,.3)}#fiqpc .fiqpc-lc.on small,#fiqpc .fiqpc-lc.on b,#fiqpc .fiqpc-right .ov.on b,#fiqpc .fiqpc-right .ov.on i{color:#fff!important}#fiqpc .fiqpc-lc.on .th{background:#fff;border-radius:8px}',
      '.fiqpc-lc.on{border-color:#1f6fe0;background:#eaf2ff;box-shadow:0 0 0 3px rgba(31,111,224,.22)}',
      '.fiqpc-left .fiqpc-add{position:static;margin-top:6px;border:2px dashed #174E98;background:#fff;color:#174E98;font-weight:800;font-size:15px;border-radius:12px;padding:12px}',
      '.fiqpc-right .pv{height:150px;background:linear-gradient(#f7f5f0 78%,#dcc59c 78%);border-radius:10px;display:flex;align-items:flex-end;justify-content:center;padding-bottom:6px}.fiqpc-right .pv img,.fiqpc-right .pv svg{max-height:140px;max-width:100%;width:auto;height:auto}',
      '.fiqpc-right .ov{display:grid;grid-template-columns:26px 1fr auto;gap:8px;align-items:center;border:2px solid transparent;background:#f8fafd;border-radius:10px;padding:7px 8px;text-align:left;color:#061a33}.fiqpc-right .ov b{font-size:15px}.fiqpc-right .ov i{font-style:normal;font-weight:900;font-size:15px;color:#475f86}',
      '.fiqpc-right .ov .ck{width:22px;height:22px;border-radius:50%;border:2px solid #b9c9e8;background:#fff;color:#fff;font-size:13px;font-weight:900;display:grid;place-items:center}.fiqpc-right .ov.has .ck{background:#15a34a;border-color:#15a34a}.fiqpc-right .ov.on{border-color:#1f6fe0;background:#eaf2ff}',
      '@media (max-width:980px){.fiqpc-trio{grid-template-columns:1fr}.fiqpc-left{flex-direction:row;flex-wrap:wrap;align-items:stretch}.fiqpc-left h4{width:100%}}',
      '.fiqpc-strip2{margin-top:14px;background:#fff;border:2px solid #dbe5f8;border-radius:16px;padding:14px 18px}.fiqpc-strip2 h4{margin:0 0 10px;font-size:16px;font-weight:900;color:#061a33}',
      '.fiqpc-strip2row{display:flex;gap:14px;align-items:flex-end;overflow-x:auto;padding:4px 2px 8px}',
      '.fiqpc-c2{flex:0 0 auto;min-width:130px;border:3px solid #dbe5f8;background:#f8fafd;border-radius:14px;padding:10px 14px 8px;display:flex;flex-direction:column;align-items:center;gap:4px;color:#061a33}.fiqpc-c2 .pic{height:150px;display:flex;align-items:flex-end;justify-content:center}.fiqpc-c2 .pic img,.fiqpc-c2 .pic svg{max-height:150px;width:auto;height:auto}.fiqpc-c2 b{font-size:16px}.fiqpc-c2 .ind{font-size:13px;font-weight:800;min-height:18px;color:#fff}',
      '#fiqpc .fiqpc-c2.on{background:#eaf2ff!important;border-color:#1f6fe0!important;box-shadow:0 0 0 4px rgba(31,111,224,.25);color:#061a33!important}#fiqpc .fiqpc-c2.on .ind{color:#1f6fe0}#fiqpc .fiqpc-c2.on b{color:#061a33!important}',
      '.fiqpc-addcar{flex:0 0 auto;min-width:130px;height:190px;border:3px dashed #174E98;background:#fff;color:#174E98;border-radius:14px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px}.fiqpc-addcar .plus{font-size:40px;font-weight:900;line-height:1}.fiqpc-addcar b{font-size:16px}',
      '.fiqpc-chip{border:2px solid #b9c9e8;background:#fff;border-radius:999px;padding:4px 12px;font-weight:800;font-size:14px;color:' + C_NAVY + '}',
      '.fiqpc-chip.on{background:' + C_NAVY + ';border-color:' + C_NAVY + ';color:#fff}',
      '.fiqpc-ask{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}',
      '.fiqpc-ex{border:3px solid #b9c9e8;border-radius:14px;background:#fff;padding:8px;display:flex;flex-direction:column;align-items:center;gap:4px}',
      '.fiqpc-ex.open{border-color:#f59e0b;background:#fffbeb}.fiqpc-ex.yes{border-color:' + C_GREEN + ';background:#f0fdf4}.fiqpc-ex.no{border-color:#94a3b8;background:#f8fafc}',
      '.fiqpc-ex svg{width:100%;height:70px}.fiqpc-ex b{font-size:15px}',
      '.fiqpc-ex .ans{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}',
      '.fiqpc-ex input.note{width:100%;font:inherit;font-size:13px;border:2px solid #b9c9e8;border-radius:8px;padding:4px 8px}',
      '.fiqpc-pic{display:block;margin:0 auto;max-width:none}',
      '.fiqpc-ico{display:block;margin:0 auto;object-fit:contain}',
      '.fiqpc-tile .fiqpc-ico{width:100%;height:170px}',
      '.fiqpc-ex .fiqpc-ico{width:100%;height:120px}','.fiqpc-ex{position:relative;min-height:236px}','.fiqpc-ql-i .mm{font-weight:800;color:#475569;white-space:nowrap}',
      '.fiqpc-cat .fiqpc-ico{width:128px;height:96px}.fiqpc-cat.on .fiqpc-ico{background:#fff;border-radius:12px}',
      '.fiqpc-side .sr .fiqpc-ico{width:52px;height:39px}',
      '.fiqpc-modal{position:fixed;inset:0;z-index:5;background:rgba(6,26,51,.62);display:grid;place-items:center;padding:24px}',
      '.fiqpc-modal .card{background:#fff;border-radius:22px;padding:28px;max-width:1040px;width:100%;max-height:92vh;overflow:auto}',
      '.fiqpc-modal h3{margin:0 0 4px;font-size:22px;font-weight:900;color:#061a33;text-transform:none;letter-spacing:0}',
      '.fiqpc-cats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:22px 0 6px}',
      '.fiqpc-cat{border:2px solid #dfe5f0;background:#fff;border-radius:16px;padding:12px 6px 10px;display:flex;flex-direction:column;align-items:center;gap:6px;color:#061a33}',
      '.fiqpc-cat svg{width:62px;height:62px}.fiqpc-cat b{font-size:13px;letter-spacing:.06em}',
      '.fiqpc-cat.on{background:#2b2419;border-color:#2b2419;color:#fff}.fiqpc-cat.on svg{background:#fff;border-radius:12px}',
      '.fiqpc-room3d{position:relative;margin-top:10px;border-radius:14px;overflow:hidden;line-height:0;border:1px solid #6f7b7a;background:#8e9a99}.fiqpc-roomimg{display:block;width:100%;height:auto;user-select:none}.fiqpc-hit{position:absolute;background:transparent;border:0;padding:0;cursor:pointer;border-radius:4px}.fiqpc-hit:hover{background:rgba(255,255,255,.07)}.fiqpc-room3d .lab{position:absolute;transform:translateX(-50%);font:800 14px/1 system-ui,sans-serif;color:#2b2419;background:rgba(255,255,255,.85);padding:6px 14px;border-radius:999px;white-space:nowrap;pointer-events:none}.fiqpc-room3d .lab.sel{background:#2b2419;color:#fff}.fiqpc-room3d .fiqpc-add{position:absolute;right:20px;bottom:18px;border:2px dashed #174E98;background:rgba(255,255,255,.92);color:#174E98;font-weight:800;font-size:16px;border-radius:14px;padding:12px 20px;line-height:1.2}',
      '.fiqpc-hpd{display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin-top:14px;padding:14px 18px;border:2px solid #dbe5f8;border-radius:14px;background:#fff;font-size:16px;color:#061a33}.fiqpc-hpd>b{font-size:17px}.fiqpc-hpd span{color:#475f86}',
      '.fiqpc-in{margin:6px 0 4px;padding:10px 14px;border-radius:12px;background:#e3f5ea;border:2px solid #2e9e5b;color:#14532d;font-size:16px;font-weight:800}',
      '.fiqpc-rem{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:8px 0;padding:14px 18px;border-radius:14px;background:#efeaff;border:4px solid #6d3fd1;color:#2a1260;font-size:17px;box-shadow:0 4px 14px rgba(109,63,209,.25)}.fiqpc-rem span{flex:1 1 320px}.fiqpc-rem .fiqpc-btn{background:#6d3fd1;border-color:#6d3fd1;color:#fff;font-weight:800}.fiqpc-tip{margin:4px 0;color:#475f86;font-size:14px;font-weight:700}',
      '.fiqpc-shapes{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:22px;margin-top:18px}',
      '.fiqpc-shape{border:3px solid #dcd7c9;border-radius:18px;padding:18px 12px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:10px;color:#061a33;min-height:470px;background:linear-gradient(#f8f6f1 0,#ede9df 78%,#d9c29a 78%,#c9ad7c 100%)}.fiqpc-shape img{max-width:100%;width:auto;object-fit:contain}',
      '.fiqpc-shape:hover{border-color:#174E98;background:#f1f6ff}.fiqpc-shape b{font-size:17px}.fiqpc-shape small{font-weight:700;color:#475f86}',
      '.fiqpc-sub{font-weight:700;color:#475f86;font-size:14px;margin:4px 0 0}',
      '.fiqpc-empty{padding:26px;text-align:center;color:#475f86;font-weight:700}',
      '.fiqpc-sum{display:flex;gap:8px;flex-wrap:wrap}',
      '.fiqpc-pill{border:2px solid #dbe5f8;border-radius:999px;background:#fff;padding:4px 12px;font-weight:800;font-size:14px;display:flex;gap:6px;align-items:center}',
      '.fiqpc-pill i{font-style:normal;color:' + C_BLUE + '}',
      '#screen-mark .quick-main .fiq-cp-btn{display:none!important}',
      '[data-fiqpc-card] .fiqpc-sec{margin:0 0 12px;border:2px solid rgba(157,180,216,.35);border-radius:12px;padding:4px 2px 2px}[data-fiqpc-card] .fiqpc-sech{font-weight:900;font-size:15px;color:#fff;padding:6px 10px 4px}[data-fiqpc-card] .fiqpc-sech span{color:#9db4d8;font-weight:800}',
      '[data-fiqpc-card] .sr.fiqpc-go{cursor:pointer;border-radius:10px}[data-fiqpc-card] .sr.fiqpc-go:hover{background:rgba(255,255,255,.08)}[data-fiqpc-card] .sr.fiqpc-go b::after{content:" \\203A";color:#7dd3fc;font-weight:900}',
      '#drawingCanvas .pin.fiqpc-lit{opacity:1!important;width:44px!important;height:44px!important;min-width:44px!important;background:#22c55e!important;border:4px solid #fff!important;z-index:9!important;box-shadow:0 0 0 7px rgba(34,197,94,.35),0 0 22px 8px rgba(34,197,94,.65),0 4px 13px rgba(0,0,0,.28)!important;animation:fiqpcLit 1.1s ease-in-out infinite}#drawingCanvas .pin.fiqpc-lit::before{content:attr(data-fiqpc-code)!important;font:900 15px/1 Inter,Segoe UI,Arial,sans-serif!important;color:#fff!important;transform:none!important;letter-spacing:-.02em}@keyframes fiqpcLit{0%,100%{box-shadow:0 0 0 6px rgba(34,197,94,.35),0 0 16px 6px rgba(34,197,94,.55),0 4px 13px rgba(0,0,0,.28)}50%{box-shadow:0 0 0 12px rgba(34,197,94,.18),0 0 30px 12px rgba(34,197,94,.75),0 4px 13px rgba(0,0,0,.28)}}',
      '.fiqpc-ghost{position:absolute;z-index:7;pointer-events:none;border:3px solid #2563eb;background:rgba(37,99,235,.22);border-radius:3px;box-shadow:0 0 18px rgba(37,99,235,.6)}.fiqpc-ghost::after{content:attr(data-size);position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:#0b2545;color:#fff;font:800 13px/1.2 Inter,Segoe UI,Arial,sans-serif;padding:4px 9px;border-radius:999px;white-space:nowrap}.fiqpc-room3d .fiqpc-rsz{position:absolute;z-index:6;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:#2563eb;border:3px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.45);touch-action:none}.fiqpc-rsz-w{cursor:ew-resize}.fiqpc-rsz-h{cursor:ns-resize}.fiqpc-size{display:inline-flex;align-items:center;gap:5px;font-weight:800;font-size:13px;padding:2px 8px;border:2px solid #dbe5f8;border-radius:10px;background:#f8fafd}.fiqpc-size input{width:64px;padding:3px 5px;font:inherit;border:1.5px solid #a5b4d3;border-radius:7px}',
      '.fiqpc-room3d .lab{display:none!important}.fiqpc-room3d .fiqpc-hit.sel{background:rgba(96,165,250,.26)!important;box-shadow:0 0 0 3px #60a5fa,0 0 24px 6px rgba(96,165,250,.75);border-radius:3px}.fiqpc-room3d .fiqpc-hit:hover:not(.sel){box-shadow:0 0 0 2px rgba(255,255,255,.7)}',  /* no number labels in the room picture: the chosen carcass lights up instead (15 Dec 2026, Jo) */
      '.fiqpc-room3d .fiqpc-hit{touch-action:none;cursor:grab}.fiqpc-room3d .fiqpc-hit.fiqpc-dragging{cursor:grabbing;outline:3px dashed #2563eb;outline-offset:2px;background:rgba(37,99,235,.18);z-index:5}.fiqpc-draghint{font-size:13px;font-weight:700;color:#475f86;margin:6px 4px 0}',
      '.fiqpc-lift{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;padding:2px 8px;border:2px solid #dbe5f8;border-radius:10px;background:#f8fafd}.fiqpc-lift>span{font-weight:800;font-size:13px}.fiqpc-lift b{min-width:54px;text-align:center}',
      '.fiq-quote-strip{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;margin:12px 0 0;padding:12px 14px;border:2px solid #dbe5f8;border-radius:14px;background:#f6f9ff;font-weight:700;color:#0b2545}.fiq-quote-strip .btn{white-space:nowrap}' +
      '#screen-mark .quick-main-btn.fiqpc-qbtn{color:#0b4bd6;white-space:nowrap}.fiqpc-qn{display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 5px;margin-left:4px;border-radius:999px;background:#b91c1c;color:#fff;font-size:12px;font-weight:900}.fiqpc-qn.ok{background:#15803d}.fiqpc-qn.over{background:#d97706}',
      '#fiqpcQuickList{position:absolute;z-index:2147481000;box-sizing:border-box;max-height:60vh;overflow:auto;background:#fff;border:1px solid #c9d3e3;border-radius:12px;box-shadow:0 14px 34px rgba(11,37,69,.22);padding:10px;font-family:Inter,Segoe UI,Arial,sans-serif;color:#061a33}',
      '#fiqpcQuickList .fiqpc-ql-t{font-weight:800;font-size:14px;margin:0 2px 8px}#fiqpcQuickList .fiqpc-ql-h{font-size:12px;font-weight:800;color:#64748b;text-transform:uppercase;letter-spacing:.03em;margin:10px 2px 5px}#fiqpcQuickList .fiqpc-ql-empty{font-size:13px;color:#475569;line-height:1.4;padding:2px}',
      '#fiqpcQuickList .fiqpc-ql-i{display:flex;align-items:center;gap:8px;width:100%;border:1.5px solid #dbe5f8;background:#fff;border-radius:10px;padding:8px 10px;margin:0 0 5px;cursor:pointer;text-align:left;font:inherit;color:#061a33}#fiqpcQuickList .fiqpc-ql-i:hover{border-color:#2563eb;box-shadow:0 0 0 3px rgba(37,99,235,.15)}',
      '#fiqpcQuickList .fiqpc-ql-i b{flex:1;font-size:14px}#fiqpcQuickList .fiqpc-ql-i .n{font-weight:900;font-size:13px}#fiqpcQuickList .fiqpc-ql-i .ic{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;color:#fff;font-size:12px;font-weight:900;background:#64748b}',
      '#fiqpcQuickList .missing .ic{background:#b91c1c}#fiqpcQuickList .missing .n{color:#b91c1c}#fiqpcQuickList .check .ic{background:#d97706}#fiqpcQuickList .check .n{color:#b45309}#fiqpcQuickList .ok{opacity:.6}#fiqpcQuickList .ok .ic{background:#15803d}#fiqpcQuickList .ok .n{color:#15803d}',
      /* Panel Check card */
      '.fiqpc-card.dark{background:#0b1b33;border-color:#1d3a66;color:#eaf1ff}.fiqpc-card.dark .sub{color:#9db4d8}',
      '.fiqpc-card.dark h3{color:#fff}',
      '.fiqpc-layout{display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap;margin-top:10px}',
      '.fiqpc-stage{flex:1 1 420px;min-width:0;overflow-x:auto;padding:6px 4px 4px;background:radial-gradient(ellipse at 50% 20%,#16315a,#0b1b33);border-radius:14px}',
            '.fiqpc-rm{position:relative;margin-top:10px;border-radius:14px;overflow:hidden;border:1px solid #7b8785;background:radial-gradient(ellipse 55% 90% at 10% 25%,rgba(255,255,255,.42),rgba(255,255,255,0) 70%),radial-gradient(ellipse 100% 60% at 50% 0%,rgba(0,0,0,.10),rgba(0,0,0,0) 70%),' + RT.wall + ',linear-gradient(#9aa5a4,#85918f);min-height:300px;padding:16px 20px 0;display:flex;flex-direction:column;justify-content:flex-end}',
      '.fiqpc-wrow{position:relative;z-index:2;display:flex;align-items:flex-end;justify-content:center;padding-bottom:62px}',
      '.fiqpc-wfloor{position:absolute;left:0;right:0;bottom:0;height:170px;z-index:1;overflow:hidden;background:#b98a52;border-top:22px solid #f6f3ec;box-shadow:inset 0 3px 0 #fff,0 -1px 0 #bdb8aa,0 -3px 6px rgba(0,0,0,.18)}',
      '.fiqpc-wfloor:before{content:"";position:absolute;inset:0;background:' + RT.floorP + ';background-size:100% 100%}',
      '.fiqpc-wfloor:after{content:"";position:absolute;inset:0;background:linear-gradient(to bottom,rgba(40,24,8,.38) 0,rgba(40,24,8,0) 26px),radial-gradient(ellipse 60% 110% at 20% 20%,rgba(255,235,205,.30),rgba(255,235,205,0) 70%),linear-gradient(100deg,rgba(255,255,255,0) 35%,rgba(255,244,222,.26) 48%,rgba(255,255,255,0) 62%),linear-gradient(to bottom,rgba(255,255,255,0),rgba(0,0,0,.14))}',
      '.fiqpc-shapes{display:flex;align-items:flex-end;gap:12px;flex-wrap:wrap;margin-top:14px}.fiqpc-shapes>b{font-size:16px;color:#061a33;align-self:center;margin-right:6px}.fiqpc-shp{display:flex;flex-direction:column;align-items:center;gap:4px;border:3px solid #dbe5f8;background:#fff;border-radius:14px;padding:8px 18px;min-width:120px;color:#061a33;font-weight:800;font-size:15px}.fiqpc-shp svg,.fiqpc-shp img{height:64px;width:auto}#fiqpc .fiqpc-shp.on{border-color:#e0a63a!important;background:#fff8e8!important;box-shadow:none;color:#061a33!important}',
      '.fiqpc-rm .fiqpc-car{border:0;background:none;padding:0;border-radius:0;margin-bottom:-6px;position:relative;cursor:pointer}',
      '.fiqpc-rm .fiqpc-car .fiqpc-pic{display:block;transition:filter .15s}',
      '.fiqpc-rm .fiqpc-car.sel{outline:0;background:none}.fiqpc-rm .fiqpc-car .fiqpc-pic{filter:drop-shadow(12px 6px 12px rgba(30,20,8,.38)) drop-shadow(0 2px 2px rgba(30,20,8,.3))}',
      '.fiqpc-rm .fiqpc-car .no{position:absolute;left:50%;transform:translateX(-50%);bottom:-30px;margin:0;font-size:14px;font-weight:800;color:#3b3328;background:rgba(255,255,255,.85);padding:5px 14px;border-radius:999px;white-space:nowrap}',
      '.fiqpc-rm .fiqpc-car.sel .no{background:#2b2419;color:#fff}',
      '.fiqpc-chip{position:absolute;left:18px;top:14px;z-index:4;display:flex;align-items:center;gap:10px;background:#fff;border:2px solid #174E98;border-radius:999px;padding:7px 16px;font-size:15px;color:#061a33;box-shadow:0 2px 8px rgba(0,0,0,.12)}.fiqpc-chip .dot{width:14px;height:14px;border-radius:4px;background:#1f6fe0}.fiqpc-chip span:last-child{color:#475f86;font-weight:600}',
      '.fiqpc-tile{cursor:pointer;position:relative;border:4px solid #d5dbe6;background:#fff}.fiqpc-tile.has{border-color:#15803d;border-width:6px;background:#fff}.fiqpc-tile.sel{border-color:#e0a63a;box-shadow:0 6px 18px rgba(224,166,58,.25);background:#fff8e8}.fiqpc-tile.sel.has{background:#fff8e8}',
      '.fiqpc-tile .bd{position:absolute;top:8px;right:8px;font-size:12px;font-weight:900;letter-spacing:.04em;border-radius:999px;padding:4px 10px;z-index:2}.fiqpc-tile .bd.sel{background:#8a6a2a;color:#fff}.fiqpc-tile .bd.ok{background:#15803d;color:#fff;font-size:14px;padding:6px 14px;box-shadow:0 2px 6px rgba(21,128,61,.4)}.fiqpc-tile .bd.warn{background:#fef3c7;color:#92400e;border:1px solid #f59e0b}',
      '.fiqpc-tile output{font-size:26px!important}',
      '#fiqpc .fiqpc-thkb{position:absolute;top:8px;left:8px;z-index:2;min-height:36px;min-width:58px;border:1.5px dashed #94a3b8;border-radius:10px;background:#fff;color:#475569;font-size:14px;font-weight:800;padding:4px 10px}#fiqpc .fiqpc-thkb.set{border:2px solid ' + C_NAVY + ';color:' + C_NAVY + '}',
      '#fiqpc .fiqpc-thkp{position:absolute;inset:0;z-index:4;background:#fff;border-radius:10px;padding:14px 12px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;cursor:default}#fiqpc .fiqpc-thkp b{font-size:16px}#fiqpc .fiqpc-thkp .ch{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}#fiqpc .fiqpc-thkp .ch button{min-width:58px;min-height:52px;border:2px solid ' + C_NAVY + ';border-radius:12px;background:#fff;color:' + C_NAVY + ';font-size:20px;font-weight:900}#fiqpc .fiqpc-thkp .ch button.on{background:#15803d;border-color:#15803d;color:#fff}#fiqpc .fiqpc-thkp label{font-size:15px;font-weight:800}#fiqpc .fiqpc-thkp input{width:92px;font:inherit;font-weight:800;font-size:16px;border:2px solid #b9c9e8;border-radius:10px;padding:8px 10px;color:' + C_NAVY + '}#fiqpc .fiqpc-thkp .en{display:flex;gap:18px}#fiqpc .fiqpc-thkp .en button{border:0;background:none;color:#475569;font-size:14px;font-weight:800;text-decoration:underline;min-height:36px}',
      '.fiqpc-rm .fiqpc-add{position:absolute;right:22px;bottom:30px;z-index:3;border:2px dashed #174E98;background:rgba(255,255,255,.9);color:#174E98;font-weight:800;font-size:16px;border-radius:14px;padding:14px 22px}',
      '.fiqpc-stage .fiqpc-scene{background:none;min-height:0;padding:0 4px;align-items:flex-end}',
      '.fiqpc-stage .fiqpc-car{cursor:default;margin:0}',
      '.fiqpc-bdg{display:inline-block;border-radius:8px;padding:2px 10px;font-weight:900;font-size:15px;margin:0 0 5px;border:2px solid}',
      '.fiqpc-bdg.ok{background:#14532d;border-color:#4ade80;color:#dcfce7}.fiqpc-bdg.check{background:#78350f;border-color:#fbbf24;color:#fef3c7}.fiqpc-bdg.missing{background:#7f1d1d;border-color:#f87171;color:#fee2e2}',
      '.fiqpc-stage .fiqpc-car .no{display:none}.fiqpc-stage .fiqpc-car{text-align:center}',
      '.fiqpc-side{flex:0 1 280px;min-width:230px;background:#101f38;border:2px solid #1d3a66;border-radius:14px;padding:6px}',
      '.fiqpc-side .sr img{width:60px;height:46px;object-fit:contain;background:#fff;border-radius:8px;padding:2px}.fiqpc-side .sr{display:grid;grid-template-columns:62px minmax(0,1fr) 66px 26px;gap:8px;align-items:center;padding:5px 6px;border-bottom:1px solid #1d3a66}.fiqpc-side .sr:last-child{border:0}',
      '.fiqpc-side .sr svg{width:34px!important;height:38px!important}.fiqpc-side .sr b{font-size:14px;color:#fff}.fiqpc-side .sr .n{font-weight:900;font-size:14px;text-align:right;white-space:nowrap}.fiqpc-side .sr .nt{grid-column:2/-1}.fiqpc-side .sr .ic{justify-self:center}',
      '.fiqpc-side .sr .n.ok{color:#4ade80}.fiqpc-side .sr .n.check{color:#fbbf24}.fiqpc-side .sr .n.missing{color:#f87171}.fiqpc-side .sr .n.info,.fiqpc-side .sr .n.none{color:#9db4d8}',
      '.fiqpc-side .sr .ic{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-weight:900;font-size:14px;color:#fff}',
      '.fiqpc-side .sr .ic.ok{background:#15803d}.fiqpc-side .sr .ic.check{background:#d97706}.fiqpc-side .sr .ic.missing{background:#b91c1c}.fiqpc-side .sr .ic.info{background:#2563eb}.fiqpc-side .sr .ic.none{background:#64748b}',
      '.fiqpc-stage .fiqpc-car{cursor:pointer;border-radius:10px}.fiqpc-stage .fiqpc-car.sel{outline:3px solid #e0a63a;outline-offset:1px;background:rgba(224,166,58,.12)}',
      '.fiqpc-strip{display:flex;gap:10px;align-items:center;margin-top:10px;background:#0f2442;border:2px solid #1d3a66;border-radius:14px;padding:8px}',
      '.fiqpc-edit{flex:0 0 auto;width:64px;height:64px;border-radius:50%;border:0;background:#020b16;color:#fff;font-weight:900;font-size:16px;cursor:pointer}',
      '.fiqpc-thumbs{display:flex;gap:8px;overflow-x:auto;flex:1;padding:2px}',
      '.fiqpc-th{flex:0 0 auto;border:2px solid #1d3a66;border-radius:12px;background:#0b1b33;padding:4px 8px;cursor:pointer;text-align:center}.fiqpc-th svg{display:block;height:74px;width:auto;margin:0 auto}',
      '.fiqpc-th.ok{border-color:#15803d}.fiqpc-th.check{border-color:#d97706}.fiqpc-th.missing{border-color:#b91c1c}.fiqpc-th.on{box-shadow:0 0 0 3px #60a5fa}.fiqpc-th .fiqpc-bdg{font-size:12px;padding:0 8px;margin-bottom:3px}',
      '.fiqpc-side .nt{grid-column:2 / -1;font-size:12px;color:#9db4d8;font-weight:600;margin-top:-3px}',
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

  // ---------- The Panel Plan window ----------
  var ui = { jobId: null, roomId: null, unitId: null, carId: null, addingRoom: false, from: 'design', cat: 'panels', comp: 'side', pickShape: null };
  var root = null, saveTimer = null;
  function ro() { return !canWrite(); }
  function queueSave() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 250); }
  function jobTitle(p) { return p ? (p.customer || p.name || 'Untitled job') + (p.customer && p.name && p.name !== p.customer ? ' · ' + p.name : '') : 'Job'; }
  function curJob() { return jobById(ui.jobId); }
  function openQuestions(p) {
    var n = 0; rooms(p).concat(rooms(p).length ? [] : [{ id: null }]).forEach(function (r) {
      if (!unitsOfRoom(p, r.id).some(function (u) { return u.carcasses.length; })) return;
      EXTRAS.forEach(function (e) { if (e.ask && !extraOf(p, r.id, e.k)) n++; });
    }); return n;
  }
  function roomList(p) { var r = rooms(p).map(function (x) { return { id: x.id, name: x.name || 'Room' }; }); var d = peek(p); if (d) d.units.forEach(function (u) { if (u.roomId && !r.some(function (x) { return x.id === u.roomId; })) r.push({ id: u.roomId, name: 'Room' }); if (!u.roomId && !r.some(function (x) { return x.id === null; })) r.push({ id: null, name: 'No room' }); }); if (!r.length) r.push({ id: null, name: 'No room' }); return r; }

  function ensureRoot() {
    if (root && document.body.contains(root)) return root;
    ensureStyle(); root = document.createElement('div'); root.id = 'fiqpc'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Panel Plan');
    root.addEventListener('click', anchorClick, true); root.addEventListener('wheel', anchorCancel, { passive: true }); root.addEventListener('touchmove', anchorCancel, { passive: true }); root.addEventListener('click', onClick); root.addEventListener('change', onChange); root.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePC(); if (e.key === 'Enter' && e.target && e.target.id === 'fiqpcNewRoom') { var b = root.querySelector('[data-a="roomsave"]'); if (b) b.click(); } });
    document.body.appendChild(root); return root;
  }
  function openPC(jobId, roomId, cabinetId, from) {
    var s = st(), p = jobById(jobId || (s && s.currentProject)); if (!p) return;
    ui.jobId = p.id; ui.from = from || 'design'; ui.addingRoom = false; ui.pickShape = null; ui.cat = 'panels';
    var cab = cabs(p).find(function (c) { return c.id === (cabinetId || (s && s.currentCabinet)); });
    ui.roomId = roomId !== undefined ? roomId : (cab ? (cab.roomId || null) : null);
    var rl = roomList(p); if (!rl.some(function (r) { return r.id === ui.roomId; })) ui.roomId = rl[0].id;
    ui.cabinetId = cab ? firstSide(p, cab.id) : null;
    var us = unitsOfRoom(p, ui.roomId); ui.unitId = us.length ? us[0].id : null; ui.carId = us.length && us[0].carcasses.length ? us[0].carcasses[0].id : null;
    ensureRoot().classList.add('open'); renderPC();
  }
  function closePC() { if (root) root.classList.remove('open'); saveNow(); lastSig = ''; setTimeout(refreshAll, 50); }

  var PAIRS = { side: 1, topbottom: 1 };
  function hpdOf(car) { var d = num(car && car.hpd, 0); if (d >= 1) return d; var h = ((SHAPES[car && car.shape] || SHAPES.tall).h || 240); return h > 200 ? 5 : (h > 140 ? 4 : 2); }
  function syncHinges(car) { if (car) car.comps.hinge = Math.max(0, Math.floor(num(car.comps.door))) * hpdOf(car); }
  // Gentle reminders: never block anything, never counted as missing.
  function remindersHtml(car, dis) {
    var c = car.comps, nd = Math.floor(num(c.drawer)), out = '';
    if (nd > 0) {
      var need = []; ['drawerfront', 'drawerbottom', 'drawerback'].forEach(function (k) { var h = Math.floor(num(c[k])); if (h < nd) need.push((nd - h) + ' ' + COMP[k].l.toLowerCase()); });
      if (Math.floor(num(c.drawertop)) < 1) need.push('a drawer top panel');
      if (need.length) out += '<div class="fiqpc-rem"><span><b>Drawers: remember the other parts.</b> ' + esc(need.join(', ')) + ', and a drawer plinth if needed.</span>' + (dis ? '' : '<button type="button" class="fiqpc-btn sm" data-a="adddrawerparts">Add them for me</button>') + '</div>';
    }
    var ns = Math.floor(num(c.slidedoor));
    if (ns > 0 && (num(c.tracktop) < 1 || num(c.trackbottom) < 1 || num(c.softclose) < 1 || num(c.topwheels) < ns || num(c.bottomwheels) < ns)) out += '<div class="fiqpc-rem"><span><b>Sliding doors: remember the top track, bottom track, top and bottom wheels and soft-close.</b> They go to the Quote Builder hardware.</span>' + (dis ? '' : '<button type="button" class="fiqpc-btn sm" data-a="addslideparts">Add them for me</button>') + '</div>';
    return out;
  }
  function tileHtml(k, n, dis, u) {
    var c = COMP[k], has = n > 0, lim = c.max || 6;
    var focus = ui.comp === k, badge = has ? '<span class="bd ok">✓ Included</span>' : (focus ? '<span class="bd warn">Not added yet</span>' : ''); return '<div class="fiqpc-tile' + (has ? ' has' : '') + (focus ? ' sel' : '') + '" data-a="pickcomp" data-k="' + k + '">' + badge + (c.kind === 'panel' ? thkHtml(u, k, dis) : '') + iconSvg(k) + '<b>' + esc(c.l) + '</b><div class="fiqpc-step"><button type="button" data-a="comp" data-k="' + k + '" data-d="-1"' + (dis || n <= 0 ? ' disabled' : '') + ' aria-label="One less ' + esc(c.l) + '">−</button><output>' + n + '</output><button type="button" class="p" data-a="comp" data-k="' + k + '" data-d="1"' + (dis || n >= lim ? ' disabled' : '') + ' aria-label="One more ' + esc(c.l) + '">+</button></div></div>';
  }
  function extraTilesHtml(p, dis) {
    var tu0 = unitsOfRoom(p, ui.roomId).find(function (x) { return x.id === ui.unitId; });
    return EXTRAS.map(function (e) {
      var x = extraOf(p, ui.roomId, e.k), cls = !x ? (e.ask ? ' open' : '') : (x.state === 'yes' ? ' yes' : ' no'), body;
      if (x && x.state === 'yes') body = '<div class="fiqpc-step"><button type="button" data-a="exq" data-k="' + e.k + '" data-d="-1"' + (dis ? ' disabled' : '') + '>−</button><output>' + Math.max(1, num(x.qty, 1)) + '</output><button type="button" class="p" data-a="exq" data-k="' + e.k + '" data-d="1"' + (dis ? ' disabled' : '') + '>+</button></div>' + (e.kind === 'note' ? '<input class="note" data-a="exnote" data-k="' + e.k + '" value="' + esc(x.note || '') + '" placeholder="Note, e.g. 12 m of 2.5 mm cable"' + (dis ? ' disabled' : '') + '>' : '') + '<div class="ans"><button type="button" class="fiqpc-btn sm" data-a="exno" data-k="' + e.k + '"' + (dis ? ' disabled' : '') + '>Not required</button><button type="button" class="fiqpc-btn sm" data-a="exclear" data-k="' + e.k + '"' + (dis ? ' disabled' : '') + '>Undo</button></div>';
      else if (x && x.state === 'no') body = '<div class="ans"><span style="font-weight:800;color:#475f86">✓ Not required</span><button type="button" class="fiqpc-btn sm" data-a="exclear" data-k="' + e.k + '"' + (dis ? ' disabled' : '') + '>Change</button></div>';
      else body = '<div class="ans"><button type="button" class="fiqpc-btn sm pri" data-a="exyes" data-k="' + e.k + '"' + (dis ? ' disabled' : '') + '>Needed</button><button type="button" class="fiqpc-btn sm" data-a="exno" data-k="' + e.k + '"' + (dis ? ' disabled' : '') + '>Not required</button></div>';
      return '<div class="fiqpc-ex' + cls + '">' + (tu0 ? thkHtml(tu0, e.k, dis) : '') + iconSvg(e.k) + '<b>' + esc(e.l) + '</b>' + body + '</div>';
    }).join('');
  }
  function shapePickerHtml(u) {
    return '<div class="fiqpc-modal" data-a="closepick"><div class="card" data-nobubble><div style="display:flex;align-items:flex-start;gap:12px"><div style="flex:1"><h3>Add a carcass</h3><div class="fiqpc-sub">Pick the starting shape. You add the parts afterwards.</div></div><button type="button" class="fiqpc-btn" data-a="closepick">Close</button></div><div class="fiqpc-shapes">' + SHAPE_KEYS.map(function (k) { var sh = SHAPES[k]; return '<button type="button" class="fiqpc-shape" data-a="shape" data-s="' + k + '" data-u="' + u.id + '">' + carcassPersp({ shape: k, comps: { side: 2, top: 1, bottom: 1, back: 1, shelf: /^tall/.test(k) ? 4 : (/^sloped/.test(k) ? 2 : 1) } }) + '<b>' + esc(sh.l) + '</b><small>' + esc(sh.sub) + '</small></button>'; }).join('') + '</div></div></div>';
  }
  function unitHtml(p, u, dis) {
    var car = u.carcasses.find(function (c) { return c.id === ui.carId; }) || u.carcasses[0], sel = u.id === ui.unitId;
    var cabOpts = '<option value="">Any drawing in this room</option>' + cabs(p).filter(function (c) { return firstSide(p, c.id) === c.id; }).map(function (c) { return '<option value="' + esc(c.id) + '"' + (firstSide(p, u.cabinetId) === c.id ? ' selected' : '') + '>' + esc((c.name || 'Drawing') + (c.roomId ? ' · ' + roomName(p, c.roomId) : '')) + '</option>'; }).join('');
    var ushape = (car && car.shape) || 'tall';
    var shapes = dis ? '' : '<div class="fiqpc-shapes"><b>What are you building?</b>' + SHAPE_KEYS.map(function (k) {
      var sh = SHAPES[k]; return '<button type="button" class="fiqpc-shp' + (k === ushape ? ' on' : '') + '" data-a="ushape" data-u="' + u.id + '" data-s="' + k + '">' + carcassSvg({ shape: k, comps: { side: 2, top: 1, bottom: 1, back: 1 }, px: .3 }) + '<span>' + esc(sh.l.replace(' carcass', '')) + '</span></button>';
    }).join('') + '</div>';
    var addBtn = dis ? '' : '<button type="button" class="fiqpc-add" data-a="addcar" data-u="' + u.id + '">+ Add carcass</button>';
    var scene = '', roomObj = null;
    if (D3.api && D3.api.room) {
      try {
        roomObj = D3.api.room({ w: 1180, h: 540, dpr: window.devicePixelRatio || 1, carcasses: u.carcasses.map(function (c) { var on = sel && car && c.id === car.id; return { id: c.id, shape: c.shape, comps: c.comps, on: !!c.on, under: !!c.under, lift: (c.on || c.under) ? 0 : num(c.lift), pos: c.pos ? { x: num(c.pos.x), y: num(c.pos.y) } : null, size: c.size ? { w: num(c.size.w), h: num(c.size.h) } : null, open: !!(ui.open && ui.open[c.id]), stat: (on && ui.comp) ? (function () { var o = {}; o[ui.comp] = 'sel'; return o; })() : null }; }) });
        ui.roomObj = ui.roomObj || {}; ui.roomObj[u.id] = roomObj;
      } catch (e) { console.error('Panel Plan room 3D', e); roomObj = null; }
    }
    if (roomObj) {
      scene = shapes + '<div class="fiqpc-room3d" data-u="' + u.id + '"><img class="fiqpc-roomimg" alt="" draggable="false" src="' + roomObj.url + '">' + roomObj.rects.map(function (r, i) {
        var c = u.carcasses[i], on = sel && car && c.id === car.id, pc = function (v) { return (v * 100).toFixed(2) + '%'; };
        return '<button type="button" class="fiqpc-hit' + (on ? ' sel' : '') + '" data-a="selcar" data-u="' + u.id + '" data-c="' + c.id + '" aria-label="Carcass ' + (i + 1) + '" style="left:' + pc(r.x) + ';top:' + pc(r.y) + ';width:' + pc(r.w) + ';height:' + pc(r.h) + '"></button>' + (on && !dis ? '<span class="fiqpc-rsz fiqpc-rsz-w" data-rsz="w" data-u="' + u.id + '" data-c="' + c.id + '" title="Drag to make it wider or narrower" style="left:' + pc(r.x + r.w) + ';top:' + pc(r.y + r.h / 2) + '"></span><span class="fiqpc-rsz fiqpc-rsz-h" data-rsz="h" data-u="' + u.id + '" data-c="' + c.id + '" title="Drag to make it taller or lower" style="left:' + pc(r.x + r.w / 2) + ';top:' + pc(r.y) + '"></span>' : '') + '<span class="lab' + (on ? ' sel' : '') + '" style="left:' + pc(r.cx) + ';top:' + pc(r.Y > 0 ? Math.max(.03, r.footY - .07) : Math.min(.96, r.footY + .045)) + '">' + (on ? '✓ ' : '') + (/(slim|mid)$/.test(c.shape) ? '' : 'Carcass ') + (i + 1) + '</span>';
      }).join('') + addBtn + '</div>' + (dis ? '' : '<div class="fiqpc-draghint">Drag a carcass to move it. Drag the round handles on the chosen carcass to make it wider or taller. Everything snaps into line.</div>');
    } else {
      var hMax = 0, nC = u.carcasses.length; u.carcasses.forEach(function (c) { var sh = SHAPES[c.shape] || SHAPES.tall; hMax = Math.max(hMax, sh.h, sh.h2 || 0); });
      var SPX = Math.max(.8, Math.min(2.4, 340 / Math.max(100, hMax), 640 / (Math.max(1, nC) * 92 + 40)));
      var cars = u.carcasses.map(function (c, i) {
        var on = sel && car && c.id === car.id;
        return '<button type="button" class="fiqpc-car' + (on ? ' sel' : '') + '" data-a="selcar" data-u="' + u.id + '" data-c="' + c.id + '" aria-label="Carcass ' + (i + 1) + '" style="margin:0 ' + Math.round(-5 * SPX) + 'px">' + carcassSvg({ shape: c.shape, comps: c.comps, px: SPX, stat: (on && ui.comp) ? (function () { var o = {}; o[ui.comp] = 'sel'; return o; })() : null }) + '<span class="no">' + (on ? '✓ ' : '') + 'Carcass ' + (i + 1) + '</span></button>';
      }).join('');
      scene = shapes + '<div class="fiqpc-rm"><div class="fiqpc-wrow">' + cars + '</div><div class="fiqpc-wfloor"></div>' + addBtn + '</div>';
    }
    var head = '<div class="fiqpc-unithead"><input class="nm" data-a="uname" data-u="' + u.id + '" value="' + esc(u.name) + '" aria-label="Name"' + (dis ? ' disabled' : '') + '><select data-a="ucab" data-u="' + u.id + '" aria-label="Checked against drawing"' + (dis ? ' disabled' : '') + '>' + cabOpts + '</select>' + (dis ? '' : '<button type="button" class="fiqpc-btn sm danger" data-a="delunit" data-u="' + u.id + '">Delete unit</button>') + '</div>';
    var picker = '', detail = '';
    if (sel && car) {
      var idx = u.carcasses.indexOf(car) + 1, cat = ui.cat || 'panels', ci = CATS.find(function (c) { return c.k === cat; }) || CATS[0];
      detail = '<div style="margin-top:26px"><div class="fiqpc-unithead"><b style="font-size:22px">Carcass ' + idx + '</b>' + (dis ? '' : '<span class="fiqpc-size">Width <input type="number" min="10" max="400" step="0.1" data-a="csw" data-u="' + u.id + '" value="' + carSize(car).w + '"> Height <input type="number" min="10" max="400" step="0.1" data-a="csh" data-u="' + u.id + '" value="' + carSize(car).h + '"> cm</span>' + '<button type="button" class="fiqpc-btn sm" data-a="copycar">Copy this carcass</button><button type="button" class="fiqpc-btn sm" data-a="applyall">Same for all carcasses in this unit</button>' + (u.carcasses.length > 1 ? '<button type="button" class="fiqpc-btn sm danger" data-a="delcar">Remove carcass</button>' : '')) + '</div>' +
        '<div class="fiqpc-cats">' + CATS.map(function (c) { return '<button type="button" class="fiqpc-cat' + (c.k === cat ? ' on' : '') + '" data-a="cat" data-c="' + c.k + '">' + catIcon(c.k) + '<b>' + c.l + '</b></button>'; }).join('') + '</div>' +
        '<div class="fiqpc-sub">' + esc(ci.t) + (cat === 'accessories' ? ' · for the whole room' : '') + '</div>' + (function () { var parts = COMPS.filter(function (c) { return Math.floor(num(car.comps[c.k])) > 0; }).map(function (c) { return Math.floor(num(car.comps[c.k])) + ' ' + c.l.toLowerCase(); }); return (parts.length ? '<div class="fiqpc-in">✓ In this carcass: ' + esc(parts.join(', ')) + '</div>' : '') + remindersHtml(car, dis) + ((num(car.comps.door) > 0 || num(car.comps.slidedoor) > 0) ? '<div class="fiqpc-tip">Tip: click the doors in the picture to open or close them' + (num(car.comps.slidedoor) > 0 ? ' (sliding doors slide)' : '') + '.</div>' : ''); })() +
        (cat === 'accessories' ? '<div class="fiqpc-ask" style="margin-top:14px">' + extraTilesHtml(p, dis) + '</div>' : '<div class="fiqpc-pick">' + COMPS.filter(function (c) { return c.cat === cat || (c.also && c.also.indexOf(cat) >= 0); }).map(function (c) { return tileHtml(c.k, Math.floor(num(car.comps[c.k])), dis, u); }).join('') + '</div>' + (cat === 'doors' && num(car.comps.door) > 0 ? '<div class="fiqpc-hpd"><b>Hinges per door</b><div class="fiqpc-step"><button type="button" data-a="hpd" data-d="-1"' + (dis ? ' disabled' : '') + '>−</button><output>' + hpdOf(car) + '</output><button type="button" class="p" data-a="hpd" data-d="1"' + (dis ? ' disabled' : '') + '>+</button></div><span>' + Math.floor(num(car.comps.door)) + ' door' + (num(car.comps.door) > 1 ? 's' : '') + ' × ' + hpdOf(car) + ' = <b>' + Math.floor(num(car.comps.hinge)) + ' hinges</b>, sent to the Quote Builder</span></div>' : '')) + '</div>';
    }
    return '<section class="fiqpc-sec">' + head + scene + picker + detail + '</section>';
  }
  function summaryHtml(p) {
    var d = peek(p), tot = {}, cars = 0, units = 0; if (d) d.units.forEach(function (u) { units++; cars += u.carcasses.length; var e = expectedOf(u); Object.keys(e).forEach(function (k) { tot[k] = (tot[k] || 0) + e[k]; }); });
    if (!units) return '';
    return '<div class="fiqpc-sum"><span class="fiqpc-pill">Whole job <i>' + units + ' unit' + (units === 1 ? '' : 's') + '</i></span><span class="fiqpc-pill">Carcasses <i>' + cars + '</i></span>' + COMPS.filter(function (c) { return tot[c.k]; }).map(function (c) { return '<span class="fiqpc-pill">' + esc(c.k === 'led' ? 'LED lights' : c.l) + ' <i>' + tot[c.k] + '</i></span>'; }).join('') + '</div>';
  }
  var anchor = null, anchorTimers = [];
  function anchorCancel() { anchor = null; anchorTimers.forEach(clearTimeout); anchorTimers = []; }
  function anchorSel(el) { var s = '', at = ['data-a', 'data-k', 'data-d', 'data-c', 'data-u', 'data-s', 'data-r', 'data-i', 'data-id']; at.forEach(function (n) { var v = el.getAttribute(n); if (v !== null) s += '[' + n + '="' + String(v).replace(/"/g, '\\"') + '"]'; }); return s; }
  function anchorClick(e) {
    var t = e.target.closest && e.target.closest('[data-a]'); if (!t) return;
    var w = root.querySelector('.win'); if (!w) return;
    if (/^(close|room|roomadd|roomsave|help|closepick|addunit|shape)$/.test(t.getAttribute('data-a'))) { anchor = null; return; }
    anchor = { sel: anchorSel(t), top: t.getBoundingClientRect().top };
  }
  function anchorApply() {
    if (!anchor || !root) return; var w = root.querySelector('.win'); if (!w) return;
    var el = null; try { el = root.querySelector(anchor.sel); } catch (e) { }
    if (!el) return; var d = el.getBoundingClientRect().top - anchor.top; if (Math.abs(d) > 1) w.scrollTop += d;
  }
  function anchorSettle() {
    if (!anchor) return; anchorApply(); anchorTimers.forEach(clearTimeout);
    anchorTimers = [60, 250, 600, 1200, 2200].map(function (ms) { return setTimeout(anchorApply, ms); });
  }
  function renderPC() {
    var p = curJob(); if (!root || !p) return;
    var dis = ro(), scroll = root.querySelector('.win'), top = scroll ? scroll.scrollTop : 0;
    var rl = roomList(p), us = unitsOfRoom(p, ui.roomId), q = openQuestions(p);
    var tabs = rl.map(function (r) { return '<button type="button" class="tab' + (r.id === ui.roomId ? ' on' : '') + '" data-a="room" data-r="' + (r.id === null ? '' : esc(r.id)) + '">' + esc(r.name) + '</button>'; }).join('') +
      (dis ? '' : (ui.addingRoom ? '<span style="display:inline-flex;gap:6px"><input id="fiqpcNewRoom" placeholder="Room name" style="font:inherit;border:2px solid #b9c9e8;border-radius:999px;padding:6px 12px"><button type="button" class="fiqpc-btn sm pri" data-a="roomsave">Add</button></span>' : '<button type="button" class="tab" data-a="roomadd">+ Room</button>'));
    var pu = !dis && ui.pickShape ? us.find(function (x) { return x.id === ui.pickShape; }) : null, modal = pu ? shapePickerHtml(pu) : '';
    var addUnit = dis ? '' : '<section class="fiqpc-sec" style="text-align:center"><button type="button" class="fiqpc-btn pri" data-a="addunit" style="font-size:17px;padding:12px 22px">+ Add ' + (us.length ? 'more furniture' : 'furniture') + ' to ' + esc(roomName(p, ui.roomId)) + '</button></section>';
    root.innerHTML = '<div class="win"><div class="bar"><span class="brand">Fitters<em>IQ</em></span><h2>Panel Plan – Wardrobe<small>' + esc(jobTitle(p)) + '</small></h2>' + (q ? '<span class="fiqpc-pill" style="border-color:#f59e0b;background:#fffbeb;color:#061a33">' + q + ' question' + (q === 1 ? '' : 's') + ' open</span>' : '') + '<button type="button" class="hb x" data-a="close">✓ Job Complete</button></div>' +
      (ui.help ? '<div class="fiqpc-helpbox"><b>How it works.</b> Pick a carcass on the left, then pick a category and a component below the wardrobe. The part lights up blue in the wardrobe, and the + and − buttons change how many there are. You can also click a part in the wardrobe to jump to it. Copy this carcass and Same-for-all save time with repeated carcasses.</div>' : '') +
      '<div class="tabs">' + tabs + '</div><div class="body">' + (dis ? '<div class="fiqpc-sec">View only. You do not have permission to change this job.</div>' : '') +
      (us.length ? us.map(function (u) { return unitHtml(p, u, dis); }).join('') : '<div class="fiqpc-sec fiqpc-empty">Nothing added to this room yet.</div>') +
      addUnit + '</div>' + modal + '</div>';
    var w = root.querySelector('.win'); if (w) w.scrollTop = top;
    anchorSettle();
  }

  function onClick(e) {
    var t = e.target.closest && e.target.closest('[data-a]'); if (!t || !root.contains(t)) return;
    var a = t.getAttribute('data-a'), p = curJob(); if (!p) return;
    if (a === 'close') { e.preventDefault(); closePC(); return; }
    if (a === 'room') { ui.roomId = t.getAttribute('data-r') || null; var us = unitsOfRoom(p, ui.roomId); ui.unitId = us.length ? us[0].id : null; ui.carId = us.length && us[0].carcasses.length ? us[0].carcasses[0].id : null; ui.addingRoom = false; ui.pickShape = null; renderPC(); return; }
    if (a === 'roomadd') { ui.addingRoom = true; renderPC(); var inp = root.querySelector('#fiqpcNewRoom'); if (inp) inp.focus(); return; }
    if (a === 'selcar') {
      var uu = t.getAttribute('data-u'), cc = t.getAttribute('data-c'), img = e.target.closest && e.target.closest('img.fiqpc-pic');
      var rbox = t.closest && t.closest('.fiqpc-room3d'), ro3 = ui.roomObj && ui.roomObj[uu];
      if (rbox && ro3 && ui.unitId === uu && ui.carId === cc) { var rr = rbox.getBoundingClientRect(), pk = ro3.pick((e.clientX - rr.left) / rr.width, (e.clientY - rr.top) / rr.height); if (pk && pk.id === cc && pk.comp && COMP[pk.comp]) { ui.comp = pk.comp; ui.cat = COMP[pk.comp].cat; if (pk.comp === 'door' || pk.comp === 'slidedoor') { ui.open = ui.open || {}; ui.open[cc] = !ui.open[cc]; } } }
      if (img && ui.unitId === uu && ui.carId === cc && window.FiqPC3D && window.FiqPC3D.pick) {
        var pu0 = data(p).units.find(function (x) { return x.id === uu; }), pc0 = pu0 && pu0.carcasses.find(function (x) { return x.id === cc; });
        if (pc0) { var r0 = img.getBoundingClientRect(), k0 = window.FiqPC3D.pick({ shape: pc0.shape, comps: pc0.comps }, (e.clientX - r0.left) / r0.width, (e.clientY - r0.top) / r0.height); if (k0 && COMP[k0]) { ui.comp = k0; ui.cat = COMP[k0].cat; } }
      }
      ui.unitId = uu; ui.carId = cc; ui.pickShape = null; renderPC(); return;
    }
    if (a === 'pickcomp') {
      ui.thk = null;
      ui.comp = t.getAttribute('data-k'); if (COMP[ui.comp]) ui.cat = COMP[ui.comp].cat;
      if (t.classList.contains('fiqpc-tile') && !ro()) { var cu = data(p).units.find(function (x) { return x.id === ui.unitId; }), cc3 = cu && cu.carcasses.find(function (x) { return x.id === ui.carId; }); if (cc3 && num(cc3.comps[ui.comp]) <= 0 && COMP[ui.comp]) { cc3.comps[ui.comp] = (ui.comp === 'side' || ui.comp === 'topbottom') ? 2 : (ui.comp === 'endpanel' ? 2 : 1); if (ui.comp === 'door') syncHinges(cc3); p.updatedAt = Date.now(); queueSave(); } }
      renderPC(); return;
    }
    if (a === 'thkstay' || a === 'thkin') return;
    if (a === 'thk') { var tk = t.getAttribute('data-k'); ui.thk = ui.thk === tk ? null : tk; renderPC(); return; }
    if (a !== 'thkset') ui.thk = null;
    if (a === 'help') { ui.help = !ui.help; renderPC(); return; }
    if (a === 'closepick') { if (e.target.closest('[data-nobubble]') && !t.matches('button')) return; ui.pickShape = null; renderPC(); return; }
    if (a === 'cat') { ui.cat = t.getAttribute('data-c'); var f0 = COMPS.find(function (c) { return c.cat === ui.cat; }); if (f0) ui.comp = f0.k; renderPC(); return; }
    if (ro()) return;
    var d = data(p), u = d.units.find(function (x) { return x.id === (t.getAttribute('data-u') || ui.unitId); }) || null;
    var car = u && (u.carcasses.find(function (c) { return c.id === ui.carId; }) || u.carcasses[0]);
    var k = t.getAttribute('data-k');
    if (a === 'roomsave') {
      var inp2 = root.querySelector('#fiqpcNewRoom'), nm = inp2 ? inp2.value.trim() : ''; if (!nm) return;
      if (!Array.isArray(p.rooms)) p.rooms = []; var r = { id: nid('room'), name: nm }; p.rooms.push(r); ui.roomId = r.id; ui.unitId = null; ui.carId = null; ui.addingRoom = false;
    } else if (a === 'addunit') { var nu = newUnit(p, ui.roomId, ui.cabinetId && cabs(p).some(function (c) { return c.id === ui.cabinetId; }) ? ui.cabinetId : null); ui.unitId = nu.id; ui.carId = null; ui.pickShape = nu.id; }
    else if (a === 'shape' && u) { var nc = newCarcass(u, null, t.getAttribute('data-s')); u.carcasses.push(nc); ui.unitId = u.id; ui.carId = nc.id; ui.pickShape = null; }
    else if (a === 'adddrawerparts' && car) { var ndr = Math.floor(num(car.comps.drawer)); ['drawerfront', 'drawerbottom', 'drawerback'].forEach(function (k) { car.comps[k] = Math.max(num(car.comps[k]), ndr); }); car.comps.drawertop = Math.max(1, num(car.comps.drawertop)); }
    else if (a === 'addslideparts' && car) { car.comps.tracktop = Math.max(1, num(car.comps.tracktop)); car.comps.trackbottom = Math.max(1, num(car.comps.trackbottom)); car.comps.softclose = Math.max(Math.floor(num(car.comps.slidedoor)), num(car.comps.softclose)); car.comps.topwheels = Math.max(Math.floor(num(car.comps.slidedoor)), num(car.comps.topwheels)); car.comps.bottomwheels = Math.max(Math.floor(num(car.comps.slidedoor)), num(car.comps.bottomwheels)); }
    else if (a === 'hpd' && car) { car.hpd = Math.max(1, Math.min(8, hpdOf(car) + num(t.getAttribute('data-d')))); syncHinges(car); }
    else if (a === 'addcar' && u) { var sh0 = (u.carcasses[0] && u.carcasses[0].shape) || 'tall'; var nc0 = newCarcass(u, null, sh0); u.carcasses.push(nc0); ui.unitId = u.id; ui.carId = nc0.id; }
    else if (a === 'ushape' && u) { /* change only the selected carcass, so a big and a small carcass can sit in the same row */ var tc = u.carcasses.find(function (c) { return c.id === ui.carId; }) || u.carcasses[0]; if (tc) { tc.shape = t.getAttribute('data-s'); ui.carId = tc.id; } ui.unitId = u.id; }
    else if (a === 'delunit' && u) { d.units = d.units.filter(function (x) { return x !== u; }); var rest = unitsOfRoom(p, ui.roomId); ui.unitId = rest.length ? rest[0].id : null; ui.carId = rest.length && rest[0].carcasses.length ? rest[0].carcasses[0].id : null; ui.pickShape = null; }
    else if ((a === 'mvl' || a === 'mvr') && u && car) { var mi = u.carcasses.indexOf(car), mj = mi + (a === 'mvl' ? -1 : 1); if (mi >= 0 && mj >= 0 && mj < u.carcasses.length) { u.carcasses.splice(mi, 1); u.carcasses.splice(mj, 0, car); } }
    // Lift off the floor (15 Dec 2026, Jo): e.g. a box over a door with the walkway open underneath. Picture only, parts are unchanged.
    else if (a === 'lift' && u && car) { car.lift = Math.max(0, Math.min(300, Math.round(num(car.lift) + num(t.getAttribute('data-d'))))); if (!car.lift) delete car.lift; }
    else if (a === 'liftalign' && u && car) { var shh = function (c) { var x = SHAPES[c.shape] || SHAPES.tall; return Math.max(x.h, x.h2 || 0); }, topMax = 0; u.carcasses.forEach(function (c) { if (c !== car && !c.on) topMax = Math.max(topMax, num(c.lift) + shh(c)); }); var lf = Math.max(0, Math.round(topMax - shh(car))); if (lf) car.lift = lf; else delete car.lift; }
    else if (a === 'liftfloor' && u && car) { delete car.lift; }
    else if (a === 'stack' && u && car) { if (u.carcasses.indexOf(car) > 0) car.on = !car.on; if (car.on) delete car.under; }
    else if (a === 'under' && u && car) { if (u.carcasses.indexOf(car) > 0) { if (car.under) delete car.under; else { car.under = true; delete car.on; delete car.lift; } } }  // under the lifted box(es) to its left (15 Dec 2026, Jo)  // stacked: sits on top of the carcass to its left in the room picture (15 Dec 2026, Jo)
    else if (a === 'thkset' && u && (COMP[k] || EXTRA[k])) { setThk(p, u, k, t.getAttribute('data-d')); ui.thk = null; }
    else if (a === 'copycar' && u && car) { var cp = newCarcass(u, car); u.carcasses.splice(u.carcasses.indexOf(car) + 1, 0, cp); ui.carId = cp.id; }
    else if (a === 'delcar' && u && car && u.carcasses.length > 1) { var ix = u.carcasses.indexOf(car); u.carcasses.splice(ix, 1); ui.carId = u.carcasses[Math.max(0, ix - 1)].id; }
    else if (a === 'applyall' && u && car) { u.carcasses.forEach(function (c) { if (c !== car) { c.comps = JSON.parse(JSON.stringify(car.comps)); } }); }
    else if (a === 'comp' && car && COMP[k]) { var c0 = COMP[k], cur0 = Math.floor(num(car.comps[k])), dd = num(t.getAttribute('data-d')), nv = (PAIRS[k] && cur0 === 0 && dd > 0) ? 2 : (PAIRS[k] && cur0 <= 2 && dd < 0) ? 0 : PAIRS[k] ? Math.max(0, Math.min(c0.max || 6, cur0 + 2 * dd)) : Math.max(0, Math.min(c0.max || 6, cur0 + dd)); car.comps[k] = nv; if (k === 'door') syncHinges(car); ui.comp = k; }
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
    else if (a === 'ucab' && u) u.cabinetId = t.value || null;
    else if (a === 'thkin' && (COMP[k] || EXTRA[k])) { var tu = d.units.find(function (x) { return x.id === ui.unitId; }), tv = Math.round(num(String(t.value).replace(',', '.')) * 10) / 10; if (!tu || !(tv > 0) || tv > 200) return; setThk(p, tu, k, tv); ui.thk = null; }
    else if ((a === 'csw' || a === 'csh') && u) { var sc = u.carcasses.find(function (x) { return x.id === ui.carId; }) || u.carcasses[0], cs0 = carSize(sc), v0 = Math.max(10, Math.min(400, Math.round(num(t.value) * 10) / 10)); if (!sc || !v0) return; setCarSize(u, sc, a === 'csw' ? v0 : cs0.w, a === 'csh' ? v0 : cs0.h); }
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
  function worst(o) { var r = 'ok', has = false; Object.keys(o || {}).forEach(function (k) { has = true; if (o[k] === 'missing') r = 'missing'; else if (o[k] === 'check' && r !== 'missing') r = 'check'; }); return r; }
  var selCar = {}; // roomKey -> {u: unitId, c: carcassId}  (which carcass is picked in the Panel Check card)
  function carRows(unit, car, cs) {
    var out = []; COMPS.forEach(function (k) { var n = Math.max(0, Math.floor(num(car.comps && car.comps[k.k]))); if (!n) return; var s = cs[k.k] || 'ok'; out.push({ k: k.k, label: k.l, exp: n, found: s === 'ok' ? n : null, status: s, note: s === 'ok' ? '' : (s === 'missing' ? 'Not in the cutting list' : 'Needs checking'), one: true }); }); return out;
  }
  function sideRow(r) {
    var ico = COMP[r.k] || EXTRA[r.k] ? iconSvg(r.k) : '', num_ = r.status === 'none' ? 'Not needed' : (r.one ? (r.status === 'ok' ? 'x' + r.exp : 'x' + r.exp) : (r.found === null ? (r.exp ? '\u00d7 ' + r.exp : 'Noted') : r.found + ' / ' + r.exp));
    if (!r.one && r.exp === 0 && r.status === 'check') num_ = r.found + ' / 0';
    var go = (COMP[r.k] && COMP[r.k].kind === 'panel') || (EXTRA[r.k] && EXTRA[r.k].kind === 'panel');
    return '<div class="sr' + (go ? ' fiqpc-go' : '') + '"' + (go ? ' data-pc-go="' + esc(r.k) + '" title="Show these panels in the drawing"' : '') + '>' + ico + '<b>' + esc(r.label) + '</b><span class="n ' + r.status + '">' + num_ + '</span><span class="ic ' + r.status + '">' + statIcon(r.status) + '</span>' + (r.note && r.status !== 'ok' ? '<span class="nt">' + esc(r.note) + '</span>' : '') + '</div>';
  }
  function cardHtml(p) {
    var d = peek(p), units = d ? d.units : [];
    if (!units.length) return '<div class="fiqpc-card dark" data-fiqpc-card><h3>' + projectCheckIcon() + 'PANEL PLAN</h3><div class="sub">Tell Panel Plan what is going in, and Panel Check will check the cutting list for it.</div><button type="button" class="fiqpc-btn pri" data-pc-open>Start Panel Plan</button></div>';
    var counts = { ok: 0, check: 0, missing: 0 }, body = '';
    roomList(p).forEach(function (r) {
      var us = unitsOfRoom(p, r.id); if (!us.length) return;
      var cmp = compare(p, us), ex = compareExtras(p, r.id), rk = r.id || '_', sel = selCar[rk];
      // one section per furniture and its drawing (15 Dec 2026, Jo): the room total mixed wardrobes up
      var secs = [], seenRows = [];
      us.forEach(function (u) { var gr = cmp.unitRows[u.id] || []; var i0 = seenRows.indexOf(gr); if (i0 < 0) { seenRows.push(gr); secs.push({ units: [u], rows: gr }); } else secs[i0].units.push(u); });
      secs.forEach(function (sc) { sc.rows.forEach(function (x) { if (counts[x.status] !== undefined) counts[x.status]++; }); });
      ex.forEach(function (x) { if (counts[x.status] !== undefined) counts[x.status]++; });
      var groupedHtml = secs.length < 2 ? (cmp.rows.map(sideRow).join('') + ex.map(sideRow).join('')) : secs.map(function (sc) {
        var dn = scopeCabs(p, sc.units[0]).map(function (c) { return c.name || 'Drawing'; }).join(', ') || 'no drawing yet';
        return '<div class="fiqpc-sec" data-pc-unit="' + esc(sc.units[0].id) + '"><div class="fiqpc-sech">' + esc(sc.units.map(function (u) { return u.name; }).join(' + ')) + ' <span>· ' + esc(dn) + '</span></div>' + (sc.rows.length ? sc.rows.map(sideRow).join('') : '<div class="nt" style="padding:6px 8px">Nothing added yet.</div>') + '</div>';
      }).join('') + (ex.length ? '<div class="fiqpc-sec"><div class="fiqpc-sech">Room extras</div>' + ex.map(sideRow).join('') + '</div>' : '');
      var scenes = '', thumbs = '', side = null, selTitle = '', num = 0;
      us.forEach(function (u) {
        var cs = carcassStatus(u, cmp.unitRows[u.id] || cmp.rows, cmp.pool(u.id));
        scenes += '<div style="margin:2px 0 8px"><div style="font-weight:800;color:#9db4d8;font-size:13px;margin:4px 0">' + esc(u.name) + ' · ' + (function () { var cl = scopeCabs(p, u); return cl.length ? 'drawing: ' + esc(cl.map(function (c) { return c.name || 'Drawing'; }).join(' + ')) : 'no drawing yet'; })() + '</div><div class="fiqpc-scene">' + u.carcasses.map(function (c, i) {
          num++; var w = worst(cs[i]), on = sel && sel.c === c.id;
          if (on) { side = carRows(u, c, cs[i]); selTitle = u.name + ' · Carcass ' + (i + 1); }
          thumbs += '<button type="button" class="fiqpc-th' + (on ? ' on' : '') + ' ' + w + '" data-pc-sel="' + c.id + '" data-pc-u="' + u.id + '" data-pc-r="' + esc(rk) + '"><span class="fiqpc-bdg ' + w + '">' + statIcon(w) + ' ' + (i + 1) + '</span>' + carcassSvg({ shape: c.shape, comps: c.comps, stat: cs[i], px: 0.3 }) + '</button>';
          return '<div class="fiqpc-car' + (on ? ' sel' : '') + '" data-pc-sel="' + c.id + '" data-pc-u="' + u.id + '" data-pc-r="' + esc(rk) + '"><span class="fiqpc-bdg ' + w + '">' + statIcon(w) + ' ' + (i + 1) + '</span>' + carcassSvg({ shape: c.shape, comps: c.comps, stat: cs[i], px: 0.72 }) + '</div>';
        }).join('') + '</div></div>';
      });
      var oth = Object.keys(cmp.other), rowsHtml = side ? '<div style="display:flex;gap:8px;align-items:center;padding:4px 6px"><b style="color:#fff;flex:1">' + esc(selTitle) + '</b><button type="button" class="fiqpc-btn sm" data-pc-sel="" data-pc-r="' + esc(rk) + '">Show all</button></div>' + (side.length ? '<div data-pc-unit="' + esc(sel.u) + '">' + side.map(sideRow).join('') + '</div>' : '<div class="nt" style="padding:8px">Nothing added to this carcass yet.</div>') : groupedHtml;
      body += '<div style="margin-top:12px" data-pc-room="' + esc(rk) + '"><b style="font-size:16px;color:#fff">' + esc(r.name) + '</b><div class="fiqpc-layout"><div class="fiqpc-stage">' + scenes + '</div><div class="fiqpc-side">' + rowsHtml + '</div></div><div class="fiqpc-strip"><button type="button" class="fiqpc-edit" data-pc-edit="' + esc(rk) + '" data-pc-u="' + esc(sel ? sel.u : '') + '" data-pc-c="' + esc(sel ? sel.c : '') + '">Edit</button><div class="fiqpc-thumbs">' + thumbs + '</div></div>' + (oth.length ? '<div class="sub" style="margin-top:6px">Other parts in the cutting list (not matched): ' + esc(oth.slice(0, 8).join(', ')) + (oth.length > 8 ? '…' : '') + '</div>' : '') + '</div>';
    });
    return '<div class="fiqpc-card dark" data-fiqpc-card><h3>' + projectCheckIcon() + 'PANEL PLAN <span class="fiqpc-tot"><span class="g">' + counts.ok + ' found</span><span class="a">' + counts.check + ' to check</span><span class="r">' + counts.missing + ' missing</span></span><button type="button" class="fiqpc-btn sm" data-pc-open style="margin-left:auto">Open Panel Plan</button></h3><div class="sub">What you said the job needs, checked against the cutting list. Tap a carcass to see just its parts.</div>' + body + '</div>';
  }
  function sigOf(p, host) {
    var parts = [];
    cabs(p).forEach(function (c) { parts.push(c.id + ':' + (c.parts || []).map(function (x) { return (x.name || '') + '/' + (x.qty || '') + '/' + (x.length || '') + '/' + (x.width || ''); }).join(',') + ':' + (c.hardwareChecklist || []).map(function (h) { return h.name + (h.done ? 1 : 0) + (h.qty || ''); }).join(',')); });
    return p.id + '|' + JSON.stringify(selCar) + '|' + JSON.stringify(peek(p) || 0) + '|' + parts.join(';') + '|' + (host ? 1 : 0);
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
    ensureStyle(); var b = document.createElement('button'); b.type = 'button'; b.id = 'projectCheckBtn'; b.className = del.className.replace(/\b(danger|delete|red)\b/g, '').trim(); b.title = 'Panel Plan: remember everything the job needs';
    b.innerHTML = projectCheckIcon() + 'PANEL PLAN'; del.after(b);
  }



  // ---------- Carcass size (15 Dec 2026, Jo): picture only, so the room picture can match the drawing ----------
  function carSize(c) { var sh = SHAPES[c && c.shape] || SHAPES.tall, w0 = sh.w || 90, h0 = Math.max(sh.h, sh.h2 || 0); return { w: c && c.size && num(c.size.w) > 0 ? num(c.size.w) : w0, h: c && c.size && num(c.size.h) > 0 ? num(c.size.h) : h0 }; }
  function setCarSize(u, car, w, h) {
    var old = carSize(car), dh = h - old.h;
    // carcasses standing on this one move up / down with its top
    if (car.pos && dh) u.carcasses.forEach(function (o) { if (o === car || !o.pos) return; var os = carSize(o), ov = Math.min(o.pos.x + os.w, car.pos.x + old.w) - Math.max(o.pos.x, car.pos.x); if (ov > 5 && Math.abs(o.pos.y - (car.pos.y + old.h)) < 1.5) o.pos.y = Math.round((o.pos.y + dh) * 10) / 10; });
    car.size = { w: Math.round(w * 10) / 10, h: Math.round(h * 10) / 10 };
  }
  // ---------- Drag carcasses in the room picture (15 Dec 2026, Jo) ----------
  // Replaces the Move / Put on top / Lift / Put under buttons. Press a carcass in the 3D room picture and drag it; on
  // release it snaps: onto the floor or the top of a carcass under it, tight against a neighbour, or (left in the air,
  // e.g. over a door) with its top lined up with the carcasses beside it. Positions are saved in cm as carcass.pos.
  // Picture only: parts, counts and Panel Check are unchanged. A tap without moving still selects, as before.
  var SNAP = 20, GAP = 0.4, drag = null, justDragged = 0;
  function overlapX(a, b) { return Math.min(a.x + a.W, b.x + b.W) - Math.max(a.x, b.x); }
  function overlapY(a, b) { return Math.min(a.y + a.H, b.y + b.H) - Math.max(a.y, b.y); }
  function snapBox(m, others) {
    var x = m.x, y = Math.max(0, m.y), best = null;
    others.forEach(function (o) { [o.x + o.W + GAP, o.x - m.W - GAP, o.x, o.x + o.W - m.W].forEach(function (cx) { var dd = Math.abs(cx - x); if (dd < SNAP && (!best || dd < best.d)) best = { d: dd, x: cx }; }); });
    if (best) x = best.x;
    var b = { x: x, y: y, W: m.W, H: m.H };
    if (y < SNAP) y = 0;
    else {
      var sup = null, top = null;
      others.forEach(function (o) { if (overlapX(b, o) > 5) { var t = o.y + o.H, dd = Math.abs(t - y); if (dd < SNAP && (!sup || dd < sup.d)) sup = { d: dd, y: t }; } });
      if (sup) y = sup.y;
      else { others.forEach(function (o) { var t = o.y + o.H - m.H, dd = Math.abs(t - y); if (dd < SNAP && (!top || dd < top.d)) top = { d: dd, y: t }; }); if (top) y = Math.max(0, top.y); }
    }
    b.y = y;
    // dropped onto another carcass: move to the nearest free spot (beside it, or on top if that is the shorter move)
    var clash = function (q) { return others.find(function (o) { return overlapX(q, o) > 2 && overlapY(q, o) > 2; }); };
    for (var k = 0; k < 12; k++) {
      var hit = clash(b); if (!hit) break;
      var cands = [{ x: hit.x + hit.W + GAP, y: b.y }, { x: hit.x - b.W - GAP, y: b.y }, { x: b.x, y: hit.y + hit.H }].map(function (c) { return { x: c.x, y: c.y, W: b.W, H: b.H }; });
      var free = cands.filter(function (c) { return !clash(c); }), pool = free.length ? free : [cands[2]];
      pool.sort(function (p1, p2) { return (Math.abs(p1.x - b.x) + Math.abs(p1.y - b.y)) - (Math.abs(p2.x - b.x) + Math.abs(p2.y - b.y)); });
      b.x = pool[0].x; b.y = pool[0].y;
    }
    return { x: b.x, y: b.y };
  }
  function dropCarcass(uid, cid, dxCm, dyCm, ro3) {
    var p = curJob(); if (!p || !canWrite()) return;
    var u = data(p).units.find(function (x) { return x.id === uid; }); if (!u) return;
    var boxes = {}; (ro3.rects || []).forEach(function (r) { if (r && r.id && isFinite(r.X)) boxes[r.id] = { x: r.X, y: r.Y, W: r.W, H: r.H }; });
    if (!boxes[cid]) return;
    // first drag in this unit: every carcass keeps the place it is drawn at now, then only the dragged one moves
    u.carcasses.forEach(function (c) { var bx = boxes[c.id]; if (bx) c.pos = { x: Math.round(bx.x * 10) / 10, y: Math.round(bx.y * 10) / 10 }; delete c.on; delete c.lift; delete c.under; });
    var m = boxes[cid], others = Object.keys(boxes).filter(function (k) { return k !== cid; }).map(function (k) { return boxes[k]; });
    var sp = snapBox({ x: m.x + dxCm, y: m.y + dyCm, W: m.W, H: m.H }, others), car = u.carcasses.find(function (c) { return c.id === cid; });
    car.pos = { x: Math.round(sp.x * 10) / 10, y: Math.round(sp.y * 10) / 10 };
    var minX = Math.min.apply(null, u.carcasses.map(function (c) { return c.pos ? c.pos.x : 0; }));
    if (minX) u.carcasses.forEach(function (c) { if (c.pos) c.pos.x = Math.round((c.pos.x - minX) * 10) / 10; });
    ui.unitId = uid; ui.carId = cid; p.updatedAt = Date.now(); queueSave(); renderPC();
  }


  // Live preview (15 Dec 2026): while dragging, a blue outline shows exactly where the carcass will snap / what size it
  // will be, so nothing jumps on release. cm -> screen uses the dragged carcass's own drawn size (the wall plane faces the camera).
  function prepPreview(dg) {
    try {
      var boxes = {}; (dg.ro3.rects || []).forEach(function (r) { if (r && r.id && isFinite(r.X)) boxes[r.id] = { x: r.X, y: r.Y, W: r.W, H: r.H, r: r }; });
      var m = boxes[dg.cid]; if (!m) return;
      var bb = dg.box.getBoundingClientRect(); if (!bb.width) return;
      dg.boxes = boxes; dg.m = m; dg.bb = bb;
      dg.pxW = (m.r.w * bb.width) / m.W; dg.pxH = (m.r.h * bb.height) / m.H;   // pixels per cm across / up
      dg.others = Object.keys(boxes).filter(function (k) { return k !== dg.cid; }).map(function (k) { return boxes[k]; });
      if (dg.rsz) dg.others = dg.others.filter(function (o) { return !(dg.rsz === 'h' && overlapX(m, o) > 5 && Math.abs(o.y - (m.y + m.H)) < 1.5); });
    } catch (x) { dg.m = null; }
  }
  function showPreview(dg, e) {
    if (!dg.m || !dg.pxW || !dg.pxH) return false;
    var a0 = dg.ro3.toCm((dg.sx - dg.bb.left) / dg.bb.width, (dg.sy - dg.bb.top) / dg.bb.height), a1 = dg.ro3.toCm((e.clientX - dg.bb.left) / dg.bb.width, (e.clientY - dg.bb.top) / dg.bb.height);
    if (!a0 || !a1) return false;
    var m = dg.m, nx = m.x, ny = m.y, nw = m.W, nh = m.H, best = null;
    if (dg.rsz === 'w') { var right = m.x + m.W + (a1.x - a0.x); dg.others.forEach(function (o) { [o.x - GAP, o.x + o.W].forEach(function (v) { var dd = Math.abs(v - right); if (dd < SNAP && (!best || dd < best.d)) best = { d: dd, v: v }; }); }); if (best) right = best.v; nw = Math.max(10, Math.min(400, right - m.x)); }
    else if (dg.rsz === 'h') { var top = m.y + m.H + (a1.y - a0.y); dg.others.forEach(function (o) { [o.y + o.H, o.y].forEach(function (v) { var dd = Math.abs(v - top); if (dd < SNAP && (!best || dd < best.d)) best = { d: dd, v: v }; }); }); if (best) top = best.v; nh = Math.max(10, Math.min(400, top - m.y)); }
    else { var sp = snapBox({ x: m.x + (a1.x - a0.x), y: m.y + (a1.y - a0.y), W: m.W, H: m.H }, dg.others); nx = sp.x; ny = sp.y; }
    if (!dg.ghost) { dg.ghost = document.createElement('div'); dg.ghost.className = 'fiqpc-ghost'; dg.box.appendChild(dg.ghost); if (dg.rsz) dg.hb.style.visibility = 'hidden'; else dg.hb.style.opacity = '0'; }
    var left = m.r.x * dg.bb.width + (nx - m.x) * dg.pxW, bottom = (m.r.y + m.r.h) * dg.bb.height - (ny - m.y) * dg.pxH;
    dg.ghost.style.left = left + 'px'; dg.ghost.style.top = (bottom - nh * dg.pxH) + 'px'; dg.ghost.style.width = (nw * dg.pxW) + 'px'; dg.ghost.style.height = (nh * dg.pxH) + 'px';
    dg.ghost.setAttribute('data-size', Math.round(nw) + ' × ' + Math.round(nh) + ' cm');
    return true;
  }
  function resizeCarcass(uid, cid, which, dxCm, dyCm, ro3) {
    var p = curJob(); if (!p || !canWrite()) return;
    var u = data(p).units.find(function (x) { return x.id === uid; }); if (!u) return;
    var boxes = {}; (ro3.rects || []).forEach(function (r) { if (r && r.id && isFinite(r.X)) boxes[r.id] = { x: r.X, y: r.Y, W: r.W, H: r.H }; });
    var m = boxes[cid], car = u.carcasses.find(function (c) { return c.id === cid; }); if (!m || !car) return;
    u.carcasses.forEach(function (c) { var bx = boxes[c.id]; if (bx) c.pos = { x: Math.round(bx.x * 10) / 10, y: Math.round(bx.y * 10) / 10 }; delete c.on; delete c.lift; delete c.under; });
    var others = Object.keys(boxes).filter(function (k) { return k !== cid; }).map(function (k) { return boxes[k]; }), cs = carSize(car), w = cs.w, h = cs.h, best = null;
    if (which === 'w') {
      var right = m.x + m.W + dxCm;
      others.forEach(function (o) { [o.x - GAP, o.x + o.W].forEach(function (e) { var dd = Math.abs(e - right); if (dd < SNAP && (!best || dd < best.d)) best = { d: dd, v: e }; }); });
      if (best) right = best.v; w = Math.max(10, Math.min(400, right - m.x));
    } else {
      var top = m.y + m.H + dyCm;
      others.filter(function (o) { return !(overlapX(m, o) > 5 && Math.abs(o.y - (m.y + m.H)) < 1.5); }).forEach(function (o) { [o.y + o.H, o.y].forEach(function (e) { var dd = Math.abs(e - top); if (dd < SNAP && (!best || dd < best.d)) best = { d: dd, v: e }; }); });
      if (best) top = best.v; h = Math.max(10, Math.min(400, top - m.y));
    }
    setCarSize(u, car, w, h);
    ui.unitId = uid; ui.carId = cid; p.updatedAt = Date.now(); queueSave(); renderPC();
  }
  document.addEventListener('pointerdown', function (e) {
    var rz = e.target.closest && e.target.closest('.fiqpc-room3d .fiqpc-rsz');
    if (rz && e.button <= 0 && canWrite()) { var rb = rz.closest('.fiqpc-room3d'), ru = rb.getAttribute('data-u'), rro = ui.roomObj && ui.roomObj[ru]; if (rro && rro.toCm) { drag = { hb: rz, box: rb, uid: ru, cid: rz.getAttribute('data-c'), ro3: rro, sx: e.clientX, sy: e.clientY, moved: false, pid: e.pointerId, rsz: rz.getAttribute('data-rsz') }; prepPreview(drag); e.preventDefault(); e.stopPropagation(); } return; }
    var hb = e.target.closest && e.target.closest('.fiqpc-room3d .fiqpc-hit'); if (!hb || e.button > 0 || !canWrite()) return;
    var box = hb.closest('.fiqpc-room3d'), uid = box.getAttribute('data-u'), ro3 = ui.roomObj && ui.roomObj[uid];
    if (!ro3 || !ro3.toCm) return;
    drag = { hb: hb, box: box, uid: uid, cid: hb.getAttribute('data-c'), ro3: ro3, sx: e.clientX, sy: e.clientY, moved: false, pid: e.pointerId };
    prepPreview(drag);
  }, true);
  document.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.pid) return;
    var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 7) return;
    if (!drag.moved) { drag.moved = true; drag.hb.classList.add('fiqpc-dragging'); try { drag.hb.setPointerCapture(drag.pid); } catch (x) { } }
    if (!showPreview(drag, e)) drag.hb.style.transform = drag.rsz === 'w' ? 'translate(' + dx + 'px,0)' : drag.rsz === 'h' ? 'translate(0,' + dy + 'px)' : 'translate(' + dx + 'px,' + dy + 'px)';
    e.preventDefault();
  }, true);
  function endDrag(e, cancel) {
    if (!drag || (e && e.pointerId !== drag.pid)) return;
    var d0 = drag; drag = null; if (!d0.moved) return;
    justDragged = Date.now(); d0.hb.style.transform = ''; d0.hb.classList.remove('fiqpc-dragging'); if (d0.ghost) d0.ghost.remove(); d0.hb.style.opacity = ''; d0.hb.style.visibility = ''; if (cancel) return;
    var rr = d0.box.getBoundingClientRect(), a0 = d0.ro3.toCm((d0.sx - rr.left) / rr.width, (d0.sy - rr.top) / rr.height), a1 = d0.ro3.toCm((e.clientX - rr.left) / rr.width, (e.clientY - rr.top) / rr.height);
    if (!a0 || !a1) return;
    try { if (d0.rsz) resizeCarcass(d0.uid, d0.cid, d0.rsz, a1.x - a0.x, a1.y - a0.y, d0.ro3); else dropCarcass(d0.uid, d0.cid, a1.x - a0.x, a1.y - a0.y, d0.ro3); } catch (x) { console.error('Panel Plan drag', x); }
  }
  document.addEventListener('pointerup', function (e) { endDrag(e, false); }, true);
  document.addEventListener('pointercancel', function (e) { endDrag(e, true); }, true);
  document.addEventListener('click', function (e) { if (Date.now() - justDragged < 250 && e.target.closest && e.target.closest('.fiqpc-room3d')) { e.stopPropagation(); e.preventDefault(); } }, true);


  // Tap a row in the Panel Check box (15 Dec 2026, Jo): opens Drawing on the drawing that holds those panels, with every
  // one of them lit up and numbered, so a wrong count can be fixed straight away. For a missing row it opens the drawing
  // of the furniture that needs them, with that name ready for the next dot.
  function goFix(k, roomKey, unitId) {
    var s = st(), p = s && jobById(s.currentProject); if (!p || !k) return;
    var rid = roomKey === '_' ? null : roomKey, us = unitsOfRoom(p, rid); if (!us.length) return;
    if (unitId) { var only = us.filter(function (u) { return u.id === unitId; }); if (only.length) us = only; }
    var cl = compare(p, us).cabs, best = null, total = 0;
    cl.forEach(function (c) { var n = 0; (c.parts || []).forEach(function (pt) { if (classify(pt.name) === k) n += Math.max(1, Number(pt.qty) || 1, 1 + ((pt.copies) || []).length); }); total += n; if (n && (!best || n > best.n)) best = { c: c, n: n }; });
    var cab = best ? best.c : null;
    if (!cab) us.some(function (u) { if (expectedOf(u)[k] || (rid !== undefined)) { var sc = scopeCabs(p, u); if (sc.length) { cab = sc[0]; return true; } } return false; });
    if (!cab) { try { (0, eval)('toast')('No drawing found for this furniture yet', true); } catch (e) { } return; }
    var first = best ? (cab.parts || []).find(function (pt) { return classify(pt.name) === k; }) : null;
    try {
      s.currentCabinet = cab.id; s.currentPart = first ? first.id : null; s.selectedCopy = -1;
      if (!first) { var nm = DRAW_NAME[k]; if (nm && typeof window.setPartName === 'function') window.setPartName(nm); }
      saveNow(); var ra = (0, eval)('renderAll'); if (typeof ra === 'function') ra(); (0, eval)('show')('mark');
    } catch (e) { console.error('Panel Plan: open drawing', e); return; }
    lightUp(null);   // one highlight only: Studio's own selected panel (15 Dec 2026, Jo)
    setTimeout(function () { var stg = document.getElementById('drawingStage'); if (stg) stg.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 120);
    var label = (COMP[k] || EXTRA[k] || {}).l || 'panels', rest = total - (best ? best.n : 0);
    var codes = best ? (cab.parts || []).filter(function (pt) { return classify(pt.name) === k; }).map(function (pt) { return String(pt.code || '').replace('P-', ''); }) : [];
    try { (0, eval)('toast')(best ? (label + ' here: ' + codes.join(', ') + (codes.length > 1 ? ' (tap a dot to go to the next one)' : '') + (rest > 0 ? '. ' + rest + ' more in another drawing' : '')) : (label + ': none drawn yet. The name is ready, place the dots.')); } catch (e) { }
  }
  document.addEventListener('click', function (e) {
    var row = e.target.closest && e.target.closest('[data-fiqpc-card] [data-pc-go]'); if (!row) return;
    var holder = row.closest('[data-fiqpc-card]'), rk = null, el = row;
    while (el && el !== holder) { if (el.getAttribute && el.getAttribute('data-pc-room')) { rk = el.getAttribute('data-pc-room'); break; } el = el.parentNode; }
    if (rk === null) { var sel = holder.querySelector('[data-pc-r]'); rk = sel ? sel.getAttribute('data-pc-r') : '_'; }
    var un = row.closest('[data-pc-unit]');
    e.preventDefault(); e.stopPropagation(); goFix(row.getAttribute('data-pc-go'), rk, un ? un.getAttribute('data-pc-unit') : null);
  }, true);

  // ---------- Panel Plan click list in Drawing (15 Dec 2026, Jo) ----------
  // Takes the place of "+ Custom Part" on the quick row (that button is only hidden, its code is untouched; typed names
  // still go in Chosen Parts). The button shows how many Panel Plan panels are still to draw for the open drawing.
  // Pressing it opens a small list: still-missing first, done ones greyed below. Tapping a name runs Studio's own
  // setPartName, exactly like Side / Top / Bottom / Back: the selected panel is renamed, or the next dot gets the name.
  var DRAW_NAME = { side: 'Side', topbottom: 'Top / Bottom', back: 'Back', shelf: 'Shelf', divider: 'Divider', endpanel: 'End side panel',
    plinthset: 'Plinth', sideplinth: 'Side plinth', drawerfront: 'Drawer front', drawertop: 'Drawer top panel', drawerbottom: 'Drawer bottom', drawerback: 'Drawer back',
    drawerplinth: 'Drawer plinth', door: 'Door', slidedoor: 'Sliding door', infill: 'Infill', cover: 'Cover panel', filler: 'Filler panel',
    worktop: 'Worktop', splashback: 'Splashback', cornice: 'Cornice / pelmet', lightpelmet: 'Light pelmet', rail: 'Rail / stretcher', desktop: 'Desk top',
    bartop: 'Bar top', barfront: 'Bar front', upstand: 'Upstand' };
  function namesRows(p, cabId) {
    var c = cabs(p).find(function (x) { return x.id === cabId; }); if (!c) return null;
    var d = peek(p); if (!d) return null;
    // Drawing shows only THIS drawing (15 Dec 2026, Jo): the furniture tied to it, and only the panels on this page.
    // Everything together is Panel Check's job.
    var sides = sidesOf(p, cabId), one = firstSide(p, cabId), us = d.units.filter(function (u) { return u.cabinetId && firstSide(p, u.cabinetId) === one; });
    if (!us.length) us = d.units.filter(function (u) { var sc = scopeCabs(p, u); return !u.cabinetId && sc.length === sides.length && sc.every(function (x) { return firstSide(p, x.id) === one; }); });   // older furniture with no drawing: only if this is its only drawing
    if (!us.length) return null;
    var exp = {}; us.forEach(function (u) { var e = expectedOf(u); Object.keys(e).forEach(function (k) { exp[k] = (exp[k] || 0) + e[k]; }); });
    var here = foundCounts(sides).by;   // every side of this furniture together
    var rows = rowsFrom(exp, here).filter(function (r) { return COMP[r.k] && COMP[r.k].kind === 'panel' && r.exp > 0; });
    try { rows = rows.concat(compareExtras(p, us[0].roomId || null).filter(function (r) { return r.exp > 0; }).map(function (r) { var f = here[r.k] || 0; return { k: r.k, label: r.label, exp: r.exp, found: f, status: f === r.exp ? 'ok' : (f ? 'check' : 'missing') }; })); } catch (e) { }
    return rows.filter(function (r) { return DRAW_NAME[r.k]; });
  }
  function todoCount(rows) { return (rows || []).filter(function (r) { return r.status !== 'ok'; }).length; }
  function curRows() { var s = st(), p = s && jobById(s.currentProject); return p && s.currentCabinet ? namesRows(p, s.currentCabinet) : null; }
  var pcBox = null;
  function closeList() { if (pcBox) { pcBox.remove(); pcBox = null; } var b = document.getElementById('fiqpcQuickBtn'); if (b) b.setAttribute('aria-expanded', 'false'); }
  function listHtml(rows) {
    if (!rows) return '<div class="fiqpc-ql-t">Panel Plan</div><div class="fiqpc-ql-empty">No furniture for this drawing yet. Press Panel Plan (next to Delete drawing) and add the furniture while this drawing is open: it is tied to this drawing and the list shows here.</div>';
    if (!rows.length) return '<div class="fiqpc-ql-t">Panel Plan</div><div class="fiqpc-ql-empty">Panel Plan has no panels for this drawing yet.</div>';
    var todo = rows.filter(function (r) { return r.status !== 'ok'; }), done = rows.filter(function (r) { return r.status === 'ok'; });
    var s1 = st(), p1 = s1 && jobById(s1.currentProject);
    function li(r) { var nm = DRAW_NAME[r.k], f = r.found === null ? 0 : r.found, mm = p1 && s1.currentCabinet ? thicknessFor(p1, s1.currentCabinet, nm) : 0; return '<button type="button" class="fiqpc-ql-i ' + r.status + '" data-pcname="' + esc(nm) + '" data-k="' + esc(r.k) + '"><span class="ic">' + statIcon(r.status) + '</span><b>' + esc(nm) + '</b>' + (mm ? '<span class="mm">' + mm + ' mm</span>' : '') + '<span class="n">' + f + ' / ' + r.exp + '</span></button>'; }
    return '<div class="fiqpc-ql-t">' + (todo.length ? 'Still to draw: tap one, then place the dot' : 'Everything is drawn ✓') + '</div>' + todo.map(li).join('') +
      (done.length ? '<div class="fiqpc-ql-h">Done</div>' + done.map(li).join('') : '');
  }
  function openList(btn) {
    closeList(); var rows = curRows();
    pcBox = document.createElement('div'); pcBox.id = 'fiqpcQuickList'; pcBox.innerHTML = listHtml(rows);
    document.body.appendChild(pcBox);
    var r = btn.getBoundingClientRect(), w = Math.min(320, window.innerWidth - 24), left = Math.max(12, Math.min(r.left, window.innerWidth - w - 12));
    pcBox.style.width = w + 'px'; pcBox.style.left = (left + window.scrollX) + 'px'; pcBox.style.top = (r.bottom + 6 + window.scrollY) + 'px';
    btn.setAttribute('aria-expanded', 'true');
    pcBox.addEventListener('click', function (e) {
      var it = e.target.closest && e.target.closest('[data-pcname]'); if (!it) return;
      if (!canWrite()) { closeList(); return; }
      try { if (typeof window.setPartName === 'function') window.setPartName(it.getAttribute('data-pcname')); } catch (x) { console.error('Panel Plan list', x); }
      closeList(); lightUp(null);
    });
  }
  document.addEventListener('mousedown', function (e) { if (pcBox && !pcBox.contains(e.target) && !(e.target.closest && e.target.closest('#fiqpcQuickBtn'))) closeList(); }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeList(); });

  // Light up the dots (15 Dec 2026, Jo): tapping a name in the Panel Plan list also lights up every dot of that kind
  // on the open drawing (green, big, pulsing, like a scanned panel), so it is easy to see where they all are and check them.
  // Stays lit 30 seconds, or until another name is tapped or Esc. The drawing redraws its dots often, so it is re-applied.
  var litKey = null, litTimer = 0;
  function applyLit() {
    var can = document.getElementById('drawingCanvas'); if (!can) return;
    var ids = {}, s = st(), p = litKey && s && jobById(s.currentProject), c = p && cabs(p).find(function (x) { return x.id === s.currentCabinet; });
    if (c) (c.parts || []).forEach(function (pt) { if (classify(pt.name) === litKey) ids[pt.id] = String(pt.code || '').replace('P-', '') || '•'; });
    // working on one panel of this kind (it is selected): light only that panel, so only one number shows (15 Dec 2026, Jo)
    // (16 Dec 2026, Jo) lit from the count-down button: every dot of that kind lights up, so extra ones are easy to find.
    var pins = can.querySelectorAll('.pin');
    for (var i = 0; i < pins.length; i++) { var code = ids[pins[i].getAttribute('data-id')], on = !!code; if (on && pins[i].getAttribute('data-fiqpc-code') !== code) pins[i].setAttribute('data-fiqpc-code', code); if (pins[i].classList.contains('fiqpc-lit') !== on) pins[i].classList.toggle('fiqpc-lit', on); }
  }
  function lightUp(k) {
    clearTimeout(litTimer); litKey = k || null; applyLit(); setTimeout(applyLit, 60); setTimeout(applyLit, 300);
    if (litKey) litTimer = setTimeout(function () { litKey = null; applyLit(); }, 60000);
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && litKey) lightUp(null); });
  function injectQuickBtn() {
    var scr = document.getElementById('screen-mark'), qm = scr && scr.querySelector('.panel-form .quick-main'); if (!qm) return;
    var btn = document.getElementById('fiqpcQuickBtn');
    if (!btn) {
      btn = document.createElement('button'); btn.type = 'button'; btn.id = 'fiqpcQuickBtn'; btn.className = 'quick-main-btn fiqpc-qbtn';
      btn.setAttribute('aria-expanded', 'false'); btn.title = 'Panel Plan list: tap a name for the next panel';
      // (16 Dec 2026, Jo) with a name showing ("Shelf 10 too many"), a tap also lights up every dot of that kind on the
      // drawing; a second tap closes the list and turns the lights off.
      btn.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        if (pcBox) { closeList(); lightUp(null); return; }
        var k = btn.getAttribute('data-k'); if (k) lightUp(k);
        openList(btn);
      });
      var chosen = qm.querySelector('.chosen-parts'); if (chosen) qm.insertBefore(btn, chosen); else qm.appendChild(btn);
    }
    // Count down (15 Dec 2026, Jo): with a name chosen the button shows that name and how many are still left on this
    // drawing, going down with every dot placed; otherwise "Panel Plan" with the number of names still to draw.
    var rows = curRows(), n = todoCount(rows), label = 'Panel Plan' + (n ? ' <span class="fiqpc-qn">' + n + '</span>' : ''), btnK = '';
    try {
      var s0 = st(), pj = s0 && jobById(s0.currentProject), cb = pj && cabs(pj).find(function (x) { return x.id === s0.currentCabinet; });
      var sp = cb && s0.currentPart && (cb.parts || []).find(function (x) { return x.id === s0.currentPart; });
      var chosen = String((sp && sp.name) || s0.lastChosenPartName || '').trim(), ck = chosen && classify(chosen);
      var row = ck && rows && rows.find(function (r) { return r.k === ck; });
      if (row) {
        var f = row.found || 0, left = row.exp - f, nm = DRAW_NAME[row.k] || row.label; btnK = row.k;
        label = esc(nm) + (left > 0 ? ' <span class="fiqpc-qn">' + left + ' left</span>' : left === 0 ? ' <span class="fiqpc-qn ok">✓</span>' : ' <span class="fiqpc-qn over">' + (-left) + ' too many</span>');
      }
    } catch (e) { }
    if (btn.getAttribute('data-l') !== label) { btn.innerHTML = label; btn.setAttribute('data-l', label); }
    if (btnK) btn.setAttribute('data-k', btnK); else btn.removeAttribute('data-k');
    if (!scr.classList.contains('active') && scr.offsetParent === null) closeList();
  }
  function refreshAll() { try { injectButton(); injectCard(); } catch (e) { console.error('Panel Plan', e); } try { injectQuickBtn(); } catch (e) { console.error('Panel Plan list', e); } try { if (litKey) applyLit(); } catch (e) { } }
  document.addEventListener('click', function (e) {
    var sl = e.target.closest && e.target.closest('[data-pc-sel]');
    if (sl) { var rk = sl.getAttribute('data-pc-r'), cid = sl.getAttribute('data-pc-sel'); if (!cid || (selCar[rk] && selCar[rk].c === cid)) delete selCar[rk]; else selCar[rk] = { u: sl.getAttribute('data-pc-u'), c: cid }; lastSig = ''; refreshAll(); return; }
    var ed = e.target.closest && e.target.closest('[data-pc-edit]');
    if (ed) { e.preventDefault(); var r2 = ed.getAttribute('data-pc-edit'); openPC(null, r2 === '_' ? null : r2, undefined, 'panelcheck'); var uu = ed.getAttribute('data-pc-u'), cc = ed.getAttribute('data-pc-c'); if (uu && cc) { ui.unitId = uu; ui.carId = cc; renderPC(); } return; }
    var t = e.target.closest && e.target.closest('#projectCheckBtn,[data-pc-open]'); if (!t) return;
    e.preventDefault(); openPC(null, undefined, undefined, t.id === 'projectCheckBtn' ? 'design' : 'panelcheck');
  });

  // ---------- Deleting a drawing also removes the Panel Plan that belonged to it ----------
  // "Delete drawing" removes the picture and its panels. The Panel Plan furniture it was checked against would
  // otherwise stay behind and show 0 of 4 forever. We only act after the person pressed Delete drawing, saw the drawing
  // really go (not cancelled, not replaced), and only for furniture that has no other drawing left to be checked against.
  function hasPic(c) { return !!(c && (c.drawing || c.hasStoredDrawing)); }
  function dropForDeletedDrawing(p, c) {
    var d = peek(p); if (!d || !d.units || !d.units.length) return;
    var gone = [];
    d.units = d.units.filter(function (u) {
      var sc = scopeCabs(p, u);
      var mine = sc.indexOf(c) >= 0 && !sc.some(function (x) { return x !== c && hasPic(x); });
      if (mine) gone.push(u); return !mine;
    });
    if (!gone.length) return;
    gone.forEach(function (u) { Object.keys(selCar).forEach(function (k) { if (selCar[k] && selCar[k].u === u.id) delete selCar[k]; }); });
    saveNow(); refreshAll();
    try { if (typeof toast === 'function') toast('Panel Plan for this drawing removed too (' + gone.length + ' furniture).'); } catch (e) { }
  }
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('#deleteDrawingBtn'); if (!b) return;
    var p = null, c = null; try { p = typeof project === 'function' ? project() : null; c = typeof cabinet === 'function' ? cabinet() : null; } catch (x) { return; }
    if (!p || !c || !c.drawing) return;
    var pid = p.id, cid = c.id, t0 = Date.now();
    var iv = setInterval(function () {
      var pj = jobById(pid), cb = pj && cabs(pj).find(function (x) { return x.id === cid; });
      if (!cb || Date.now() - t0 > 60000) { clearInterval(iv); return; }
      if (!hasPic(cb)) { clearInterval(iv); try { dropForDeletedDrawing(pj, cb); } catch (er) { console.error('Panel Plan: delete drawing', er); } }
    }, 400);
  }, true);

  // ---------- A Delete room button on the site-room screen ----------
  // A room that came from a site visit opens its own screen (photos, measurement, notes) which had no way to delete the room.
  // This adds one, with a clear warning first. It does exactly what the normal Delete room does (the room is remembered as
  // deleted so the phone cannot bring it back, wardrobes in it become unassigned) and also removes the Panel Plan furniture
  // that was planned for that room.
  var lastSiteRoom = null;
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-open-studio-room]'); if (!b) return;
    try { var p = typeof project === 'function' ? project() : null; lastSiteRoom = { pid: p && p.id, rid: b.getAttribute('data-open-studio-room'), at: Date.now() }; } catch (x) { }
  }, true);
  function siteRoomTarget() {
    var p = null; try { p = typeof project === 'function' ? project() : null; } catch (x) { } if (!p) return null;
    if (lastSiteRoom && lastSiteRoom.pid === p.id && Date.now() - lastSiteRoom.at < 600000) { var r = rooms(p).find(function (x) { return x.id === lastSiteRoom.rid; }); if (r) return { p: p, r: r }; }
    return rooms(p).length === 1 ? { p: p, r: rooms(p)[0] } : null;
  }
  function deleteSiteRoom() {
    var t = siteRoomTarget(); if (!t) return; var p = t.p, r = t.r;
    var canEdit = !(window.fiqEditor && window.fiqEditor.role && window.fiqEditor.role !== 'editor');
    if (!canEdit) { alert('Another Studio page is open and is the one that can make changes. Close the other page, reload this one, then try again.'); return; }
    var nu = unitsOfRoom(p, r.id).length;
    if (!confirm('Delete room "' + (r.name || 'Room') + '"?\n\nThis also deletes its site measurement, photos and notes from this job' + (nu ? ', and the Panel Plan furniture planned for it' : '') + '.\n\nThis cannot be undone.')) return;
    p.deletedRoomIds = Array.from(new Set((p.deletedRoomIds || []).concat([r.id])));
    cabs(p).forEach(function (c) { if (c.roomId === r.id) c.roomId = ''; });
    p.rooms = rooms(p).filter(function (x) { return x.id !== r.id; });
    var d = peek(p); if (d) { d.units = d.units.filter(function (u) { return u.roomId !== r.id; }); if (d.extras) delete d.extras[r.id]; }
    saveNow();
    try { if (typeof closeSiteRoomDetails === 'function') closeSiteRoomDetails(); else { var m = document.getElementById('siteRoomDetailsModal'); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); } } } catch (x) { }
    try { if (typeof renderAll === 'function') renderAll(); } catch (x) { } refreshAll();
    try { if (typeof toast === 'function') toast('Room deleted.'); } catch (x) { }
  }
  function injectSiteRoomDelete() {
    var m = document.getElementById('siteRoomDetailsModal'); if (!m || !m.classList.contains('open')) return;
    var dlg = m.querySelector('.site-room-dialog'); if (!dlg || dlg.querySelector('#fiqDelSiteRoom')) return;
    if (!siteRoomTarget()) return;
    var row = document.createElement('div'); row.style.cssText = 'padding:12px 18px 16px;display:flex;justify-content:flex-end';
    var b = document.createElement('button'); b.type = 'button'; b.id = 'fiqDelSiteRoom'; b.className = 'btn danger'; b.textContent = 'Delete room'; b.onclick = deleteSiteRoom;
    row.appendChild(b); dlg.appendChild(row);
  }
  try { new MutationObserver(function () { try { injectSiteRoomDelete(); } catch (e) { } }).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['class'] }); } catch (e) { }

  // ---------- For the Estimator later (nothing in the Estimator changes today) ----------
  // Returns what Panel Plan knows the job needs that is NOT already in the cutting list.
  function forEstimator(jobId) {
    var p = jobById(jobId || (st() || {}).currentProject), out = { items: [], notes: [] }; if (!p) return out;
    var d = peek(p); if (!d) return out;
    roomList(p).forEach(function (r) {
      var us = unitsOfRoom(p, r.id); if (!us.length) return; var cmp = compare(p, us);
      cmp.rows.forEach(function (x) {
        var c = COMP[x.k]; if (!c) return;
        if (c.kind === 'item') { if (x.exp > 0) out.items.push({ room: r.name, key: x.k, label: c.l, qty: x.exp }); }
        else if (x.exp > x.found) out.items.push({ room: r.name, key: x.k, label: c.l + ' (not yet in cutting list)', qty: x.exp - x.found, panel: true });
      });
      EXTRAS.forEach(function (e) { var x = extraOf(p, r.id, e.k); if (x && x.state === 'yes') { var f = e.kind === 'panel' ? (foundCounts(roomCabs(p, r.id)).by[e.k] || 0) : 0, q = Math.max(1, num(x.qty, 1)) - f; if (q > 0) out.items.push({ room: r.name, key: e.k, label: e.l, qty: q, note: x.note || '' }); } });
    });
    return out;
  }
  window.fiqProjectCheck = { open: openPC, close: closePC, compare: function (jobId) { var p = jobById(jobId); return p ? roomList(p).map(function (r) { var us = unitsOfRoom(p, r.id); return { room: r.name, rows: us.length ? compare(p, us).rows.concat(compareExtras(p, r.id)) : [] }; }) : []; }, classify: classify };
  window.fiqProjectCheckForEstimator = forEstimator;

  // ---------- The stop before Send to Job Overview ----------
  // If Panel Plan was used for this room and panels it expects are not in the cutting list, "Send to Job Overview"
  // is replaced by a clear stop. "Send anyway" is there on purpose: matching against a real drawing can be wrong, and
  // the person must never be trapped. A room without Panel Plan is never stopped.
  var sendAnyway = {};
  function shortfalls(p, roomId) {
    var us = unitsOfRoom(p, roomId || null); if (!us.length) return [];
    return compare(p, us).rows.filter(function (r) { return r.exp && r.found != null && r.found < r.exp; }).map(function (r) { return { label: r.label, found: r.found, exp: r.exp }; });
  }
  function guardStrip() {
    var box = document.getElementById('cuttingListReturnStrip'); if (!box || !box.querySelector('#panelCheckReturnBtn')) return;
    var p = null, c = null, st = null;
    try { p = typeof project === 'function' ? project() : null; c = typeof cabinet === 'function' ? cabinet() : null; st = (0, eval)('state'); } catch (e) { return; }
    if (!p) return;
    var roomId = (c && c.roomId) || (st && st.currentRoom) || '', key = p.id + '::' + roomId;
    if (sendAnyway[key]) return;
    var miss = shortfalls(p, roomId); if (!miss.length) return;
    box.innerHTML = '<div class="fiq-edge-warning fiq-send-blocked" data-pc-stop><h4>Panel Plan: panels still missing</h4>' +
      '<p>Your Panel Plan says these panels belong in this job, but they are not all in the cutting list yet. Add them in Drawing and check them in Panel Check before you send the job.</p>' +
      miss.map(function (m) { return '<p><b>' + esc(m.label) + '</b> — ' + m.found + ' of ' + m.exp + ' found</p>'; }).join('') +
      '<div class="fiq-edge-actions"><button type="button" class="btn primary" data-pc-stop-open>Open Panel Plan</button><button type="button" class="btn" data-pc-stop-anyway>Send anyway</button></div></div>';
    box.querySelector('[data-pc-stop-open]').onclick = function () { openPC(p.id, roomId || null); };
    box.querySelector('[data-pc-stop-anyway]').onclick = function () { sendAnyway[key] = true; try { if (typeof window.renderCutting === 'function') window.renderCutting(); } catch (e) { console.error(e); } };
  }
  // ---------- Only a quote (16 Dec 2026, Jo) ----------
  // Under Send to Job Overview: "Save as quote" keeps the Cutting List as it is, marks the designs of this room as made
  // for a quote and goes back to the customer's card in the Customer Library, where the design shows "Made for quote".
  // Nothing is sent and Panel Check is not needed. Send to Job Overview stays there for when the job goes ahead.
  function quoteCabs(p) {
    var c = null; try { c = typeof cabinet === 'function' ? cabinet() : null; } catch (e) { }
    var roomId = (c && c.roomId) || ((st() || {}).currentRoom) || '';
    return p && roomId ? cabs(p).filter(function (x) { return x.roomId === roomId || (c && !c.roomId && !x.roomId); }) : (c ? [c] : []);
  }
  function quoteStrip() {
    var box = document.getElementById('cuttingListReturnStrip'); if (!box || !box.innerHTML.trim()) return;
    if (box.querySelector('[data-fiq-quote]')) return;
    var p = null; try { p = typeof project === 'function' ? project() : null; } catch (e) { }
    if (!p || !quoteCabs(p).some(function (x) { return (x.parts || []).length; })) return;
    var who = ''; try { who = typeof window.fiqJobCustomerName === 'function' ? window.fiqJobCustomerName(p) : (p.customer || ''); } catch (e) { }
    var done = quoteCabs(p).some(function (x) { return x.quoteAt; });
    var el = document.createElement('div'); el.className = 'fiq-quote-strip';
    el.innerHTML = '<span>' + (done ? '📝 Saved as a quote.' : 'Only a quote? Save it and start the next one.') + '</span>' +
      '<button type="button" class="btn primary" data-fiq-quote>📝 Save as quote' + (who ? ' for ' + esc(who) : '') + '</button>';
    box.appendChild(el);
  }
  function saveAsQuote() {
    if (!canWrite()) return;
    var p = null; try { p = typeof project === 'function' ? project() : null; } catch (e) { }
    if (!p) return;
    var who = ''; try { who = typeof window.fiqJobCustomerName === 'function' ? window.fiqJobCustomerName(p) : (p.customer || ''); } catch (e) { }
    if (!who && typeof window.fiqAskJobCustomer === 'function') { window.fiqAskJobCustomer(); return; }
    var now = new Date().toISOString(); quoteCabs(p).forEach(function (x) { x.quoteAt = now; }); p.updatedAt = Date.now();
    try { if (typeof save === 'function') save(); } catch (e) { }
    try { if (typeof toast === 'function') toast('Saved as a quote'); } catch (e) { }
    // (16 Dec 2026, Jo) like Send to Job Overview: the job stays saved for its customer, the workspace is cleared
    // (a clean Drawing for the next customer) and the Customer Library opens.
    try { if (typeof ensureCustomerForProject === 'function') ensureCustomerForProject(p); } catch (e) { }
    p.isNewFromSite = false;
    try { if (typeof save === 'function') save(); } catch (e) { }
    var s = st(); if (!s) return;
    Object.assign(s, { currentProject: null, currentCabinet: null, currentPart: null, currentRoom: null, currentCustomerCard: null, lastChosenPartName: '', selectedCopy: -1, focusMarker: false, numbering: false, drawingZoom: 1 });
    window.__jorCombinedCheck = null; window.fiqQtyUnlockedPartId = null;
    try { if (window.fiqLibNav && window.fiqLibNav.clear) window.fiqLibNav.clear(); } catch (e) { }
    try { if (typeof save === 'function') save(); } catch (e) { }
    try { if (typeof show === 'function') show('customers'); if (typeof renderAll === 'function') renderAll(); } catch (e) { console.error('Save as quote', e); }
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-fiq-quote]'); if (!b) return; e.preventDefault(); saveAsQuote(); });
  // Customer card: a design saved as a quote (and not sent or installed since) shows "Made for quote".
  function hookQuoteStatus() {
    var orig = window.customerCabinetStatusInfo; if (typeof orig !== 'function' || orig.__fiqQuote) return;
    var w = function (cab) {
      var r = orig.apply(this, arguments);
      try { if (cab && cab.quoteAt && r && !/Cutting List sent/.test(r.label) && !(cab.parts || []).some(function (x) { return x.status === 'installed'; })) return { label: '📝 Made for quote', cls: 'status-progress' }; } catch (e) { }
      return r;
    };
    w.__fiqQuote = true; window.customerCabinetStatusInfo = w; try { (0, eval)('customerCabinetStatusInfo = window.customerCabinetStatusInfo'); } catch (e) { }
  }
  function hookCutting() {
    try { hookQuoteStatus(); } catch (e) { }
    var prev = window.renderCutting; if (typeof prev !== 'function' || prev.__fiqPcStop) return;
    var w = function () { var r = prev.apply(this, arguments); try { guardStrip(); quoteStrip(); } catch (e) { console.error('Panel Plan stop', e); } return r; }; w.__fiqPcStop = true;
    window.renderCutting = w; try { (0, eval)('renderCutting = window.renderCutting'); } catch (e) { }
  }
  window.fiqProjectCheck.shortfalls = function (jobId, roomId) { var p = jobById(jobId); return p ? shortfalls(p, roomId) : []; };

  // ---------- Start-up ----------
  var pend = 0;
  function schedule() { if (pend) return; pend = setTimeout(function () { pend = 0; refreshAll(); try { hookCutting(); guardStrip(); quoteStrip(); } catch (e) { } }, 120); }
  function boot() {
    ensureStyle(); load3d(); refreshAll(); try { hookCutting(); guardStrip(); quoteStrip(); } catch (e) { }
    try { new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true }); } catch (e) { setInterval(refreshAll, 1500); }
    setInterval(refreshAll, 2500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
