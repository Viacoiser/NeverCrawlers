import { Hero } from '../entities/Hero';
import { Enemy } from '../entities/Enemy';
import { GameState } from './GameState';
import { EffectResolver, EffectResult } from './EffectResolver';
import { createDiceRoll } from '../entities/DiceFace';

/**
 * Manages combat flow and dice mechanics
 */
export class CombatManager {
    private gameState: GameState;
    public attackDiceAssignedThisTurn: number = 0;
    public diceAssignedThisTurn: number = 0;

    constructor(gameState: GameState) {
        this.gameState = gameState;
    }

    /**
     * Pre-calculate enemy actions for the turn (Intent System)
     */
    planEnemyActions(): void {
        // Reset shields for everyone at start of planning a new round
        // Reset enemy shields only (heroes keep shields for enemy attack phase)
        this.gameState.enemies.forEach(e => e.resetShield());

        this.gameState.enemies.forEach(enemy => {
            if (enemy.isAlive()) {
                // Check Stunned/Paralyzed first
                if (enemy.statuses.some(s => s.id === 'stunned' || s.id === 'paralyzed')) {
                    enemy.currentIntent = { type: 'blank', value: 0 };
                    enemy.currentTargetId = null;
                    return;
                }

                enemy.rollDiceIntent(this.gameState.rng); // Use centralized RNG

                const intent = enemy.currentIntent;
                if (!intent) return;

                // Targeting Logic based on Intent Type
                if (intent.type === 'silence_attack') {
                    // Smart Target: Hero with Mana Dice
                    const aliveHeroes = this.gameState.heroes.filter(h => h.isAlive());
                    const manaUsers = aliveHeroes.filter(h => h.dice.faces.some(f => f.type === 'mana'));

                    let target = null;
                    if (manaUsers.length > 0) {
                        target = manaUsers[Math.floor(this.gameState.rng.next() * manaUsers.length)];
                    } else if (aliveHeroes.length > 0) {
                        target = aliveHeroes[Math.floor(this.gameState.rng.next() * aliveHeroes.length)];
                    }

                    enemy.currentTargetId = target ? target.id : null;

                } else if (['attack', 'heavyAttack', 'reckless_attack', 'poison_attack', 'stun_attack', 'vulnerable_attack', 'shield_spike'].includes(intent.type)) {
                    // Aggressive: Target Random Living Hero
                    const aliveHeroes = this.gameState.heroes.filter(h => h.isAlive());
                    if (aliveHeroes.length > 0) {
                        const target = aliveHeroes[Math.floor(this.gameState.rng.next() * aliveHeroes.length)];
                        enemy.currentTargetId = target.id;
                    } else {
                        enemy.currentTargetId = null;
                    }

                    // Hybrid: Shield Spike also grants shield immediately
                    if (intent.type === 'shield_spike') {
                        enemy.addShield(intent.value || 0);
                    }
                } else if (['buff', 'heal', 'revive', 'shield', 'mass_shield', 'holy_nova'].includes(intent.type)) {
                    // Support: Target Self (or ally logic later)
                    enemy.currentTargetId = enemy.id;

                    // PRE-CAST SHIELD LOGIC
                    if (intent.type === 'shield') {
                        const val = intent.value || 0;
                        enemy.addShield(val);
                        // We could add a visual log here if we had access to results, but planEnemyActions is void.
                        // The UI should pick up the stat change.
                    } else if (intent.type === 'mass_shield') {
                        const val = intent.value || 0;
                        // Shield Self + Allies immediately
                        this.gameState.enemies.forEach(ally => {
                            if (ally.isAlive()) {
                                ally.addShield(val);
                            }
                        });
                    }

                } else {
                    // AOE, Blank, Wait, unknown
                    enemy.currentTargetId = null;
                }
            }
        });
    }

    /**
     * Roll all dice for all heroes
     */
    rollAllDice(): void {
        // Reset tracking
        this.attackDiceAssignedThisTurn = 0;
        this.diceAssignedThisTurn = 0;

        // planEnemyActions is now handled separately at start of turn
        this.gameState.heroes.forEach(hero => {
            if (hero.isAlive()) {
                // Check if hero is stunned
                const isStunned = hero.statuses.some(s => s.id === 'stunned');

                if (isStunned) {
                    // Stunned heroes don't roll dice - set all to blank
                    hero.currentRolls = [];
                } else {
                    // Normal dice roll
                    this.rollDiceForHero(hero);
                }
            }
        });
        this.gameState.turnPhase = 'playerAssign';
    }

    /**
     * Roll dice for a specific hero (1 die of 6 faces)
     */
    private rollDiceForHero(hero: Hero): void {
        hero.currentRolls = [];
        // Roll only 1 die per hero
        const faceIndex = this.gameState.rng.range(0, 5);
        let face = hero.dice.faces[faceIndex];

        // Stunned / Paralyzed Check
        if (hero.statuses.some(s => s.id === 'stunned' || s.id === 'paralyzed')) {
            face = { type: 'blank', value: 0, target: 'self' };
        }

        hero.currentRolls.push(createDiceRoll(face));
    }

