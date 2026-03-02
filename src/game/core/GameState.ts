import { Hero } from '../entities/Hero';
import { Enemy } from '../entities/Enemy';
import { RNG } from './RNG';

/**
 * Serializable game state
 */
export interface GameStateData {
    seed: number;
    encounterNumber: number;
    heroes: any[];
    currentCombat: {
        enemies: any[];
        rerollsRemaining: number;
        turnPhase: 'playerRoll' | 'playerAssign' | 'enemyTurn' | 'victory' | 'defeat';
    } | null;
    inventory: any[];
    runActive: boolean;
}

/**
 * Central game state manager
 */
export class GameState {
    seed: number;
    rng: RNG;
    encounterNumber: number;
    heroes: Hero[];
    enemies: Enemy[];
    rerollsRemaining: number;
    maxRerolls: number;
    turnPhase: 'playerRoll' | 'playerAssign' | 'enemyTurn' | 'victory' | 'defeat';
    runActive: boolean;
    combatMana: number;

    constructor(seed?: number) {
        this.seed = seed || Date.now();
        this.rng = new RNG(this.seed);
        this.encounterNumber = 1;
        this.heroes = [];
        this.enemies = [];
        this.rerollsRemaining = 3;
        this.maxRerolls = 3;
        this.turnPhase = 'playerRoll';
        this.runActive = true;
        this.combatMana = 0;
    }

    /**
     * Start new encounter
     */
    startEncounter(enemies: Enemy[]): void {
        this.enemies = enemies;
        this.turnPhase = 'playerRoll';
        this.rerollsRemaining = this.maxRerolls;

        // Reset shield for heroes at start of combat
        this.heroes.forEach(h => h.resetShield());
    }

    /**
     * Advance to next encounter
     */
    nextEncounter(): void {
        this.encounterNumber++;
        this.enemies = [];
    }

    /**
     * Check if run is complete
     */
    isRunComplete(): boolean {
        return this.encounterNumber > 11; // 10 normal + 1 boss
    }

    /**
     * Check if all heroes are dead
     */
    isDefeated(): boolean {
        return this.heroes.every(h => !h.isAlive());
    }

    /**
     * Check if all enemies are dead
     */
    isVictorious(): boolean {
        return this.enemies.every(e => !e.isAlive());
    }

    /**
     * Serialize state for saving
     */
    serialize(): GameStateData {
        return {
            seed: this.seed,
            encounterNumber: this.encounterNumber,
            heroes: this.heroes.map(h => ({
                id: h.id,
                name: h.name,
                currentHP: h.currentHP,
                maxHP: h.maxHP,
                shield: h.shield,
                level: h.level,
                mana: h.mana,
                items: h.items,
                passiveTraits: h.passiveTraits
            })),
            currentCombat: this.enemies.length > 0 ? {
                enemies: this.enemies.map(e => ({
                    id: e.id,
                    name: e.name,
                    enemyType: e.enemyType,
                    currentHP: e.currentHP,
                    maxHP: e.maxHP
                })),
                rerollsRemaining: this.rerollsRemaining,
                turnPhase: this.turnPhase
            } : null,
            inventory: [],
            runActive: this.runActive
        };
    }

    /**
     * Deserialize state from save data
     */
    static deserialize(data: GameStateData): GameState {
        const state = new GameState(data.seed);
        state.encounterNumber = data.encounterNumber;
        state.runActive = data.runActive;
        // Note: Full deserialization would require recreating Hero/Enemy instances
        // This is a simplified version
        return state;
    }

    /**
     * Create a deep copy of the current combat state
     */
    createSnapshot(): any {
        return {
            combatMana: this.combatMana,
            rerollsRemaining: this.rerollsRemaining,
            turnPhase: this.turnPhase,
            heroes: this.heroes.map(h => ({
                id: h.id,
                currentHP: h.currentHP,
                shield: h.shield,
                mana: h.mana,
                currentRolls: JSON.parse(JSON.stringify(h.currentRolls)) // Deep copy
            })),
            enemies: this.enemies.map(e => ({
                id: e.id,
                currentHP: e.currentHP,
                maxHP: e.maxHP // Just in case max hp changed (unlikely but safe)
            }))
        };
    }

    /**
     * Restore state from a snapshot
     */
    restoreFromSnapshot(snapshot: any): void {
        this.combatMana = snapshot.combatMana;
        this.rerollsRemaining = snapshot.rerollsRemaining;
        // this.turnPhase = snapshot.turnPhase; // Controlled by scene logic mostly, but good to have

        // Restore Heroes
        snapshot.heroes.forEach((hSnap: any) => {
            const hero = this.heroes.find(h => h.id === hSnap.id);
            if (hero) {
                hero.currentHP = hSnap.currentHP;
                hero.shield = hSnap.shield;
                hero.mana = hSnap.mana;
                hero.currentRolls = JSON.parse(JSON.stringify(hSnap.currentRolls));
            }
        });

        // Restore Enemies
        snapshot.enemies.forEach((eSnap: any) => {
            const enemy = this.enemies.find(e => e.id === eSnap.id);
            if (enemy) {
                enemy.currentHP = eSnap.currentHP;
            }
        });
    }
}
