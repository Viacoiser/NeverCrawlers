import Phaser from 'phaser';
import { GameState } from '../../game/core/GameState';
import { SaveManager } from '../../game/core/SaveManager';
import { COLORS, createButton } from '../utils/UIHelpers';

/**
 * Victory scene when run is completed
 */
export class VictoryScene extends Phaser.Scene {
    private gameState!: GameState;

    constructor() {
        super({ key: 'VictoryScene' });
    }

    init(data: { gameState: GameState }): void {
        this.gameState = data.gameState;
    }

    create(): void {
        const { width, height } = this.cameras.main;

        // Clear save
        SaveManager.clearSave();

        // Background
        this.add.rectangle(width / 2, height / 2, width, height, COLORS.background);

        // Title with animation
        const title = this.add.text(width / 2, 100, 'VICTORY!', {
            fontSize: '56px',
            color: '#51cf66',
            fontFamily: 'Arial',
            fontStyle: 'bold'
        }).setOrigin(0.5).setAlpha(0);

        this.tweens.add({
            targets: title,
            alpha: 1,
            duration: 1000,
            ease: 'Power2'
        });

        this.add.text(width / 2, 170, 'Run Completed!', {
            fontSize: '24px',
            color: '#ffffff',
            fontFamily: 'Arial'
        }).setOrigin(0.5);

        // Stats
        const stats = [
            `Seed: ${this.gameState.seed}`,
            `Encounters Completed: 11/11`,
            '',
            'Your heroes have triumphed!',
            'The realm is safe... for now.'
        ];

        let statY = 240;
        stats.forEach(stat => {
            this.add.text(width / 2, statY, stat, {
                fontSize: '16px',
                color: '#a4b0be',
                fontFamily: 'Arial',
                align: 'center'
            }).setOrigin(0.5);
            statY += 30;
        });

        // Hero summary
        this.add.text(width / 2, 400, 'Final Party', {
            fontSize: '20px',
            color: '#ffffff',
            fontFamily: 'Arial'
        }).setOrigin(0.5);

        let heroY = 440;
        this.gameState.heroes.forEach(hero => {
            const status = hero.isAlive() ? '✓' : '✗';
            const color = hero.isAlive() ? '#51cf66' : '#ff4757';

            this.add.text(width / 2, heroY,
                `${status} ${hero.name} - Level ${hero.level} - ${hero.currentHP}/${hero.maxHP} HP`, {
                fontSize: '14px',
                color: color,
                fontFamily: 'Arial'
            }).setOrigin(0.5);
            heroY += 25;
        });

        // Return button
        createButton(
            this,
            width / 2,
            height - 80,
            'RETURN TO MENU',
            () => this.returnToMenu(),
            200,
            50
        );
    }

    private returnToMenu(): void {
        this.scene.start('MainMenuScene');
    }
}