    /**
     * Lock/unlock a specific die
     */
    toggleDiceLock(heroId: string, diceIndex: number): void {
        const hero = this.gameState.heroes.find(h => h.id === heroId);
        if (hero && hero.currentRolls[diceIndex]) {
            hero.currentRolls[diceIndex].locked = !hero.currentRolls[diceIndex].locked;
        }
    }

    /**
     * Reroll unlocked dice
     */
    rerollUnlocked(): void {
        if (this.gameState.rerollsRemaining <= 0) {
            return;
        }

        this.gameState.heroes.forEach(hero => {
            if (!hero.isAlive()) return;

            hero.currentRolls.forEach((roll, index) => {
                if (!roll.locked) {
                    const faceIndex = this.gameState.rng.range(0, 5);
                    let face = hero.dice.faces[faceIndex];

                    if (hero.statuses.some(s => s.id === 'stunned' || s.id === 'paralyzed')) {
                        face = { type: 'blank', value: 0, target: 'self' };
                    }

                    hero.currentRolls[index] = createDiceRoll(face);
                }
            });
        });

        this.gameState.rerollsRemaining--;
    }

    /**
     * Assign a die to a target
     */
    assignDiceToTarget(heroId: string, diceIndex: number, targetId: string): boolean {
        const hero = this.gameState.heroes.find(h => h.id === heroId);
        if (!hero || !hero.currentRolls[diceIndex]) {
            return false;
        }

        const roll = hero.currentRolls[diceIndex];

        // Validate target based on dice type
        const target = [...this.gameState.heroes, ...this.gameState.enemies].find(e => e.id === targetId);
        if (!target) return false;

        const isEnemy = this.gameState.enemies.includes(target as Enemy);
        const isHero = this.gameState.heroes.includes(target as Hero);

        // Validate targeting rules
        if (roll.face.target === 'enemy' && !isEnemy) return false;
        if (roll.face.target === 'ally' && !isHero) return false;
        if (roll.face.target === 'self' && target.id !== heroId) return false;

        roll.assigned = true;
        roll.targetId = targetId;
        return true;
    }

    /**
     * Check if all dice are assigned
     */
    allDiceAssigned(): boolean {
        return this.gameState.heroes.every(hero => {
            if (!hero.isAlive()) return true;
            return hero.currentRolls.every(roll => roll.assigned || roll.face.type === 'blank');
        });
    }

    /**
     * Auto-assign blank dice (they do nothing)
     */
    autoAssignBlanks(): void {
        this.gameState.heroes.forEach(hero => {
            hero.currentRolls.forEach(roll => {
                if (roll.face.type === 'blank' && !roll.assigned) {
                    roll.assigned = true;
                }
            });
        });
    }

    /**
     * Immediately collect mana from mana dice (Transition to Targeting Phase)
     */
    collectManaDice(): number {
        let manaGained = 0;
        this.gameState.heroes.forEach(hero => {
            if (!hero.isAlive()) return;

            hero.currentRolls.forEach(roll => {
                // If it's a mana die and hasn't been used yet
                if (roll.face.type === 'mana' && !roll.assigned) {
                    const isSilenced = hero.statuses.some(s => s.id === 'silenced');
                    if (!isSilenced) {
                        manaGained += roll.face.value;
                    }
                    // If silenced, dice is consumed but no mana is gained

                    roll.assigned = true; // Mark as assigned/consumed
                    roll.targetId = hero.id; // Self-target by default for record keeping
                }
            });
        });

        this.gameState.combatMana += manaGained;
        return manaGained;
    }

