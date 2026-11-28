# Changelog

One entry per released version, newest first. The development record before 2.3.0 lives in `docs/archive/` and `docs/horizon/`.

## 2.3.0

Revision 6, «Горизонт»: fourteen phases between 2.2.0 and this release.

### Play

- **Telegram entry and touch.** A Telegram client that lands on the site root is forwarded to the game before the first paint, the account line says whether the game runs under a Telegram identity or as a guest and why, and dice drag on touch screens without the Telegram sheet taking the gesture.
- **Star Chart.** The chart starts from its core, earns two points a level plus milestones, and holds 246 nodes: ramped small nodes, reworked keystones, 14 confluences and 7 nexus ultimates. Four layouts (spiral, rings, constellations, nebulae) draw the same graph, a full reset is priced by the chart, and a search panel filters nodes by name, constellation, kind, tag and «available now».
- **Deck and forge.** Hands hold up to 15 dice and a table of 7 is drawn from a seeded bag each turn. Two dice of one school fuse at a shipyard's forge, keeping a chosen signature die; fourteen named recipes turn a pair of the same die into a new one, and the Codex records each recipe the first time it is forged.
- **Dice presentation.** A three-dimensional roll lands on the result face, legendary dice carry an aura and particles per school, and the roll style is a setting.
- **Motion.** A catalogue of motions for rewards, cards, counters and screen changes, each with a reduced-motion twin of at most 160 ms.
- **Bridge.** Tapping any ship slot opens a sheet that explains what the slot does, how dice change it, its caps, fire modes and modules, and how to improve it.
- **The road.** The black hole spans every lane, sectors are a third longer, and 82 new events join the run, four new event chains among them.
- **Difficulty.** Ascension reaches A15 with new modifiers, rewards and cosmetics; enemy groups mix their roles; the economy is re-derived for the longer road.
- **Ship progression.** Every ship gains mastery across runs (five ranks, a second passive at rank V), ranks inside a run with a draft of ship perks, and a model whose parts light up with each upgrade.
- **Echo's voice.** An optional setting lets the ship computer speak Echo's lines through the device's own speech voices. It is off by default and silent where the device has no voice for the game's language.
- **Sharing.** The run summary draws a recap card (the ship, the route, the result) to share or save.
- **Vibration.** Inside Telegram, haptics have their own switch and now also mark tap placement, the reserve, the rank draft and chart allocation.
- **Acts 3 and 5 get teeth.** Four new enemies, two per act: a curse-throwing brute and a guarded veil that volleys from behind its escort in act 3, a guarded voice that walls, jams and volleys and a fixed point that plates itself while your hull holds and swings hard once it is under half in act 5. The Rift Widow strikes while the line is full and calls its wasp into a free seat. The act curve is fitted again around them, so the middle acts ask more of a built ship, and the Forge carries 40 hull.
- **Beacons pay out.** Every story beacon now ends in a perk draft, one card of three, as elites and mini-bosses do; a beacon whose choice starts a fight offers it after the fight.

### Fixes and tooling

- Overlays left open on a screen kept alive in the background no longer reach over the next screen.
- The Beacon Keeper speaks at beacon scenes, under his own name when another voice hosts the scene, as the game's text always intended.
- A fight in progress when the game updates to 2.3.0 starts again from its first turn; the run itself continues.
- A second ship rank reached together with the first now vibrates when its draft opens, and a system raised to Mk3 by the Targeting array counts toward «Refit».
- The landing's ship parade draws the Wanderer and the Hound in their in-game colours.
- A guarded enemy no longer hides behind another guarded one: once nothing unguarded stands beside them, both can be hit (a daily with the doubled-enemy modifier could leave two shells no weapon could reach).
- A ship that crosses the landing from right to left no longer shows its name mirrored.
- A mini-boss no longer offers a perk draft under a contract that disables perks; its package stays.
- The Bare Hull contract leaves the star chart and the ship's mastery behind, as its description always said.
- A contract that leaves the star chart behind no longer counts the chart's hangar nodes toward its starting deck, and no longer cuts the deck saved in the hangar.
- The Bare Hull contract reads in the game's own terms in German, Spanish, French and Polish, Single Cast no longer promises «no table» in German and French, and The Gauntlet asks for the two elites its goal counts.
- The Bridge no longer suggests star chart nodes in a run whose contract leaves the chart behind.
- The Bridge names star chart nodes the way the chart does, not by their internal id.
- An enemy's intent prints the hit it will land: the act's multiplier, the tide, a charge (an ally's aura included), a jam and the first-hit cut of the Armour plates are counted on the board and on the enemy card alike, so both agree with the forecast under the board. An echo's cap and, on the card, a mirror's cap and a bargain's hit read the same way.
- An event that adds an enemy to the next fight keeps its word on a full board: the extra enemy waits and joins when a seat frees, and the fight is not won before it falls.
- An enemy that joins a fight after a death takes the fallen body's place, so the board no longer crowds and the others stay put.
- Every event option that requires scrap prints the amount on its card.
- Star chart cards print the numbers their node actually gives at its tier.
- The star chart's filter panel grows to show its groups on short screens.
- The size check refuses a build that skipped the site split, and asserts that a build without the voice carries no speech code.
- A layout contact sheet measures every screen and overlay on four viewports and three Telegram profiles.
