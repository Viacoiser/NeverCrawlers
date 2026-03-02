import { Entity } from './Entity';
import { DiceConfig, DiceRoll } from './DiceFace';
import { BaseAbility } from './Ability';

/**
 * Item that modifies hero capabilities
 */
export interface Item {
    id: string;
    name: string;
    description: string;
    rarity: 'common' | 'uncommon' | 'rare';
    effect: {
        type: 'modifyDice' | 'passiveArmor' | 'extraReroll' | 'criticalChance';
        value?: number;
        faceIndex?: number;
        newFace?: any;
    };
}

/**
 * Passive trait for heroes
 */
export interface PassiveTrait {
    id: string;
    name: string;
    description: string;
    effect: {
        type: 'startBattleArmor' | 'freeReroll' | 'extraHP' | 'damageBonus';
        value: number;
    };
}

/**
 * Hero class extending Entity with dice, level, and items
 */
export class Hero extends Entity {
    level: number;
    dice: DiceConfig;
    items: Item[];
    passiveTraits: PassiveTrait[];
    currentRolls: DiceRoll[];
    mana: number;
    maxMana: number;
    abilities: BaseAbility[]; // Añadido

    constructor(
        id: string,
        name: string,
        maxHP: number,
        dice: DiceConfig,
        abilities: BaseAbility[] = [] // Añadido
    ) {
        super(id, name, maxHP);
        this.level = 1;
        this.dice = dice;
        this.items = [];
        this.passiveTraits = [];
        this.currentRolls = [];
        this.mana = 0;
        this.maxMana = 10;
        this.abilities = abilities; // Añadido
    }

    addItem(item: Item): void {
        this.items.push(item);
        this.applyItemEffect(item);
    }

    private applyItemEffect(item: Item): void {
        // Item effects will be applied during gameplay
        // This is a placeholder for the effect system
    }

    addPassiveTrait(trait: PassiveTrait): void {
        this.passiveTraits.push(trait);
    }

    levelUp(hpIncrease: number = 5): void {
        this.level++;
        this.maxHP += hpIncrease;
        this.currentHP += hpIncrease;
    }

    addMana(amount: number): void {
        this.mana = Math.min(this.mana + amount, this.maxMana);
    }
}
