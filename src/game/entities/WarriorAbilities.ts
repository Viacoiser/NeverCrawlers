import { Hero } from './Hero';
import { Enemy } from './Enemy';
import { BaseAbility, AbilityContext, AbilityResult } from './Ability';

/**
 * CLEAVE
 * 2 usos por batalla
 * Condición: Ninguna
 * Efecto: 3 daño al objetivo + 1 daño a cada enemigo adyacente
 */
export class Cleave extends BaseAbility {
    constructor() {
        super(
            'warrior_cleave',
            'Cleave',
            '3 damage to target + 1 damage to adjacent enemies.',
            2, // 2 uses per battle
            {
                type: 'none'
            },
            'any_time',
            {
                type: 'damage',
                value: 3,
                target: 'enemy'
            }
        );
    }

    use(caster: Hero, context: AbilityContext): AbilityResult {
        if (!this.canUse(caster, context)) {
            return {
                success: false,
                abilityId: this.id,
                casterId: caster.id,
                affectedTargets: [],
                message: 'Cannot use Cleave - conditions not met'
            };
        }

        if (!context.targetId) {
            return {
                success: false,
                abilityId: this.id,
                casterId: caster.id,
                affectedTargets: [],
                message: 'No target specified for Cleave'
            };
        }

        // Find target
        const targetIndex = context.enemies.findIndex(e => e.id === context.targetId);

        if (targetIndex === -1) {
            return {
                success: false,
                abilityId: this.id,
                casterId: caster.id,
                affectedTargets: [],
                message: 'Target not found'
            };
        }

        const target = context.enemies[targetIndex];

        if (!target.isAlive()) {
            return {
                success: false,
                abilityId: this.id,
                casterId: caster.id,
                affectedTargets: [],
                message: 'Target is already dead'
            };
        }

        // Apply main damage
        const mainDamage = target.takeDamage(3);

        const affectedTargets: string[] = [target.id];
        let totalDamage = mainDamage;

        // Find adjacent enemies
        const leftEnemy = targetIndex > 0 ? context.enemies[targetIndex - 1] : null;
        const rightEnemy = targetIndex < context.enemies.length - 1 ? context.enemies[targetIndex + 1] : null;

        // Apply splash damage to left
        if (leftEnemy && leftEnemy.isAlive()) {
            const leftDamage = leftEnemy.takeDamage(1);
            totalDamage += leftDamage;
            affectedTargets.push(leftEnemy.id);
        }

        // Apply splash damage to right
        if (rightEnemy && rightEnemy.isAlive()) {
            const rightDamage = rightEnemy.takeDamage(1);
            totalDamage += rightDamage;
            affectedTargets.push(rightEnemy.id);
        }

        // Consume use
        this.usesRemaining--;

        return {
            success: true,
            abilityId: this.id,
            casterId: caster.id,
            affectedTargets,
            message: `Cleave! ${totalDamage} total damage dealt`,
            details: {
                damageDealt: totalDamage
            }
        };
    }
}

/**
 * BATTLE CRY
 * 1 uso por batalla
 * Condición: Ninguna
 * Efecto: +2 daño a todos los dados de ataque de todos los aliados por 1 turno
 */
export class BattleCry extends BaseAbility {
    constructor() {
        super(
            'warrior_battle_cry',
            'Battle Cry',
            '+2 damage to all allies\' attacks for 1 turn.',
            1, // 1 use per battle
            { type: 'none' },
            'start_turn',
            {
                type: 'buff',
                value: 2,
                target: 'all_allies',
                duration: 1
            }
        );
    }

    use(caster: Hero, context: AbilityContext): AbilityResult {
        if (!this.canUse(caster, context)) {
            return {
                success: false,
                abilityId: this.id,
                casterId: caster.id,
                affectedTargets: [],
                message: 'Cannot use Battle Cry - no uses remaining'
            };
        }

        const affectedTargets: string[] = [];
        const buffsApplied: string[] = [];

        // Apply buff to all alive heroes
        context.heroes.forEach(hero => {
            if (hero.isAlive()) {
                // Add battle_cry buff
                hero.addStatus('battle_cry', 2, 1); // +2 damage for 1 turn
                affectedTargets.push(hero.id);
                buffsApplied.push(`${hero.name} +2 ATK`);
            }
        });

        // Consume use
        this.usesRemaining--;

        return {
            success: true,
            abilityId: this.id,
            casterId: caster.id,
            affectedTargets,
            message: `Battle Cry! All allies empowered!`,
            details: {
                buffsApplied
            }
        };
    }
}

/**
 * SECOND WIND
 * 1 uso por batalla
 * Condición: Ninguna
 * Efecto: Cura 3 HP + remueve 1 debuff aleatorio
 */
export class SecondWind extends BaseAbility {
    constructor() {
        super(
            'warrior_second_wind',
            'Second Wind',
            'Heal 3 HP and remove 1 debuff. Once per battle.',
            1, // 1 use per battle
            {
                type: 'none'
            },
            'any_time',
            {
                type: 'heal',
                value: 3,
                target: 'self'
            }
        );
    }

    use(caster: Hero, context: AbilityContext): AbilityResult {
        if (!this.canUse(caster, context)) {
            return {
                success: false,
                abilityId: this.id,
                casterId: caster.id,
                affectedTargets: [],
                message: `Cannot use Second Wind - no uses remaining`
            };
        }

        // Heal
        const healing = caster.heal(3);

        // Remove 1 random debuff
        const debuffsRemoved: string[] = [];
        const debuffs = caster.statuses.filter(s =>
            ['poison', 'stunned', 'silenced', 'vulnerable', 'entangled'].includes(s.id)
        );

        if (debuffs.length > 0) {
            const randomDebuff = debuffs[Math.floor(Math.random() * debuffs.length)];
            caster.cleanseStatus(randomDebuff.id);
            debuffsRemoved.push(randomDebuff.id);
        }

        // Consume use
        this.usesRemaining--;

        return {
            success: true,
            abilityId: this.id,
            casterId: caster.id,
            affectedTargets: [caster.id],
            message: `Second Wind! Healed ${healing} HP` +
                (debuffsRemoved.length > 0 ? ` and cleansed ${debuffsRemoved[0]}` : ''),
            details: {
                healingDone: healing,
                debuffsRemoved
            }
        };
    }
}

/**
 * Factory function to create all Warrior abilities
 */
export function createWarriorAbilities(): BaseAbility[] {
    return [
        new Cleave(),
        new BattleCry(),
        new SecondWind()
    ];
}
