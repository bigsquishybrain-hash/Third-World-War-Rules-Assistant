/* The Third World War Rules Assistant. Plain JS, no build step.
   Data: data/rules.js (TW_RULES rulebook 1-27 + GC, playbook 101-204 flagged b:"pb"; TW_ERR game clarifications), data/charts.js (TW_CHARTS), data/sop.js (TW_SOP).
   app.js is assembled from tools/src/p*.js by tools/assemble.py. */
(function(){
"use strict";
var VERSION = "1.2.1";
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
