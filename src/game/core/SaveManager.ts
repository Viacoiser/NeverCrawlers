import { GameState, GameStateData } from './GameState';

/**
 * Manages save/load operations using localStorage
 */
export class SaveManager {
    private static SAVE_KEY = 'diceRoguelikeSave';

    /**
     * Save current game state
     */
    static saveRun(gameState: GameState): boolean {
        try {
            const data = gameState.serialize();
            localStorage.setItem(this.SAVE_KEY, JSON.stringify(data));
            return true;
        } catch (error) {
            console.error('Failed to save game:', error);
            return false;
        }
    }

    /**
     * Load saved game state
     */
    static loadRun(): GameStateData | null {
        try {
            const saved = localStorage.getItem(this.SAVE_KEY);
            if (!saved) return null;
            return JSON.parse(saved) as GameStateData;
        } catch (error) {
            console.error('Failed to load game:', error);
            return null;
        }
    }

    /**
     * Check if save exists
     */
    static hasSave(): boolean {
        return localStorage.getItem(this.SAVE_KEY) !== null;
    }

    /**
     * Clear save
     */
    static clearSave(): void {
        localStorage.removeItem(this.SAVE_KEY);
    }
}
