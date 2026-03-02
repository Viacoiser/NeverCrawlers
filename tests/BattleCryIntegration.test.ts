import { describe, it, expect } from 'vitest';
import { Hero } from '../src/game/entities/Hero';
import { Enemy } from '../src/game/entities/Enemy';
import { EffectResolver } from '../src/game/core/EffectResolver';
import { BattleCry } from '../src/game/entities/WarriorAbilities';

describe('Battle Cry Integration with EffectResolver', () => {
    it('should apply +2 damage bonus to attacks when battle_cry buff is active', () => {
        // Create warrior
        const warrior = new Hero(
            'warrior_1',
            'Warrior',
            8,
            {
                faces: [
                    { type: 'attack', value: 2, target: 'enemy' },
                    { type: 'attack', value: 2, target: 'enemy' },
                    { type: 'shield', value: 2, target: 'ally' },
                    { type: 'shield', value: 2, target: 'ally' },
                    { type: 'heal', value: 1, target: 'self' },
                    { type: 'blank', value: 0, target: 'self' }
                ]
            }
        );

        // Create enemy
        const enemy = new Enemy(
            'enemy_1',
            'Goblin',
            'goblin',
            10,
            {
                faces: [
                    { type: 'attack', value: 1, target: 'enemy' },
                    { type: 'attack', value: 1, target: 'enemy' },
                    { type: 'attack', value: 1, target: 'enemy' },
                    { type: 'attack', value: 2, target: 'enemy' },
                    { type: 'blank', value: 0, target: 'self' },
                    { type: 'blank', value: 0, target: 'self' }
                ]
            },
            'simple'
        );

        // Apply battle_cry buff
        warrior.addStatus('battle_cry', 2, 1);

        // Create an attack assignment
        warrior.currentRolls = [
            {
                face: { type: 'attack', value: 2, target: 'enemy' },
                locked: false,
                assigned: true,
                targetId: 'enemy_1'
            }
        ];

        // Resolve the attack
        const results = EffectResolver.resolvePlayerTurn([warrior], [enemy]);

        // Should deal 4 damage (2 base + 2 from battle_cry)
        expect(results).toHaveLength(1);
        expect(results[0].value).toBe(4); // Buffed damage value
        expect(results[0].actualValue).toBe(4); // Actual damage dealt
        expect(enemy.currentHP).toBe(6); // 10 - 4 = 6
    });

    it('should not apply bonus to non-attack dice', () => {
        const warrior = new Hero(
            'warrior_1',
            'Warrior',
            8,
            {
                faces: [
                    { type: 'heal', value: 2, target: 'ally' },
                    { type: 'shield', value: 2, target: 'ally' },
                    { type: 'attack', value: 2, target: 'enemy' },
                    { type: 'attack', value: 2, target: 'enemy' },
                    { type: 'blank', value: 0, target: 'self' },
                    { type: 'blank', value: 0, target: 'self' }
                ]
            }
        );

        // Apply battle_cry buff
        warrior.addStatus('battle_cry', 2, 1);

        // Create heal assignment (should NOT be buffed)
        warrior.currentRolls = [
            {
                face: { type: 'heal', value: 2, target: 'ally' },
                locked: false,
                assigned: true,
                targetId: 'warrior_1'
            }
        ];

        // Reduce HP to allow healing
        warrior.takeDamage(5);
        const hpBefore = warrior.currentHP;

        // Resolve
        const results = EffectResolver.resolvePlayerTurn([warrior], []);

        // Should heal 2 HP (not 4)
        expect(results[0].value).toBe(2); // NOT buffed
        expect(warrior.currentHP).toBe(hpBefore + 2);
    });

    it('should stack with multiple buffs if implemented', () => {
        const warrior = new Hero(
            'warrior_1',
            'Warrior',
            8,
            {
                faces: [
                    { type: 'attack', value: 2, target: 'enemy' },
                    { type: 'attack', value: 2, target: 'enemy' },
                    { type: 'shield', value: 2, target: 'ally' },
                    { type: 'shield', value: 2, target: 'ally' },
                    { type: 'heal', value: 1, target: 'self' },
                    { type: 'blank', value: 0, target: 'self' }
                ]
            }
        );

        const enemy = new Enemy(
            'enemy_1',
            'Goblin',
            'goblin',
            15,
            {
                faces: [
                    { type: 'attack', value: 1, target: 'enemy' },
                    { type: 'attack', value: 1, target: 'enemy' },
                    { type: 'attack', value: 1, target: 'enemy' },
                    { type: 'attack', value: 2, target: 'enemy' },
                    { type: 'blank', value: 0, target: 'self' },
                    { type: 'blank', value: 0, target: 'self' }
                ]
            },
            'simple'
        );

        // Apply battle_cry buff
        warrior.addStatus('battle_cry', 2, 1);

        // Note: Currently only battle_cry is implemented
        // Future buffs like "berserk" or "blessed" could stack

        // Create attack
        warrior.currentRolls = [
            {
                face: { type: 'attack', value: 3, target: 'enemy' },
                locked: false,
                assigned: true,
                targetId: 'enemy_1'
            }
        ];

        const results = EffectResolver.resolvePlayerTurn([warrior], [enemy]);

        // Should deal 5 damage (3 base + 2 from battle_cry)
        expect(results[0].value).toBe(5);
        expect(enemy.currentHP).toBe(10); // 15 - 5 = 10
    });
});
