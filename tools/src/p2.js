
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
