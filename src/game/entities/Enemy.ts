import { Entity } from './Entity';
import { DiceConfig } from './DiceFace';
import { RNG } from '../core/RNG';

/**
 * Enemy AI pattern types
 */
export type AIPattern = 'simple' | 'targetLowestHP' | 'targetBackline' | 'boss';

/**
 * Enemy action definition
 */
export interface EnemyAction {
    type: 'attack' | 'heavyAttack' | 'aoe' | 'buff' | 'shield_spike' | 'blank' | 'revive' | 'wait' | 'summon' | 'heal' | 'holy_nova' | 'rage' | 'reckless_attack' | 'shield' | 'mass_shield' | 'poison_attack' | 'stun_attack' | 'silence_attack' | 'vulnerable_attack';
    damage?: number; // For compatibility
    value?: number;
    targets?: number;
    summonId?: string; // ID of the enemy template to summon
}

/**
 * Enemy class
 */
export class Enemy extends Entity {
    enemyType: string;
    aiPattern: AIPattern;
    turnCounter: number;
    currentIntent: EnemyAction | null = null;
    currentTargetId: string | null = null;
    dice: DiceConfig;
    passive?: string;
    isBones: boolean = false; // For skeleton mechanic
    lastRolledFaceIndex: number = 0;
    category: 'mob' | 'boss' | 'summon';
    attackBuff: number = 0; // Permanent damage buff
    softEvadeActive: boolean = false; // For rogue drow passive

    constructor(
        id: string,
        name: string,
        enemyType: string,
        maxHP: number,
        dice: DiceConfig,
        aiPattern: AIPattern = 'simple',
        passive?: string,
        category: 'mob' | 'boss' | 'summon' = 'mob'
    ) {
        super(id, name, maxHP);
        this.category = category;
        this.enemyType = enemyType;
        this.aiPattern = aiPattern;
        this.turnCounter = 0;
        this.dice = dice;
        this.passive = passive;
        this.attackBuff = 0;
        this.softEvadeActive = (passive === 'soft_evade');
    }

    /**
     * Override takeDamage to handle 'undying' passive
     */
    takeDamage(amount: number): number {
        // Soft Evade Mechanic (Rogue Drow)
        if (this.passive === 'soft_evade' && this.softEvadeActive && amount > 0) {
            this.softEvadeActive = false;
            return 0; // Evaded!
        }

        const actualDamage = super.takeDamage(amount);

        // Undying Mechanic (Skeleton)
        if (this.currentHP <= 0 && this.passive === 'undying' && !this.isBones) {
            this.currentHP = 2;
            this.isBones = true;
            this.name = "Bones";
        }

        return actualDamage;
    }

    resetTurnState(): void {
        if (this.passive === 'soft_evade') {
            this.softEvadeActive = true;
        }
    }

    /**
     * Determine intent for this turn by rolling their dice
     */
    rollDiceIntent(rng?: RNG): void {
        if (!this.isAlive()) {
            this.currentIntent = { type: 'blank', value: 0 };
            return;
        }

        if (this.isBones) {
            this.currentIntent = { type: 'revive', value: Math.floor(this.maxHP / 2) };
            return;
        }

        // Use provided RNG or fallback to Math.random (0-5)
        let index = 0;
        if (rng) {
            index = rng.range(0, 5);
        } else {
            index = Math.floor(Math.random() * 6);
        }

        this.lastRolledFaceIndex = index;
        const face = this.dice.faces[index];

        // Map DiceFaceType to EnemyAction type if needed
        let actionType: EnemyAction['type'] = 'attack'; // default
        let summonId: string | undefined;

        switch (face.type) {
            case 'attack': actionType = 'attack'; break;
            case 'shield': actionType = 'shield'; break;
            case 'shield_spike': actionType = 'shield_spike'; break;
            case 'blank': actionType = 'blank'; break;
            case 'buff': actionType = 'buff'; break;
            case 'heal': actionType = 'heal'; break;
            case 'holy_nova': actionType = 'holy_nova'; break;
            case 'mass_shield': actionType = 'mass_shield'; break;
            case 'rage': actionType = 'rage'; break;
            case 'reckless_attack': actionType = 'reckless_attack'; break;
            case 'poison_attack': actionType = 'poison_attack'; break;
            case 'stun_attack': actionType = 'stun_attack'; break;
            case 'silence_attack': actionType = 'silence_attack'; break;
            case 'vulnerable_attack': actionType = 'vulnerable_attack'; break;
            case 'summon':
                actionType = 'summon';
                // We'll use face.value to map to an ID: 1=skeleton, 2=golem
                summonId = face.value === 1 ? 'skeleton' : 'golem';
                break;
            default: actionType = 'attack'; // Fallback
        }

        // Calculate damage including buffs
        let damage = 0;
        if (['attack', 'reckless_attack', 'poison_attack', 'stun_attack', 'silence_attack', 'vulnerable_attack', 'shield_spike'].includes(actionType)) {
            damage = face.value + this.attackBuff;
        }

        this.currentIntent = {
            type: actionType,
            value: face.value, // Raw value from dice
            damage: damage,    // Calculated damage with buffs
            summonId
        };
    }



    /**
     * Get dice faces with active buffs applied (e.g. Rage)
     */
    getEffectiveFaces(): import('./DiceFace').DiceFace[] {
        return this.dice.faces.map(face => {
            // Clone face to avoid mutating config
            const newFace = { ...face };

            // Apply Attack Buff
            if ((newFace.type === 'attack' || newFace.type === 'reckless_attack') && this.attackBuff > 0) {
                newFace.value += this.attackBuff;
            }

            return newFace;
        });
    }
}
