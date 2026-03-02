import { Item } from '../game/entities/Hero';
import { RNG } from '../game/core/RNG';

/**
 * Item pool for rewards
 */

export const ITEM_POOL: Item[] = [
    // Common items
    {
        id: 'item_sharp_blade',
        name: 'Sharp Blade',
        description: 'Increases attack dice by 1',
        rarity: 'common',
        effect: { type: 'modifyDice' }
    },
    {
        id: 'item_sturdy_shield',
        name: 'Sturdy Shield',
        description: 'Increases shield dice by 1',
        rarity: 'common',
        effect: { type: 'modifyDice' }
    },
    {
        id: 'item_healing_herb',
        name: 'Healing Herb',
        description: 'Increases heal dice by 1',
        rarity: 'common',
        effect: { type: 'modifyDice' }
    },
    {
        id: 'item_iron_armor',
        name: 'Iron Armor',
        description: 'Start each battle with 1 armor',
        rarity: 'common',
        effect: { type: 'passiveArmor', value: 1 }
    },

    // Uncommon items
    {
        id: 'item_lucky_coin',
        name: 'Lucky Coin',
        description: 'Gain one extra reroll per turn',
        rarity: 'uncommon',
        effect: { type: 'extraReroll', value: 1 }
    },
    {
        id: 'item_mana_crystal',
        name: 'Mana Crystal',
        description: 'Replace one blank with mana+2',
        rarity: 'uncommon',
        effect: { type: 'modifyDice' }
    },
    {
        id: 'item_power_gauntlet',
        name: 'Power Gauntlet',
        description: 'Increases all attack values by 1',
        rarity: 'uncommon',
        effect: { type: 'modifyDice' }
    },

    // Rare items
    {
        id: 'item_critical_ring',
        name: 'Critical Ring',
        description: '20% chance to double attack damage',
        rarity: 'rare',
        effect: { type: 'criticalChance', value: 20 }
    },
    {
        id: 'item_regeneration_charm',
        name: 'Regeneration Charm',
        description: 'Heal 2 HP at start of each turn',
        rarity: 'rare',
        effect: { type: 'passiveArmor', value: 0 }
    },
    {
        id: 'item_fortified_plate',
        name: 'Fortified Plate',
        description: 'Start each battle with 3 armor',
        rarity: 'rare',
        effect: { type: 'passiveArmor', value: 3 }
    }
];

/**
 * Generate random item reward
 */
export function generateRandomItem(rng: RNG): Item {
    // Weight rarities: 60% common, 30% uncommon, 10% rare
    const roll = rng.range(1, 100);
    let rarity: 'common' | 'uncommon' | 'rare';

    if (roll <= 60) {
        rarity = 'common';
    } else if (roll <= 90) {
        rarity = 'uncommon';
    } else {
        rarity = 'rare';
    }

    const itemsOfRarity = ITEM_POOL.filter(item => item.rarity === rarity);
    return rng.choose(itemsOfRarity);
}
