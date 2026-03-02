/**
 * Dice face types and targeting rules
 */
export type DiceFaceType =
    | 'attack'          // Atk: Physical damage
    | 'shield'          // Shield: Prevent damage
    | 'regen'           // Regen: Heal over turns
    | 'heal'            // Heal: Instant recover hp
    | 'blank'           // Blank: Do nothing
    | 'ranged'          // ad: Atk distance
    | 'mana'            // MP: Gain mana
    | 'evade'           // Evade: Avoid physical dmg
    | 'holy_nova'       // Holy Nova: Area Heal + dmg to all
    | 'mass_shield'     // Mass Shield: Area Shield
    | 'buff'            // Generic buff (kept for legacy/future)
    | 'shield_spike'    // Shield + Damage (Skeleton)
    | 'summon'          // Summon a new enemy
    | 'rage'            // Buff +Attack (Orc)
    | 'reckless_attack' // Attack + Self Damage (Orc)
    | 'revive'          // Revive fallen ally
    | 'poison_attack'   // Attack + Poison
    | 'stun_attack'     // Attack + Stun (1 turn)
    | 'silence_attack'  // Attack + Silence (1 turn)
    | 'vulnerable_attack'; // Attack + Vulnerable (2 turns)
export type DiceTarget = 'enemy' | 'ally' | 'self';

export interface DiceFace {
    type: DiceFaceType;
    value: number;
    target: DiceTarget;
}

export interface DiceRoll {
    face: DiceFace;
    locked: boolean;
    assigned: boolean;
    targetId?: string;
}

/**
 * Dice configuration for a hero (6 faces)
 */
export interface DiceConfig {
    faces: [DiceFace, DiceFace, DiceFace, DiceFace, DiceFace, DiceFace];
}

/**
 * Create a dice roll result from a face
 */
export function createDiceRoll(face: DiceFace): DiceRoll {
    return {
        face,
        locked: false,
        assigned: false
    };
}
