# Volcano Siege — Game Design Document (Proof of Concept)

2026-12-13

## Overview

Volcano Siege (working title) is a phone-first HTML5 canvas game: buy upgrades from a shop, press Erupt, and watch a volcano meet a city. There are two separate campaigns. In Defend mode you fortify the city. In Destroy mode you upgrade the volcano.

- **Platform:** mobile browser, a single HTML file, Canvas 2D, touch only.
- **View:** scrollable isometric map with drag-to-pan and pinch-to-zoom. The cost of this choice is estimated below.
- **Player input:** shop list only. The game places everything it builds. During an eruption the player does nothing.
- **Structure:** each mode has its own 5-level campaign and its own resource pool. Resources and purchases carry from level to level.
- **Outcome:** no pass or fail. Every level advances, and how well you did sets what you earn.
- **Tone:** no story. The city, the volcano and the numbers are the whole fiction.

**Proof-of-concept goal:** prove that a no-input eruption is fun to watch and that the shop choices visibly change what happens.

## Core loop

Each level is one pass through four screens, and in both modes the only decisions are made in the shop.

1. **Briefing:** a quick pan across the map. It shows the volcano's vents, the city, its vaults and a forecast (Defend) or the city's defenses (Destroy).
2. **Shop:** buy, upgrade or repair from a list. Each card shows its cost, what it does and what you already own. Spending takes resources out of the vaults right away.
3. **Eruption:** press **Erupt**. A fixed simulation plays out over 45–90 seconds. The camera follows the action automatically, but the player can pan and zoom to watch.
4. **Results:** a tally of buildings standing, vaults lost or cracked, and income earned. Press **Next level**.

There is no pass or fail. A bad level costs resources and leaves damage for the next one, and that is the only penalty.

## Resources and vaults

The game has four resources, and every unspent unit sits in a vault that the eruption can break.

| Resource | Role | Defend mode source | Destroy mode source |
|---|---|---|---|
| Money ($) | Labor; part of almost every cost | Tribute from citizens | Looted vaults, salvage |
| Stone (S) | Bulk building material | Tribute, looted rubble | **Unlimited** (never stored, never at risk) |
| Iron (I) | Reinforcement and machinery | Tribute | Looted vaults |
| Obsidian (O) | Rare, heat-proof, top-tier items | Harvested from lava that cooled inside the walls | Looted vaults |

**Vault rules**

- Every city has 2–5 vaults, which are buildings on the map with their own hit points.
- Unspent resources are split evenly across the standing vaults when you press Erupt. Stone in Destroy mode is the exception, since it is unlimited.
- **Defend:** a vault that is destroyed loses everything in it. A damaged vault keeps all of its contents.
- **Destroy:** each city's vaults hold set amounts (see Level progression). Each vault pays its share in proportion to its damage, so a destroyed vault pays all of it and a vault at 60% damage pays 60%.
- This makes a real trade-off in Defend mode: money spent now is safe, and money saved is at risk.

**Unlimited stone in Destroy mode:** stone is never a limit there, so a stone cost works as flavor only. Every Destroy upgrade also costs something scarce. Stone does matter in one way: rock bombs use stone as ammunition, so their number is capped by the vent, not by supply.

## Defend mode

You start with $400, 200 S, 80 I and 20 O. Citizens pay tribute after every level, scaled by how much of the city is still standing. Super Concrete is the big-ticket goal, affordable around level 3 if you save and the vaults survive.

**Fortifications.** The game places each item on fixed slots on the side of the city facing the volcano. Costs are first-pass numbers for balancing.

