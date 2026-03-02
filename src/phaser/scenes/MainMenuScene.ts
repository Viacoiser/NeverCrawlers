import Phaser from 'phaser';
import { SaveManager } from '../../game/core/SaveManager';
import { COLORS, createButton, createPanel } from '../utils/UIHelpers';

/**
 * Main menu scene - Start screen
 */
export class MainMenuScene extends Phaser.Scene {
    constructor() {
        super({ key: 'MainMenuScene' });
    }

    create(): void {
        const { width, height } = this.cameras.main;

        // Background
        this.add.rectangle(width / 2, height / 2, width, height, COLORS.background);

        // Title
        this.add.text(width / 2, 100, 'DICE TACTICS', {
            fontSize: '48px',
            color: '#00d4ff',
            fontFamily: 'Arial',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        this.add.text(width / 2, 150, 'ROGUELIKE', {
            fontSize: '32px',
            color: '#ffffff',
            fontFamily: 'Arial'
        }).setOrigin(0.5);

        // Check for saved game
        const hasSave = SaveManager.hasSave();

        // Buttons
        const startY = 250;
        const spacing = 70;

        createButton(
            this,
            width / 2,
            startY,
            'NEW RUN',
            () => this.startNewRun(),
            200,
            50
        );

        if (hasSave) {
            const saveData = SaveManager.loadRun();
            createButton(
                this,
                width / 2,
                startY + spacing,
                'CONTINUE',
                () => this.continueRun(),
                200,
                50
            );

            if (saveData) {
                this.add.text(width / 2, startY + spacing + 40,
                    `Encounter ${saveData.encounterNumber}/11`, {
                    fontSize: '14px',
                    color: '#a4b0be',
                    fontFamily: 'Arial'
                }).setOrigin(0.5);
            }
        }

        createButton(
            this,
            width / 2,
            startY + spacing * 2,
            'DEBUG MODE',
            () => this.startDebugMode(),
            200,
            50
        );

        // Instructions
        const instructions = [
            'Turn-Based Dice Combat',
            '5 Heroes vs Enemies',
            'Roll • Lock • Reroll • Assign • Confirm',
            '10 Encounters + Boss'
        ];

        let instrY = height - 200;
        instructions.forEach(line => {
            this.add.text(width / 2, instrY, line, {
                fontSize: '14px',
                color: '#a4b0be',
                fontFamily: 'Arial'
            }).setOrigin(0.5);
            instrY += 25;
        });

        // Version
        this.add.text(10, height - 20, 'v1.0.0', {
            fontSize: '12px',
            color: '#57606f',
            fontFamily: 'Arial'
        });
    }

    private startNewRun(): void {
        SaveManager.clearSave();
        const seed = Date.now();
        this.registry.set('seed', seed);
        this.registry.set('debugMode', false);
        this.scene.start('CombatScene');
    }

    private continueRun(): void {
        const saveData = SaveManager.loadRun();
        if (saveData) {
            this.registry.set('seed', saveData.seed);
            this.registry.set('saveData', saveData);
            this.registry.set('debugMode', false);
            this.scene.start('CombatScene');
        }
    }

    private startDebugMode(): void {
        const fixedSeed = 12345;
        SaveManager.clearSave();
        this.registry.set('seed', fixedSeed);
        this.registry.set('debugMode', true);
        this.scene.start('CombatScene');
    }
}
