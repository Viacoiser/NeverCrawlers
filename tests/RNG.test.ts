import { describe, it, expect } from 'vitest';
import { RNG } from '../src/game/core/RNG';

describe('RNG - Seedable Random Number Generator', () => {
    it('should produce deterministic results with same seed', () => {
        const rng1 = new RNG(12345);
        const rng2 = new RNG(12345);

        const results1 = Array.from({ length: 10 }, () => rng1.next());
        const results2 = Array.from({ length: 10 }, () => rng2.next());

        expect(results1).toEqual(results2);
    });

    it('should produce different results with different seeds', () => {
        const rng1 = new RNG(12345);
        const rng2 = new RNG(54321);

        const result1 = rng1.next();
        const result2 = rng2.next();

        expect(result1).not.toEqual(result2);
    });

    it('should generate numbers in specified range', () => {
        const rng = new RNG(12345);

        for (let i = 0; i < 100; i++) {
            const value = rng.range(1, 6);
            expect(value).toBeGreaterThanOrEqual(1);
            expect(value).toBeLessThanOrEqual(6);
        }
    });

    it('should shuffle array consistently with same seed', () => {
        const arr1 = [1, 2, 3, 4, 5];
        const arr2 = [1, 2, 3, 4, 5];

        const rng1 = new RNG(12345);
        const rng2 = new RNG(12345);

        rng1.shuffle(arr1);
        rng2.shuffle(arr2);

        expect(arr1).toEqual(arr2);
    });

    it('should reset to initial seed', () => {
        const rng = new RNG(12345);

        const first = rng.next();
        rng.next();
        rng.next();

        rng.reset();
        const afterReset = rng.next();

        expect(first).toEqual(afterReset);
    });
});
