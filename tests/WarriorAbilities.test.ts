import { describe, it, expect, beforeEach } from 'vitest';
import { Hero } from '../src/game/entities/Hero';
import { Enemy } from '../src/game/entities/Enemy';
import { Cleave, BattleCry, SecondWind, createWarriorAbilities } from '../src/game/entities/WarriorAbilities';
import { AbilityContext } from '../src/game/entities/Ability';

describe('Warrior Abilities', () => {
    let warrior: Hero;
    let mage: Hero;
    let paladin: Hero;
    let enemy1: Enemy;
    let enemy2: Enemy;
    let enemy3: Enemy;
    let context: AbilityContext;

    beforeEach(() => {
        // Create heroes
        warrior = new Hero(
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
            },
            createWarriorAbilities()
        );

        mage = new Hero(
            'mage_1',
            'Mage',
            4,
            {
                faces: [
                    { type: 'mana', value: 3, target: 'self' },
                    { type: 'mana', value: 2, target: 'self' },
                    { type: 'mana', value: 1, target: 'self' },
                    { type: 'attack', value: 1, target: 'enemy' },
                    { type: 'shield', value: 2, target: 'ally' },
                    { type: 'blank', value: 0, target: 'self' }
                ]
            }
        );

        paladin = new Hero(
            'paladin_1',
            'Paladin',
            7,
            {
                faces: [
                    { type: 'attack', value: 2, target: 'enemy' },
                    { type: 'shield', value: 3, target: 'ally' },
                    { type: 'shield', value: 2, target: 'ally' },
                    { type: 'shield', value: 1, target: 'ally' },
                    { type: 'heal', value: 2, target: 'ally' },
                    { type: 'blank', value: 0, target: 'self' }
                ]
            }
        );

        // Create enemies in a row
        enemy1 = new Enemy(
            'enemy_1',
            'Goblin 1',
            'goblin',
            6,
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

        enemy2 = new Enemy(
            'enemy_2',
            'Goblin 2',
            'goblin',
            6,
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

        enemy3 = new Enemy(
            'enemy_3',
            'Goblin 3',
            'goblin',
            6,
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

        // Setup context
        context = {
            turn: 1,
            heroes: [warrior, mage, paladin],
            enemies: [enemy1, enemy2, enemy3],
            diceAssignedThisTurn: 0,
            attackDiceAssignedThisTurn: 0
        };
    });

    describe('Cleave', () => {
        it('should be usable without requiring attack dice', () => {
            const cleave = new Cleave();

            // No dice assigned - should still be usable
            const canUse = cleave.canUse(warrior, context);
            expect(canUse).toBe(true);
        });

        it('should deal 3 damage to target and 1 to adjacent enemies', () => {
            const cleave = new Cleave();
            context.targetId = 'enemy_2'; // Middle enemy

            const result = cleave.use(warrior, context);

            expect(result.success).toBe(true);
            expect(result.affectedTargets).toHaveLength(3); // All 3 enemies
            expect(enemy2.currentHP).toBe(3); // 6 - 3 = 3
            expect(enemy1.currentHP).toBe(5); // 6 - 1 = 5 (adjacent left)
            expect(enemy3.currentHP).toBe(5); // 6 - 1 = 5 (adjacent right)
        });

        it('should only damage adjacent enemies that exist', () => {
            const cleave = new Cleave();
            context.targetId = 'enemy_1'; // Left-most enemy (no left adjacent)

            const result = cleave.use(warrior, context);

            expect(result.success).toBe(true);
            expect(result.affectedTargets).toHaveLength(2); // Only enemy1 and enemy2
            expect(enemy1.currentHP).toBe(3); // 6 - 3 = 3
            expect(enemy2.currentHP).toBe(5); // 6 - 1 = 5 (adjacent right)
            expect(enemy3.currentHP).toBe(6); // Untouched
        });

        it('should consume uses correctly', () => {
            const cleave = new Cleave();
            expect(cleave.usesRemaining).toBe(2);

            context.targetId = 'enemy_2';

            // First use
            cleave.use(warrior, context);
            expect(cleave.usesRemaining).toBe(1);

            // Second use
            cleave.use(warrior, context);
            expect(cleave.usesRemaining).toBe(0);

            // Should not be usable anymore
            expect(cleave.canUse(warrior, context)).toBe(false);
        });

        it('should reset uses on battle start', () => {
            const cleave = new Cleave();
            context.targetId = 'enemy_1';

            // Use both charges
            cleave.use(warrior, context);
            cleave.use(warrior, context);
            expect(cleave.usesRemaining).toBe(0);

            // Reset for new battle
            cleave.reset();
            expect(cleave.usesRemaining).toBe(2);
        });

        it('should not damage dead adjacent enemies', () => {
            const cleave = new Cleave();
            context.targetId = 'enemy_2';

            // Kill enemy3
            enemy3.takeDamage(100);
            expect(enemy3.isAlive()).toBe(false);

            const result = cleave.use(warrior, context);

            expect(result.success).toBe(true);
            expect(result.affectedTargets).toHaveLength(2); // Only enemy1 and enemy2
        });
    });

    describe('Battle Cry', () => {
        it('should be usable with no conditions', () => {
            const battleCry = new BattleCry();

            const canUse = battleCry.canUse(warrior, context);
            expect(canUse).toBe(true);
        });

        it('should apply +2 attack buff to all alive allies', () => {
            const battleCry = new BattleCry();

            const result = battleCry.use(warrior, context);

            expect(result.success).toBe(true);
            expect(result.affectedTargets).toHaveLength(3); // All 3 heroes

            // Check buffs applied
            expect(warrior.statuses.find(s => s.id === 'battle_cry')).toBeDefined();
            expect(mage.statuses.find(s => s.id === 'battle_cry')).toBeDefined();
            expect(paladin.statuses.find(s => s.id === 'battle_cry')).toBeDefined();

            // Check buff values
            const warriorBuff = warrior.statuses.find(s => s.id === 'battle_cry');
            expect(warriorBuff?.value).toBe(2);
            expect(warriorBuff?.duration).toBe(1);
        });

        it('should not buff dead allies', () => {
            const battleCry = new BattleCry();

            // Kill mage
            mage.takeDamage(100);
            expect(mage.isAlive()).toBe(false);

            const result = battleCry.use(warrior, context);

            expect(result.success).toBe(true);
            expect(result.affectedTargets).toHaveLength(2); // Only warrior and paladin
            expect(mage.statuses.find(s => s.id === 'battle_cry')).toBeUndefined();
        });

        it('should only be usable once per battle', () => {
            const battleCry = new BattleCry();
            expect(battleCry.usesRemaining).toBe(1);

            battleCry.use(warrior, context);
            expect(battleCry.usesRemaining).toBe(0);

            // Cannot use again
            expect(battleCry.canUse(warrior, context)).toBe(false);
        });

        it('should reset uses on battle start', () => {
            const battleCry = new BattleCry();

            battleCry.use(warrior, context);
            expect(battleCry.usesRemaining).toBe(0);

            battleCry.reset();
            expect(battleCry.usesRemaining).toBe(1);
        });
    });

    describe('Second Wind', () => {
        it('should be usable at any HP level', () => {
            const secondWind = new SecondWind();

            // At 100% HP
            expect(warrior.currentHP).toBe(8);
            expect(secondWind.canUse(warrior, context)).toBe(true);

            // At 50% HP
            warrior.takeDamage(4);
            expect(warrior.currentHP).toBe(4);
            expect(secondWind.canUse(warrior, context)).toBe(true);

            // At low HP
            warrior.takeDamage(2);
            expect(warrior.currentHP).toBe(2);
            expect(secondWind.canUse(warrior, context)).toBe(true);
        });

        it('should heal 3 HP', () => {
            const secondWind = new SecondWind();

            // Reduce to 3/8 HP
            warrior.takeDamage(5);
            expect(warrior.currentHP).toBe(3);

            const result = secondWind.use(warrior, context);

            expect(result.success).toBe(true);
            expect(warrior.currentHP).toBe(6); // 3 + 3 = 6
            expect(result.details?.healingDone).toBe(3);
        });

        it('should not overheal', () => {
            const secondWind = new SecondWind();

            // At 7/8 HP
            warrior.takeDamage(1);
            expect(warrior.currentHP).toBe(7);

            const result = secondWind.use(warrior, context);

            // Should heal only 1 HP to reach max (8)
            expect(warrior.currentHP).toBe(8);
            expect(result.details?.healingDone).toBe(1);
        });
    });

    it('should remove 1 random debuff', () => {
        const secondWind = new SecondWind();

        // Add debuffs
        warrior.addStatus('poison', 1, 3);
        warrior.addStatus('stunned', 1, 1);

        expect(warrior.statuses).toHaveLength(2);

        const result = secondWind.use(warrior, context);

        expect(result.success).toBe(true);
        expect(warrior.statuses).toHaveLength(1); // One removed
        expect(result.details?.debuffsRemoved).toHaveLength(1);
    });

    it('should work even with no debuffs', () => {
        const secondWind = new SecondWind();

        warrior.takeDamage(5); // 3/8 HP
        expect(warrior.statuses).toHaveLength(0);

        const result = secondWind.use(warrior, context);

        expect(result.success).toBe(true);
        expect(warrior.currentHP).toBe(6);
        expect(result.details?.debuffsRemoved).toHaveLength(0);
    });

    it('should only remove debuffs, not buffs', () => {
        const secondWind = new SecondWind();

        warrior.addStatus('poison', 1, 3); // Debuff
        warrior.addStatus('battle_cry', 2, 1); // Buff

        const result = secondWind.use(warrior, context);

        expect(result.success).toBe(true);

        // Battle cry should still be there
        expect(warrior.statuses.find(s => s.id === 'battle_cry')).toBeDefined();

        // Poison should be removed
        expect(warrior.statuses.find(s => s.id === 'poison')).toBeUndefined();
    });

    it('should only be usable once per battle', () => {
        const secondWind = new SecondWind();

        expect(secondWind.usesRemaining).toBe(1);

        secondWind.use(warrior, context);
        expect(secondWind.usesRemaining).toBe(0);

        // Cannot use again
        expect(secondWind.canUse(warrior, context)).toBe(false);
    });
});

describe('Factory Function', () => {
    it('should create all 3 warrior abilities', () => {
        const abilities = createWarriorAbilities();

        expect(abilities).toHaveLength(3);
        expect(abilities[0]).toBeInstanceOf(Cleave);
        expect(abilities[1]).toBeInstanceOf(BattleCry);
        expect(abilities[2]).toBeInstanceOf(SecondWind);
    });

    it('should create fresh instances with full uses', () => {
        const abilities = createWarriorAbilities();

        expect(abilities[0].usesRemaining).toBe(2); // Cleave
        expect(abilities[1].usesRemaining).toBe(1); // Battle Cry
        expect(abilities[2].usesRemaining).toBe(1); // Second Wind
    });
});

