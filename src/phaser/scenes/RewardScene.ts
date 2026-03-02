import Phaser from 'phaser';
import { GameState } from '../../game/core/GameState';
import { generateRandomItem } from '../../data/items';
import { generateLevelUpOptions, LevelUpOption } from '../../data/levelUps';
import { COLORS, createButton, createPanel } from '../utils/UIHelpers';
import { Item } from '../../game/entities/Hero';
import { generateEncounter } from '../../data/enemies';

/**
 * Reward selection scene after combat victory
 */
export class RewardScene extends Phaser.Scene {
    private gameState!: GameState;
    private rewardOptions: Array<{ type: 'item' | 'levelup', data: any }> = [];

    constructor() {
        super({ key: 'RewardScene' });
    }



    create(): void {
        const { width, height } = this.cameras.main;

        // Get game state from registry
        this.gameState = this.registry.get('gameState');

        // Background
        this.add.rectangle(width / 2, height / 2, width, height, COLORS.background);

        // Title
        this.add.text(width / 2, 60, 'VICTORY!', {
            fontSize: '36px',
            color: '#51cf66',
            fontFamily: 'Arial',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        this.add.text(width / 2, 100, 'Choose Your Reward', {
            fontSize: '20px',
            color: '#ffffff',
            fontFamily: 'Arial'
        }).setOrigin(0.5);

        // Generate 3 reward options
        this.generateRewardOptions();

        // Display rewards
        this.displayRewards();
    }

    private generateRewardOptions(): void {
        this.rewardOptions = [];

        // Option 1: Random item for random hero
        const randomHero1 = this.gameState.rng.choose(this.gameState.heroes.filter(h => h.isAlive()));
        const item1 = generateRandomItem(this.gameState.rng);
        this.rewardOptions.push({
            type: 'item',
            data: { hero: randomHero1, item: item1 }
        });

        // Option 2: Level up random hero
        const randomHero2 = this.gameState.rng.choose(this.gameState.heroes.filter(h => h.isAlive()));
        const levelUpOptions = generateLevelUpOptions(randomHero2);
        const levelUp = this.gameState.rng.choose(levelUpOptions);
        this.rewardOptions.push({
            type: 'levelup',
            data: { hero: randomHero2, levelUp }
        });

        // Option 3: Another random reward
        const roll = this.gameState.rng.range(1, 2);
        if (roll === 1) {
            const randomHero3 = this.gameState.rng.choose(this.gameState.heroes.filter(h => h.isAlive()));
            const item3 = generateRandomItem(this.gameState.rng);
            this.rewardOptions.push({
                type: 'item',
                data: { hero: randomHero3, item: item3 }
            });
        } else {
            const randomHero3 = this.gameState.rng.choose(this.gameState.heroes.filter(h => h.isAlive()));
            const levelUpOptions3 = generateLevelUpOptions(randomHero3);
            const levelUp3 = this.gameState.rng.choose(levelUpOptions3);
            this.rewardOptions.push({
                type: 'levelup',
                data: { hero: randomHero3, levelUp: levelUp3 }
            });
        }
    }

    private displayRewards(): void {
        const { width } = this.cameras.main;
        const startX = width / 2 - 300;
        const cardWidth = 180;
        const cardSpacing = 220;

        this.rewardOptions.forEach((option, index) => {
            const x = startX + index * cardSpacing;
            const y = 280;

            this.createRewardCard(option, x, y, index);
        });
    }

    private createRewardCard(
        option: { type: 'item' | 'levelup', data: any },
        x: number,
        y: number,
        index: number
    ): void {
        const container = this.add.container(x, y);

        // Card panel
        const panel = createPanel(this, 0, 0, 200, 280);
        container.add(panel);

        if (option.type === 'item') {
            const { hero, item } = option.data;

            // Item icon/color based on rarity
            const rarityColor = item.rarity === 'rare' ? COLORS.warning :
                item.rarity === 'uncommon' ? COLORS.primary :
                    COLORS.textDark;

            const icon = this.add.circle(0, -100, 30, rarityColor);
            container.add(icon);

            const heroText = this.add.text(0, -50, hero.name, {
                fontSize: '14px',
                color: '#a4b0be',
                fontFamily: 'Arial'
            }).setOrigin(0.5);
            container.add(heroText);

            const itemName = this.add.text(0, -20, item.name, {
                fontSize: '16px',
                color: '#ffffff',
                fontFamily: 'Arial',
                fontStyle: 'bold',
                wordWrap: { width: 180 }
            }).setOrigin(0.5);
            container.add(itemName);

            const itemDesc = this.add.text(0, 30, item.description, {
                fontSize: '12px',
                color: '#a4b0be',
                fontFamily: 'Arial',
                wordWrap: { width: 180 },
                align: 'center'
            }).setOrigin(0.5);
            container.add(itemDesc);

            const rarityText = this.add.text(0, 80, item.rarity.toUpperCase(), {
                fontSize: '11px',
                color: '#' + rarityColor.toString(16).padStart(6, '0'),
                fontFamily: 'Arial'
            }).setOrigin(0.5);
            container.add(rarityText);

        } else {
            const { hero, levelUp } = option.data;

            const icon = this.add.text(0, -100, '↑', {
                fontSize: '40px',
                color: '#51cf66'
            }).setOrigin(0.5);
            container.add(icon);

            const heroText = this.add.text(0, -50, hero.name, {
                fontSize: '14px',
                color: '#a4b0be',
                fontFamily: 'Arial'
            }).setOrigin(0.5);
            container.add(heroText);

            const levelText = this.add.text(0, -20, levelUp.name, {
                fontSize: '16px',
                color: '#ffffff',
                fontFamily: 'Arial',
                fontStyle: 'bold',
                wordWrap: { width: 180 }
            }).setOrigin(0.5);
            container.add(levelText);

            const desc = this.add.text(0, 30, levelUp.description, {
                fontSize: '12px',
                color: '#a4b0be',
                fontFamily: 'Arial',
                wordWrap: { width: 180 },
                align: 'center'
            }).setOrigin(0.5);
            container.add(desc);
        }

        // Select button
        const selectBtn = createButton(
            this,
            0,
            120,
            'SELECT',
            () => this.selectReward(index),
            140,
            40
        );
        container.add(selectBtn);
    }

    private selectReward(index: number): void {
        const option = this.rewardOptions[index];

        if (option.type === 'item') {
            const { hero, item } = option.data;
            hero.addItem(item);
        } else {
            const { hero, levelUp } = option.data;
            levelUp.apply(hero);
        }

        // Advance to next encounter
        this.gameState.nextEncounter();

        // Check if run is complete
        if (this.gameState.isRunComplete()) {
            this.scene.start('VictoryScene', { gameState: this.gameState });
        } else {
            // Generate next encounter
            const enemies = generateEncounter(this.gameState.encounterNumber, this.gameState.rng);
            this.gameState.startEncounter(enemies);

            // Heal heroes slightly between fights
            this.gameState.heroes.forEach(hero => {
                if (hero.isAlive()) {
                    hero.heal(5);
                }
            });

            this.scene.start('CombatScene');
        }
    }
}