| Fortification | Cost | Effect | Limit |
|---|---|---|---|
| Earthen Berm | 30 S, $20 | Low barrier, 100 HP; slows lava 20% | 4 |
| Stone Wall | 80 S, $40 | Blocks lava up to wall height, 300 HP | 4 |
| Iron Banding | 40 I, $50 | Upgrades a Stone Wall: +100% HP | 1 per wall |
| Diversion Channel | 60 S, 20 I, $60 | Sends 25% of the flow away from the city | 2 |
| Cooling Cisterns | 40 I, $100 | Lava near walls cools 2× faster | 1 |
| Ash Roofs | 30 I, $60 | Halves rock-bomb and ash damage to houses | 1 |
| Quake Footings | 50 I, 20 O, $80 | Halves earthquake damage to all buildings | 1 |
| Vault Bunker | 60 S, 30 I, $50 | One vault takes 4× HP | 1 per vault |
| Extra Vault | 50 S, $50 | Adds a vault at the far side of the city | 2 |
| Obsidian Facing | 40 O, $60 | Upgrades a wall: immune to heat, takes only pressure damage | 1 per wall |
| **Super Concrete** | 100 S, 60 I, 30 O, $250 | **All city buildings and vaults get 3× strength. Permanent.** | 1 |

**Fire** **Stations (unlimited****).** Each station costs $150 and 40 I and comes with 2 trucks; there is no limit beyond what the player can afford. Each station can be upgraded once to 4 trucks for $250 and 60 I. New stations take the free spot nearest the town hall, replacing a house if needed. Each truck drives out from the station and sprays for about 1.5 seconds, then does one of two jobs. It can turn 2 lava squares into obsidian rock, which blocks flow, slows the lava next to it and adds 1 O per square to the harvest. Or it can put out a burning building and heal it 25%; fire itself does no damage. Trucks go first for the lava closest to buildings and put out fires when no lava threatens a building. A truck caught in deep or very hot lava, or hit by a rock bomb, is lost; in shallow lava it retreats to the station. Lost trucks cost $50 and 15 I each to replace. If a station is destroyed, its own trucks stop for the rest of the level. Extra stations give diminishing returns: with four walls on level 1, one station gives 94% standing, two give 96%, and eight give 98%. On its own the department gains a few percent; with four walls it reaches 89% standing on level 2, against 85% without it.

**Repair Stations (unlimited).** Each costs $120, 40 S and 20 I and comes with 1 repair truck. The truck goes first to wrecked fire trucks, then to the most damaged building. Rubble counts as 0% health, and a building is skipped while lava covers it. It works for 2 seconds and succeeds 50% of the time. On success, a fire truck returns to service and no longer counts as lost. A building regains 50% of its health, and rubble is rebuilt at 50%; vaults are never rebuilt, since their contents are lost when they fall. Repair trucks can be lost the same way fire trucks can, and cost $40 and 10 I to replace. With four walls on level 3, three repair stations raise the city from 73% to 83% standing.

**Rules that carry over between levels**

- Fortifications stay built and keep their damage. Repair costs 50% of the purchase price times the share of HP that is missing.
- A destroyed fortification is gone and must be bought again.
- City buildings that are destroyed are rebuilt free before the next level, but they pay no tribute for the level in which they fell.
- **Tribute** = level base × share of buildings standing, plus a +20% bonus if no vault was lost.
- **Obsidian harvest:** lava that cools touching a wall becomes obsidian, about 1 O per lava cell. This rewards strong walls.

## Destroy mode

You start with unlimited stone, $300, 60 I and 20 O. Upgrades are permanent across the campaign. Income has three sources: vault loot scaled by vault damage; salvage of $5 per ruined building, plus 4 iron per workshop, 3 per tower and 10 iron and 5 obsidian for the town hall; and 1 obsidian per 5 cells of your own cooled lava. In simulated campaigns this lets a player buy 13–15 of the 17 tiers. Since stone is free, iron, obsidian and money set the pace.

| Upgrade | Tier costs (T1 / T2 / T3) | Effect per tier |
|---|---|---|
| Hotter Lava | 20 O + $100 / 40 O + $200 / 80 O + $400 | +40% heat damage; T3 melts iron banding |
| Better Flow (low viscosity) | 20 I + $80 / 40 I + $160 / 80 I + $320 | +30% flow speed and reach; tops low berms |
| Bigger Earthquake | 30 I + $100 / 60 I + $200 / 120 I + $400 | +1 magnitude: flat damage to every building, ignoring walls |
| Bigger Magma Chamber | 200 S + $120 / 400 S + $240 / 800 S + $480 | +50% total lava volume |
| Wider Vent | 300 S + 20 I / 600 S + 40 I / 1200 S + 80 I | +4 rock bombs per eruption (stone is the ammunition) |
| Pyroclastic Surge | 30 O + $150 (single tier) | One fast ground-hugging burst at the start of the eruption; ignores walls under 2 m |
| Flank Fissure | 50 O + $250 (single tier) | Opens a second vent on the city's weakest side |

