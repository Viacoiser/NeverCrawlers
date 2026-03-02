import { Enemy } from '../game/entities/Enemy';
import { RNG } from '../game/core/RNG';
import { DiceConfig } from '../game/entities/DiceFace';

/**
 * Enemy configuration with dice
 */

const goblinDice: DiceConfig = {
    faces: [
        { type: 'attack', value: 1, target: 'enemy' },
        { type: 'attack', value: 1, target: 'enemy' },
        { type: 'attack', value: 1, target: 'enemy' },
        { type: 'attack', value: 2, target: 'enemy' },
        { type: 'blank', value: 0, target: 'self' },
        { type: 'blank', value: 0, target: 'self' }
    ]
};

const skeletonDice: DiceConfig = {
    faces: [
        { type: 'attack', value: 2, target: 'enemy' },
        { type: 'attack', value: 2, target: 'enemy' },
        { type: 'shield_spike', value: 3, target: 'enemy' },
        { type: 'shield_spike', value: 3, target: 'enemy' },
        { type: 'blank', value: 0, target: 'self' },
        { type: 'blank', value: 0, target: 'self' }
    ]
};

const armoredBeetleDice: DiceConfig = {
    faces: [
        { type: 'shield', value: 2, target: 'self' },
        { type: 'shield', value: 2, target: 'self' },
        { type: 'shield_spike', value: 2, target: 'enemy' },
        { type: 'shield', value: 2, target: 'self' },
        { type: 'attack', value: 2, target: 'enemy' },
        { type: 'blank', value: 0, target: 'self' }
    ]
};

const darkPriestDice: DiceConfig = {
    faces: [
        { type: 'holy_nova', value: 1, target: 'ally' }, // Heal 1 All Allies + Dmg 1 All Enemies
        { type: 'holy_nova', value: 1, target: 'ally' },
        { type: 'mass_shield', value: 2, target: 'ally' }, // Shield 2 All Allies
        { type: 'mass_shield', value: 2, target: 'ally' },
        { type: 'attack', value: 2, target: 'enemy' },
        { type: 'blank', value: 0, target: 'self' }
    ]
};

const rogueDrowDice: DiceConfig = {
    faces: [
        { type: 'attack', value: 2, target: 'enemy' },
        { type: 'attack', value: 2, target: 'enemy' },
        { type: 'poison_attack', value: 1, target: 'enemy' }, // 1 Dmg + Poison
        { type: 'ranged', value: 2, target: 'enemy' }, // "Range" 2 dmg
        { type: 'ranged', value: 2, target: 'enemy' },
        { type: 'blank', value: 0, target: 'self' }
    ]
};

const debugMageDice: DiceConfig = {
    faces: [
        { type: 'stun_attack', value: 1, target: 'enemy' },
        { type: 'silence_attack', value: 1, target: 'enemy' },
        { type: 'vulnerable_attack', value: 0, target: 'enemy' },
        { type: 'poison_attack', value: 1, target: 'enemy' },
        { type: 'attack', value: 5, target: 'enemy' },
        { type: 'blank', value: 0, target: 'self' }
    ]
};

export interface EnemyTemplate {
    name: string;
    type: string;
    baseHP: number;
    dice: DiceConfig;
    aiPattern: 'simple' | 'targetLowestHP' | 'targetBackline' | 'boss';
    description: string;
    passive?: string;
    category: 'mob' | 'boss' | 'summon';
}

