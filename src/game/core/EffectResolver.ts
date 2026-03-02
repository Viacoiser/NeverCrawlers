import { Hero } from '../entities/Hero';
import { Enemy } from '../entities/Enemy';
import { DiceRoll } from '../entities/DiceFace';
import { Entity } from '../entities/Entity';

export interface EffectResult {
    sourceId: string;
    targetId: string;
    effectType: string;
    value: number;
    actualValue: number;
    message: string;
}

export class EffectResolver {
    /**
     * Resolve all player dice assignments
     */
    static resolvePlayerTurn(
        heroes: Hero[],
        enemies: Enemy[]
    ): EffectResult[] {
        const results: EffectResult[] = [];
        const allEntities: Entity[] = [...heroes, ...enemies];
        const assignments: Array<{ hero: Hero; roll: DiceRoll }> = [];

        heroes.forEach(hero => {
            hero.currentRolls.forEach(roll => {
                if (roll.assigned && roll.targetId) {
                    assignments.push({ hero, roll });
                }
            });
        });

        // Phase 1: Apply shields
        assignments
            .filter(a => a.roll.face.type === 'shield')
            .forEach(({ hero, roll }) => {
                const target = allEntities.find(e => e.id === roll.targetId);
                if (target) {
                    target.addShield(roll.face.value);
                    results.push({
                        sourceId: hero.id,
                        targetId: target.id,
                        effectType: 'shield',
                        value: roll.face.value,
                        actualValue: roll.face.value,
                        message: `+${roll.face.value} Shield`
                    });
                }
            });

        // Phase 2: Apply damage
        assignments
            .filter(a => a.roll.face.type === 'attack' || a.roll.face.type === 'ranged')
            .forEach(({ hero, roll }) => {
                const target = allEntities.find(e => e.id === roll.targetId);
                if (target && target.isAlive()) {
                    // Calculate base damage from dice
                    let damage = roll.face.value;

                    // Apply damage buffs
                    const battleCryBuff = hero.statuses.find(s => s.id === 'battle_cry');
                    if (battleCryBuff) {
                        damage += battleCryBuff.value; // +2 damage from Battle Cry
                    }

                    // Check for soft evade before applying damage
                    const wasSoftEvade = (target instanceof Enemy) && target.passive === 'soft_evade' && target.softEvadeActive;
                    const actualDamage = target.takeDamage(damage);

                    const msg = (wasSoftEvade && actualDamage === 0) ? 'Evaded!' : `-${actualDamage} HP`;

                    results.push({
                        sourceId: hero.id,
                        targetId: target.id,
                        effectType: 'damage',
                        value: damage, // Show buffed value
                        actualValue: actualDamage,
                        message: msg
                    });
                }
            });

        // Phase 3: Apply heals
        assignments
            .filter(a => a.roll.face.type === 'heal')
            .forEach(({ hero, roll }) => {
                const target = allEntities.find(e => e.id === roll.targetId);
                if (target && target.isAlive()) {
                    const actualHeal = target.heal(roll.face.value);
                    results.push({
                        sourceId: hero.id,
                        targetId: target.id,
                        effectType: 'heal',
                        value: roll.face.value,
                        actualValue: actualHeal,
                        message: `+${actualHeal} HP`
                    });
                }
            });

        // Phase 4: Apply mana
        assignments
            .filter(a => a.roll.face.type === 'mana')
            .forEach(({ hero, roll }) => {
                hero.addMana(roll.face.value);
                results.push({
                    sourceId: hero.id,
                    targetId: hero.id,
                    effectType: 'mana',
                    value: roll.face.value,
                    actualValue: roll.face.value,
                    message: `+${roll.face.value} mana`
                });
            });

        return results;
    }

