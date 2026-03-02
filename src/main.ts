import Phaser from 'phaser';
import { MainMenuScene } from './phaser/scenes/MainMenuScene';
import { CombatScene } from './phaser/scenes/CombatScene';
import { RewardScene } from './phaser/scenes/RewardScene';
import { GameOverScene } from './phaser/scenes/GameOverScene';
import { VictoryScene } from './phaser/scenes/VictoryScene';

/**
 * Main game configuration
 */
const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    width: 1280,
    height: 720,
    parent: 'game-container',
    backgroundColor: '#0a0a0a',
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
    render: {
        antialias: true,
        pixelArt: false,
        roundPixels: true
    },
    scene: [
        MainMenuScene,
        CombatScene,
        RewardScene,
        GameOverScene,
        VictoryScene
    ],
    dom: {
        createContainer: true
    }
};

// Create game instance
new Phaser.Game(config);

// Debug info
console.log('%c🎲 Dice Tactics Roguelike', 'font-size: 20px; color: #00d4ff; font-weight: bold');
console.log('%cGame initialized successfully!', 'color: #51cf66');
console.log('Version: 1.0.0');
