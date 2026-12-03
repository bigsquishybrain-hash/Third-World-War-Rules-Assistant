/* The Third World War Rules Assistant. Plain JS, no build step.
   Data: data/rules.js (TW_RULES rulebook 1-27 + GC, playbook 101-204 flagged b:"pb"; TW_ERR game clarifications), data/charts.js (TW_CHARTS), data/sop.js (TW_SOP).
   app.js is assembled from tools/src/p*.js by tools/assemble.py. */
(function(){
"use strict";
var VERSION = "1.2.0";
var D = document, R = window.TW_RULES || [], CH = window.TW_CHARTS || [], SOP = window.TW_SOP || [], ER = window.TW_ERR || [];
var BYN = {}; R.forEach(function(s, i){ s.i = i; BYN[s.n] = s; });
var RB = R.filter(function(s){ return !s.b; }), PB = R.filter(function(s){ return s.b === "pb"; });
var CHB = {}; CH.forEach(function(c){ CHB[c.id] = c; });
var ERB = {}; ER.forEach(function(e){ (ERB[e.n] = ERB[e.n] || []).push(e); });
function $(id){ return D.getElementById(id); }
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]; }); }
var store = {
  get: function(k, d){ try{ var v = localStorage.getItem("twra:" + k); return v == null ? d : JSON.parse(v); }catch(e){ return d; } },
  set: function(k, v){ try{ localStorage.setItem("twra:" + k, JSON.stringify(v)); }catch(e){} }
};
function d6(){ var a = new Uint32Array(1); try{ crypto.getRandomValues(a); }catch(e){ a[0] = Math.floor(Math.random() * 4294967296); } return a[0] % 6 + 1; }
function num(v, d){ var n = parseFloat(v); return isFinite(n) ? n : (d || 0); }
function sgn(n){ return n > 0 ? "+" + n : String(n); }
function fr(n){ n = +(+n).toFixed(2); var w = Math.floor(n), f = +(n - w).toFixed(2); var s = {0.25: "¼", 0.5: "½", 0.75: "¾"}[f]; return s ? (w ? w : "") + s : String(n); }
$("ver").textContent = "v" + VERSION;

/* ---------- which game, which optional rules ---------- */
/* [id, name, component games for rule tags, Playbook chapter]. Expansions: add a row here (and their rules/playbook data). */
var GAMES = [["BfG", "Battle for Germany", ["BfG"], "101"], ["SF", "Southern Front", ["SF"], "102"], ["AF", "Arctic Front", ["AF"], "103"], ["PG", "Persian Gulf", ["PG"], "104"],
  ["BfG+SF", "Battle for Germany + Southern Front", ["BfG", "SF"], "201"], ["BfG+AF", "Battle for Germany + Arctic Front", ["BfG", "AF"], "202"],
  ["WiE", "War in Europe", ["BfG", "SF", "AF"], "203"], ["CG", "The Combined Game", ["CG"], "204"]];
var GB = {}; GAMES.forEach(function(g){ GB[g[0]] = g; });
/* Game box: the boxed game; its scenarios (the GAMES rows above) fill the Scenario box. Expansions: add a row here listing their scenario ids. */
var BOXES = [["TWW", "The Third World War", ["BfG", "SF", "AF", "PG", "BfG+SF", "BfG+AF", "WiE", "CG"]]];
var BOXB = {}; BOXES.forEach(function(b){ BOXB[b[0]] = b; });
var BOX = store.get("box", "TWW"); if(!BOXB[BOX]) BOX = BOXES[0][0];
var GAME = store.get("game", "BfG"); if(!GB[GAME]) GAME = "BfG";
var OPT = store.get("opt", {});
/* scenarios = the Playbook sections under each game's "Scenarios" heading, minus General Information */
function scensFor(g){ var ch = GB[g] && GB[g][3]; if(!ch) return []; var sc = PB.filter(function(s){ return s.n.split(".").length === 2 && s.n.split(".")[0] === ch && /^Scenarios/i.test(s.t); })[0]; if(!sc) return [];
  return kids(sc.n).filter(function(k){ return k.n.split(".").length === 3 && !/General Information|Variants?$/i.test(k.t); }); }
function genInfo(g){ var ch = GB[g] && GB[g][3]; var s = ch && PB.filter(function(x){ return x.n.split(".")[0] === ch && x.n.split(".").length === 3 && /General Information/i.test(x.t); })[0]; return s ? s.n : null; }
var SCENS = store.get("scen", {});
function SCEN(){ var l = scensFor(GAME), v = SCENS[GAME]; return l.some(function(s){ return s.n === v; }) ? v : (l[0] ? l[0].n : null); }
function scenText(){ var n = SCEN(); return n && BYN[n] ? BYN[n].t : ""; }
var OPTROOTS = ["16.3.1.1", "22", "23", "24", "25", "26", "27"];
var OPTNAME = {"16.3.1.1": "Albanian neutral reaction chits [SF, CG]", "22": "Theaters of Operation", "23": "Nuclear Warfare", "24": "Chemical Warfare Abilities", "25": "Romanian Operations [SF, CG]", "26": "Winter Conditions [AF, CG]", "27": "Tactical Advantage"};
function under(n, roots){ return roots.some(function(r){ return n === r || n.indexOf(r + ".") === 0; }); }
function optKey(n){ for(var i = 0; i < OPTROOTS.length; i++){ var r = OPTROOTS[i]; if(n === r || n.indexOf(r + ".") === 0) return r; } return null; }
var TAGRE = /\[((?:BfG|SF|AF|PG|CG)(?:\s*,\s*(?:BfG|SF|AF|PG|CG))*)\]/i;
function tagsOf(n){ /* nearest [BfG, CG]-style tag on the rule or an ancestor */
  var parts = String(n).split(".");
  for(var k = parts.length; k > 0; k--){ var s = BYN[parts.slice(0, k).join(".")]; if(!s) continue; var m = TAGRE.exec(s.t); if(m) return m[1].split(/\s*,\s*/).map(function(x){ return {bfg: "BfG", sf: "SF", af: "AF", pg: "PG", cg: "CG"}[x.toLowerCase()]; }); }
  return null;
}
function gameOK(n){ var t = tagsOf(n), g = GB[GAME]; if(!t || !g[2]) return true; if(GAME === "CG") return t.indexOf("CG") >= 0; return g[2].some(function(c){ return t.indexOf(c) >= 0; }); }
function kindOf(n){ return optKey(n) ? "opt" : tagsOf(n) ? "game" : "core"; }
function inPlay(n){ var s = BYN[n]; if(s && s.b) return true; var k = optKey(n); if(k && !OPT[k]) return false; return gameOK(n); }
function whyNot(n){ var k = optKey(n); if(k && !OPT[k]) return "optional rule " + k + " is switched off"; if(!gameOK(n)) return "it applies only to [" + tagsOf(n).join(", ") + "], not " + GB[GAME][1]; return ""; }
function tagHtml(n){ var s = BYN[n]; if(s && s.b) return "<span class='tag'>Playbook</span>"; var k = optKey(n), t = tagsOf(n);
  return (k ? "<span class='tag opt'>Optional</span>" : "") + (t ? "<span class='tag adv'>" + esc(t.join(", ")) + "</span>" : ""); }
function optCount(){ return OPTROOTS.filter(function(k){ return OPT[k]; }).length; }
function gameText(){ return GB[GAME][1] + (scenText() ? ", " + scenText() : ""); }
var MODEW = [];
function optLabel(){ $("mOpt").textContent = "Optional rules: " + (optCount() ? optCount() + " on" : "none"); }
function modeChanged(){ store.set("game", GAME); store.set("opt", OPT); store.set("scen", SCENS); optLabel(); MODEW.forEach(function(f){ try{ f(); }catch(e){} }); }
function drawScen(){ var l = scensFor(GAME), cur = SCEN(); $("mScen").innerHTML = l.length ? l.map(function(s){ return "<option value='" + s.n + "'" + (s.n === cur ? " selected" : "") + ">" + esc(s.t) + "</option>"; }).join("") : "<option value=''>None listed</option>"; }
function drawGames(){ var ids = BOXB[BOX][2]; if(ids.indexOf(GAME) < 0) GAME = ids[0];
  $("mGame").innerHTML = ids.map(function(id){ var g = GB[id]; return "<option value='" + g[0] + "'" + (g[0] === GAME ? " selected" : "") + ">" + esc(g[1]) + "</option>"; }).join(""); }
$("mBox").innerHTML = BOXES.map(function(b){ return "<option value='" + b[0] + "'" + (b[0] === BOX ? " selected" : "") + ">" + esc(b[1]) + "</option>"; }).join("");
$("mBox").onchange = function(){ BOX = this.value; store.set("box", BOX); drawGames(); drawScen(); modeChanged(); };
drawGames();
$("mGame").onchange = function(){ GAME = this.value; drawScen(); modeChanged(); };
$("mScen").onchange = function(){ SCENS[GAME] = this.value; modeChanged(); };
$("optG").innerHTML = "<div class='small muted'>Ticked rules count as in play for search, the rule viewer, the turn tracker, the calculators and Ask.</div>" +
  OPTROOTS.map(function(k){ return "<label class='chk small'><input type='checkbox' data-opt='" + k + "'" + (OPT[k] ? " checked" : "") + "> <span><b>" + k + "</b> " + esc(OPTNAME[k] || (BYN[k] && BYN[k].t) || "") + "</span></label>"; }).join("") +
  "<div class='row small'><a href='#' id='optRead'>Read the optional rules</a></div>";
$("optG").addEventListener("change", function(e){ var k = e.target.dataset.opt; if(k){ OPT[k] = e.target.checked; modeChanged(); } });
$("optG").addEventListener("click", function(e){ if(e.target.id === "optRead"){ e.preventDefault(); $("optDD").open = false; openRule("22"); } });
D.addEventListener("click", function(e){ var dd = $("optDD"); if(dd.open && !e.target.closest("#optDD")) dd.open = false; });
drawScen(); optLabel();

