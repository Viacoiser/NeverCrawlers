import { describe, it, expect, beforeEach } from 'vitest';
import { Hero } from '../src/game/entities/Hero';
import { Enemy } from '../src/game/entities/Enemy';
import { EffectResolver } from '../src/game/core/EffectResolver';
import { DiceConfig } from '../src/game/entities/DiceFace';

describe('EffectResolver - Combat Effects', () => {
    let hero: Hero;
    let enemy: Enemy;

    beforeEach(() => {
        const testDice: DiceConfig = {
            faces: [
                { type: 'attack', value: 5, target: 'enemy' },
                { type: 'shield', value: 3, target: 'self' },
                { type: 'heal', value: 4, target: 'ally' },
                { type: 'mana', value: 2, target: 'self' },
                { type: 'buff', value: 2, target: 'ally' },
                { type: 'blank', value: 0, target: 'self' }
            ]
        };

        const dummyDice: DiceConfig = { faces: [{ type: 'blank', value: 0, target: 'self' }, { type: 'blank', value: 0, target: 'self' }, { type: 'blank', value: 0, target: 'self' }, { type: 'blank', value: 0, target: 'self' }, { type: 'blank', value: 0, target: 'self' }, { type: 'blank', value: 0, target: 'self' }] };
        hero = new Hero('hero1', 'Test Hero', 30, testDice);
        enemy = new Enemy('enemy1', 'Test Enemy', 'slime', 20, dummyDice);
    });

    it('should apply damage correctly', () => {
        hero.currentRolls = [{
            face: { type: 'attack', value: 10, target: 'enemy' },
            locked: false,
            assigned: true,
            targetId: enemy.id
        }];

        const results = EffectResolver.resolvePlayerTurn([hero], [enemy]);

        expect(enemy.currentHP).toBe(10); // 20 - 10
        expect(results.length).toBe(1);
        expect(results[0].effectType).toBe('damage');
        expect(results[0].actualValue).toBe(10);
    });

    it('should apply shield before damage', () => {
        // Enemy has 5 armor
        enemy.addShield(5);

        hero.currentRolls = [{
            face: { type: 'attack', value: 8, target: 'enemy' },
            locked: false,
            assigned: true,
            targetId: enemy.id
        }];

        const results = EffectResolver.resolvePlayerTurn([hero], [enemy]);

        // 8 damage - 5 armor = 3 actual damage
        expect(enemy.currentHP).toBe(17);
        expect(results[0].actualValue).toBe(3);
    });

    it('should apply healing correctly', () => {
        hero.currentHP = 15; // Damaged

        hero.currentRolls = [{
            face: { type: 'heal', value: 8, target: 'ally' },
            locked: false,
            assigned: true,
            targetId: hero.id
        }];

        const results = EffectResolver.resolvePlayerTurn([hero], [enemy]);

        expect(hero.currentHP).toBe(23); // 15 + 8
        expect(results[0].effectType).toBe('heal');
    });

    it('should not heal above max HP', () => {
        hero.currentHP = 28;
        hero.maxHP = 30;

        hero.currentRolls = [{
            face: { type: 'heal', value: 10, target: 'ally' },
            locked: false,
            assigned: true,
            targetId: hero.id
        }];

        const results = EffectResolver.resolvePlayerTurn([hero], [enemy]);

        expect(hero.currentHP).toBe(30); // Capped at max
        expect(results[0].actualValue).toBe(2); // Only healed 2
    });

    it('should add armor from shield dice', () => {
        hero.currentRolls = [{
            face: { type: 'shield', value: 5, target: 'self' },
            locked: false,
            assigned: true,
            targetId: hero.id
        }];

        const results = EffectResolver.resolvePlayerTurn([hero], [enemy]);

        expect(hero.shield).toBe(5);
        expect(results[0].effectType).toBe('shield');
    });

    it('should add mana correctly', () => {
        hero.mana = 0;

        hero.currentRolls = [{
            face: { type: 'mana', value: 3, target: 'self' },
            locked: false,
            assigned: true,
            targetId: hero.id
        }];

        const results = EffectResolver.resolvePlayerTurn([hero], [enemy]);

        expect(hero.mana).toBe(3);
        expect(results[0].effectType).toBe('mana');
    });
});
