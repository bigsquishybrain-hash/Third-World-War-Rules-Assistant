/* Expanded Sequence of Play for one turn (one week), from rule 2.1 and the Expanded Sequence of Play (rulebook pp.42-43).
   Each stage: steps with t = what to do, r = rule refs, c = chart ids, who = "pact" | "nato" | "both", opt = optional rule, g = games it applies to,
   lma = one of the ** impulses/phases in which nations with Limited Military Abilities (15.3) may operate. */
window.TW_SOP = [
 {id:"init", n:"1", name:"Initial Segment", r:["2.1"], c:["esop-1"], steps:[
  {t:"Diplomacy Phase: both sides choose and resolve diplomatic moves.", r:["20.4"], who:"both", g:["PG","CG"]},
  {t:"Neutral Activation Phase: announce invasion of, or entry into the war by, neutrals.", r:["16","16.2"], who:"both"},
  {t:"Aircraft Maintenance Phase 1: receive new air units.", r:["19.1"], who:"both"},
  {t:"Aircraft Maintenance Phase 2: roll 1d6 for each air unit in the flown box; at or under its maintenance rating it moves to the available box.", r:["9.2"], who:"both", dice:"maint"},
  {t:"Aircraft Maintenance Phase 3: destroy and ground air units for craters / destroyed-on-runway, grounding, Pact logistical breakdown and strategic nuclear exchange.", r:["9.5.3.1.2","10","15.11","23.4"], who:"both"},
  {t:"Aircraft Maintenance Phase 4: repair craters, 1d6 per theater.", r:["9.3"], who:"both"},
  {t:"Aircraft Maintenance Phase 5: consolidate losses (half the shot-down box returns to flown, the rest are eliminated and count toward critical losses).", r:["9.10","17.1"], who:"both"},
  {t:"Sixth Fleet withdrawal check (from War Turn 2): NATO rolls 1d6 at the start of the maintenance phase.", r:["9.12.3"], who:"nato", g:["SF","CG"]},
  {t:"Weather Determination Phase: roll for weather in each air theater.", r:["14.1","26.1"], c:["weather"], who:"both", dice:"weather"},
  {t:"Nuclear Restraint Phase: announce restraint in the use of nuclear weapons.", r:["23.2.1"], who:"both", opt:"23"},
  {t:"Theater Air Superiority Phase: Pact places air units in each theater's air superiority box, then NATO does. More units committed = air superiority in that theater (2 units per air superiority mission).", r:["9.4"], who:"both"},
  {t:"Deep Strike Phase: Pact assigns logistical strikes, runway cratering and escorts; NATO intercepts and assigns its own; Pact intercepts; resolve air combat, air defense fire and missions.", r:["9.5.3.1","9.6.1","9.7","9.8"], c:["air-combat","air-defense"], who:"both", calc:"air"},
  {t:"Supply Phase: count Pact unsupplied stacking points (NATO picks which), then NATO's (Pact picks); Pact then NATO set emergency supply priorities.", r:["11.1","11.2"], who:"both"},
  {t:"Critical Loss Determination Phase: both sides check whether any country has suffered critical losses (shaken, demoralized).", r:["17"], c:["national-data"], who:"both"}
 ]},
 {id:"pseg", n:"2", name:"Pact Segment", sub:"strikes", r:["2.1"], c:["esop-1"], steps:[
  {t:"Black Sea Fleet Sortie Phase: Pact checks for sortie of the Black Sea Fleet.", r:["13.4.2"], who:"pact", g:["SF","CG"]},
  {t:"Norwegian Sea Control Phase: determine which side controls the Norwegian Sea.", r:["13.4.3"], who:"both", g:["AF","CG"]},
  {t:"Strike/Interdiction Phase: remove last turn's strike markers from this phase; Pact declares strikes and escorts; NATO intercepts and declares strikes and escorts; Pact intercepts; resolve air combat, air defense fire and missions.", r:["9.5.3.2","9.6.1"], c:["air-combat","air-defense"], who:"both", calc:"air"}
 ]},
 {id:"p1", n:"3", name:"Pact First Impulse", r:["2.1"], c:["esop-1"], steps:[
  {t:"First Echelon Sub-Impulse, Movement Phase: Pact receives new ground units, moves units incl. air transport and naval transport (transport may be escorted and intercepted); units may break down / build up.", r:["5","19.2","12","13","12.4.1","15.6"], who:"pact", lma:1},
  {t:"First Echelon Combat Phase: for each attack total attack and defense strength, initial odds, odds modifiers, place odds marker. Then resolve attacks one at a time: air missions (Pact, NATO, Pact top cover), nuclear attacks (optional), air combat and air defense, combat result.", r:["6.3","6.4","9.6.2"], c:["combat-steps","crt"], who:"pact", calc:"combat", lma:1},
  {t:"Second Echelon/Breakthrough Sub-Impulse: only units that did not begin the sub-impulse in an enemy ZOC may move or attack. Movement Phase, then Combat Phase.", r:["6.1.2","5.1"], c:["crt"], who:"pact", calc:"combat"},
  {t:"Regroup Phase: Pact units that did not move or attack in this impulse and are not in an enemy ZOC may regroup (remove disruptions). Isolated units may not regroup.", r:["7","8.3.2"], who:"pact", lma:1}
 ]},
 {id:"nres", n:"4", name:"NATO Reserve Impulse", r:["2.1"], c:["esop-1"], steps:[
  {t:"Only NATO units that do not begin the impulse in an enemy ZOC may move or attack.", r:["6.1.3"], who:"nato"},
  {t:"Movement Phase: move NATO units. No air or naval transport; no new units received.", r:["5"], who:"nato"},
  {t:"Combat Phase: declare and resolve attacks as usual.", r:["6.3","6.4"], c:["crt"], who:"nato", calc:"combat"},
  {t:"Regroup Phase: NATO units that did not move or attack in this impulse and are not in an enemy ZOC may regroup.", r:["7"], who:"nato"}
 ]},
 {id:"p2", n:"5", name:"Pact Second Impulse", r:["2.1"], c:["esop-2"], steps:[
  {t:"Identical to the Pact First Impulse (first echelon, second echelon/breakthrough, regroup) except that no new units are received.", r:["5","6","7"], c:["crt"], who:"pact", calc:"combat", lma:1},
  {t:"Pact Surrender Phase: determine whether any Pact country surrenders.", r:["18"], who:"pact"}
 ]},
 {id:"n1", n:"6", name:"NATO Segment", sub:"strikes and first impulse", r:["2.1"], c:["esop-2"], steps:[
  {t:"Strike/Interdiction Phase: remove last turn's strike markers from this phase; Pact declares strikes and escorts; NATO intercepts, declares strikes and escorts; Pact intercepts; resolve air combat, air defense fire and missions.", r:["9.5.3.2","9.6.1"], c:["air-combat","air-defense"], who:"both", calc:"air"},
  {t:"NATO First Impulse, Movement Phase: NATO receives new ground units; move NATO units incl. air and naval transport (transport may be escorted and intercepted).", r:["5","19.2","12","13"], who:"nato", lma:1},
  {t:"Combat Phase: declare all attacks, then resolve each: air missions (Pact first), nuclear attacks (optional), air combat and air defense, combat result.", r:["6.3","6.4","9.6.2"], c:["combat-steps","crt"], who:"nato", calc:"combat", lma:1},
  {t:"Regroup Phase: NATO units that did not move or attack in this impulse and are not in an enemy ZOC may regroup.", r:["7"], who:"nato", lma:1}
 ]},
 {id:"n2", n:"7", name:"NATO Second Impulse", r:["2.1"], c:["esop-2"], steps:[
  {t:"Identical to the NATO First Impulse except that new units are not received.", r:["5","6","7"], c:["crt"], who:"nato", calc:"combat"},
  {t:"NATO Surrender Phase: determine whether any NATO country surrenders.", r:["18"], who:"nato"}
 ]},
 {id:"fin", n:"8", name:"Final Segment", r:["2.1"], c:["esop-2"], steps:[
  {t:"Aircraft Landing Phase: all air units in the air superiority box go to the flown box; transfers happen, Pact first.", r:["9.1.3","9.11"], who:"both"},
  {t:"Unsupplied/Grounded Recovery Phase: remove unsupplied markers from ground units; return grounded air units to the available box.", r:["11.3","10.2"], who:"both"},
  {t:"Overland Communications Phase (Balkan Entente scenario only): does the Pact have overland communications to Bulgaria?", r:["102.2.4","102.6"], who:"pact", sc:"102.2.4"},
  {t:"Nuclear Escalation Phase: roll to determine whether nuclear escalation occurs.", r:["23.2.2"], c:["nuclear-war"], who:"both", opt:"23"},
  {t:"Tactical Advantage: if not used this turn, the marker still passes to the other player at the end of the turn.", r:["27.2"], who:"both", opt:"27"}
 ]}
];
