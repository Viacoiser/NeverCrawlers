import Phaser from 'phaser';
import { COLORS, createButton } from '../utils/UIHelpers';

/**
 * Game Over scene when all heroes die
 */
export class GameOverScene extends Phaser.Scene {
    private encounterNumber: number = 0;
    private seed: number = 0;

    constructor() {
        super({ key: 'GameOverScene' });
    }

    init(data: { encounterNumber: number; seed: number }): void {
        this.encounterNumber = data.encounterNumber;
        this.seed = data.seed;
    }

    create(): void {
        const { width, height } = this.cameras.main;

        // Background
        this.add.rectangle(width / 2, height / 2, width, height, COLORS.background);

        // Title
        this.add.text(width / 2, 120, 'DEFEAT', {
            fontSize: '48px',
            color: '#ff4757',
            fontFamily: 'Arial',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        // Stats
        this.add.text(width / 2, 200, 'Run Statistics', {
            fontSize: '24px',
            color: '#ffffff',
            fontFamily: 'Arial'
        }).setOrigin(0.5);

        const stats = [
            `Encounters Cleared: ${this.encounterNumber - 1}/11`,
            `Seed: ${this.seed}`,
            '',
            'Your party has fallen...',
            'But you can try again!'
        ];

        let statY = 260;
        stats.forEach(stat => {
            this.add.text(width / 2, statY, stat, {
                fontSize: '16px',
                color: '#a4b0be',
                fontFamily: 'Arial',
                align: 'center'
            }).setOrigin(0.5);
            statY += 30;
        });

        // Return button
        createButton(
            this,
            width / 2,
            height - 100,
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
