import { describe, it, expect, beforeEach } from 'vitest';
import { GameState } from '../src/game/core/GameState';
import { CombatManager } from '../src/game/core/CombatManager';
import { Hero } from '../src/game/entities/Hero';
import { Enemy } from '../src/game/entities/Enemy';
import { DiceConfig } from '../src/game/entities/DiceFace';

describe('CombatManager - Dice and Turn Management', () => {
    let gameState: GameState;
    let combatManager: CombatManager;
    let hero: Hero;

    beforeEach(() => {
        const testDice: DiceConfig = {
            faces: [
                { type: 'attack', value: 5, target: 'enemy' },
                { type: 'attack', value: 4, target: 'enemy' },
                { type: 'shield', value: 3, target: 'self' },
                { type: 'heal', value: 4, target: 'ally' },
                { type: 'mana', value: 2, target: 'self' },
                { type: 'blank', value: 0, target: 'self' }
            ]
        };

        gameState = new GameState(12345); // Fixed seed
        hero = new Hero('hero1', 'Test Hero', 30, testDice);
        gameState.heroes = [hero];
        const dummyDice: DiceConfig = { faces: [{ type: 'blank', value: 0, target: 'self' }, { type: 'blank', value: 0, target: 'self' }, { type: 'blank', value: 0, target: 'self' }, { type: 'blank', value: 0, target: 'self' }, { type: 'blank', value: 0, target: 'self' }, { type: 'blank', value: 0, target: 'self' }] };
        gameState.enemies = [new Enemy('enemy1', 'Test Enemy', 'slime', 20, dummyDice)];

        combatManager = new CombatManager(gameState);
    });

    it('should roll 1 die for each hero', () => {
        combatManager.rollAllDice();

        expect(hero.currentRolls.length).toBe(1);
        hero.currentRolls.forEach(roll => {
            expect(roll.face).toBeDefined();
            expect(roll.locked).toBe(false);
            expect(roll.assigned).toBe(false);
        });
    });

    it('should respect reroll limit', () => {
        combatManager.rollAllDice();

        expect(gameState.rerollsRemaining).toBe(3);

        combatManager.rerollUnlocked();
        expect(gameState.rerollsRemaining).toBe(2);

        combatManager.rerollUnlocked();
        expect(gameState.rerollsRemaining).toBe(1);

        combatManager.rerollUnlocked();
        expect(gameState.rerollsRemaining).toBe(0);

        // Should not reroll when limit reached
        combatManager.rerollUnlocked();
        expect(gameState.rerollsRemaining).toBe(0);
    });

    it('should not reroll locked dice', () => {
        combatManager.rollAllDice();

        // Lock first die
        combatManager.toggleDiceLock(hero.id, 0);
        expect(hero.currentRolls[0].locked).toBe(true);

        const lockedFaceType = hero.currentRolls[0].face.type;

        // Reroll
        combatManager.rerollUnlocked();

        // Locked die should have same type
        expect(hero.currentRolls[0].face.type).toBe(lockedFaceType);
        expect(hero.currentRolls[0].locked).toBe(true);
    });

    it('should toggle dice lock', () => {
        combatManager.rollAllDice();

        expect(hero.currentRolls[0].locked).toBe(false);

        combatManager.toggleDiceLock(hero.id, 0);
        expect(hero.currentRolls[0].locked).toBe(true);

        combatManager.toggleDiceLock(hero.id, 0);
        expect(hero.currentRolls[0].locked).toBe(false);
    });

    it('should assign dice to valid targets', () => {
        combatManager.rollAllDice();

        // Find an attack die
        const attackIndex = hero.currentRolls.findIndex(r => r.face.type === 'attack');
        if (attackIndex >= 0) {
            const success = combatManager.assignDiceToTarget(
                hero.id,
                attackIndex,
                gameState.enemies[0].id
            );

            expect(success).toBe(true);
            expect(hero.currentRolls[attackIndex].assigned).toBe(true);
            expect(hero.currentRolls[attackIndex].targetId).toBe(gameState.enemies[0].id);
        }
    });

    it('should reject invalid target assignments', () => {
        combatManager.rollAllDice();

        // Find an attack die (targets enemies only)
        const attackIndex = hero.currentRolls.findIndex(r => r.face.type === 'attack');
        if (attackIndex >= 0) {
            // Try to assign to hero (invalid for attack)
            const success = combatManager.assignDiceToTarget(
                hero.id,
                attackIndex,
                hero.id
            );

            expect(success).toBe(false);
            expect(hero.currentRolls[attackIndex].assigned).toBe(false);
        }
    });

    it('should produce deterministic results with same seed', () => {
        const gameState1 = new GameState(99999);
        gameState1.heroes = [new Hero('hero1', 'Test', 30, hero.dice)];
        const combat1 = new CombatManager(gameState1);

        const gameState2 = new GameState(99999);
        gameState2.heroes = [new Hero('hero1', 'Test', 30, hero.dice)];
        const combat2 = new CombatManager(gameState2);

        combat1.rollAllDice();
        combat2.rollAllDice();

        const rolls1 = gameState1.heroes[0].currentRolls.map(r => r.face.type);
        const rolls2 = gameState2.heroes[0].currentRolls.map(r => r.face.type);

        expect(rolls1).toEqual(rolls2);
    });
});