    /**
     * Resolve enemy turn using Dice Logic
     */
    static resolveEnemyTurn(
        enemies: Enemy[],
        heroes: Hero[]
    ): EffectResult[] {
        const results: EffectResult[] = [];
        const aliveHeroes = heroes.filter(h => h.isAlive());

        enemies.forEach(enemy => {
            if (!enemy.isAlive()) {
                if (enemy.isBones) {
                    // Bones that are "dead" (0HP) are dead.
                    // But wait, takeDamage keeps them at 2HP if they trigger undying.
                    // So if they are isAlive()=true and isBones=true, they are waiting to revive.
                    // If they are !isAlive() and isBones, they were killed as bones.
                }
                return;
            }

            if (enemy.isBones) {
                // Logic: Revive at start of turn if survived
                enemy.isBones = false;
                enemy.name = enemy.name.replace("Bones", "Skeleton");
                enemy.passive = undefined; // Cannot use bones again
                const healAmount = Math.floor(enemy.maxHP / 2);
                enemy.currentHP = healAmount; // Set to half hp (or heal)

                results.push({
                    sourceId: enemy.id,
                    targetId: enemy.id,
                    effectType: 'revive',
                    value: healAmount,
                    actualValue: healAmount,
                    message: `Reassembled!`
                });
                return; // Consumes turn to revive
            }

            if (aliveHeroes.length === 0) return;

            // Use pre-planned intent (synced with UI)
            const intent = enemy.currentIntent;
            if (!intent) return;

            // Target Selection (use planned target if valid)
            let target = heroes.find(h => h.id === enemy.currentTargetId);
            if (!target || !target.isAlive()) {
                // Fallback if target died
                target = aliveHeroes[Math.floor(Math.random() * aliveHeroes.length)];
            }

            // Apply Effect based on Intent Type
            if (intent.type === 'attack' || intent.type === 'reckless_attack') {
                if (target) {
                    const dmgVal = intent.damage || intent.value || 0;
                    const actualDamage = target.takeDamage(dmgVal);
                    results.push({
                        sourceId: enemy.id,
                        targetId: target.id,
                        effectType: 'damage',
                        value: dmgVal,
                        actualValue: actualDamage,
                        message: `-${actualDamage} HP`
                    });

                    // Self Damage for Reckless Attack
                    if (intent.type === 'reckless_attack') {
                        const selfDmg = enemy.takeDamage(dmgVal);
                        results.push({
                            sourceId: enemy.id,
                            targetId: enemy.id,
                            effectType: 'damage',
                            value: dmgVal,
                            actualValue: selfDmg,
                            message: `-${selfDmg} HP (Reco)`
                        });
                    }
                }
            } else if (intent.type === 'rage') {
                const val = intent.value || 0;
                enemy.attackBuff += val;
                results.push({
                    sourceId: enemy.id,
                    targetId: enemy.id,
                    effectType: 'buff',
                    value: val,
                    actualValue: val,
                    message: `+${val} ATK`
                });
            } else if (intent.type === 'shield_spike') {
                const val = intent.value || 0;
                // Shield Self - PRE-CASTED already in CombatManager

                // Attack Target Hero (Single Target)
                if (target) {
                    const dmg = target.takeDamage(val);
                    results.push({
                        sourceId: enemy.id,
                        targetId: target.id,
                        effectType: 'damage',
                        value: val,
                        actualValue: dmg,
                        message: `-${dmg} HP (Spike)`
                    });
                }

                results.push({
                    sourceId: enemy.id,
                    targetId: enemy.id,
                    effectType: 'shield',
                    value: val,
                    actualValue: val,
                    message: `Shielded` // Feedback that it happened
                });

            } else if (intent.type === 'shield') {
                const val = intent.value || 0;
                // enemy.addShield(val); // PRE-CASTED
                results.push({
                    sourceId: enemy.id,
                    targetId: enemy.id,
                    effectType: 'shield',
                    value: val,
                    actualValue: val,
                    message: `Shielded`
                });


            } else if (intent.type === 'poison_attack') {
                if (target) {
                    const dmgVal = intent.damage || intent.value || 0;
                    const actualDamage = target.takeDamage(dmgVal);

                    // Apply Poison
                    target.addStatus('poison', 1, Infinity); // 1 dmg per turn

                    results.push({
                        sourceId: enemy.id,
                        targetId: target.id,
                        effectType: 'damage',
                        value: dmgVal,
                        actualValue: actualDamage,
                        message: `-${actualDamage} HP (Psn Atk)`
                    });

                    results.push({
                        sourceId: enemy.id,
                        targetId: target.id,
                        effectType: 'debuff',
                        value: 1,
                        actualValue: 1,
                        message: `Poisoned!`
                    });
                }

            } else if (['stun_attack', 'silence_attack', 'vulnerable_attack'].includes(intent.type)) {
                if (target) {
                    const dmgVal = intent.damage || intent.value || 0;
                    const actualDamage = target.takeDamage(dmgVal);

                    results.push({
                        sourceId: enemy.id,
                        targetId: target.id,
                        effectType: 'damage',
                        value: dmgVal,
                        actualValue: actualDamage,
                        message: `-${actualDamage} HP`
                    });

                    // Apply specific status
                    let statusId = '';
                    let duration = 1;

                    if (intent.type === 'stun_attack') {
                        // Stun is pre-casted in planEnemyActions for immediate effect.
                        // We do not re-apply it here to avoid double-stunning or extending duration.
                        statusId = '';
                    }
                    else if (intent.type === 'silence_attack') { statusId = 'silenced'; duration = 2; }
                    else if (intent.type === 'vulnerable_attack') {
                        // Vulnerable is pre-casted proactively.
                        statusId = '';
                    }

                    if (statusId) {
                        target.addStatus(statusId, 1, duration);
                    }

                    results.push({
                        sourceId: enemy.id,
                        targetId: target.id,
                        effectType: 'debuff',
                        value: 1,
                        actualValue: 1,
                        message: `${statusId.charAt(0).toUpperCase() + statusId.slice(1)}!`
                    });
                }

            } else if (intent.type === 'summon') {
                // Determine what to summon
                const summonKey = intent.summonId === 'skeleton' ? 'summonedSkeleton' :
                    intent.summonId === 'golem' ? 'golem' : null;

                if (summonKey) {
                    let newEnemy: Enemy | null = null;
                    const id = `summon_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

                    if (summonKey === 'summonedSkeleton') {
                        newEnemy = new Enemy(id, 'Skeleton Minion', 'skeleton_minion', 2, {
                            faces: [
                                { type: 'attack', value: 1, target: 'enemy' },
                                { type: 'attack', value: 1, target: 'enemy' },
                                { type: 'attack', value: 1, target: 'enemy' },
                                { type: 'attack', value: 1, target: 'enemy' },
                                { type: 'blank', value: 0, target: 'self' },
                                { type: 'blank', value: 0, target: 'self' }
                            ]
                        }, 'simple', undefined, 'summon');
                    } else if (summonKey === 'golem') {
                        newEnemy = new Enemy(id, 'Iron Golem', 'golem', 4, {
                            faces: [
                                { type: 'attack', value: 6, target: 'enemy' },
                                { type: 'attack', value: 6, target: 'enemy' },
                                { type: 'attack', value: 6, target: 'enemy' },
                                { type: 'mass_shield', value: 1, target: 'ally' },
                                { type: 'mass_shield', value: 1, target: 'ally' },
                                { type: 'blank', value: 0, target: 'self' }
                            ]
                        }, 'simple', undefined, 'summon');
                    }

                    if (newEnemy) {
                        enemies.push(newEnemy);
                        results.push({
                            sourceId: enemy.id,
                            targetId: enemy.id,
                            effectType: 'summon', // UI should handle text
                            value: 1,
                            actualValue: 1,
                            message: `Summoned ${newEnemy.name}!`
                        });
                    }
                }
            } else if (intent.type === 'heal') {
                // Target an ally (enemy) that needs healing
                const wounded = enemies.filter(e => e.isAlive() && e.currentHP < e.maxHP);
                let healTarget = enemy; // Self fallback
                if (wounded.length > 0) {
                    healTarget = wounded[0]; // Simplest AI: First wounded
                }

                const val = intent.value || 0;
                const healed = healTarget.heal(val);
                results.push({
                    sourceId: enemy.id,
                    targetId: healTarget.id,
                    effectType: 'heal',
                    value: val,
                    actualValue: healed,
                    message: `+${healed} HP`
                });

            } else if (intent.type === 'holy_nova') {
                const val = intent.value || 0;

                // Heal Allies
                enemies.forEach(ally => {
                    if (ally.isAlive() && ally.currentHP < ally.maxHP) {
                        const healed = ally.heal(val);
                        results.push({
                            sourceId: enemy.id,
                            targetId: ally.id,
                            effectType: 'heal',
                            value: val,
                            actualValue: healed,
                            message: `+${healed} HP`
                        });
                    }
                });

                // Damage Enemies (Holy Nova)
                heroes.filter(h => h.isAlive()).forEach(hero => {
                    const dmg = hero.takeDamage(val);
                    results.push({
                        sourceId: enemy.id,
                        targetId: hero.id,
                        effectType: 'damage',
                        value: val,
                        actualValue: dmg,
                        message: `-${dmg} HP (Nova)`
                    });
                });

                // Feedback on caster
                results.push({
                    sourceId: enemy.id,
                    targetId: enemy.id,
                    effectType: 'buff', // Generic visual
                    value: val,
                    actualValue: val,
                    message: `Holy Nova`
                });

            } else if (intent.type === 'mass_shield') {
                const val = intent.value || 0;

                // Shields PRE-CASTED

                results.push({
                    sourceId: enemy.id,
                    targetId: enemy.id,
                    effectType: 'buff',
                    value: val,
                    actualValue: val,
                    message: `Mass Shield`
                });

            } else if (intent.type === 'blank') {
                results.push({
                    sourceId: enemy.id,
                    targetId: enemy.id,
                    effectType: 'text',
                    value: 0,
                    actualValue: 0,
                    message: `Missed!`
                });
            }
        });

        // Clear intents after execution
        enemies.forEach(e => {
            e.currentIntent = null;
            e.currentTargetId = null;
        });

        return results;
    }
}
