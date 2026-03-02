import { Hero } from './Hero';
import { Enemy } from './Enemy';

/**
 * Ability Condition Types
 */
export type AbilityCondition =
    | { type: 'none' }
    | { type: 'dice_assigned'; diceType: 'attack' | 'any'; minimum: number }
    | { type: 'hp_threshold'; threshold: number; operator: '<' | '>' | '<=' | '>=' }
    | { type: 'turn_number'; turn: number; operator: '<' | '>' | '=' }
    | { type: 'enemy_count'; count: number; operator: '<' | '>' };

/**
 * Ability Timing
 */
export type AbilityTiming =
    | 'start_turn'      // Al inicio del turno
    | 'during_assignment' // Durante la asignación de dados
    | 'end_turn'        // Al final del turno
    | 'any_time';       // Cualquier momento

/**
 * Ability Effect Types
 */
export interface AbilityEffect {
    type: 'damage' | 'heal' | 'buff' | 'debuff' | 'cleanse' | 'shield' | 'custom';
    value?: number;
    target?: 'self' | 'ally' | 'enemy' | 'all_allies' | 'all_enemies';
    duration?: number; // Turnos
    customEffect?: (caster: Hero, targets: (Hero | Enemy)[]) => void;
}

/**
 * Ability Result - Para feedback visual
 */
export interface AbilityResult {
    success: boolean;
    abilityId: string;
    casterId: string;
    affectedTargets: string[]; // IDs de entidades afectadas
    message: string;
    details?: {
        damageDealt?: number;
        healingDone?: number;
        buffsApplied?: string[];
        debuffsRemoved?: string[];
    };
}

/**
 * Base Ability Interface
 */
export interface Ability {
    id: string;
    name: string;
    description: string;

    // Resource
    usesPerBattle: number;
    usesRemaining: number;

    // Restrictions
    condition: AbilityCondition;
    timing: AbilityTiming;

    // Effect
    effect: AbilityEffect;

    // Methods
    canUse(caster: Hero, context: AbilityContext): boolean;
    use(caster: Hero, context: AbilityContext): AbilityResult;
    reset(): void; // Reset uses at start of battle
}

/**
 * Context for ability usage
 */
export interface AbilityContext {
    turn: number;
    heroes: Hero[];
    enemies: Enemy[];
    diceAssignedThisTurn?: number; // Cuántos dados se han asignado
    attackDiceAssignedThisTurn?: number; // Cuántos dados de attack se asignaron
    targetId?: string; // Para abilities con target
}

/**
 * Base Ability Class
 */
export abstract class BaseAbility implements Ability {
    id: string;
    name: string;
    description: string;
    usesPerBattle: number;
    usesRemaining: number;
    condition: AbilityCondition;
    timing: AbilityTiming;
    effect: AbilityEffect;

    constructor(
        id: string,
        name: string,
        description: string,
        usesPerBattle: number,
        condition: AbilityCondition,
        timing: AbilityTiming,
        effect: AbilityEffect
    ) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.usesPerBattle = usesPerBattle;
        this.usesRemaining = usesPerBattle;
        this.condition = condition;
        this.timing = timing;
        this.effect = effect;
    }

    canUse(caster: Hero, context: AbilityContext): boolean {
        // Check if has uses remaining
        if (this.usesRemaining <= 0) {
            return false;
        }

        // Check condition
        return this.checkCondition(caster, context);
    }

    protected checkCondition(caster: Hero, context: AbilityContext): boolean {
        switch (this.condition.type) {
            case 'none':
                return true;

            case 'dice_assigned':
                const diceCount = this.condition.diceType === 'attack'
                    ? (context.attackDiceAssignedThisTurn || 0)
                    : (context.diceAssignedThisTurn || 0);
                return diceCount >= this.condition.minimum;

            case 'hp_threshold':
                const hpPercent = caster.currentHP / caster.maxHP;
                const threshold = this.condition.threshold;
                switch (this.condition.operator) {
                    case '<': return hpPercent < threshold;
                    case '>': return hpPercent > threshold;
                    case '<=': return hpPercent <= threshold;
                    case '>=': return hpPercent >= threshold;
                }
                break;

            case 'turn_number':
                switch (this.condition.operator) {
                    case '<': return context.turn < this.condition.turn;
                    case '>': return context.turn > this.condition.turn;
                    case '=': return context.turn === this.condition.turn;
                }
                break;

            case 'enemy_count':
                const enemyCount = context.enemies.filter(e => e.isAlive()).length;
                switch (this.condition.operator) {
                    case '<': return enemyCount < this.condition.count;
                    case '>': return enemyCount > this.condition.count;
                }
                break;
        }

        return false;
    }

    abstract use(caster: Hero, context: AbilityContext): AbilityResult;

    reset(): void {
        this.usesRemaining = this.usesPerBattle;
    }
}
