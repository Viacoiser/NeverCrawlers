import { Hero, PassiveTrait } from '../game/entities/Hero';
import { DiceFace } from '../game/entities/DiceFace';

/**
 * Level-up reward options
 */

export interface LevelUpOption {
    id: string;
    name: string;
    description: string;
    type: 'hp' | 'diceUpgrade' | 'passive';
    apply: (hero: Hero) => void;
}

/**
 * Generate level-up options for a hero
 */
export function generateLevelUpOptions(hero: Hero): LevelUpOption[] {
    const options: LevelUpOption[] = [];

    // Option 1: Increase max HP
    options.push({
        id: 'levelup_hp',
        name: 'Vitality Boost',
        description: '+8 Max HP',
        type: 'hp',
        apply: (h: Hero) => {
            h.maxHP += 8;
            h.currentHP += 8;
        }
    });

    // Option 2: Upgrade a dice face
    options.push({
        id: 'levelup_dice',
        name: 'Sharpen Skills',
        description: 'Improve one attack die by +1',
        type: 'diceUpgrade',
        apply: (h: Hero) => {
            // Find first attack face and increase its value
            for (let i = 0; i < h.dice.faces.length; i++) {
                if (h.dice.faces[i].type === 'attack') {
                    h.dice.faces[i] = {
                        ...h.dice.faces[i],
                        value: h.dice.faces[i].value + 1
                    };
                    break;
                }
            }
        }
    });

    // Option 3: Add passive trait (class-specific)
    const passiveTrait = getPassiveTraitForHero(hero);
    options.push({
        id: 'levelup_passive',
        name: passiveTrait.name,
        description: passiveTrait.description,
        type: 'passive',
        apply: (h: Hero) => {
            h.addPassiveTrait(passiveTrait);
        }
    });

    return options;
}

/**
 * Get appropriate passive trait based on hero
 */
function getPassiveTraitForHero(hero: Hero): PassiveTrait {
    // Check which hero and their current traits
    const hasPassive = hero.passiveTraits.length > 0;

    if (hero.id === 'hero_warrior') {
        return {
            id: 'passive_stalwart',
            name: 'Stalwart Defense',
            description: 'Start each battle with 2 armor',
            effect: { type: 'startBattleArmor', value: 2 }
        };
    } else if (hero.id === 'hero_paladin') {
        // Was hero_cleric logic (tank)
        return {
            id: 'passive_divine_shield',
            name: 'Divine Shield',
            description: 'Start each battle with 3 armor',
            effect: { type: 'startBattleArmor', value: 3 }
        };
    } else if (hero.id === 'hero_mage') {
        return {
            id: 'passive_arcane_power',
            name: 'Arcane Power',
            description: 'Attacks deal +2 damage',
            effect: { type: 'damageBonus', value: 2 }
        };
    } else if (hero.id === 'hero_druid') {
        return {
            id: 'passive_precision',
            name: 'Precision',
            description: 'Attacks deal +1 damage',
            effect: { type: 'damageBonus', value: 1 }
        };
    } else if (hero.id === 'hero_healer') {
        return {
            id: 'passive_blessed',
            name: 'Divine Guidance',
            description: 'Start with 1 extra reroll',
            effect: { type: 'freeReroll', value: 1 }
        };
    } else {
        return {
            id: 'passive_lucky',
            name: 'Lucky',
            description: 'Start with one extra reroll',
            effect: { type: 'freeReroll', value: 1 }
        };
    }
}
