/**
 * Base entity class for heroes and enemies
 */

export interface StatusEffect {
    id: string; // 'poison', 'regen', etc.

    value: number; // Damage per turn or Heal per turn
    duration: number; // Turns remaining (Infinity for perma until cleanse)
    name: string;
    type: 'positive' | 'negative';
}

const NEGATIVE_STATUSES = ['poison', 'burned', 'bleed', 'vulnerable', 'silenced', 'paralyzed', 'stunned'];

export abstract class Entity {
    id: string;
    name: string;
    currentHP: number;
    maxHP: number;
    shield: number;
    statuses: StatusEffect[] = [];

    constructor(
        id: string,
        name: string,
        maxHP: number
    ) {
        this.id = id;
        this.name = name;
        this.maxHP = maxHP;
        this.currentHP = maxHP;
        this.shield = 0;
        this.statuses = [];
    }

    addStatus(id: string, value: number, duration: number = Infinity): void {
        const existing = this.statuses.find(s => s.id === id);
        if (existing) {
            // Stack intensity or refresh duration?
            // For now, refresh duration and keep highest value
            existing.duration = duration;
            existing.value = Math.max(existing.value, value);
        } else {
            this.statuses.push({
                id,
                value,
                duration,
                name: id.charAt(0).toUpperCase() + id.slice(1),
                type: NEGATIVE_STATUSES.includes(id) ? 'negative' : 'positive'
            });
        }
    }

    cleanseNegativeStatuses(): void {
        this.statuses = this.statuses.filter(s => s.type === 'positive');
    }

    cleanseStatus(id: string): void {
        this.statuses = this.statuses.filter(s => s.id !== id);
    }

    updateStatuses(): { type: string, value: number, message: string }[] {
        const effects: { type: string, value: number, message: string }[] = [];

        this.statuses.forEach(status => {
            if (['poison', 'burned', 'bleed'].includes(status.id)) {
                const dmg = Math.min(this.currentHP, status.value);
                // Pass true for fromStatusEffect so Vulnerable doesn't double this
                this.takeDamage(dmg, true);

                // Direct HP reduction was previously here, but now takeDamage handles it.
                // However, takeDamage decrements HP.
                // We shouldn't decrement twice.
                // Refactored: We just call takeDamage and let it handle HP decrement.

                let msgSuffix = status.id === 'poison' ? '(Psn)' : status.id === 'burned' ? '(Brn)' : '(Bld)';

                effects.push({
                    type: 'damage',
                    value: dmg,
                    message: `-${dmg} HP ${msgSuffix}`
                });
            }
            // Add other status logic here

            if (status.duration !== Infinity) {
                status.duration--;
            }
        });

        // Remove expired
        this.statuses = this.statuses.filter(s => s.duration > 0);
        return effects;
    }

    isAlive(): boolean {
        return this.currentHP > 0;
    }

    takeDamage(amount: number, fromStatusEffect: boolean = false): number {
        // Vulnerable Check
        let finalAmount = amount;
        if (!fromStatusEffect) {
            const vulnerable = this.statuses.find(s => s.id === 'vulnerable');
            if (vulnerable) {
                finalAmount *= 2;
            }
        }

        // Shield absorbs damage first
        let remainingDamage = finalAmount;

        if (this.shield > 0) {
            const absorbed = Math.min(this.shield, remainingDamage);
            this.shield -= absorbed;
            remainingDamage -= absorbed;
        }

        if (remainingDamage > 0) {
            const actualDamage = Math.min(remainingDamage, this.currentHP);
            this.currentHP -= actualDamage;
            return actualDamage; // Return damage taken to HEALTH
        }

        return 0; // No health damage taken
    }

    heal(amount: number): number {
        const actualHeal = Math.min(amount, this.maxHP - this.currentHP);
        this.currentHP += actualHeal;
        return actualHeal;
    }

    addShield(amount: number): void {
        this.shield += amount;
    }

    resetShield(): void {
        this.shield = 0;
    }
}