**Design notes**

**Space Help** ($200 and 20 O for 2 meteors, unlimited purchases). While a player owns meteors, a ☄ Meteor button shows during the eruption. Pressing it frames the city and opens a targeting overlay; the game keeps running. The player taps any square inside the wall ring, within 10 squares of the town hall. A target marker appears, and the meteor lands there 1.5 seconds later. It deals twice a rock bomb's damage over the same blast: 80 to buildings and 50 to walls, and it wrecks trucks nearby. Ash roofs halve its damage to buildings. Unused meteors carry over between levels, and a retry restores the count from the start of the level. Two meteors on one vault leave it at 80% damage in levels 1–3, worth 80% of that vault’s share.

- Each Destroy city has the defenses the player can buy in Defend mode, already built. Players learn each item from both sides.
- Upgrade tiers must be bought in order. Costs double per tier, so each run of five levels pushes you toward 2–3 upgrade paths rather than all of them.
- Earthquakes are the answer to walls: they reach every building without needing lava contact. Quake Footings and Super Concrete are the defenses against them.

## Simulation model

The simulation runs on a grid with a fixed timestep and a seeded random generator, so the same purchases always give the same eruption. The isometric view only draws this grid; the simulation has no knowledge of it.

- **Terrain:** a 48 × 48 heightfield. The volcano is a cone in one corner and the city sits on lower ground.
- **Lava:** a cellular flow. Each cell holds lava depth and temperature, and lava spreads to lower or shallower neighbours at a rate set by viscosity. Lava cools over time and turns into terrain, so walls get taller wherever it piles up.
- **Damage types:**
  - *Heat:* lava touching a building, per second, scaled by temperature.
  - *Pressure:* the depth of lava pushing against a wall.
  - *Quake:* 12 HP per magnitude to every building, 1–2 times per eruption.
  - *Rock bombs:* point impacts at random cells near the city.

- **Buildings and HP:**

| Building | Base HP | With Super Concrete |
|---|---|---|
| House | 50 | 150 |
| Workshop | 100 | 300 |
| Tower | 150 | 450 |
| Town hall | 300 | 900 |
| Vault | 200 | 600 (2,400 with Vault Bunker) |

Buildings show three visual states: intact, damaged below 50% HP, and rubble. An eruption ends when the lava has stopped moving or after 90 seconds, whichever comes first.

## Level progression

Each campaign has 5 levels. Every level introduces one new threat or one new defense, so the player always meets something new.

**Defend campaign:** the same city in every level. The volcano grows stronger.

| Level | Name | Eruption | Tribute base |
|---|---|---|---|
| 1 | Smolder | 1 vent, slow lava, no quake | $300, 150 S, 60 I |
| 2 | Rumble | Adds a magnitude-1 quake | $400, 200 S, 80 I, 10 O |
| 3 | Fire Rain | Adds 8 rock bombs; faster flow | $500, 250 S, 100 I, 20 O |
| 4 | Twin Vents | Second vent on another side of the city | $650, 300 S, 120 I, 30 O |
| 5 | Cataclysm | Hot lava, 2 magnitude-3 quakes, 16 bombs | Final score only |

**Destroy campaign:** a new city in every level. Each one is better defended and holds more in its vaults.

| Level | City | Defenses | Vault contents (total) |
|---|---|---|---|
| 1 | Hamlet | None; 2 vaults | $250, 40 I, 10 O |
| 2 | Walled Town | 2 stone walls, 1 berm | $400, 70 I, 20 O |
| 3 | Canal City | 3 walls, 1 diversion channel, cooling cisterns, 2-truck fire department | $550, 100 I, 35 O |
| 4 | Iron Keep | Iron-banded walls, quake footings, ash roofs, vault bunkers, 4-truck fire department | $700, 140 I, 50 O |
| 5 | Capital | Super Concrete, 3 iron-banded walls, 2 berms, 2 channels, footings, roofs, cisterns; 5 vaults; 4-truck fire department; thin west flank | Final score only |

