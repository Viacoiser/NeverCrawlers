# NeverCrawlers

> A turn-based dungeon crawler where every decision starts with a roll.

---

NeverCrawlers is a tactical dungeon crawler in active development. A party of five heroes descends into an endless dungeon, facing encounter after encounter until the final boss falls — or the party does. The twist: every action a hero can take is determined by the roll of their personal die at the start of each turn. The player does not choose what to do freely. The dice decide what is possible. Strategy lives in how you use what fate gives you.

The project is a work in progress. Core systems are functional and playable, but content, balance, and several mechanics are still being built. Expect rough edges, debug encounters, and placeholder systems throughout the codebase.

---

## How It Plays

Each combat round follows a fixed sequence:

**1. Roll Phase**
Every living hero rolls their personal six-sided die. The result is revealed to the player. Stunned heroes do not roll.

**2. Assignment Phase**
The player assigns each die result to a valid target — an enemy, an ally, or the hero themselves, depending on the face type. Before confirming, the player may lock dice they want to keep and spend one of the available rerolls to re-roll the rest. Rerolls are limited per turn.

**3. Resolution**
Actions resolve immediately upon assignment. Damage is dealt, shields are applied, healing happens, mana accumulates. The order in which the player assigns dice is the order in which effects occur.

**4. Enemy Turn**
Enemies act according to their declared intent. At the start of each round, enemies roll their own dice and telegraph what they will do — the player can see the incoming action before assigning their own dice. After all enemies act, shields reset and the next round begins.

**5. Progression**
Defeating all enemies in an encounter grants the party a reward: a choice between items or level-up options. The run continues for eleven encounters, with a boss at the end.

---

## The Party

NeverCrawlers is built around the idea that each hero plays differently because their die is different. Two heroes with the same class fantasy but different face distributions would create different decisions every turn. The current five classes are:

**Warrior**
The frontline fighter. Built for pressure and consistency. Most of their die faces deal or absorb physical damage. They also have a small set of class abilities — active skills with limited uses per battle — that can swing the tide when the dice are not cooperating. Currently the only class with implemented abilities.

**Mage**
A resource-based caster. Their die generates mana rather than direct damage most of the time. That mana feeds the shared combat mana pool, which is spent on spells. The Mage contributes little turn-to-turn but enables high-impact plays when the pool is full.

**Druid**
A flexible hybrid. Their die can produce attacks, ranged strikes, mana, healing, and blanks. No single role, but capable of filling gaps in the party's needs depending on the roll. The most adaptable class.

**Paladin**
A defensive anchor. The majority of their die faces generate shields, which can be assigned to any ally. They can also heal in a pinch. The Paladin rarely deals damage but keeps the rest of the party alive long enough to.

**Priest**
Pure support. Their die can heal allies, collect mana, and — in the right moment — revive a fallen hero. The rarest outcome on their die, but the most impactful when it appears. They hit very little; they sustain a lot.

---

## The Enemies

Enemies are not passive damage sources. They roll dice too.

At the start of every turn, each enemy rolls their die and reveals their intent to the player. The player can see what is coming before assigning their own dice. This creates a decision: do you spend your shield die on the hero the enemy is targeting, or do you play aggressively and trust they survive?

Enemies also have passive mechanics that change how they are approached:

- Some enemies can survive what should be a killing blow, forcing the party to strike twice.
- Some evade the first hit they receive each turn entirely.
- Some telegraph healing, support, or group shields instead of direct attacks — changing the threat profile mid-fight.
- Some call for reinforcements, adding new enemies to the encounter mid-combat.
- Boss-tier enemies combine multiple of these patterns.

The encounter system is still being built out. Several encounters currently use debug configurations for testing specific enemy combinations and status effect interactions.

---

## Status Effects

Both heroes and enemies can carry status effects across turns. Current statuses include poison, stun, silence, vulnerability, and regen, among others. A silenced hero, for example, generates no mana from their mana dice. A stunned unit does not roll at all. Status effects expire by duration and can sometimes be cleansed.

---

## Getting Started

```bash
# Install dependencies
npm install

# Run the development server
npm run dev

# Run the test suite
npm test

# Build for production
npm run build
```

Open your browser to `http://localhost:3000`.

The game runs entirely in the browser with no backend, no server, and no build-time dependencies beyond the tools listed below.

---