export const ENEMY_TEMPLATES: Record<string, EnemyTemplate> = {
    goblin: {
        name: 'Goblin Scavenger',
        type: 'goblin',
        baseHP: 6,
        dice: goblinDice,
        aiPattern: 'simple',
        description: 'Small, annoying creature that attacks in groups',
        category: 'mob'
    },
    skeleton: {
        name: 'Skeleton Guard',
        type: 'skeleton',
        baseHP: 8,
        dice: skeletonDice,
        aiPattern: 'targetLowestHP',
        description: 'Undead warrior using a shield to strike',
        passive: 'undying',
        category: 'mob'
    },
    armored_beetle: {
        name: 'Armored Beetle',
        type: 'armored_beetle',
        baseHP: 10,
        dice: armoredBeetleDice,
        aiPattern: 'simple',
        description: 'Heavily armored bug that reflects damage',
        category: 'mob'
    },
    dark_priest: {
        name: 'Dark Priest',
        type: 'dark_priest', // dark_priest
        baseHP: 5,
        dice: darkPriestDice,
        aiPattern: 'targetLowestHP', // Smarts
        description: 'Corrupted healer dealing holy damage',
        category: 'mob'
    },
    // Necromancer
    necromancer: {
        name: 'Necromancer',
        type: 'necromancer',
        baseHP: 10,
        dice: {
            faces: [
                { type: 'attack', value: 4, target: 'enemy' },
                { type: 'holy_nova', value: 1, target: 'ally' },
                { type: 'summon', value: 1, target: 'self' }, // 1 = Skeleton
                { type: 'summon', value: 2, target: 'self' }, // 2 = Golem
                { type: 'blank', value: 0, target: 'self' },
                { type: 'blank', value: 0, target: 'self' }
            ]
        },
        aiPattern: 'boss', // or simple
        description: 'Summons undead minions',
        category: 'boss'
    },
    // Summoned Units
    summonedSkeleton: {
        name: 'Skeleton Minion',
        type: 'skeleton_minion',
        baseHP: 2,
        dice: {
            faces: [
                { type: 'attack', value: 1, target: 'enemy' },
                { type: 'attack', value: 1, target: 'enemy' },
                { type: 'attack', value: 1, target: 'enemy' },
                { type: 'attack', value: 1, target: 'enemy' },
                { type: 'blank', value: 0, target: 'self' },
                { type: 'blank', value: 0, target: 'self' }
            ]
        },
        aiPattern: 'simple',
        description: 'Weak summoned skeleton',
        category: 'summon'
    },
    golem: {
        name: 'Iron Golem',
        type: 'golem',
        baseHP: 6,
        dice: {
            faces: [
                { type: 'attack', value: 6, target: 'enemy' },
                { type: 'attack', value: 6, target: 'enemy' },
                { type: 'attack', value: 6, target: 'enemy' },
                { type: 'mass_shield', value: 1, target: 'ally' },
                { type: 'mass_shield', value: 1, target: 'ally' },
                { type: 'blank', value: 0, target: 'self' }
            ]
        },
        aiPattern: 'simple',
        description: 'Heavy hitter with shields',
        category: 'summon'
    },
    // Boss placeholder
    shadowLord: {
        name: 'Shadow Lord',
        type: 'boss',
        baseHP: 100,
        dice: goblinDice, // Placeholder dice
        aiPattern: 'boss',
        description: 'Powerful boss',
        category: 'boss'
    },
    // New Enemies
    orcBerserker: {
        name: 'Orc Berserker',
        type: 'orc_berserker',
        baseHP: 6,
        dice: {
            faces: [
                { type: 'attack', value: 4, target: 'enemy' },
                { type: 'attack', value: 4, target: 'enemy' },
                { type: 'attack', value: 4, target: 'enemy' },
                { type: 'rage', value: 2, target: 'self' },
                { type: 'reckless_attack', value: 5, target: 'enemy' },
                { type: 'blank', value: 0, target: 'self' }
            ]
        },
        aiPattern: 'simple',
        description: 'Enraged warrior that hurts himself to hurt you',
        category: 'mob'
    },
    rogue_drow: {
        name: 'Rogue Drow',
        type: 'rogue_drow',
        baseHP: 4,
        dice: rogueDrowDice,
        aiPattern: 'simple',
        description: 'Elusive assassin with poison weapons',
        passive: 'soft_evade',
        category: 'mob'
    },
    debug_mage: {
        name: 'Debug Mage',
        type: 'debug_mage',
        baseHP: 20,
        dice: debugMageDice,
        aiPattern: 'simple',
        description: 'Test dummy for status effects',
        category: 'mob'
    }
};

/**
 * Generate enemies for an encounter based on difficulty
 */