Level 5 in each mode ends with a campaign score: total value saved (Defend) or total value looted (Destroy).

## Isometric view: work estimate

A scrollable isometric view costs about 6–9 developer-days, compared with about 3–4 for top-down. The "shop list only" choice saves most of the usual isometric pain, because the player never taps the map to place things. Art is the biggest variable.

| Task | Isometric (days) | Top-down (days) | Notes |
|---|---|---|---|
| Grid-to-screen transform (2:1 projection) | 0.5 | 0 | Two small functions |
| Depth sorting (draw back to front) | 1 | 0 | Sort by grid x + y; tall walls need care |
| Terrain heightfield rendering | 1.5 | 0.5 | Tile faces shaded by height; cache static terrain to an offscreen canvas |
| Lava rendering on terrain | 1.5 | 1 | Lava redraws every frame over the cached terrain |
| Buildings and fortifications, 3 damage states | 1–3 | 0.5–1 | Procedural flat-shaded blocks: 1 day; drawn sprites: 3+ days |
| Camera: drag, pinch, auto-follow, clamping | 1 | 1 | About the same in either view |
| Map tap hit-testing | 0 | 0 | Not needed, since purchases are made from the shop |
| Phone performance pass | 0.5–1 | 0.5 | Dirty-region redraw, keeping the cell count down |
| **Total** | **6–9** | **3–4** |  |

**Recommendation:** build the proof of concept in isometric view, but draw everything as procedural extruded blocks (coloured boxes with shaded sides) instead of sprites. That keeps it near 6 days, looks clean, and lets sprite art replace the blocks later without touching the simulation.

## UI, sound and tech

**Screens:** Title → Mode select (with a Continue option for each campaign) → Briefing → Shop → Eruption → Results. The shop is a scrolling list of cards in a bottom sheet, with the map visible above it. Resource totals stay pinned at the top, and each vault's contents are shown as an icon over the vault on the map.

**Sound:** synthesized in real time with the Web Audio API, so there are no audio files.

| Event | Sound |
|---|---|
| Eruption start, quake | Low filtered-noise rumble, rising in pitch |
| Lava flowing | Quiet crackle; louder as more cells move |
| Building destroyed | Short noise burst |
| Vault destroyed | Metallic clang plus a falling tone (Defend) or a rising tone (Destroy) |
| Purchase, tribute, loot | Coin blips |
| UI tap | Soft click |

**Tech:**

- One HTML file with vanilla JavaScript and Canvas 2D; no libraries.
- The simulation runs at a fixed 30 Hz and rendering runs at display rate, so the sim gives the same result on any phone.
- Saving uses localStorage, with one slot per campaign. Each slot holds the level, resources, owned items and damage.
- Audio starts only on the first tap, as mobile browsers require.

## Decisions

| Question | Decision |
|---|---|
| Screen orientation | Portrait. The isometric map sits above a bottom-sheet shop. |
| Super Concrete scope | City buildings and vaults only. Walls and other fortifications keep their own HP and upgrades. |
| Replaying levels | Unlimited retries. Retry rewinds to the shop with the level's starting state. |
| Vault deposits | Unspent resources are split evenly across vaults automatically. |
| After level 5 | An end screen with the campaign score and a New campaign button. |
| Obsidian in Defend mode | Harvested from lava that cools against standing walls, plus tribute from level 2 on. |

**Build status:** proof of concept v1 is live as [Volcano Siege](https://claude.ai/artifact/KDacAmeFEQPoGeWoU86NtN). Costs and level numbers in this doc match the build after headless balance runs. Each diversion channel drains up to 0.3 lava units per second at its outlet.

**Build order:** simulation and top-down debug view first, then the shop and economy, then the isometric renderer, then sound.