    /**
     * Execute a single die action immediately (Instant Resolution)
     */
    executeDiceAction(heroId: string, diceIndex: number, targetId: string): { success: boolean, message: string, value: number, type: string } {
        const hero = this.gameState.heroes.find(h => h.id === heroId);
        if (!hero || !hero.currentRolls[diceIndex]) return { success: false, message: '', value: 0, type: '' };

        const roll = hero.currentRolls[diceIndex];
        // If already assigned/used, ignore
        if (roll.assigned) return { success: false, message: 'Dice already used', value: 0, type: '' };

        const target = [...this.gameState.heroes, ...this.gameState.enemies].find(e => e.id === targetId);
        if (!target) return { success: false, message: 'Invalid target', value: 0, type: '' };

        // Validate targeting
        const isEnemy = this.gameState.enemies.includes(target as Enemy);
        const isHero = this.gameState.heroes.includes(target as Hero); // Assuming allies are heroes

        if (roll.face.target === 'enemy' && !isEnemy) return { success: false, message: 'Invalid Target', value: 0, type: '' };
        if (roll.face.target === 'ally' && !isHero) return { success: false, message: 'Invalid Target', value: 0, type: '' };
        if (roll.face.target === 'self' && target.id !== heroId) return { success: false, message: 'Must target self', value: 0, type: '' };

        // Apply Effect
        let value = roll.face.value;
        let type = roll.face.type;
        let message = '';

        if (type === 'attack' || type === 'ranged') {
            // Apply damage buffs (Battle Cry)
            const battleCryBuff = hero.statuses.find(s => s.id === 'battle_cry');
            if (battleCryBuff) {
                value += battleCryBuff.value; // +2 damage from Battle Cry
            }

            // Apply Damage
            const actualDamage = (target as Enemy).takeDamage(value);
            message = `-${actualDamage} HP`;
            value = actualDamage; // Return actual damage dealt
        } else if (type === 'heal') {
            value = (target as Hero).heal(value);
            message = `+${value} HP`;
        } else if (type === 'shield') {
            (target as Hero).addShield(value);
            message = `+${value} SHLD`;
        } else if (type === 'mana') {
            // Should have been collected already, but just in case
            this.gameState.combatMana += value;
            message = `+${value} MP`;
        } else if (type === 'revive') {
            const heroTarget = target as Hero;
            if (heroTarget.currentHP > 0) {
                return { success: false, message: 'Already Alive', value: 0, type: '' };
            }
            heroTarget.currentHP = Math.floor(heroTarget.maxHP / 2);
            message = `Revived!`;
        }

        // Mark as used
        roll.assigned = true;
        roll.targetId = targetId;

        // Track dice assignment for abilities
        this.diceAssignedThisTurn++;
        if (type === 'attack' || type === 'ranged') {
            this.attackDiceAssignedThisTurn++;
        }

        return { success: true, message, value, type };
    }

    /**
     * Resolve player turn (End of Targeting Phase)
     * Actions are now immediate, so we just cleanup.
     */
    resolvePlayerTurn(): EffectResult[] {
        this.autoAssignBlanks();

        // Clear rolls after resolution
        this.gameState.heroes.forEach(hero => {
            hero.currentRolls = [];
        });

        // 1. Hero Status Effects (End of Player Turn / Start of Enemy Turn)
        const statusResults: EffectResult[] = [];
        this.gameState.heroes.forEach(hero => {
            if (hero.isAlive()) {
                const effects = hero.updateStatuses();
                effects.forEach(e => {
                    statusResults.push({
                        sourceId: hero.id,
                        targetId: hero.id,
                        effectType: e.type,
                        value: e.value,
                        actualValue: e.value,
                        message: e.message
                    });
                });
            }
        });

        // DO NOT reset shields here - they need to last until after enemy turn

        // Check victory
        if (this.gameState.isVictorious()) {
            this.gameState.turnPhase = 'victory';
        } else {
            this.gameState.turnPhase = 'enemyTurn';
        }

        return statusResults;
    }

    /**
     * Resolve enemy turn
     */
    resolveEnemyTurn(): EffectResult[] {
        const results: EffectResult[] = [];

        // 1. Enemy Status Effects (Start of Enemy Turn)
        this.gameState.enemies.forEach(enemy => {
            if (enemy.isAlive()) {
                const effects = enemy.updateStatuses();
                effects.forEach(e => {
                    results.push({
                        sourceId: enemy.id,
                        targetId: enemy.id,
                        effectType: e.type,
                        value: e.value,
                        actualValue: e.value,
                        message: e.message
                    });
                });
            }
        });

        // 2. Enemy Actions
        const actionResults = EffectResolver.resolveEnemyTurn(
            this.gameState.enemies,
            this.gameState.heroes
        );
        results.push(...actionResults);

        // Hero Status Effects removed from here, moved to resolvePlayerTurn
        // Shield resets removed from here, moved to resolvePlayerTurn

        // Reset Enemy Passives (Soft Evade)
        this.gameState.enemies.forEach(e => e.resetTurnState());

        // Reset ALL shields at the END of the round (after enemy attacks)
        this.gameState.heroes.forEach(h => h.resetShield());
        this.gameState.enemies.forEach(e => e.resetShield());

        // Roll intents for next turn if still active
        if (!this.gameState.isDefeated() && !this.gameState.isVictorious()) {
            this.planEnemyActions();
        }

        // Check defeat
        if (this.gameState.isDefeated()) {
            this.gameState.turnPhase = 'defeat';
        } else {
            // Apply Mana Decay logic
            // Floor(Current Mana / 3) carries over to next turn
            this.gameState.combatMana = Math.floor(this.gameState.combatMana / 3);

            // Start new player turn
            this.gameState.rerollsRemaining = this.gameState.maxRerolls;
            this.rollAllDice();
        }

        return results;
    }
}