/* ---------- rule refs ---------- */
function refA(n, label){ var ok = !!BYN[n]; return "<a class='ref" + (ok ? "" : " dead") + "' data-r='" + esc(n) + "'>" + esc(label || n) + "</a>"; }
function chartA(id, label){ var c = CHB[id]; if(!c) return ""; return "<a class='cref' data-c='" + esc(id) + "'>&#9638; " + esc(label || c.t) + "</a>"; }
function refs(list){ return (list || []).map(function(n){ return refA(n); }).join(" "); }
function linkText(t){
  var h = esc(t);
  /* "rule 6.3.4.1", "see 11.3", "(9.5.2.1, 9.6.1)", "[15.8]", "rules 9.7 and 9.8" */
  h = h.replace(/(\b(?:[Rr]ules?|[Ss]ee|per|under|in|of)\s+|[(\[]\s?|,\s|\band\s|\bor\s)(\d{1,3}(?:\.\d{1,2}){1,5}|\d{1,3}(?=\s?[)\]]))(?![\d:]|\.\d)/g, function(m, pre, n){ return BYN[n] && (n.indexOf(".") > 0 || /rule|\(|\[/i.test(pre)) ? pre + refA(n) : m; });
  return h;
}
function pageKey(s){ return (s.b === "pb" ? "pb-" : "rules-") + s.p; }
function pageLab(s){ return (s.b === "pb" ? "Playbook page " : "Rulebook page ") + s.p; }
D.addEventListener("click", function(e){
  var a = e.target.closest("a.ref"); if(a && a.dataset.r){ e.preventDefault(); openRule(a.dataset.r); return; }
  var c = e.target.closest("a.cref,[data-c]"); if(c && c.dataset.c){ e.preventDefault(); openChart(c.dataset.c); return; }
  var pg = e.target.closest("[data-page]"); if(pg){ e.preventDefault(); openPage(pg.dataset.page); return; }
});

/* ---------- tabs ---------- */
var TABS = {}, built = {};
function show(tab){
  if(!$("p-" + tab)) tab = "turn";
  Array.prototype.forEach.call(D.querySelectorAll("#tabs button"), function(b){ b.setAttribute("aria-selected", b.dataset.tab === tab ? "true" : "false"); });
  Array.prototype.forEach.call(D.querySelectorAll(".panel"), function(p){ p.hidden = p.id !== "p-" + tab; });
  if(!built[tab] && TABS[tab]){ built[tab] = 1; TABS[tab]($("p-" + tab)); }
  store.set("tab", tab); window.scrollTo(0, 0);
}
$("tabs").addEventListener("click", function(e){ var b = e.target.closest("button"); if(b) show(b.dataset.tab); });

/* ---------- header die + dice log ---------- */
var LOG = [];
function logRoll(what, val){ LOG.unshift({t: new Date().toLocaleTimeString([], {hour: "2-digit", minute: "2-digit", second: "2-digit"}), w: what, v: val}); LOG = LOG.slice(0, 80); var l = $("diceLog"); if(l) l.innerHTML = logHtml(); }
function logHtml(){ return LOG.length ? LOG.map(function(x){ return "<div><span class='muted'>" + x.t + "</span> &nbsp;" + esc(x.w) + ": <b>" + esc(x.v) + "</b></div>"; }).join("") : "<span class='muted'>No rolls yet.</span>"; }
function spin(el, v){ el.textContent = v; el.classList.remove("roll"); void el.offsetWidth; el.classList.add("roll"); }
$("hdrDie").addEventListener("click", function(){ var v = d6(); spin($("hdrDieVal"), v); logRoll("1d6", v); });

/* ---------- drawer: rule text ---------- */
var HIST = [];
function kids(n){ var out = [], s = BYN[n]; if(!s) return out; for(var i = s.i + 1; i < R.length; i++){ var k = R[i]; if(k.n.indexOf(n + ".") !== 0) break; out.push(k); } return out; }
function paraHtml(p){ var cls = /^(Example|EXAMPLE|Designer'?s [Nn]ote|Note:|NOTE|Play [Nn]ote)/.test(p) ? " class='ex'" : ""; return "<p" + cls + ">" + linkText(p) + "</p>"; }
function sectionHtml(s, deep){
  var h = "<div class='rt'>" + s.x.map(paraHtml).join("");
  var ks = kids(s.n);
  if(ks.length){
    if(deep) ks.forEach(function(k){ h += "<div class='sub'><h4>" + refA(k.n) + " " + esc(k.t) + (inPlay(k.n) ? "" : " <span class='tag'>not in play</span>") + "</h4>" + k.x.map(paraHtml).join("") + "</div>"; });
    else h += "<h4>Sections</h4><ul>" + ks.filter(function(k){ return k.n.split(".").length === s.n.split(".").length + 1; }).map(function(k){ return "<li>" + refA(k.n) + " " + esc(k.t) + "</li>"; }).join("") + "</ul>";
  }
  return h + "</div>";
}
function chartsFor(n){ return CH.filter(function(c){ return c.r.some(function(r){ return r === n || n.indexOf(r + ".") === 0; }); }); }
function openRule(n, noHist){
  var s = BYN[n]; if(!s) return;
  var cur = $("drawer").dataset.n; if(!noHist && cur && cur !== n && !$("drawer").hidden) HIST.push(cur);
  $("drawer").dataset.n = n; $("drTitle").textContent = s.n + " " + s.t;
  var parent = s.n.indexOf(".") > 0 ? s.n.replace(/\.\d+$/, "") : null, deep = kids(n).length <= 14;
  $("drBody").innerHTML = "<div class='row small' style='margin-bottom:6px'>" + (parent ? "Up: " + refA(parent, parent + " " + (BYN[parent] ? BYN[parent].t : "")) : "") +
    " <a class='cref' data-page='" + pageKey(s) + "'>" + pageLab(s) + "</a>" + chartsFor(n).map(function(c){ return chartA(c.id); }).join("") + tagHtml(n) + "</div>" +
    (inPlay(n) ? "" : "<div class='banner'>Not in play: " + esc(whyNot(n)) + ".</div>") +
    (ERB[n] || []).map(function(e){ return "<div class='errbox'><b>Game clarification (" + esc(e.k) + ")</b> <a class='cref' data-page='rules-" + e.p + "'>rulebook p." + e.p + "</a><div>" + linkText(e.x) + "</div></div>"; }).join("") + sectionHtml(s, deep);
  $("drBack").hidden = !HIST.length; $("drawer").hidden = false; $("drBody").scrollTop = 0;
}
$("drClose").addEventListener("click", function(){ $("drawer").hidden = true; HIST = []; });
$("drBack").addEventListener("click", function(){ var n = HIST.pop(); if(n) openRule(n, true); });

/* ---------- floating image viewer (charts and page scans): drag, resize, zoom; scrolls vertically ---------- */
var V = {s: 1, list: null, idx: 0, fit: true, built: null};
var PGMAX = {rules: 44, pb: 84}, PGNAME = {rules: "Rulebook page ", pb: "Playbook page "};
var PGSZ = {rules: [1100, 1424], pb: [1100, 1424]};
function pad2(n){ return n < 10 ? "0" + n : "" + n; }
function vImgs(){ return V.list ? Array.prototype.slice.call($("vPages").children) : [$("vImg")]; }
function vNat(){ if(V.list) return PGSZ[V.list]; var im = $("vImg"); return im.naturalWidth ? [im.naturalWidth, im.naturalHeight] : null; }
function vApply(){ var n = vNat(); if(!n) return; var w = Math.round(n[0] * V.s);
  vImgs().forEach(function(im){ im.style.width = w + "px"; if(V.list) im.style.height = Math.round(w * PGSZ[V.list][1] / PGSZ[V.list][0]) + "px"; else im.style.height = "auto"; }); }
/* fit to WIDTH, never the whole image: tall charts scroll vertically */
function vFitZ(){ var b = $("vBody"), n = vNat(); return Math.min(V.list ? 2 : 1.5, (b.clientWidth - (V.list ? 12 : 4)) / n[0]); }
function vFit(){ if(!vNat()) return; var b = $("vBody"), top = V.list ? curPageFrac() : null; V.s = vFitZ(); V.fit = true; vApply(); if(top) b.scrollTop = pageTop(top[0]) + top[1] * pageH(); }
function vZoom(f, cx, cy){ var b = $("vBody"); if(!vNat()) return; V.fit = false;
  var px = cx == null ? b.clientWidth / 2 : cx, py = cy == null ? b.clientHeight / 2 : cy;
  var ux = (b.scrollLeft + px) / V.s, uy = (b.scrollTop + py) / V.s, ns = Math.max(.1, Math.min(8, V.s * f));
  V.s = ns; vApply(); b.scrollLeft = ux * ns - px; b.scrollTop = uy * ns - py; }
function vPlace(){ var w = $("viewer"); if(w.dataset.placed) return; var ww = Math.min(900, innerWidth - 16), hh = Math.min(Math.round(innerHeight * .76), innerHeight - 16);
  w.style.width = ww + "px"; w.style.height = hh + "px"; w.style.left = Math.max(8, (innerWidth - ww) / 2) + "px"; w.style.top = Math.max(8, (innerHeight - hh) / 4) + "px"; w.dataset.placed = 1; }
function vMode(pages){ $("vImg").hidden = pages; $("vPages").hidden = !pages; $("vBody").classList.toggle("pages", pages); $("vPrev").hidden = $("vNext").hidden = !pages; }
function vOpen(src, title, foot){ vPlace(); V.fit = true; V.list = null; vMode(false); var im = $("vImg"); im.onload = function(){ vFit(); $("vBody").scrollTop = 0; $("vBody").scrollLeft = 0; }; im.src = src; $("vTitle").textContent = title; $("vFoot").innerHTML = foot || ""; $("viewer").hidden = false; if(im.complete && im.naturalWidth) vFit(); }
function openChart(id){ var c = CHB[id]; if(!c) return; vOpen("charts/" + id + ".webp", c.t, (c.r.length ? "Rules: " + refs(c.r) : "") + " <span class='muted small'>Scroll for more. Ctrl+wheel or pinch to zoom.</span>"); }
function pageH(){ return Math.round(PGSZ[V.list][0] * V.s * PGSZ[V.list][1] / PGSZ[V.list][0]) + 8; }
function pageTop(i){ var k = $("vPages").children[i - 1]; return k ? k.offsetTop : 0; }
function curPageFrac(){ var b = $("vBody"), h = pageH(), t = b.scrollTop + 1, i = Math.min(PGMAX[V.list], Math.floor(t / h) + 1); return [i, (t - pageTop(i)) / h]; }
function pageTitle(){ $("vTitle").textContent = PGNAME[V.list] + V.idx + " of " + PGMAX[V.list]; }
function openPage(key){ var m = /^(rules|pb)-(\d+)$/.exec(key); if(!m) return;
  vPlace(); var list = m[1], max = PGMAX[list], pg = Math.max(1, Math.min(max, +m[2]));
  if(V.built !== list){ var h = ""; for(var i = 1; i <= max; i++) h += "<img loading='lazy' decoding='async' alt='" + PGNAME[list] + i + "' data-pg='" + i + "' src='pages/" + list + "-" + pad2(i) + ".webp'>"; $("vPages").innerHTML = h; V.built = list; }
  V.list = list; V.idx = pg; vMode(true); $("vFoot").innerHTML = "<span class='muted'>Scroll on through the whole book. Ctrl+wheel or pinch to zoom.</span>"; $("viewer").hidden = false;
  V.s = vFitZ(); V.fit = true; vApply(); pageTitle(); $("vBody").scrollLeft = 0; $("vBody").scrollTop = pageTop(pg); }
function gotoPage(d){ if(!V.list) return; V.idx = Math.max(1, Math.min(PGMAX[V.list], curPageFrac()[0] + d)); $("vBody").scrollTop = pageTop(V.idx); pageTitle(); }
$("vPrev").onclick = function(){ gotoPage(-1); }; $("vNext").onclick = function(){ gotoPage(1); };
$("vBody").addEventListener("scroll", function(){ if(!V.list) return; var i = curPageFrac()[0]; if(i !== V.idx){ V.idx = i; pageTitle(); } }, {passive: true});
$("vClose").onclick = function(){ $("viewer").hidden = true; $("vImg").removeAttribute("src"); };
$("vFit").onclick = vFit; $("vIn").onclick = function(){ vZoom(1.4); }; $("vOut").onclick = function(){ vZoom(1 / 1.4); };
$("vFoot").addEventListener("click", function(e){ if(e.target.closest("a.ref")) $("viewer").hidden = true; });
(function(){
  var b = $("vBody"), pts = {}, pan = null, pinch = null;
  b.addEventListener("wheel", function(e){ if(!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); var r = b.getBoundingClientRect(); vZoom(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - r.left, e.clientY - r.top); }, {passive: false});
  b.addEventListener("pointerdown", function(e){ pts[e.pointerId] = e; var p = Object.keys(pts).map(function(k){ return pts[k]; });
    if(p.length === 2){ pinch = Math.hypot(p[0].clientX - p[1].clientX, p[0].clientY - p[1].clientY); pan = null; return; }
    if(e.pointerType === "mouse"){ pan = {x: e.clientX, y: e.clientY, l: b.scrollLeft, t: b.scrollTop}; try{ b.setPointerCapture(e.pointerId); }catch(er){} b.style.cursor = "grabbing"; } });
  b.addEventListener("pointermove", function(e){ if(pts[e.pointerId]) pts[e.pointerId] = e; var p = Object.keys(pts).map(function(k){ return pts[k]; });
    if(pinch && p.length === 2){ var d = Math.hypot(p[0].clientX - p[1].clientX, p[0].clientY - p[1].clientY), r = b.getBoundingClientRect(); if(d > 0){ vZoom(d / pinch, (p[0].clientX + p[1].clientX) / 2 - r.left, (p[0].clientY + p[1].clientY) / 2 - r.top); pinch = d; } return; }
    if(pan){ b.scrollLeft = pan.l - (e.clientX - pan.x); b.scrollTop = pan.t - (e.clientY - pan.y); } });
  function up(e){ delete pts[e.pointerId]; if(Object.keys(pts).length < 2) pinch = null; pan = null; b.style.cursor = ""; }
  b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up);
  b.addEventListener("dblclick", function(e){ var r = b.getBoundingClientRect(); vZoom(2, e.clientX - r.left, e.clientY - r.top); });
  window.addEventListener("resize", function(){ if(!$("viewer").hidden && V.fit) vFit(); });
  if(window.ResizeObserver) new ResizeObserver(function(){ if(!$("viewer").hidden && V.fit) vFit(); }).observe(b);
  var w = $("viewer"), hd = w.querySelector(".vh"), dr = null, rs = null;
  hd.addEventListener("pointerdown", function(e){ if(e.target.closest("button,a")) return; dr = {x: e.clientX, y: e.clientY, l: w.offsetLeft, t: w.offsetTop}; try{ hd.setPointerCapture(e.pointerId); }catch(er){} });
  hd.addEventListener("pointermove", function(e){ if(!dr) return; w.style.left = Math.min(innerWidth - 80, Math.max(80 - w.offsetWidth, dr.l + e.clientX - dr.x)) + "px"; w.style.top = Math.min(innerHeight - 40, Math.max(0, dr.t + e.clientY - dr.y)) + "px"; });
  hd.addEventListener("pointerup", function(){ dr = null; }); hd.addEventListener("pointercancel", function(){ dr = null; });
  var g = $("vGrip");
  g.addEventListener("pointerdown", function(e){ e.stopPropagation(); rs = {x: e.clientX, y: e.clientY, w: w.offsetWidth, h: w.offsetHeight}; try{ g.setPointerCapture(e.pointerId); }catch(er){} });
  g.addEventListener("pointermove", function(e){ if(!rs) return; w.style.width = Math.max(240, rs.w + e.clientX - rs.x) + "px"; w.style.height = Math.max(170, rs.h + e.clientY - rs.y) + "px"; });
  g.addEventListener("pointerup", function(){ rs = null; }); g.addEventListener("pointercancel", function(){ rs = null; });
  D.addEventListener("keydown", function(e){ if(e.key === "Escape"){ if(!$("viewer").hidden) $("vClose").click(); else if(!$("drawer").hidden) $("drClose").click(); } });
})();
function confirmBox(msg){ try{ return window.confirm(msg); }catch(e){ return true; } }
function pillOut(ok, txt){ return "<span class='pill' style='font-size:.85rem;" + (ok === true ? "background:var(--good);color:#fff;border-color:var(--good)" : ok === false ? "background:var(--bad);color:#fff;border-color:var(--bad)" : "background:var(--warn);color:#fff;border-color:var(--warn)") + "'>" + txt + "</span>"; }

/* =================== TURN TRACKER =================== */
var THEATERS = ["Northern", "Western Europe", "Southwestern", "Balkan", "Western Asia", "Persian Gulf"];
var THG = {BfG: ["Northern", "Western Europe", "Southwestern"], SF: ["Southwestern", "Balkan"], AF: ["Northern"], PG: ["Western Asia", "Persian Gulf"]};
function gameTheaters(){ var c = GB[GAME][2]; if(!c || GAME === "CG") return THEATERS; var s = {}; c.forEach(function(g){ (THG[g] || []).forEach(function(t){ s[t] = 1; }); }); return THEATERS.filter(function(t){ return s[t]; }); }
function rollWeather(th){
  var a = d6(), north = th === "Northern" && OPT["26"], m = a + (north ? 2 : 0);
  if(m <= 4) return {th: th, txt: "Clear", r: a + (north ? "+2" : ""), cls: true};
  var b = d6(), mb = b + (north ? 2 : 0), w = mb <= 4 ? "Overcast" : mb === 5 ? "Storm" : mb === 6 ? "Severe Storm" : "Storm";
  if(th === "Persian Gulf" && w !== "Overcast") w = "Overcast (no storms in the Persian Gulf)";
  return {th: th, txt: "Poor: " + w, r: a + (north ? "+2" : "") + ", then " + b + (north ? "+2" : ""), cls: false};
}
function stepOK(x, st){ if(x.opt && !OPT[x.opt]) return false; if(x.sc && x.sc !== SCEN() && !st.all) return false; if(x.g && GB[GAME][2] && !st.all){ if(GAME === "CG") return x.g.indexOf("CG") >= 0; return GB[GAME][2].some(function(c){ return x.g.indexOf(c) >= 0; }); } return true; }
TABS.turn = function(el){
  var st = store.get("turn", {gt: 1, war: true, stage: 0, done: {}, all: false});
  function save(){ store.set("turn", st); }
  function render(){
    var S = SOP[st.stage], done = st.done[S.id] || [];
    var h = "<div class='card'><div class='turnbar'><span class='big'>" + (st.war ? "War" : "Pre-war") + " Turn " + st.gt + "</span>" +
      "<button class='btn sm' id='gtMinus'>&minus;</button><button class='btn sm' id='gtPlus'>+</button>" +
      "<button class='btn sm' id='warBtn'>" + (st.war ? "Switch to pre-war" : "Switch to war") + "</button> " + refA("20.5") +
      "<span class='spacer'></span><span class='small muted'>" + esc(gameText()) + (SCEN() ? " " + refA(SCEN(), "scenario") : "") + "</span>" +
      "<label class='chk small'><input type='checkbox' id='allBtn'" + (st.all ? " checked" : "") + "> Show steps for other games</label></div>" +
      "<div class='rail'>" + SOP.map(function(s, i){ return "<button data-st='" + i + "' class='" + (i === st.stage ? "on" : i < st.stage ? "done" : "") + "'><b>" + s.n + "</b><span>" + esc(s.name.replace(/ Segment$/, "").replace("Impulse", "Imp.")) + "</span></button>"; }).join("") + "</div></div>";
    h += "<div class='card'><h2>" + esc(S.name) + (S.sub ? " <span class='muted' style='font-weight:400'>: " + esc(S.sub) + "</span>" : "") + " " + refs(S.r) + "</h2>" +
      (S.c ? "<div>" + S.c.map(function(c){ return chartA(c); }).join("") + "</div>" : "") + "<ul class='steps'>";
    S.steps.forEach(function(x, i){
      if(!stepOK(x, st)) return;
      var ck = done.indexOf(i) >= 0, who = x.who === "pact" ? "<span class='pill wp who'>Pact</span>" : x.who === "nato" ? "<span class='pill nato who'>NATO</span>" : "<span class='pill who'>Both</span>";
      h += "<li class='" + (ck ? "chk " : "") + (x.opt ? "opt" : "") + "'><input type='checkbox' data-i='" + i + "'" + (ck ? " checked" : "") + " aria-label='done'><div><div class='st'>" + who +
        (x.opt ? "<span class='pill opt who'>optional " + x.opt + "</span>" : "") + (x.g ? "<span class='pill who'>" + esc(x.g.join(", ")) + "</span>" : "") + (x.lma ? "<span class='pill who' title='Nations with Limited Military Abilities (15.3) operate only in these ** impulses and phases'>** LMA</span>" : "") + linkText(x.t) + "</div><div class='tools'>" + refs(x.r) +
        (x.c || []).map(function(c){ return chartA(c); }).join("") +
        (x.calc === "combat" ? " <button class='btn sm' data-go='combat'>Ground combat calculator</button>" : "") +
        (x.calc === "air" ? " <button class='btn sm' data-go='air'>Air war calculator</button>" : "") +
        (x.dice === "weather" ? " <button class='btn sm' data-dice='weather'>Roll weather, every theater in play</button><div class='small' data-out='weather'></div>" : "") +
        (x.dice === "maint" ? " <button class='btn sm' data-go='air'>Maintenance roller</button>" : "") + "</div></div></li>";
    });
    h += "</ul><div class='row' style='margin-top:12px'><button class='btn' id='stPrev'" + (st.stage === 0 && st.gt === 1 ? " disabled" : "") + ">&larr; Back</button><span class='spacer'></span>" +
      "<button class='btn primary' id='stNext'>" + (st.stage === SOP.length - 1 ? "Start turn " + (st.gt + 1) + " &rarr;" : "Next: " + esc(SOP[st.stage + 1].name) + " &rarr;") + "</button></div></div>";
    h += "<div class='card small muted'>Tick steps as you go; the tracker remembers where you are on this device. Steps for other games and optional rules that are switched off are hidden (change the game at the top). " +
      chartA("esop-1") + chartA("esop-2") + " <a class='cref' data-page='rules-42'>Expanded SoP in the rulebook</a> <button class='btn sm' id='turnReset'>Reset tracker</button></div>";
    el.innerHTML = h;
  }
  el.addEventListener("click", function(e){
    var t = e.target.closest("button,input"); if(!t) return;
    if(t.dataset.st != null){ st.stage = +t.dataset.st; save(); render(); return; }
    if(t.id === "gtMinus"){ st.gt = Math.max(1, st.gt - 1); save(); render(); return; }
    if(t.id === "gtPlus"){ st.gt++; save(); render(); return; }
    if(t.id === "warBtn"){ st.war = !st.war; save(); render(); return; }
    if(t.id === "allBtn"){ st.all = t.checked; save(); render(); return; }
    if(t.id === "stNext"){ if(st.stage < SOP.length - 1) st.stage++; else { st.stage = 0; st.gt++; st.done = {}; } save(); render(); window.scrollTo(0, 0); return; }
    if(t.id === "stPrev"){ if(st.stage > 0) st.stage--; else if(st.gt > 1){ st.gt--; st.stage = SOP.length - 1; } save(); render(); return; }
    if(t.id === "turnReset"){ if(confirmBox("Reset the turn tracker to turn 1?")){ st = {gt: 1, war: st.war, stage: 0, done: {}, all: st.all}; save(); render(); } return; }
    if(t.dataset.go){ show(t.dataset.go); return; }
    if(t.dataset.dice === "weather"){ var res = gameTheaters().map(rollWeather); el.querySelector("[data-out='weather']").innerHTML = res.map(function(r){ return "<div><b>" + esc(r.th) + "</b>: " + esc(r.txt) + " <span class='muted'>(rolled " + r.r + ")</span></div>"; }).join("") + (OPT["26"] ? "" : "<div class='muted'>Northern +2 DRM only with optional rule 26 on.</div>");
      logRoll("Weather", res.map(function(r){ return r.th + " " + r.txt; }).join("; ")); return; }
    if(t.dataset.i != null && t.type === "checkbox"){ var S = SOP[st.stage], d = st.done[S.id] = st.done[S.id] || [], i = +t.dataset.i, k = d.indexOf(i); if(t.checked && k < 0) d.push(i); if(!t.checked && k >= 0) d.splice(k, 1); save(); t.closest("li").classList.toggle("chk", t.checked); }
  });
  render(); MODEW.push(render);
};

/* =================== GROUND COMBAT =================== */
/* Odds levels as integers: 1:1 = 0, 1.5:1 = 1, n:1 = n (n >= 2), 1:n = -(n-1). CRT columns 1:5 (-4) .. 10:1 (10). */
function oddsLab(L){ return L >= 2 ? L + ":1" : L === 1 ? "1½:1" : L === 0 ? "1:1" : "1:" + (1 - L); }
function initialOdds(a, d){ if(!(d > 0)) return null; var q = a / d; if(q >= 2) return Math.floor(q + 1e-9); if(q >= 1.5) return 1; if(q >= 1) return 0; if(!(a > 0)) return -99; return -(Math.ceil(d / a - 1e-9) - 1); }
var CCOL = ["1:5","1:4","1:3","1:2","1:1","1½:1","2:1","3:1","4:1","5:1","6:1","7:1","8:1","9:1","10:1"];
var CRT = [
 ["E/—","4D/—","4D/—","2D/—","2D/—","2D/—","D/—","D/D","D/D","—/R","—/DR","—/2DR","D/3DR","—/4DR","—/E"],
 ["E/—","4D/—","3D/—","2D/—","2D/—","D/—","D/D","D/D","—/R","—/DR","—/2DR","D/3DR","D/4DR","—/4DR","—/E"],
 ["4D/—","3D/—","2D/—","2D/—","D/—","D/D","D/D","—/R","—/DR","—/2DR","D/3DR","D/4DR","—/4DR","—/4DR","—/E"],
 ["3D/—","2D/—","2D/—","D/—","D/D","D/D","—/R","—/DR","—/2DR","D/3DR","D/4DR","—/4DR","D/E","—/E","—/E"],
 ["3D/—","2D/—","D/—","D/D","D/D","—/R","—/DR","—/2DR","D/3DR","D/4DR","—/4DR","D/E","—/E","—/E","—/E"],
 ["2D/—","D/—","D/D","D/D","—/R","—/DR","—/2DR","EX","EX","EX","D/E","—/E","—/E","—/E","—/E"]];
/* half: classes halved when ATTACKING INTO the hex; mod = odds levels; air = air missions halved; only = who may attack */
var HEX = [
 {k:"clear", t:"Clear / Rough / Sand", mod:0},
 {k:"woods", t:"Woods", mod:0, half:["airmob"], air:1},
 {k:"wr", t:"Woods + Rough", mod:-1, half:["airmob"], air:1},
 {k:"swamp", t:"Swamp", mod:0, half:["mech"]},
 {k:"pass", t:"Mountain Pass", mod:-2, pass:1},
 {k:"mtn", t:"Mountain", mod:-2, only:1},
 {k:"wclear", t:"Wilderness-Clear / -Rough / -Sand", mod:0, wild:1},
 {k:"wwoods", t:"Wilderness-Woods", mod:0, half:["airmob"], air:1, wild:1},
 {k:"wwr", t:"Wilderness-Woods + Rough", mod:-1, half:["airmob"], air:1, wild:1},
 {k:"wswamp", t:"Wilderness-Swamp", mod:0, half:["mech"], wild:1},
 {k:"minor", t:"Minor City", mod:-1},
 {k:"major", t:"Major City", mod:-2, city:1}];
var SIDE = [
 {k:"none", t:"No hexside feature"},
 {k:"minriv", t:"Minor River", allmod:-1},
 {k:"majriv", t:"Major River (or the Bosporus)", allmod:-1, halfExcept:"airmob"},
 {k:"sea", t:"Full Sea or Lake hexside", amphOnly:1},
 {k:"bridge", t:"Bridge (bridged sea/lake hexside)", amphOnly:1}];
var HEXB = {}, SIDEB = {}; HEX.forEach(function(t){ HEXB[t.k] = t; }); SIDE.forEach(function(t){ SIDEB[t.k] = t; });
var CLS = [["mech","Mech"],["mot","Motorized"],["airmob","Airmobile"],["leg","Leg"]];
function roundHalfUp(x){ return Math.floor(x + 0.5); }
TABS.combat = function(el){
  var st = store.get("combat", null) || {aside: "pact", att: [{a: 6, p: 5, d: 0, cls: "mech", mtn: false, amph: false, x: false, oos: false, iso: false, dem: false, ch: false}], def: [{s: 4, p: 6, d: 0, iso: false, dem: false, ch: false}],
    hex: "clear", side: "none", gaA: 0, gaAh: 0, gaD: 0, gaDh: 0, other: 0, roll: null};
  function save(){ store.set("combat", st); }
  function sel(v, opts, attrs){ return "<select " + attrs + ">" + opts.map(function(o){ return "<option value='" + o[0] + "'" + (o[0] === v ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>"; }
  function cb(attrs, on, lab){ return "<label class='chk'><input type='checkbox' " + attrs + (on ? " checked" : "") + "> " + lab + "</label>"; }
  function form(){
    var chem = !!OPT["24"], sd = st.side !== "none";
    var h = "<div class='card row'><span>Attacker is</span>" + sel(st.aside, [["pact","Warsaw Pact"],["nato","NATO"]], "id='aside'") +
      "<span class='small muted'>Attacking is voluntary; units attack once per phase, all units in the hex defend together " + refA("6.2.4") + ". Max stacking points from one hex = the defender hex's stacking limit " + refA("6.2.5") + ".</span></div>";
    h += "<div class='grid'><div class='card'><div class='side-h'><h3>Attacking units</h3><span class='spacer'></span><button class='btn sm' id='addA'>+ unit</button></div>";
    st.att.forEach(function(u, i){
      h += "<div class='stack'><div class='line'><b class='small'>A" + (i + 1) + "</b><span class='spacer'></span>" + (st.att.length > 1 ? "<button class='btn sm' data-rma='" + i + "'>Remove</button>" : "") + "</div><div class='line'>" +
        "<label class='f'>Attack<input type='number' min='0' step='1' data-a='" + i + "' data-k='a' value='" + u.a + "'></label>" +
        "<label class='f'>Proficiency<input type='number' min='0' max='9' data-a='" + i + "' data-k='p' value='" + u.p + "'></label>" +
        "<label class='f'>Disruptions<input type='number' min='0' max='9' data-a='" + i + "' data-k='d' value='" + u.d + "'></label>" +
        "<label class='f'>Mobility class" + sel(u.cls, CLS, "data-a='" + i + "' data-k='cls'") + "</label></div><div class='line'>" +
        cb("data-a='" + i + "' data-k='oos'", u.oos, "Unsupplied") + cb("data-a='" + i + "' data-k='iso'", u.iso, "Isolated") + cb("data-a='" + i + "' data-k='dem'", u.dem, "Demoralized") +
        cb("data-a='" + i + "' data-k='mtn'", u.mtn, "Mountain unit") + cb("data-a='" + i + "' data-k='amph'", u.amph, "Amphibious unit") +
        (sd ? cb("data-a='" + i + "' data-k='x'", u.x, "Attacks across the hexside") : "") + (chem ? cb("data-a='" + i + "' data-k='ch'", u.ch, "Chemical (C)") : "") +
        "<span class='out' data-aout='" + i + "'></span></div></div>";
    });
    h += "</div><div class='card'><div class='side-h'><h3>Defending units</h3><span class='spacer'></span><button class='btn sm' id='addD'>+ unit</button></div>";
    st.def.forEach(function(u, i){
      h += "<div class='stack'><div class='line'><b class='small'>D" + (i + 1) + "</b><span class='spacer'></span>" + (st.def.length > 1 ? "<button class='btn sm' data-rmd='" + i + "'>Remove</button>" : "") + "</div><div class='line'>" +
        "<label class='f'>Defense<input type='number' min='0' step='1' data-d='" + i + "' data-k='s' value='" + u.s + "'></label>" +
        "<label class='f'>Proficiency<input type='number' min='0' max='9' data-d='" + i + "' data-k='p' value='" + u.p + "'></label>" +
        "<label class='f'>Disruptions<input type='number' min='0' max='9' data-d='" + i + "' data-k='d' value='" + u.d + "'></label></div><div class='line'>" +
        cb("data-d='" + i + "' data-k='iso'", u.iso, "Isolated") + cb("data-d='" + i + "' data-k='dem'", u.dem, "Demoralized") + (chem ? cb("data-d='" + i + "' data-k='ch'", u.ch, "Chemical (C)") : "") + "</div></div>";
    });
    h += "<h3>Defender's hex " + chartA("terrain-effects", "TEC") + "</h3><div class='row'>" + sel(st.hex, HEX.map(function(t){ return [t.k, t.t]; }), "id='hex'") + sel(st.side, SIDE.map(function(t){ return [t.k, t.t]; }), "id='side'") + "</div>" +
      "<h3>Ground attack missions " + refA("9.5.2") + "</h3><div class='row'>" +
      "<label class='f'>Attacker's GA rating<input type='number' min='0' max='9' id='gaA' value='" + st.gaA + "'></label><label class='f'>H results on it<input type='number' min='0' max='3' id='gaAh' value='" + st.gaAh + "'></label>" +
      "<label class='f'>Defender's GA rating<input type='number' min='0' max='9' id='gaD' value='" + st.gaD + "'></label><label class='f'>H results on it<input type='number' min='0' max='3' id='gaDh' value='" + st.gaDh + "'></label></div>" +
      "<p class='small muted'>Only for missions that survived air combat and air defense fire (0 = none or aborted). Use the overcast-adjusted rating " + refA("14.2.1") + "; woods halving is applied here " + refA("9.9") + ".</p>" +
      "<div class='row'><label class='f'>Other odds levels (+ for attacker)<input type='number' step='1' id='other' value='" + st.other + "'></label></div></div></div>";
    h += "<div class='card'><div class='row'><button class='btn primary' id='rollC'>Roll 1d6 and resolve</button><label class='f'>or enter the die<input type='number' min='1' max='6' id='manual' value='" + (st.roll || "") + "'></label>" +
      "<span class='spacer'></span>" + chartA("combat-steps") + chartA("crt") + chartA("proficiency") + chartA("terrain-effects") + "</div><div id='cOut'></div></div>";
    el.innerHTML = h; calc();
  }
  function profOf(u){ return Math.max(0, num(u.p) - num(u.d) - (u.iso ? 1 : 0) - (u.dem ? 1 : 0)); }
  function calc(){
    var T = HEXB[st.hex] || HEX[0], S = SIDEB[st.side] || SIDE[0], why = [], warn = [], aTot = 0, aSide = st.aside === "pact" ? "Pact" : "NATO", dSide = st.aside === "pact" ? "NATO" : "Pact";
    st.att.forEach(function(u, i){
      var f = 1, notes = [];
      if(T.half && T.half.indexOf(u.cls) >= 0){ f *= .5; notes.push(T.t + " halves " + (u.cls === "airmob" ? "airmobile" : "mech class") + " units"); }
      if(S.halfExcept && u.x && u.cls !== S.halfExcept){ f *= .5; notes.push("across a major river"); }
      if(S.amphOnly && u.x){ if(u.amph || u.cls === "airmob"){ f *= .5; notes.push("across sea/lake/bridge"); } else warn.push("A" + (i + 1) + " may not attack across a " + S.t.toLowerCase() + " (only amphibious and airmobile units) " + refA("6.2.1") + "."); }
      if(u.oos){ f *= .5; notes.push("unsupplied"); }
      if(T.only && !(u.mtn || u.cls === "airmob")) warn.push("A" + (i + 1) + " can't attack into a mountain hex: only airmobile and mountain units may " + refA("6.2.2") + ".");
      if(T.pass && !(u.mtn || u.cls === "airmob")) warn.push("A" + (i + 1) + " may attack into a mountain pass only through a pass hexside " + refA("6.2.2") + ".");
      if(u.dem) warn.push("A" + (i + 1) + " is demoralized: units of a demoralized nation may not attack at all " + refA("17.4.1") + ".");
      var v = num(u.a) * f; aTot += v; var o = el.querySelector("[data-aout='" + i + "']"); if(o) o.textContent = "= " + fr(v) + (f !== 1 ? " (×" + fr(f) + ": " + notes.join(", ") + ")" : "") + ", prof " + profOf(u);
      if(f !== 1) why.push("A" + (i + 1) + ": attack " + num(u.a) + " × " + fr(f) + " = " + fr(v) + " (" + notes.join(", ") + ") " + refA("6.3.1") + ".");
    });
    if(T.wild) why.push("Wilderness: only units that may move into wilderness may attack into it " + refA("6.2.3") + " (overland, light mech, airmobile, leg; see the TEC).");
    var dTot = st.def.reduce(function(s, u){ return s + num(u.s); }, 0);
    why.push("Total modified attack " + fr(aTot) + " vs total defense " + fr(dTot) + " " + refA("6.3.2") + ".");
    var out = $("cOut"); if(!out) return;
    if(!(dTot > 0)){ out.innerHTML = "<p class='muted'>Enter the defending units' defense strengths.</p>"; return; }
    var L0 = initialOdds(aTot, dTot);
    if(L0 === -99){ out.innerHTML = "<p class='muted'>Attack strength is 0: the odds are below anything on the table (resolved at 1:5).</p>"; L0 = -4; }
    why.push("Initial odds " + (+(aTot / dTot).toFixed(2)) + " : 1, rounded down in the defender's favor to " + oddsLab(L0) + " " + refA("6.3.3") + ".");
    var mod = 0;
    if(T.mod){ mod += T.mod; why.push(T.t + ": " + T.mod + " odds level" + (Math.abs(T.mod) > 1 ? "s" : "") + " " + refA("6.3.4.1") + "."); }
    if(S.allmod){ var allX = st.att.every(function(u){ return u.x; }); if(allX){ mod += S.allmod; why.push(S.t + ": all attackers across, " + S.allmod + " odds level " + refA("6.3.4.1") + "."); } else if(st.att.some(function(u){ return u.x; })) why.push(S.t + ": not every attacker is across, so no odds modifier" + (st.side === "minriv" ? " (the TEC says just 'if attackers are across'; this app reads it like the major river, all attackers)" : "") + "."); }
    var pa = st.att.reduce(function(s, u){ return s + profOf(u); }, 0) / st.att.length, pd = st.def.reduce(function(s, u){ return s + profOf(u); }, 0) / st.def.length, diff = Math.abs(pa - pd);
    var pm = diff <= 0 ? 0 : diff < 2 ? 1 : diff < 4 ? 2 : diff < 6 ? 3 : 4; if(pa < pd) pm = -pm;
    why.push("Average proficiency: attacker " + fr(pa) + ", defender " + fr(pd) + " (after disruption, isolation, demoralization) → " + (pm ? sgn(pm) + " odds level" + (Math.abs(pm) > 1 ? "s" : "") : "no modifier") + " " + refA("6.3.4.2") + ".");
    mod += pm;
    function ga(r, hh){ r = num(r); if(!(r > 0)) return 0; var n = num(hh) + (T.air ? 1 : 0); return n ? roundHalfUp(r / Math.pow(2, n)) : r; }
    var gA = ga(st.gaA, st.gaAh), gD = ga(st.gaD, st.gaDh);
    if(gA){ mod += gA; why.push(aSide + " ground attack mission: +" + gA + (T.air || num(st.gaAh) ? " (rating " + num(st.gaA) + " halved" + (T.air ? ", woods" : "") + (num(st.gaAh) ? ", " + num(st.gaAh) + " H" : "") + ", .5 rounds up)" : "") + " " + refA("9.5.2") + "."); }
    if(gD){ mod -= gD; why.push(dSide + " ground attack mission: −" + gD + (T.air || num(st.gaDh) ? " (halved" + (T.air ? ", woods" : "") + (num(st.gaDh) ? ", " + num(st.gaDh) + " H" : "") + ")" : "") + " " + refA("9.5.2") + "."); }
    if(num(st.other)){ mod += num(st.other); why.push("Other odds modifiers: " + sgn(num(st.other)) + "."); }
    var L = L0 + mod, col = Math.max(-4, Math.min(10, L)) + 4;
    why.push("Final odds " + oddsLab(L) + (L > 10 ? " → resolved as 10:1" : L < -4 ? " → resolved as 1:5" : "") + " " + refA("6.4") + ".");
    var h = (warn.length ? "<div class='banner'>" + warn.join("<br>") + "</div>" : "") +
      "<div class='row' style='margin-top:10px'><span class='big'>" + CCOL[col] + "</span><span>column (initial " + oddsLab(L0) + ", net modifier " + sgn(mod) + ")</span></div>";
    h += "<div class='tw' style='margin-top:8px'><table><tr><th>1d6</th>" + CCOL.map(function(c, i){ return "<th class='" + (i === col ? "colhit" : "") + "'>" + c + "</th>"; }).join("") + "</tr>" +
      CRT.map(function(r, ri){ return "<tr class='" + (st.roll === ri + 1 ? "rowhit" : "") + "'><td>" + (ri + 1) + "</td>" + r.map(function(v, i){ return "<td class='" + (i === col ? "colhit" : "") + "'>" + v + "</td>"; }).join("") + "</tr>"; }).join("") + "</table></div>";
    if(st.roll){
      var res = CRT[st.roll - 1][col], parts = res === "EX" ? ["EX", "EX"] : res.split("/"), notes = [];
      function dis(code){ if(code === "—") return 0; if(code === "E") return 99; var m = /^(\d?)D/.exec(code); return m ? (m[1] ? +m[1] : 1) : 0; }
      var ad = parts[0] === "EX" ? 1 : dis(parts[0]), dd = parts[1] === "EX" ? 99 : dis(parts[1]), retreat = /R$/.test(parts[1]);
      var chem = OPT["24"], aCh = st.att.some(function(u){ return u.ch; }), dCh = st.def.some(function(u){ return u.ch; });
      h += "<div class='result " + (dd > ad || retreat ? "pass" : ad > dd ? "fail" : "mid") + "'><div class='small muted'>Die " + st.roll + " on " + CCOL[col] + "</div><div class='code'>" + res + "</div><div class='small'>Left of the slash = attacker, right = defender " + refA("6.5") + ".</div></div>";
      if(res === "EX"){ notes.push("Exchange: all defenders are eliminated. The attacker eliminates attacking units whose total <b>printed</b> attack strength is at least " + fr(dTot) + " (the defenders' defense strength); surviving attackers take 1 disruption each " + refA("6.5") + "."); }
      else {
        if(ad === 99) notes.push("Attacker: all attacking units eliminated.");
        else if(ad) notes.push("Attacker: every attacking unit takes " + ad + " disruption" + (ad > 1 ? "s" : "") + ".");
        if(dd === 99) notes.push("Defender: all defending units eliminated.");
        else if(dd) notes.push("Defender: every defending unit takes " + dd + " disruption" + (dd > 1 ? "s" : "") + ".");
        if(retreat) notes.push("Defender retreats two hexes (priorities: avoid strike markers, enemy ZOC (+1 disruption per hex), overstacking; each hex farther away). Can't retreat the full distance: stays and takes 4 disruptions " + refA("6.7") + "." + (T.city ? " In a major city the defender may ignore the retreat " + refA("6.7.2") + "." : ""));
      }
      if(chem && (aCh || dCh)){
        if(aCh && !st.def.every(function(u){ return u.ch; })) notes.push("Chemical warfare: defending units without chemical ability take 1 extra disruption " + refA("24.2") + ".");
        if(dCh && !st.att.every(function(u){ return u.ch; })) notes.push("Chemical warfare: attacking units without chemical ability take 1 extra disruption " + refA("24.2") + ".");
        if(!dCh && ad) notes.push("Defenders have no chemical units: the attacker's result is one disruption less (a single D: roll 1d6, 1-3 cancels it) " + refA("24.2") + ".");
        if(!aCh && dd && dd < 99) notes.push("Attackers have no chemical units: the defender's result is one disruption less (a single D: roll 1d6, 1-3 cancels it) " + refA("24.2") + ".");
      }
      var elim = [];
      if(ad && ad < 99) st.att.forEach(function(u, i){ if(num(u.d) + ad >= num(u.p)) elim.push("A" + (i + 1)); });
      if(dd && dd < 99) st.def.forEach(function(u, i){ if(num(u.d) + dd >= num(u.p)) elim.push("D" + (i + 1)); });
      if(elim.length) notes.push("Eliminated by disruption (total disruptions ≥ printed proficiency): <b>" + elim.join(", ") + "</b> " + refA("6.6.2") + ".");
      if(dd === 99 || retreat || res === "EX") notes.push("If the hex is empty, at least one attacker must advance into it; others may advance 1-2 hexes (1 only into the terrain the TEC limits, or across a major river) " + refA("6.8") + ".");
      h += "<ul class='why'>" + notes.map(function(w){ return "<li>" + w + "</li>"; }).join("") + "</ul>";
    }
    h += "<h3>How it was worked out</h3><ul class='why'>" + why.map(function(w){ return "<li>" + w + "</li>"; }).join("") + "</ul>" +
      "<p class='note'>Defense strengths are never modified; attack strengths are halved for terrain and supply (cumulative, fractions kept). Nuclear artillery disruptions (" + refA("23.3.1") + ") change proficiency: add them to the units' disruptions before rolling.</p>";
    out.innerHTML = h;
  }
  el.addEventListener("input", function(e){
    var t = e.target, v = t.type === "checkbox" ? t.checked : t.value;
    if(t.dataset.a != null){ st.att[+t.dataset.a][t.dataset.k] = t.type === "number" ? num(v) : v; }
    else if(t.dataset.d != null){ st.def[+t.dataset.d][t.dataset.k] = t.type === "number" ? num(v) : v; }
    else if(t.id === "manual"){ var n = Math.round(num(v)); st.roll = n >= 1 && n <= 6 ? n : null; }
    else if(t.id){ st[t.id] = t.type === "number" ? num(v) : v; if(t.id === "side"){ save(); form(); return; } }
    save(); calc();
  });
  el.addEventListener("click", function(e){
    var t = e.target.closest("button"); if(!t) return;
    if(t.id === "addA"){ st.att.push({a: 4, p: 5, d: 0, cls: "mech", mtn: false, amph: false, x: false, oos: false, iso: false, dem: false, ch: false}); save(); form(); }
    else if(t.id === "addD"){ st.def.push({s: 4, p: 5, d: 0, iso: false, dem: false, ch: false}); save(); form(); }
    else if(t.dataset.rma != null){ st.att.splice(+t.dataset.rma, 1); save(); form(); }
    else if(t.dataset.rmd != null){ st.def.splice(+t.dataset.rmd, 1); save(); form(); }
    else if(t.id === "rollC"){ st.roll = d6(); $("manual").value = st.roll; spin($("hdrDieVal"), st.roll); logRoll("Ground combat", st.roll); save(); calc(); }
  });
  form(); MODEW.push(form);
};

/* =================== AIR WAR =================== */
/* Air Combat Table [9.7]: die 1..7 (7 = 6+1 in round two) x air superiority rating 1..5 */
var ACT = [["—","—","—","—","H"],["—","—","—","H","A"],["—","—","H","A","SH"],["—","H","A","SH","SH"],["H","A","SH","SH","SX"],["A","SH","SH","SX","SX"],["SX","SX","SX","SX","SX"]];
/* Air Defense Fire Table [9.8]: die 1..7 (AA gets +1 in enemy ZOC) x GA, S/I, RC, LS, AA */
var ADF = {GA: ["—","—","—","—","A","SH","SH"], SI: ["—","—","—","—","H","A","A"], RC: ["—","—","—","—","A","SH","SH"], LS: ["—","—","—","—","—","A","A"], AA: ["—","—","—","—","AD","A2D","A2D"]};
var ADFN = {GA: "Ground attack", SI: "Strike/interdiction", RC: "Runway cratering", LS: "Logistical strike", AA: "Airborne assault"};
var RESN = {"—": "No effect", H: "Halved: rating halved for the rest of the turn", A: "Aborted: returns to the flown box", SH: "Shot down and halved: goes to the shot-down box at the end of the round, rating halved", SX: "Shot down immediately",
  AD: "Aborted and disrupted: returns to its start hex with 1 disruption, can't otherwise move or attack this phase", A2D: "Aborted and disrupted twice: returns with 2 disruptions"};
function rollN(n){ var a = []; for(var i = 0; i < n; i++) a.push(d6()); return a; }
TABS.air = function(el){
  var st = store.get("air", {ac: {rat: 3, rd: 1}, ad: {m: "GA", zoc: false}, hv: {r: 3, aw: false, wx: "clear", h: 0}, si: {r: 2, n: 2}, ls: {r: 2}, rc: {r: 2}, mt: {r: 4, n: 3}, sf: {t: 2, bsf: false}});
  function save(){ store.set("air", st); }
  function sel(id, v, opts){ return "<select data-m='" + id + "'>" + opts.map(function(o){ return "<option value='" + o[0] + "'" + (String(o[0]) === String(v) ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>"; }
  function inp(id, v, lab, mn, mx){ return "<label class='f'>" + lab + "<input type='number' min='" + mn + "' max='" + mx + "' data-m='" + id + "' value='" + v + "'></label>"; }
  function card(id, title, ch, ref, body, btn){ return "<div class='card'><h2>" + title + " " + refA(ref) + " " + (ch ? chartA(ch, "chart") : "") + "</h2>" + body + "<div class='row' style='margin-top:8px'><button class='btn primary' data-roll='" + id + "'>" + (btn || "Roll") + "</button></div><div data-out='" + id + "' style='margin-top:6px'></div></div>"; }
  function render(){
    var h = "<div class='grid'>";
    h += card("ac", "Air combat", "air-combat", "9.7",
      "<div class='row'>" + inp("ac.rat", st.ac.rat, "Firing unit's air superiority rating (after halving)", 0, 5) + "<label class='f'>Round" + sel("ac.rd", st.ac.rd, [[1, "First round (air superiority vs air superiority)"], [2, "Second round (+1, vs strike/GA units)"]]) + "</label></div>" +
      "<p class='small muted'>Highest rating fires first; equal ratings fire simultaneously. Two results on one unit combine (two H = quartered; SH + A in round two = SX) " + refA("9.7.3") + ". Stealth F-19/F-117 must be detected first.</p>", "Roll 1d6");
    h += card("ad", "Air defense fire", "air-defense", "9.8",
      "<div class='row'><label class='f'>Mission" + sel("ad.m", st.ad.m, Object.keys(ADFN).map(function(k){ return [k, ADFN[k]]; })) + "</label>" +
      "<label class='chk'><input type='checkbox' data-m='ad.zoc'" + (st.ad.zoc ? " checked" : "") + "> Airborne assault landing in an enemy ZOC (+1) " + refA("12.4.2") + "</label></div>", "Roll 1d6");
    h += card("st", "Stealth detection (F-19 / F-117)", null, "9.12.1", "<p class='small muted'>Roll whenever the Pact fires at a stealth unit, in air combat or air defense fire. 1-3 undetected (can't be fired on), 4-6 detected.</p>", "Roll 1d6");
    h += "<div class='card'><h2>Rating after weather and hits " + refA("14.2") + " " + refA("9.7.3") + "</h2><div class='row'>" + inp("hv.r", st.hv.r, "Printed rating", 0, 9) +
      "<label class='chk'><input type='checkbox' data-m='hv.aw'" + (st.hv.aw ? " checked" : "") + "> All-weather (circled)</label>" +
      "<label class='f'>Weather" + sel("hv.wx", st.hv.wx, [["clear","Clear"],["over","Overcast"],["storm","Storm"],["severe","Severe storm"]]) + "</label>" +
      inp("hv.h", st.hv.h, "Other halvings (H, SH, woods)", 0, 4) + "</div><div data-out='hv' style='margin-top:6px'></div></div>";
    h += card("si", "Strike/interdiction damage", null, "9.5.3.2",
      "<div class='row'>" + inp("si.r", st.si.r, "Strike rating (final)", 0, 9) + inp("si.n", st.si.n, "Ground units in the hex", 1, 12) + "</div><p class='small muted'>Each unit is attacked: roll the strike rating in dice, each 5 or 6 = 1 disruption. Leave a strike marker of that value in the hex for a full turn; units entering it are attacked too and lose 1 MP per hit.</p>", "Roll the strike");
    h += card("ls", "Logistical strike", null, "9.5.3.1.1", "<div class='row'>" + inp("ls.r", st.ls.r, "Strike rating (final)", 0, 9) + "</div><p class='small muted'>Roll the strike rating in dice, total ÷ 2 rounded down = enemy stacking points unsupplied in that theater.</p>", "Roll the strike");
    h += card("rc", "Runway cratering", null, "9.5.3.1.2", "<div class='row'>" + inp("rc.r", st.rc.r, "Strike rating (final)", 0, 9) + "</div><p class='small muted'>Each 4 or 5 = 1 crater; each 6 = 1 air unit destroyed on the runway (taken at random from the available box next maintenance phase).</p>", "Roll the strike");
    h += card("mt", "Maintenance rolls", null, "9.2", "<div class='row'>" + inp("mt.r", st.mt.r, "Maintenance rating", 0, 6) + inp("mt.n", st.mt.n, "Units with that rating in the flown box", 1, 30) + "</div><p class='small muted'>Roll ≤ rating: back to the available box.</p>", "Roll maintenance");
    h += card("sf", "Sixth Fleet withdrawal", null, "9.12.3", "<div class='row'>" + inp("sf.t", st.sf.t, "War turn", 2, 20) + "<label class='chk'><input type='checkbox' data-m='sf.bsf'" + (st.sf.bsf ? " checked" : "") + "> Black Sea Fleet has sortied (−1)</label></div>", "Roll 1d6");
    h += "<div class='card'><h2>Air tables</h2>" + ["air-combat", "air-defense", "weather", "nuclear-war", "unit-id"].map(function(c){ return chartA(c); }).join("") +
      "<h3>Mission sequencing</h3><ul class='why'><li>Strikes " + refA("9.6.1") + ": Pact strikes + escorts, NATO intercepts; NATO strikes + escorts, Pact intercepts.</li><li>Ground attack " + refA("9.6.2") + ": Pact GA + top cover, NATO GA + top cover, then Pact top cover if it sent nothing in step 1.</li><li>Air superiority in a theater = 2 units per air superiority mission, otherwise 1 " + refA("9.4") + ".</li></ul></div>";
    el.innerHTML = h + "</div>"; info();
  }
  function info(){
    var o = el.querySelector("[data-out='hv']"); if(!o) return;
    var r = num(st.hv.r), lines = [];
    if(st.hv.wx === "severe"){ o.innerHTML = pillOut(false, "No missions at all in severe storms") + " " + refA("14.2.3"); return; }
    if(st.hv.wx === "storm" && !st.hv.aw){ o.innerHTML = pillOut(false, "Storm: only all-weather ratings may fly") + " " + refA("14.2.2"); return; }
    if(st.hv.wx === "over" && !st.hv.aw){ r = Math.floor(r / 2); lines.push("Overcast halves it first, fractions down: " + r); }
    var n = num(st.hv.h); if(n && r > 0){ var x = r / Math.pow(2, n); r = roundHalfUp(x); lines.push(n + " halving" + (n > 1 ? "s" : "") + ": " + fr(x) + " rounds to " + r + " (.5 up)"); }
    o.innerHTML = pillOut(r > 0 ? true : false, "Final rating " + r + (r > 0 ? "" : ": can't fly that mission")) + (lines.length ? "<div class='small muted'>" + lines.join("; ") + "</div>" : "");
  }
  function out(id, html){ var o = el.querySelector("[data-out='" + id + "']"); if(o) o.innerHTML = html; }
  el.addEventListener("input", function(e){ var t = e.target, k = t.dataset.m; if(!k) return; var p = k.split("."), v = t.type === "checkbox" ? t.checked : t.type === "number" ? num(t.value) : (/^\d+$/.test(t.value) ? +t.value : t.value); st[p[0]][p[1]] = v; save(); info(); });
  el.addEventListener("click", function(e){
    var b = e.target.closest("[data-roll]"); if(!b) return; var id = b.dataset.roll;
    if(id === "ac"){ var r = num(st.ac.rat), d = d6(), m = d + (st.ac.rd == 2 ? 1 : 0); spin($("hdrDieVal"), d); if(r < 1){ out(id, pillOut(false, "Rating 0: can't fire")); return; }
      var res = ACT[Math.min(7, m) - 1][Math.min(5, r) - 1]; out(id, pillOut(res === "—" ? false : true, "Rolled " + d + (m !== d ? "+1=" + m : "") + " at rating " + r + ": " + res) + "<div class='small'>" + RESN[res] + "</div>"); logRoll("Air combat r" + r, d + " → " + res); }
    else if(id === "ad"){ var d2 = d6(), m2 = d2 + (st.ad.m === "AA" && st.ad.zoc ? 1 : 0), res2 = ADF[st.ad.m][Math.min(7, m2) - 1]; spin($("hdrDieVal"), d2);
      out(id, pillOut(res2 === "—" ? true : false, "Rolled " + d2 + (m2 !== d2 ? "+1=" + m2 : "") + " vs " + ADFN[st.ad.m] + ": " + res2) + "<div class='small'>" + RESN[res2] + (res2 === "H" || res2 === "SH" ? "; the mission is performed at half rating" : "") + "</div>"); logRoll("Air defense " + st.ad.m, d2 + " → " + res2); }
    else if(id === "st"){ var d3 = d6(); spin($("hdrDieVal"), d3); out(id, pillOut(d3 <= 3 ? null : true, "Rolled " + d3 + ": " + (d3 <= 3 ? "not detected, may not be fired on" : "detected, fire normally"))); logRoll("Stealth detection", d3); }
    else if(id === "si"){ var n = Math.max(1, num(st.si.n)), r4 = num(st.si.r), rows = [];
      for(var u = 0; u < n; u++){ var rr = rollN(r4), hits = rr.filter(function(x){ return x >= 5; }).length; rows.push("<div>Unit " + (u + 1) + ": " + (rr.join(" ") || "no dice") + " → <b>" + hits + " disruption" + (hits === 1 ? "" : "s") + "</b></div>"); }
      out(id, rows.join("") + "<div class='small muted'>Place a strike marker of " + r4 + " in the hex.</div>"); logRoll("Strike/interdiction ×" + n, "rating " + r4); }
    else if(id === "ls"){ var a = rollN(num(st.ls.r)), s = a.reduce(function(x, y){ return x + y; }, 0); out(id, pillOut(true, a.join(" + ") + " = " + s + " → " + Math.floor(s / 2) + " stacking points unsupplied")); logRoll("Logistical strike", s + " → " + Math.floor(s / 2) + " SP"); }
    else if(id === "rc"){ var c = rollN(num(st.rc.r)), cr = c.filter(function(x){ return x === 4 || x === 5; }).length, ds = c.filter(function(x){ return x === 6; }).length; out(id, pillOut(true, c.join(" ") + " → " + cr + " crater" + (cr === 1 ? "" : "s") + ", " + ds + " destroyed on runway")); logRoll("Runway cratering", cr + " craters, " + ds + " destroyed"); }
    else if(id === "mt"){ var m3 = rollN(Math.max(1, num(st.mt.n))), ok = m3.filter(function(x){ return x <= num(st.mt.r); }).length; out(id, pillOut(true, m3.join(" ") + " → " + ok + " of " + m3.length + " to the available box")); logRoll("Maintenance r" + num(st.mt.r), ok + "/" + m3.length); }
    else if(id === "sf"){ var t = num(st.sf.t), d5 = d6(), m5 = d5 - (st.sf.bsf ? 1 : 0), need = t >= 5 ? 2 : 1, gone = t >= 2 && m5 <= need; spin($("hdrDieVal"), d5);
      out(id, t < 2 ? pillOut(null, "No check on War Turn 1") : pillOut(gone ? false : true, "Rolled " + d5 + (st.sf.bsf ? "−1=" + m5 : "") + " vs " + need + " or less: " + (gone ? "the F-14 is withdrawn" : "the F-14 stays"))); logRoll("Sixth Fleet withdrawal", d5); }
  });
  render();
};

/* =================== RULES =================== */
var RIDX = null;
function rankRules(q, filt, list){
  var idx = list ? list.map(function(s){ return {s: s, t: (s.n + " " + s.t).toLowerCase(), x: s.x.join(" ").toLowerCase()}; }) : (RIDX || (RIDX = R.map(function(s){ return {s: s, t: (s.n + " " + s.t).toLowerCase(), x: s.x.join(" ").toLowerCase()}; })));
  q = q.toLowerCase(); var words = q.split(/\s+/).filter(function(w){ return w.length > 1 || /\d/.test(w); }), hits = [];
  if(!words.length) return hits;
  idx.forEach(function(e){
    if(filt && !filt(e.s)) return;
    var sc = 0, miss = 0; words.forEach(function(w){ var inT = e.t.indexOf(w) >= 0, c = e.x.split(w).length - 1; if(inT) sc += 10; sc += Math.min(c, 8); if(c === 0 && !inT) miss++; });
    if(miss > Math.floor(words.length / 3)) return; sc -= miss * 6;
    if(e.t.indexOf(q) >= 0) sc += 25; if(e.s.n === q) sc += 100; if(sc > 0) hits.push({e: e, sc: sc});
  });
  hits.sort(function(a, b){ return b.sc - a.sc || a.e.s.i - b.e.s.i; });
  return hits;
}
function resHtml(hits, words){
  return hits.slice(0, 40).map(function(hh){
    var s = hh.e.s, txt = s.x.join(" "), lo = txt.toLowerCase(), i = lo.indexOf(words[0]), sn = i < 0 ? txt.slice(0, 160) : (i > 60 ? "…" : "") + txt.slice(Math.max(0, i - 60), i + 140);
    sn = esc(sn); words.forEach(function(w){ sn = sn.replace(new RegExp("(" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"), "<mark>$1</mark>"); });
    return "<div class='res" + (inPlay(s.n) ? "" : " off") + "' data-n='" + s.n + "'><div class='t'>" + s.n + " " + esc(s.t) + tagHtml(s.n) + " <span class='small muted'>" + (s.b ? "PB " : "") + "p." + s.p + "</span></div><div class='small'>" + sn + "…</div></div>";
  }).join("");
}
function treeHtml(tops, cls){
  return tops.map(function(t){
    return "<details class='ch'" + (cls && cls(t) ? " open" : "") + "><summary class='" + (inPlay(t.n) ? "" : "off") + "'>" + esc(t.n + (t.b ? " " : ". ") + t.t) + tagHtml(t.n) + "</summary><ul>" + [t].concat(kids(t.n)).map(function(k){ var d = k.n.split(".").length - 1; return "<li data-r='" + k.n + "' class='" + (inPlay(k.n) ? "" : "off") + "' style='padding-left:" + (d * 14) + "px'><b>" + k.n + "</b> " + esc(k.t) + (k !== t && tagsOf(k.n) && tagsOf(k.n) !== tagsOf(t.n) && TAGRE.test(k.t) ? tagHtml(k.n) : "") + "</li>"; }).join("") + "</ul></details>";
  }).join("");
}
TABS.rules = function(el){
  el.innerHTML = "<div class='card'><input type='search' id='rq' placeholder='Search the rules, e.g. disruption, top cover, 6.3.4' autocomplete='off'>" +
    "<div class='row small' style='margin-top:6px'><label class='chk'><input type='checkbox' id='rAll'> Include rules not in play</label><label class='chk'><input type='checkbox' id='rPb'> Include the Playbook</label></div><div id='rres' style='margin-top:8px'></div></div>" +
    "<div class='card' id='rtree'></div>" +
    "<details class='card'><summary><b>Game Clarifications</b> <span class='small muted'>(" + ER.length + " entries, rulebook p.41)</span></summary><div id='errL'></div></details>";
  function drawTree(){
    $("rtree").innerHTML = "<h2>Rulebook contents <a class='cref' data-page='rules-1'>Page scans</a> <span class='small muted'>" + esc(gameText()) + "</span></h2>" + treeHtml(RB.filter(function(s){ return s.n.indexOf(".") < 0; }));
  }
  $("errL").innerHTML = ER.map(function(x){ return "<div class='errbox'><b>" + refA(x.n) + " " + esc(x.k) + "</b><div>" + linkText(x.x) + "</div></div>"; }).join("");
  $("rtree").addEventListener("click", function(e){ var li = e.target.closest("li[data-r]"); if(li) openRule(li.dataset.r); });
  var tm = null;
  $("rq").addEventListener("input", function(){ clearTimeout(tm); tm = setTimeout(search, 120); });
  $("rAll").addEventListener("change", search); $("rPb").addEventListener("change", search);
  $("rres").addEventListener("click", function(e){ var r = e.target.closest(".res"); if(r) openRule(r.dataset.n); });
  function search(){
    var q = $("rq").value.trim().toLowerCase(), o = $("rres"), all = $("rAll").checked, pb = $("rPb").checked; store.set("rq", q);
    if(q.length < 2){ o.innerHTML = ""; return; }
    if(/^\d{1,3}(\.\d{1,2})*\.?$/.test(q) && BYN[q.replace(/\.$/, "")]){ openRule(q.replace(/\.$/, "")); }
    var hits = rankRules(q, function(s){ return (pb || !s.b) && (all || inPlay(s.n)); }), words = q.split(/\s+/).filter(Boolean);
    o.innerHTML = hits.length ? "<div class='small muted'>" + hits.length + " section" + (hits.length === 1 ? "" : "s") + (all ? "" : " in play") + "</div>" + resHtml(hits, words) : "<p class='muted'>Nothing found" + (all ? "" : " in play") + ". Try fewer words" + (all ? "" : ", or tick Include rules not in play") + ".</p>";
  }
  drawTree(); MODEW.push(drawTree); MODEW.push(search);
  var last = store.get("rq", ""); if(last){ $("rq").value = last; search(); }
};

/* =================== PLAYBOOK (scenarios, setups, briefing books) =================== */
TABS.scen = function(el){
  el.innerHTML = "<div class='card'><h2>Playbook <a class='cref' data-page='pb-1'>Page scans</a></h2><p class='small muted'>Briefing books, scenarios, victory conditions and setups for each game. Setup lists read better on the page scans; every section has a page link.</p>" +
    "<input type='search' id='sq' placeholder='Search the Playbook, e.g. victory conditions, Berlin, Iraq' autocomplete='off'><div id='sres' style='margin-top:8px'></div></div><div class='card' id='pscen'></div><div class='card' id='ptree'></div>";
  function draw(){ var g = GB[GAME][3], sc = SCEN(), gi = genInfo(GAME); $("pscen").innerHTML = sc ? "<h2>" + esc(GB[GAME][1]) + ": " + esc(BYN[sc].t) + " " + refA(sc) + "</h2>" + sectionHtml(BYN[sc], true) + (gi ? "<p class='small'>Maps, special rules and victory points for every " + esc(GB[GAME][1]) + " scenario: " + refA(gi, gi + " General Information") + "</p>" : "") : "<p class='muted'>No scenarios listed for this game.</p>";
    $("ptree").innerHTML = "<h2>Contents <span class='small muted'>your game's chapter is open</span></h2>" + treeHtml(PB.filter(function(s){ return /^\d{3}$/.test(s.n); }), function(t){ return t.n === g; }); }
  $("ptree").addEventListener("click", function(e){ var li = e.target.closest("li[data-r]"); if(li) openRule(li.dataset.r); });
  $("sres").addEventListener("click", function(e){ var r = e.target.closest(".res"); if(r) openRule(r.dataset.n); });
  $("sq").addEventListener("input", function(){ var q = $("sq").value.trim().toLowerCase(); if(q.length < 2){ $("sres").innerHTML = ""; return; }
    var hits = rankRules(q, function(s){ return !!s.b; }); $("sres").innerHTML = hits.length ? resHtml(hits, q.split(/\s+/)) : "<p class='muted'>Nothing found.</p>"; });
  $("pscen").addEventListener("click", function(){});
  draw(); MODEW.push(draw);
};

/* =================== ASK =================== */
var CHAT = [], SAMPLE = null, ABUSY = false;
function apiKey(){ try{ return ["twra", "rsra", "nwra", "trlra", "gcacwra", "gtsra", "ocsra", "bcsra", "aslra"].map(function(p){ return localStorage.getItem(p + ":apikey"); }).filter(Boolean)[0] || ""; }catch(e){ return ""; } }
function mdHtml(t){
  var lines = String(t).split(/\n/), out = [], inL = false;
  function fmt(s){ return s.replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<i>$2</i>"); }
  lines.forEach(function(l){ var m = l.match(/^\s*[-*•]\s+(.*)$/);
    if(m){ if(!inL){ out.push("<ul>"); inL = true; } out.push("<li>" + fmt(m[1]) + "</li>"); return; }
    if(inL){ out.push("</ul>"); inL = false; } if(l.trim()) out.push("<p>" + fmt(l.replace(/^#+\s*/, "")) + "</p>"); });
  if(inL) out.push("</ul>"); return out.join("");
}
function findChart(q){ q = String(q).toLowerCase(); return CH.filter(function(c){ return c.id === q || c.t.toLowerCase() === q; })[0] || CH.filter(function(c){ return (c.t + " " + c.id).toLowerCase().indexOf(q) >= 0; })[0]; }
function citeChip(c){
  c = String(c).trim(); var m;
  if(BYN[c]) return refA(c);
  if((m = /^(?:clarification|gc)\s+(\d+(?:\.\d+)*)$/i.exec(c)) && ERB[m[1]]) return refA(m[1], "Clarification " + m[1]);
  if((m = /^chart\s+(.+)$/i.exec(c))){ var ch = findChart(m[1]); if(ch) return chartA(ch.id, ch.t); }
  return null;
}
function answerHtml(text){
  var keep = [];
  var t = esc(String(text)).replace(/\[([^\]\n]{1,90})\]/g, function(m, inner){
    var parts = inner.replace(/&amp;/g, "&").split(/\s*[;,]\s*/), any = false;
    var out = parts.map(function(p){ var h = citeChip(p); if(h){ any = true; return h; } return esc(p); });
    if(!any) return m; keep.push(out.join(" ")); return "\u0001" + (keep.length - 1) + "\u0001";
  });
  return mdHtml(t).replace(/\u0001(\d+)\u0001/g, function(m, i){ return keep[+i]; });
}
function ruleObj(cite, n){
  cite = String(cite || "").trim().replace(/^\[|\]$/g, ""); var m;
  if((m = /^(?:clarification|gc)\s+(\d+(?:\.\d+)*)$/i.exec(cite))){ var es = ERB[m[1]]; if(!es) return {cite: cite, note: "No clarification for that rule."};
    return {cite: "Clarification " + m[1], source: "Game Clarifications, rulebook p.41", text: es.map(function(e){ return e.k + ": " + e.x; }).join("\n\n")}; }
  var r = BYN[cite.replace(/\.$/, "")];
  if(!r) return {cite: cite, note: "No such rule or playbook section. Use search_rules."};
  var ks = kids(r.n), body = r.x.join("\n");
  if(ks.length && ks.length <= 14) body += "\n\n" + ks.map(function(k){ return k.n + " " + k.t + ": " + k.x.join("\n"); }).join("\n\n");
  var o = {cite: r.n, title: r.t, source: r.b ? "Playbook page " + r.p : "Rulebook page " + r.p, text: body.slice(0, n), subsections: ks.length ? ks.slice(0, 40).map(function(k){ return k.n + " " + k.t + (inPlay(k.n) ? "" : " (not in play)"); }) : undefined,
    charts: chartsFor(r.n).map(function(c){ return c.t; }) };
  if(!inPlay(r.n)) o.note = "NOT IN PLAY: " + whyNot(r.n) + ".";
  if(ERB[r.n]) o.clarification = ERB[r.n].map(function(e){ return e.k + ": " + e.x; }).join(" | ");
  return o;
}
function searchAll(q, n){
  var g = GB[GAME][3];
  var hits = rankRules(q, function(s){ return !s.b && inPlay(s.n); }).slice(0, n).map(function(h){ return ruleObj(h.e.s.n, 1500); });
  var pb = rankRules(q, function(s){ return !!s.b && (!g || s.n.split(".")[0] === g); }).slice(0, 3).map(function(h){ return ruleObj(h.e.s.n, 900); });
  var pbo = rankRules(q, function(s){ return !!s.b && g && s.n.split(".")[0] !== g; }).slice(0, 2).map(function(h){ return {cite: h.e.s.n, title: h.e.s.t, note: "Playbook section for another game"}; });
  var notInPlay = rankRules(q, function(s){ return !s.b && !inPlay(s.n); }).slice(0, 3).map(function(h){ return {cite: h.e.s.n, title: h.e.s.t, why: whyNot(h.e.s.n)}; });
  return {rules: hits, playbook_this_game: pb, playbook_other_games: pbo, not_in_play_matches: notInPlay};
}
function directSample(msgs, opts){
  var key = apiKey(); if(!key) return Promise.reject({code: "no_key", message: "Add your Anthropic API key below first."});
  var model = ($("apiModel") && $("apiModel").value) || "claude-sonnet-5-5";
  var tools = opts.tools.map(function(t){ return {name: t.name, description: t.description, input_schema: t.inputSchema}; });
  var convo = msgs.map(function(m){ return {role: m.role, content: m.content}; }), text = "", rounds = 0;
  function call(){
    return fetch("https://api.anthropic.com/v1/messages", {method: "POST",
      headers: {"content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true"},
      body: JSON.stringify({model: model, max_tokens: 2000, tools: tools, messages: convo})})
    .then(function(r){ return r.json().then(function(j){ if(!r.ok) throw {code: r.status === 429 ? "rate_limited" : "api", message: (j.error && j.error.message) || ("HTTP " + r.status)}; return j; }); })
    .then(function(j){
      var parts = j.content || [], uses = parts.filter(function(c){ return c.type === "tool_use"; });
      text = parts.filter(function(c){ return c.type === "text"; }).map(function(c){ return c.text; }).join("\n").trim() || text;
      if(j.stop_reason !== "tool_use" || !uses.length || ++rounds > 8) return {text: text};
      if(text && opts.onText) opts.onText({text: text});
      convo.push({role: "assistant", content: parts});
      convo.push({role: "user", content: uses.map(function(u){ var t = opts.tools.filter(function(x){ return x.name === u.name; })[0], out;
        try{ out = t ? t.execute(u.input || {}) : {error: "unknown tool"}; }catch(e){ out = {error: String(e && e.message || e)}; }
        return {type: "tool_result", tool_use_id: u.id, content: JSON.stringify(out)}; })});
      return call();
    });
  }
  return call();
}
TABS.ask = function(el){
  el.innerHTML = "<div class='card'><h2>Ask the rules</h2><p class='small muted' id='askInfo'></p><div class='thread' id='askThread'></div>" +
    "<form id='askF'><textarea class='ask' id='askQ' placeholder='Ask a rules question… (Ctrl/Cmd+Enter to send)' aria-label='Your question'></textarea>" +
    "<div class='row' style='margin-top:8px'><button class='btn primary' id='askB'>Ask</button><button type='button' class='btn sm' id='askClr'>New conversation</button>" +
    "<label class='chk'><input type='checkbox' id='askGrump'> Grumpy grognard voice</label></div></form><div class='row' id='askEx' style='margin-top:10px'></div>" +
    "<p class='small muted' id='askNote'></p>" +
    "<details id='apiBox' style='margin-top:8px'><summary class='small' style='cursor:pointer'>Claude API key (needed outside the Claude app)</summary>" +
    "<div class='row' style='margin-top:8px'><label class='f' style='flex:1 1 260px'>Anthropic API key<input type='password' id='apiKey' autocomplete='off' placeholder='sk-ant-...'></label>" +
    "<label class='f'>Model<select id='apiModel'><option value='claude-sonnet-5-5'>Sonnet 5.5 (fast, cheap)</option><option value='claude-opus-5-5'>Opus 5.5 (smartest)</option><option value='claude-haiku-5-5'>Haiku 5.5 (cheapest)</option></select></label>" +
    "<button type='button' class='btn sm' id='apiSave' style='margin-top:14px'>Save</button></div>" +
    "<p class='small muted' id='apiMsg'>Kept only in this browser on this device and sent only to api.anthropic.com. Each question bills your Anthropic account a few cents. A key saved in any of the other rules assistants on this site is reused.</p></details></div>";
  function info(){
    var opts = OPTROOTS.filter(function(k){ return OPT[k]; });
    $("askInfo").innerHTML = "Answers come only from the Designer Signature Edition rules in play (" + esc(gameText()) + ", optional rules on: " + (opts.length ? opts.join(", ") : "none") + "), the Game Clarifications and the Playbook. Change the game, scenario and optional rules at the top.";
    var ex = ["How are combat odds and proficiency modifiers worked out?", "What happens when a unit retreats through an enemy ZOC?", "How does top cover protect a ground attack mission?", "When can NATO units move in the reserve impulse?"];
    if(SCEN()) ex.push("What are the special rules and victory conditions for this scenario?");
    $("askEx").innerHTML = ex.map(function(q){ return "<button class='pillbtn' type='button' data-q='" + esc(q) + "'>" + esc(q) + "</button>"; }).join(" ");
  }
  info(); MODEW.push(info);
  function draw(){
    $("askThread").innerHTML = CHAT.map(function(m){
      if(m.role === "user") return "<div class='qq'>" + esc(m.content) + "</div>";
      return "<div class='aa rt" + (m.err ? " err" : "") + "'>" + (m.content ? answerHtml(m.content) : "<p class='muted'>Checking the rules…</p>") +
        (m.used && m.used.length ? "<p class='small muted'>Looked up: " + m.used.slice(0, 16).map(function(r){ return citeChip(r) || esc(r); }).join(" ") + "</p>" : "") + "</div>";
    }).join("");
  }
  function ask(){
    var q = $("askQ").value.trim(); if(!q || ABUSY) return;
    if(!SAMPLE && !apiKey()){ $("askNote").textContent = "Add your Anthropic API key below to use Ask here. Everything else works without it."; $("apiBox").open = true; return; }
    var run = SAMPLE || directSample; ABUSY = true; $("askB").disabled = true; $("askQ").value = "";
    CHAT.push({role: "user", content: q}); var ans = {role: "assistant", content: "", used: []}; CHAT.push(ans); draw();
    var opts = OPTROOTS.filter(function(k){ return OPT[k]; }).map(function(k){ return k + " " + (BYN[k] ? BYN[k].t : ""); });
    var tr = store.get("turn", null), g = GB[GAME];
    var brief = "You are the rules referee for The Third World War, Compass Games Designer Signature Edition (2021) of Frank Chadwick's GDW series: Battle for Germany, Southern Front, Arctic Front, Persian Gulf and the Combined Game. Hexes, 1 turn = 1 week, six-sided dice.\n" +
      "Sources: the rulebook (cite bare numbers like [6.3.4.2]), its Game Clarifications (cite [Clarification 6.6.1]) and the Playbook (scenarios, special rules, victory conditions, setups; cite section numbers like [101.2.2.2]).\n" +
      "Game being played: " + g[1] + (g[3] ? " (its Playbook chapter is " + g[3] + ")" : "") + ". Scenario: " + (SCEN() ? scenText() + " [" + SCEN() + "]" + (genInfo(GAME) ? "; the maps, special rules and victory points shared by this game's scenarios are in [" + genInfo(GAME) + "]" : "") + ". Read the scenario with get_rule before answering anything scenario-dependent" : "none") + ". Rules tagged with other games' codes, e.g. [AF, CG], don't apply; search results already filter them.\n" +
      "Optional rules in play: " + (opts.length ? opts.join("; ") : "none") + ".\n" +
      (tr ? "Turn tracker: " + (tr.war ? "war" : "pre-war") + " turn " + tr.gt + ".\n" : "") +
      "Charts are images on the Charts tab; you cannot read them, except the CRT, proficiency, air combat and air defense tables which are also in the app's calculators. When an answer needs a value from a chart, name it, e.g. [chart Terrain Effects Chart].\n" +
      "Precedence: the scenario's Playbook special rules beat the rulebook for that scenario; the Game Clarifications amend the rule they name.\n" +
      "Answer ONLY from what your tools return. Search first; search again with other words or rule numbers if needed; use get_rule for full text and subsections.\n" +
      "Rules marked NOT IN PLAY don't apply; if the answer needs one, say what to switch on (the optional rule, or the game).\n" +
      "Cite each rule in square brackets with its exact cite. If the rules don't settle it, say so; never invent a ruling.\n" +
      "Text was extracted from the PDFs and may have small glitches (table layout); numbers and wording are the book's.\n" +
      "Format: the ruling in one or two sentences, then short bullets with reasoning and citations. No preamble." +
      ($("askGrump").checked ? "\nVoice: a cantankerous, profane, snarky old grognard, but the ruling and citations stay exact." : "");
    var msgs = CHAT.slice(0, -1).filter(function(x){ return x.content; }).map(function(x, i, arr){ return {role: x.role, content: x.role === "user" && i === arr.length - 1 ? brief + "\n\nQuestion: " + x.content : x.content}; });
    function note(r){ if(r && ans.used.indexOf(r) < 0) ans.used.push(r); }
    var tools = [
      {name: "search_rules", description: "Search The Third World War rules in play and the Playbook by words or rule number. Returns up to 8 rules (cite, title, text, subsections, charts, notes), Playbook sections for the game being played, a few for other games, and rules that matched but are not in play.",
        inputSchema: {type: "object", properties: {query: {type: "string"}}, required: ["query"]},
        execute: function(x){ var r = searchAll(String(x.query || ""), 8); r.rules.concat(r.playbook_this_game).forEach(function(y){ note(y.cite); }); return r; }},
      {name: "get_rule", description: "Full text of one rule or Playbook section by cite (e.g. 6.3.4.2, 9.7.3, 101.2.2.2) or a game clarification (Clarification 6.6.1). Says if a rule is not in play.",
        inputSchema: {type: "object", properties: {cite: {type: "string"}}, required: ["cite"]},
        execute: function(x){ var r = ruleObj(x.cite, 7000); if(!/^No /.test(r.note || "")) note(r.cite); return r; }},
      {name: "list_charts", description: "List the chart images (title, related rules) so you can point the player at the right one.",
        inputSchema: {type: "object", properties: {}},
        execute: function(){ return CH.map(function(c){ return {title: c.t, rules: c.r}; }); }}
    ];
    run(msgs, {tools: tools, cache: false, modelTier: "default", onText: function(x){ ans.content = x.text; draw(); }})
      .then(function(r){ ans.content = (r && r.text) || ans.content || "No answer came back."; })
      .catch(function(err){ ans.err = true; ans.content = err && err.code === "rate_limited" ? "Too many questions too fast. Give it a minute." : err && err.code === "not_granted" ? "Ask needs your OK to use Claude in this page." : err && err.code === "no_key" ? err.message : "That failed: " + ((err && err.message) || "unknown error"); })
      .then(function(){ ABUSY = false; $("askB").disabled = false; draw(); });
  }
  $("askF").addEventListener("submit", function(e){ e.preventDefault(); ask(); });
  $("askQ").addEventListener("keydown", function(e){ if(e.key === "Enter" && (e.metaKey || e.ctrlKey)) ask(); });
  $("askClr").onclick = function(){ CHAT = []; draw(); };
  $("askGrump").checked = store.get("grump", true); $("askGrump").onchange = function(){ store.set("grump", this.checked); };
  $("askEx").addEventListener("click", function(e){ var b = e.target.closest("[data-q]"); if(b){ $("askQ").value = b.getAttribute("data-q"); $("askQ").focus(); } });
  $("apiKey").value = apiKey();
  try{ $("apiModel").value = localStorage.getItem("twra:apimodel") || "claude-sonnet-5-5"; }catch(e){}
  $("apiSave").onclick = function(){ try{ localStorage.setItem("twra:apikey", $("apiKey").value.trim()); localStorage.setItem("twra:apimodel", $("apiModel").value); }catch(e){} $("apiMsg").textContent = $("apiKey").value.trim() ? "Saved on this device." : "Key removed."; $("askNote").textContent = ""; };
  $("askNote").textContent = SAMPLE ? "" : apiKey() ? "Using your saved API key." : "Outside the Claude app, Ask needs your Anthropic API key (below). Everything else works without it.";
  draw();
};
(function hook(tries){
  if(window.claude && typeof window.claude.use === "function"){ window.claude.use("sample").then(function(s){ SAMPLE = s || null; if(s && $("askNote")) $("askNote").textContent = ""; }).catch(function(){}); }
  else if(tries < 40) setTimeout(function(){ hook(tries + 1); }, 250);
})(0);

/* =================== CHARTS =================== */
TABS.charts = function(el){
  el.innerHTML = "<div class='card row'><input type='search' id='cq' placeholder='Filter charts, e.g. CRT, air, weather' style='flex:1;min-width:200px'><span class='small muted'><a class='cref' data-page='rules-42'>Expanded SoP in the rulebook</a> <a class='cref' data-page='rules-1'>Rulebook scans</a> <a class='cref' data-page='pb-1'>Playbook scans</a></span></div><div class='cgrid' id='cgrid'></div>";
  function draw(){ var q = $("cq").value.trim().toLowerCase();
    $("cgrid").innerHTML = CH.filter(function(c){ return !q || (c.t + " " + c.id + " " + c.r.join(" ")).toLowerCase().indexOf(q) >= 0; }).map(function(c){
      return "<div class='ccard' data-c='" + c.id + "'><img loading='lazy' src='charts/" + c.id + ".webp' alt='" + esc(c.t) + "'><div>" + esc(c.t) + "<small>" + (c.r.length ? "[" + c.r.join("] [") + "]" : "") + "</small></div></div>"; }).join(""); }
  $("cq").addEventListener("input", draw); draw();
};

/* =================== DICE =================== */
TABS.dice = function(el){
  el.innerHTML = "<div class='grid'><div class='card'><h2>Dice</h2><p class='small muted'>The Third World War uses one six-sided die. Strike missions roll the strike rating in dice.</p>" +
    "<div class='row'><button class='btn primary' data-d='1'>1d6</button><button class='btn' data-d='2'>2d6</button><label class='f'>Several d6<input type='number' min='1' max='30' id='nd' value='3'></label><button class='btn' data-d='n'>Roll them</button></div>" +
    "<div class='dice-big' id='dShow' style='margin-top:14px'></div></div><div class='card'><h2>Roll log</h2><div class='log' id='diceLog'>" + logHtml() + "</div></div></div>";
  el.addEventListener("click", function(e){ var b = e.target.closest("[data-d]"); if(!b) return; var k = b.dataset.d, o = $("dShow"), n = k === "1" ? 1 : k === "2" ? 2 : Math.max(1, Math.min(30, Math.round(num($("nd").value, 3)))), a = rollN(n), s = a.reduce(function(x, y){ return x + y; }, 0);
    o.innerHTML = a.map(function(v){ return "<span class='die'>" + v + "</span>"; }).join("") + (n > 1 ? "<span class='big'>= " + s + "</span>" : ""); logRoll(n + "d6", a.join(" ") + (n > 1 ? " = " + s : ""));
    Array.prototype.forEach.call(o.querySelectorAll(".die"), function(d){ d.classList.add("roll"); });
  });
};

/* =================== ABOUT =================== */
TABS.about = function(el){
  el.innerHTML = "<div class='card'><h2>About</h2><p>A table-side helper for <b>The Third World War</b> (Compass Games Designer Signature Edition, 2021): a turn tracker that follows the Expanded Sequence of Play, a ground combat calculator (strength halving, initial odds, terrain, proficiency, ground attack missions, CRT and what the result does to every unit), air war rollers (air combat, air defense fire, strikes, maintenance, weather), the full rulebook and Playbook as searchable text with page scans, and the player aid charts in a floating window.</p>" +
    "<p>The game picker at the top hides rules tagged for other games (e.g. [AF, CG]); combined games count the rules of each game in them, and the Combined Game uses only rules tagged CG. If the app and the book disagree, the book wins.</p>" +
    "<h3>Install it</h3><ul><li><b>iPad / iPhone:</b> open in Safari, tap Share, then <i>Add to Home Screen</i>.</li><li><b>Android:</b> open in Chrome, menu, <i>Install app</i>.</li><li><b>Windows:</b> open in Edge or Chrome and click the install icon in the address bar.</li></ul>" +
    "<p>Once installed it works offline and picks up new versions by itself. <button class='btn sm' id='offline'>Download every page scan for offline now</button> <span id='offMsg' class='small muted'></span></p>" +
    "<h3>Theme</h3><div class='row'><button class='btn sm' data-theme='auto'>Match device</button><button class='btn sm' data-theme='light'>Light</button><button class='btn sm' data-theme='dark'>Dark</button></div>" +
    "<p class='small muted' style='margin-top:14px'>Rules, Playbook and charts © Compass Games and Game Designers' Workshop; The Third World War designed by Frank Chadwick. This is an unofficial player tool. Version " + VERSION + ".</p></div>";
  el.addEventListener("click", function(e){
    var t = e.target.closest("[data-theme]"); if(t){ var v = t.dataset.theme; if(v === "auto") D.documentElement.removeAttribute("data-theme"); else D.documentElement.setAttribute("data-theme", v); store.set("theme", v); }
    if(e.target.id === "offline"){ var files = CH.map(function(c){ return "charts/" + c.id + ".webp"; }), i;
      for(i = 1; i <= PGMAX.rules; i++) files.push("pages/rules-" + pad2(i) + ".webp"); for(i = 1; i <= PGMAX.pb; i++) files.push("pages/pb-" + pad2(i) + ".webp");
      var n = 0; $("offMsg").textContent = "Fetching " + files.length + " files…";
      Promise.all(files.map(function(f){ return fetch(f).then(function(){ n++; $("offMsg").textContent = n + " of " + files.length; }, function(){}); })).then(function(){ $("offMsg").textContent = "Done: " + n + " of " + files.length + " files saved for offline use."; }); }
  });
};

/* ---------- boot ---------- */
(function(){ var t = store.get("theme", "auto"); if(t === "light" || t === "dark") D.documentElement.setAttribute("data-theme", t); })();
show(store.get("tab", "turn"));
if("serviceWorker" in navigator && location.protocol !== "file:"){ window.addEventListener("load", function(){ navigator.serviceWorker.register("sw.js").then(function(r){ try{ r.update(); }catch(e){} }).catch(function(){}); });
  var hadSW = !!navigator.serviceWorker.controller, reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", function(){ if(hadSW && !reloaded){ reloaded = true; location.reload(); } }); }
window.TWApp = {openRule: openRule, openChart: openChart, show: show};
})();
