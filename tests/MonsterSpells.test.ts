import { describe, it, expect, beforeEach } from 'vitest';
import { Hero } from '../src/game/entities/Hero';
import { Enemy } from '../src/game/entities/Enemy';
import { GameState } from '../src/game/core/GameState';
import { CombatManager } from '../src/game/core/CombatManager';
import { DiceConfig, DiceFace } from '../src/game/entities/DiceFace';

describe('New Monster Spells & Passives', () => {
    let gameState: GameState;
    let combatManager: CombatManager;
    let hero: Hero;

    const blankFace: DiceFace = { type: 'blank', value: 0, target: 'self' };
    const attackFace: DiceFace = { type: 'attack', value: 5, target: 'enemy' };

    beforeEach(() => {
        gameState = new GameState(12345);
        const heroDice: DiceConfig = {
            faces: [attackFace, attackFace, attackFace, attackFace, attackFace, attackFace]
        };
        hero = new Hero('hero1', 'Warrior', 30, heroDice);
        gameState.heroes = [hero];
        combatManager = new CombatManager(gameState);
    });

    it('Skeleton: should trigger undying and then revive', () => {
        const skeletonDice: DiceConfig = {
            faces: [attackFace, attackFace, attackFace, attackFace, attackFace, attackFace]
        };
        const skeleton = new Enemy('skel1', 'Skeleton', 'skeleton', 10, skeletonDice, 'simple', 'undying');
        gameState.enemies = [skeleton];

        // 1. Kill the skeleton
        skeleton.takeDamage(15);
        expect(skeleton.currentHP).toBe(2);
        expect(skeleton.isBones).toBe(true);
        expect(skeleton.name).toBe('Bones');

        // 2. Resolve turn to see if it revives
        // Need to set intent for bones (handled automatically in resolveEnemyTurn calls planEnemyActions)
        const results = combatManager.resolveEnemyTurn();
        expect(skeleton.currentHP).toBe(5); // half of 10
        expect(skeleton.isBones).toBe(false);
        expect(results.some(r => r.effectType === 'revive')).toBe(true);
    });

    it('Rogue Drow: should evade the first attack only', () => {
        const drowDice: DiceConfig = {
            faces: [attackFace, attackFace, attackFace, attackFace, attackFace, attackFace]
        };
        const drow = new Enemy('drow1', 'Drow', 'rogue_drow', 8, drowDice, 'simple', 'soft_evade');
        gameState.enemies = [drow];

        expect(drow.softEvadeActive).toBe(true);

        // First attack
        const dmg1 = drow.takeDamage(5);
        expect(dmg1).toBe(0);
        expect(drow.currentHP).toBe(8);
        expect(drow.softEvadeActive).toBe(false);

        // Second attack
        const dmg2 = drow.takeDamage(5);
        expect(dmg2).toBe(5);
        expect(drow.currentHP).toBe(3);
    });

    it('Armored Beetle: should apply shield_spike (shield + aoe damage)', () => {
        const spikeFace: DiceFace = { type: 'shield_spike', value: 3, target: 'self' };
        const beetleDice: DiceConfig = {
            faces: [spikeFace, spikeFace, spikeFace, spikeFace, spikeFace, spikeFace]
        };
        const beetle = new Enemy('beetle1', 'Beetle', 'armored_beetle', 14, beetleDice);
        gameState.enemies = [beetle];

        // Plan actions
        combatManager.planEnemyActions();
        expect(beetle.shield).toBe(3); // Pre-casted

        // Resolve turn
        const results = combatManager.resolveEnemyTurn();
        expect(hero.currentHP).toBe(27); // 30 - 3
        expect(results.some(r => r.message.includes('Spike'))).toBe(true);

        // At start of next turn cycle (since I moved resetShield to resolvePlayerTurn)
        // Shield should still be there until resolvePlayerTurn is called
        expect(beetle.shield).toBe(3);
        combatManager.resolvePlayerTurn();
        expect(beetle.shield).toBe(0);
    });

    it('Dark Priest: should Holy Nova (heal allies + damage heroes)', () => {
        const novaFace: DiceFace = { type: 'holy_nova', value: 4, target: 'ally' };
        const priestDice: DiceConfig = {
            faces: [novaFace, novaFace, novaFace, novaFace, novaFace, novaFace]
        };
        const blankDice: DiceConfig = {
            faces: [blankFace, blankFace, blankFace, blankFace, blankFace, blankFace]
        };
        const priest = new Enemy('priest1', 'Priest', 'dark_priest', 12, priestDice);
        const woundedEnemy = new Enemy('mob1', 'Mob', 'goblin', 10, blankDice);
        woundedEnemy.currentHP = 2;

        gameState.enemies = [priest, woundedEnemy];

        combatManager.planEnemyActions();
        combatManager.resolveEnemyTurn();

        expect(woundedEnemy.currentHP).toBe(6); // 2 + 4
        expect(hero.currentHP).toBe(26); // 30 - 4
    });

    it('Poison Attack: should apply poison status and damage correctly', () => {
        const poisonFace: DiceFace = { type: 'poison_attack', value: 2, target: 'enemy' };
        const rogueDice: DiceConfig = {
            faces: [poisonFace, poisonFace, poisonFace, poisonFace, poisonFace, poisonFace]
        };
        const rogue = new Enemy('rogue1', 'Rogue', 'rogue_drow', 8, rogueDice);
        gameState.enemies = [rogue];

        combatManager.planEnemyActions();
        combatManager.resolveEnemyTurn();

        expect(hero.currentHP).toBe(28); // 30 - 2 (Attack damage only)
        expect(hero.statuses.some(s => s.id === 'poison')).toBe(true);

        // Poison ticks at end of player turn
        combatManager.resolvePlayerTurn();
        expect(hero.currentHP).toBe(27); // 28 - 1 (Poison damage)
    });

    it('Status Effects: Stun, Silence, Vulnerable', () => {
        const mageDice: DiceConfig = {
            faces: [
                { type: 'stun_attack', value: 1, target: 'enemy' },
                { type: 'silence_attack', value: 1, target: 'enemy' },
                { type: 'vulnerable_attack', value: 1, target: 'enemy' },
                attackFace, attackFace, attackFace
            ]
        };
        const mage = new Enemy('mage1', 'Mage', 'debug_mage', 20, mageDice);
        gameState.enemies = [mage];

        // Test Stun
        mage.currentIntent = { type: 'stun_attack', value: 1 };
        mage.currentTargetId = hero.id;
        combatManager.resolveEnemyTurn();
        expect(hero.statuses.some(s => s.id === 'stunned')).toBe(true);

        // Start next turn - should remain stunned
        combatManager.rollAllDice();
        expect(hero.currentRolls[0].face.type).toBe('blank');

        // Resolve player turn - should cleanse stun
        combatManager.resolvePlayerTurn();
        expect(hero.statuses.some(s => s.id === 'stunned')).toBe(false);

        // Test Vulnerable doubling
        mage.currentIntent = { type: 'vulnerable_attack', value: 1 };
        mage.currentTargetId = hero.id;
        combatManager.resolveEnemyTurn();
        expect(hero.statuses.some(s => s.id === 'vulnerable')).toBe(true);

        const dmg = hero.takeDamage(5);
        expect(dmg).toBe(10); // 5 * 2
    });

    it('Necromancer: should summon minions', () => {
        const summonFace: DiceFace = { type: 'summon', value: 1, target: 'self' };
        const necroDice: DiceConfig = {
            faces: [summonFace, summonFace, summonFace, summonFace, summonFace, summonFace]
        };
        const necro = new Enemy('necro1', 'Necromancer', 'necromancer', 10, necroDice);
        gameState.enemies = [necro];

        combatManager.planEnemyActions();
        combatManager.resolveEnemyTurn();

        expect(gameState.enemies.length).toBe(2);
        expect(gameState.enemies.some(e => e.enemyType === 'skeleton_minion')).toBe(true);
    });
});
