# The Third World War Rules Assistant

An unofficial table-side helper for **The Third World War** (Compass Games Designer Signature Edition, 2021; Battle for Germany, Southern Front, Arctic Front, Persian Gulf and the Combined Game). One installable web app (PWA) for iPad, Android and Windows that works offline.

Live: https://bigsquishybrain-hash.github.io/Third-World-War-Rules-Assistant/

## What's in it

- **Turn** - tracker through the Expanded Sequence of Play (Initial Segment, Pact Segment and impulses, NATO Reserve Impulse, NATO Segment, Final Segment), with rule and chart links, ** Limited Military Abilities markers and a weather roller for every theater in play.
- **Ground Combat** - per-unit attack halving (terrain, major river, sea/bridge, unsupplied), initial odds rounded for the defender, terrain odds, average proficiency (disruption, isolation, demoralization), ground attack missions (woods halving), the CRT, and what the result does to every unit (incl. elimination by disruption, retreat, advance, chemical warfare when rule 24 is on).
- **Air War** - air combat, air defense fire, stealth detection, rating after weather and hits, strike/interdiction, logistical strike, runway cratering, maintenance and Sixth Fleet withdrawal rollers.
- **Rules** - the full rulebook as searchable text with every rule reference clickable, page scans that scroll through the whole book, and the Game Clarifications shown on the rules they amend.
- **Ask** - plain-English rules questions answered from the rules in play and the Playbook, with citations. Uses Claude inside the Claude app, or your own Anthropic API key on GitHub Pages.
- **Charts** - CRT, TEC, proficiency, air combat, air defense, weather, nuclear war, unit ID, map legend, Expanded SoP, WP organization, national data chart. They open in a floating window you can drag, resize and zoom; tall charts scroll.
- **Playbook** - briefing books, scenarios, victory conditions and setups, searchable, with page scans.
- **Game, scenario and optional rules** - the Game box holds just the game (expansions get added there), the Scenario box lists that game's Playbook scenarios (it drives the Playbook tab, the turn tracker and Ask), and Optional rules is a checkbox dropdown. The game box hides rules tagged for other games (e.g. [AF, CG]); combined games count each component game's rules; the Combined Game uses rules tagged CG. Optional rules 16.3.1.1, 22-27 are toggles.

If the app and the book disagree, the book wins.

## Rebuilding from the PDFs

Needs Python 3, pdfplumber, Pillow and poppler-utils. Put renamed copies of the PDFs in one folder: rules.pdf, playbook.pdf, tec.pdf, sop.pdf, org.pdf, scan6.pdf, scan13.pdf.

```
python3 tools/build_rules.py SRC/rules.pdf SRC/playbook.pdf   # data/rules.js
python3 tools/build_images.py SRC                             # charts/, pages/, data/charts.js
python3 tools/assemble.py                                     # app.js from tools/src/p*.js, then sw.js
```

The sequence of play is hand-written in `data/sop.js`; chart crop boxes are in `tools/charts.json`. Bump VERSION in tools/src/p1.js each release; the service worker fetches code network-first and the page reloads itself when a new version takes over.

## Legal

The Third World War rules, Playbook and charts are © Compass Games and Game Designers' Workshop. This is a fan-made player aid with no affiliation.