## Project Structure

```
NeverCrawlers/
├── src/
│   ├── game/                  # Pure game logic — no Phaser dependency
│   │   ├── core/
│   │   │   ├── RNG.ts         # Seedable deterministic random number generator
│   │   │   ├── GameState.ts   # Central state container and serialization
│   │   │   ├── CombatManager.ts  # Turn flow, dice rolling, reroll logic
│   │   │   ├── EffectResolver.ts # Combat effect application
│   │   │   └── SaveManager.ts    # localStorage persistence
│   │   └── entities/
│   │       ├── Entity.ts      # Base class for heroes and enemies
│   │       ├── Hero.ts        # Hero with dice, mana, items, and traits
│   │       ├── Enemy.ts       # Enemy with AI patterns and passive mechanics
│   │       ├── DiceFace.ts    # Dice face type definitions
│   │       ├── Ability.ts     # Ability system base classes
│   │       └── WarriorAbilities.ts  # Warrior class abilities
│   ├── phaser/                # Rendering and UI layer
│   │   ├── scenes/
│   │   │   ├── MainMenuScene.ts
│   │   │   ├── CombatScene.ts
│   │   │   ├── RewardScene.ts
│   │   │   ├── GameOverScene.ts
│   │   │   └── VictoryScene.ts
│   │   └── utils/
│   │       ├── UIHelpers.ts   # Button and panel factories
│   │       └── DiceAnimation.ts
│   ├── data/                  # Game content
│   │   ├── heroes.ts          # Party templates and dice configurations
│   │   ├── enemies.ts         # Enemy templates and encounter generator
│   │   ├── items.ts           # Item pool
│   │   └── levelUps.ts        # Level-up options
│   └── main.ts                # Entry point
├── tests/                     # Vitest unit tests
│   ├── RNG.test.ts
│   ├── CombatManager.test.ts
│   ├── EffectResolver.test.ts
│   ├── WarriorAbilities.test.ts
│   ├── BattleCryIntegration.test.ts
│   └── MonsterSpells.test.ts
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Architecture

NeverCrawlers is built on two deliberate design constraints.

**TypeScript throughout**
The entire codebase is TypeScript. This is not a convention choice — it is a structural one. The game logic is complex enough that untyped dice face definitions, ability conditions, and effect resolution would become unmaintainable quickly. Strong typing keeps the systems honest and makes extending them predictable.

**Low resource footprint**
The game is intended to run in any modern browser without installation, plugins, or high-end hardware. Game logic lives in `src/game/` and has zero dependency on Phaser. The rendering layer in `src/phaser/` is the only place Phaser is used. This separation means the game logic can be tested independently, and the rendering layer can be swapped without touching game rules. The WebGL renderer is used when available, with an automatic Canvas fallback. The target is stable performance on mid-range mobile devices.

**Determinism**
The RNG is seedable. The same seed produces the same encounters, enemy rolls, and reward pools every time. This makes the game testable, reproducible, and allows for a functional save system with a small state footprint.

---

## Tests

```bash
# Run all tests
npm test

# Watch mode
npm test -- --watch

# Specific file
npm test RNG.test.ts
```

Tests cover RNG determinism, damage and healing calculations, reroll limit enforcement, dice locking, status effect application, ability conditions, and enemy spell behavior.

---

## Current State and Roadmap

The project is incomplete. What works:

- Full combat loop (roll, assign, resolve, enemy turn, repeat)
- All five hero classes with distinct dice
- Enemy intent system with telegraphed actions
- Status effects (poison, stun, silence, vulnerable, regen)
- Warrior class abilities (Cleave, Battle Cry, Second Wind)
- Item and level-up reward system
- Save and load via localStorage
- Debug mode with a fixed seed for reproducible testing

What is still being built:

- Class abilities for Mage, Druid, Paladin, and Priest
- Encounter progression balance and content past encounter 3
- Boss fight implementation
- Mana spell system connected to UI
- Additional enemy types and passive mechanics
- Visual polish across all scenes

---

## Technologies

| Tool | Role |
|---|---|
| TypeScript | Language |
| Vite | Build tool and dev server |
| Phaser 3 | Rendering and scene management |
| Vitest | Unit testing |

---

## Credits

Developed by [Viaco](https://github.com/Viaco).

---

*NeverCrawlers — version 0.1.0 (in development)*