export function generateEncounter(encounterNumber: number, rng: RNG): Enemy[] {
    const enemies: Enemy[] = [];

    // Boss fight
    if (encounterNumber === 11) {
        const boss = ENEMY_TEMPLATES.shadowLord;
        enemies.push(new Enemy(
            `enemy_boss_1`,
            boss.name,
            boss.type,
            boss.baseHP,
            boss.dice,
            boss.aiPattern,
            undefined,
            boss.category
        ));
        return enemies;
    }

    // Encounter 1: Rogue Drow + Debug Mage (for testing)
    if (encounterNumber === 1 || encounterNumber === 99) {
        // Rogue Drow
        enemies.push(new Enemy(
            `enemy_1_0`,
            ENEMY_TEMPLATES.rogue_drow.name,
            ENEMY_TEMPLATES.rogue_drow.type,
            ENEMY_TEMPLATES.rogue_drow.baseHP,
            ENEMY_TEMPLATES.rogue_drow.dice,
            ENEMY_TEMPLATES.rogue_drow.aiPattern,
            ENEMY_TEMPLATES.rogue_drow.passive,
            ENEMY_TEMPLATES.rogue_drow.category
        ));

        // Debug Mage
        enemies.push(new Enemy(
            `enemy_1_1`,
            ENEMY_TEMPLATES.debug_mage.name,
            ENEMY_TEMPLATES.debug_mage.type,
            ENEMY_TEMPLATES.debug_mage.baseHP,
            ENEMY_TEMPLATES.debug_mage.dice,
            ENEMY_TEMPLATES.debug_mage.aiPattern,
            ENEMY_TEMPLATES.debug_mage.passive,
            ENEMY_TEMPLATES.debug_mage.category
        ));

        return enemies;
    }

    // Encounter 2: Test New Enemies (Drow, Skeleton, Necromancer)
    if (encounterNumber === 2 || encounterNumber === 98) {
        const testEnemies = ['rogue_drow', 'skeleton', 'necromancer'];
        testEnemies.forEach((key, i) => {
            const template = ENEMY_TEMPLATES[key];
            enemies.push(new Enemy(
                `enemy_test2_${i}`,
                template.name,
                template.type,
                template.baseHP,
                template.dice,
                template.aiPattern,
                template.passive,
                template.category
            ));
        });
        return enemies;
    }



    /*
    // Encounter 1-3: Goblins (2-4), but forcing Necromancer for testing
    if (encounterNumber === 1 || encounterNumber === 99) { // 99 for debug
        const template = ENEMY_TEMPLATES.necromancer;
        enemies.push(new Enemy(
            `enemy_necro_1`,
            template.name,
            template.type,
            template.baseHP,
            template.dice,
            template.aiPattern,
            undefined,
            template.category
        ));
        return enemies;
    }
    */


    // Encounter 3: Debug Mage
    if (encounterNumber === 3) {
        enemies.push(new Enemy(
            `enemy_debug_1`,
            ENEMY_TEMPLATES.debug_mage.name,
            ENEMY_TEMPLATES.debug_mage.type,
            ENEMY_TEMPLATES.debug_mage.baseHP,
            ENEMY_TEMPLATES.debug_mage.dice,
            ENEMY_TEMPLATES.debug_mage.aiPattern,
            ENEMY_TEMPLATES.debug_mage.passive,
            ENEMY_TEMPLATES.debug_mage.category
        ));
        return enemies;
    }

    // All other encounters: Mix of Skeletons and Goblins
    const count = rng.range(2, 3);
    for (let i = 0; i < count; i++) {
        // 50% chance of Skeleton or Goblin
        const template = rng.next() > 0.5 ? ENEMY_TEMPLATES.skeleton : ENEMY_TEMPLATES.goblin;
        enemies.push(new Enemy(
            `enemy_${encounterNumber}_${i}`,
            `${template.name} ${i + 1}`,
            template.type,
            template.baseHP,
            template.dice,
            template.aiPattern,
            template.passive,
            template.category
        ));
    }

    return enemies;
}
