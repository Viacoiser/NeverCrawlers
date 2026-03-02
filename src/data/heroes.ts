import { DiceConfig } from '../game/entities/DiceFace';
import { Hero } from '../game/entities/Hero';
import { createWarriorAbilities } from '../game/entities/WarriorAbilities';

/**
 * Hero templates with unique dice configurations
 */

// Warrior - Physical damage dealer (2 attack, 2 shield, 1 regen, 1 blank)
const warriorDice: DiceConfig = {
    faces: [
        { type: 'attack', value: 2, target: 'enemy' },      // Attack face 1 (red)
        { type: 'attack', value: 2, target: 'enemy' },      // Attack face 2 (red)
        { type: 'shield', value: 2, target: 'ally' },       // Shield face 1 (brown) -> Changed to Ally
        { type: 'shield', value: 2, target: 'ally' },       // Shield face 2 (brown) -> Changed to Ally
        { type: 'heal', value: 1, target: 'self' },         // Regen (1hp/turn x2 turns, green) -> Stays Self
        { type: 'blank', value: 0, target: 'self' }         // Blank (white)
    ]
};

// Mage - Magic caster (3 mana, 1 shield, 2 blank)
const mageDice: DiceConfig = {
    faces: [
        { type: 'mana', value: 3, target: 'self' },
        { type: 'mana', value: 2, target: 'self' },
        { type: 'mana', value: 1, target: 'self' },
        { type: 'attack', value: 1, target: 'enemy' },       // Shield -> Changed to Ally
        { type: 'shield', value: 2, target: 'ally' },      // Shield -> Changed to Ally
        { type: 'blank', value: 0, target: 'self' }
    ]
};

// Druid - Balanced support (2 attack, 2 shield, 2 heal)
const druidDice: DiceConfig = {
    faces: [
        { type: 'mana', value: 2, target: 'self' },
        { type: 'mana', value: 1, target: 'self' },
        { type: 'attack', value: 2, target: 'enemy' },
        { type: 'ranged', value: 2, target: 'enemy' },
        { type: 'heal', value: 2, target: 'ally' },
        { type: 'blank', value: 0, target: 'self' }
    ]
};

// Paladin - Tank (1 attack, 3 shield, 1 heal, 1 blank)
const paladinDice: DiceConfig = {
    faces: [
        { type: 'attack', value: 2, target: 'enemy' },
        { type: 'shield', value: 3, target: 'ally' },       // Shield -> Changed to Ally
        { type: 'shield', value: 2, target: 'ally' },       // Already Ally
        { type: 'shield', value: 1, target: 'ally' },       // Shield -> Changed to Ally
        { type: 'heal', value: 2, target: 'ally' },
        { type: 'blank', value: 0, target: 'self' }
    ]
};

// Priest - Support (New definition)
const priestDice: DiceConfig = {
    faces: [
        { type: 'attack', value: 1, target: 'enemy' },
        { type: 'heal', value: 3, target: 'ally' },
        { type: 'heal', value: 2, target: 'ally' },
        { type: 'revive', value: 1, target: 'ally' },
        { type: 'mana', value: 2, target: 'self' },
        { type: 'blank', value: 0, target: 'self' }
    ]
};

/**
 * Create starting party of 5 heroes
 */
export function createStartingParty(): Hero[] {
    return [
        new Hero('hero_warrior', 'Warrior', 6, warriorDice, createWarriorAbilities()),
        new Hero('hero_mage', 'Mage', 4, mageDice),
        new Hero('hero_druid', 'Druid', 5, druidDice),
        new Hero('hero_paladin', 'Paladin', 7, paladinDice),
        new Hero('hero_healer', 'Priest', 4, priestDice)
    ];
}

/**
 * Hero class definitions for reference
 */

