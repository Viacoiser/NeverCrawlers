/**
 * Seedable Random Number Generator using Mulberry32 algorithm
 * Provides deterministic random numbers for reproducible gameplay
 */
export class RNG {
    private state: number;
    private readonly initialSeed: number;

    constructor(seed: number = Date.now()) {
        this.initialSeed = seed;
        this.state = seed;
    }

    /**
     * Generate next random number between 0 and 1
     */
    next(): number {
        let t = this.state += 0x6D2B79F5;
        t = Math.imul(t ^ t >>> 15, t | 1);
        t ^= t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }

    /**
     * Generate random integer between min (inclusive) and max (inclusive)
     */
    range(min: number, max: number): number {
        return Math.floor(this.next() * (max - min + 1)) + min;
    }

    /**
     * Choose random element from array
     */
    choose<T>(array: T[]): T {
        return array[this.range(0, array.length - 1)];
    }

    /**
     * Shuffle array in place using Fisher-Yates algorithm
     */
    shuffle<T>(array: T[]): T[] {
        for (let i = array.length - 1; i > 0; i--) {
            const j = this.range(0, i);
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }

    /**
     * Get current seed
     */
    getSeed(): number {
        return this.initialSeed;
    }

    /**
     * Reset RNG to initial seed
     */
    reset(): void {
        this.state = this.initialSeed;
    }
}
