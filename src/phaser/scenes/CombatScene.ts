import Phaser from 'phaser';
import { GameState } from '../../game/core/GameState';
import { CombatManager } from '../../game/core/CombatManager';
import { SaveManager } from '../../game/core/SaveManager';
import { createStartingParty } from '../../data/heroes';
import { generateEncounter } from '../../data/enemies';
import { Hero } from '../../game/entities/Hero';
import { Enemy } from '../../game/entities/Enemy';
import { COLORS, createButton, createPanel, createFloatingText, DICE_VISUALS, Tooltip, DiceTooltip } from '../utils/UIHelpers';
import { Dice3D } from '../utils/DiceAnimation';
import { DiceFace } from '../../game/entities/DiceFace';

type GamePhase = 'ENEMY_ROLL' | 'REROLL' | 'TARGETING' | 'RESOLVING';

/**
 * Main combat scene with phase system
 */
export class CombatScene extends Phaser.Scene {
    private gameState!: GameState;
    private combatManager!: CombatManager;
    private selectedDice: { heroId: string; diceIndex: number } | null = null;
    private currentPhase: GamePhase = 'REROLL';
    private tooltip!: Tooltip;
    private diceTooltip!: DiceTooltip;
    private targetsGraphics!: Phaser.GameObjects.Graphics;

    // Undo System
    private undoButton!: Phaser.GameObjects.Container;
    private lastSnapshot: any = null;

    // UI elements
    private heroContainers: Map<string, Phaser.GameObjects.Container> = new Map();
    private enemyContainers: Map<string, Phaser.GameObjects.Container> = new Map();
    private diceContainers: Map<string, Phaser.GameObjects.Container[]> = new Map();
    private diceAnimations: Map<string, Dice3D[]> = new Map();
    private enemyDiceAnimations: Map<string, Dice3D> = new Map();
    private rerollButton!: Phaser.GameObjects.Container;
    private confirmButton!: Phaser.GameObjects.Container;
    private confirmButtonText!: Phaser.GameObjects.Text;
    private rerollText!: Phaser.GameObjects.Text;
    private phaseText!: Phaser.GameObjects.Text;
    private isAnimating: boolean = false;

    // Spell UI
    private manaText!: Phaser.GameObjects.Text;
    private manaNextText!: Phaser.GameObjects.Text;
    private spellButtons: Map<string, Phaser.GameObjects.Container> = new Map();

    // Warrior Abilities UI
    private abilityButtons: Map<string, Phaser.GameObjects.Container> = new Map();
    private pendingAbility: { heroId: string; abilityId: string } | null = null;

    // Phase Announcement System
    private phaseAnnouncementContainer!: Phaser.GameObjects.Container;
    private turnCounter: number = 1;

    constructor() {
        super({ key: 'CombatScene' });
    }

    create(): void {
        const { width, height } = this.cameras.main;

        // Initialize graphics for target lines
        this.targetsGraphics = this.add.graphics();
        this.targetsGraphics.setDepth(20); // Ensure on top of panels (depth 10)

        // Reset animation maps to prevent memory leaks and stale references on restart
        this.diceAnimations.clear();
        this.enemyDiceAnimations.clear();
        this.heroContainers.clear();
        this.enemyContainers.clear();

        // Initialize tooltip
        this.tooltip = new Tooltip(this);
        this.diceTooltip = new DiceTooltip(this);

        // Initialize or load game state
        const existingState = this.registry.get('gameState');
        if (existingState) {
            this.gameState = existingState;
        } else {
            const seed = this.registry.get('seed') || Date.now();
            this.gameState = new GameState(seed);
            this.gameState.heroes = createStartingParty();

            // Generate first encounter
            const enemies = generateEncounter(this.gameState.encounterNumber, this.gameState.rng);
            this.gameState.startEncounter(enemies);

        }

        this.combatManager = new CombatManager(this.gameState);

        // Background
        this.add.rectangle(width / 2, height / 2, width, height, COLORS.background).setDepth(0);

        // Setup UI
        this.createHeader();
        this.createHeroPanel();
        this.createEnemyPanel();
        this.createSpellPanel(); // Now includes Warrior abilities
        this.createControlPanel();

        // Initialize enemy actions (Roll + Target)
        this.combatManager.planEnemyActions();

        // Start combat with animated enemy dice roll
        this.time.delayedCall(500, () => this.animateEnemyRolls());
    }

    private createHeader(): void {
        const { width } = this.cameras.main;

        createPanel(this, width / 2, 30, width - 40, 50);

        this.add.text(50, 30, `Encounter: ${this.gameState.encounterNumber}/11`, {
            fontSize: '18px',
            color: '#ffffff',
            fontFamily: 'Arial'
        }).setOrigin(0, 0.5);

        this.add.text(width - 50, 30, `Seed: ${this.gameState.seed}`, {
            fontSize: '14px',
            color: '#a4b0be',
            fontFamily: 'Arial'
        }).setOrigin(1, 0.5);
    }

    private createHeroPanel(): void {
        const startX = 250;
        const startY = 100;
        const spacing = 90;

        this.gameState.heroes.forEach((hero, index) => {
            const y = startY + index * spacing;
            const container = this.createHeroDisplay(hero, startX, y);
            this.heroContainers.set(hero.id, container);
        });
    }

    private createHeroDisplay(hero: Hero, x: number, y: number): Phaser.GameObjects.Container {
        const container = this.add.container(x, y).setDepth(10);

        // Panel background
        const panel = this.add.rectangle(0, 0, 300, 70, COLORS.panel, 0.8);
        panel.setStrokeStyle(2, COLORS.primary);
        panel.setInteractive({ useHandCursor: true });
        panel.on('pointerdown', () => this.onHeroClicked(hero.id));
        container.add(panel);

        // Name
        const nameText = this.add.text(-140, -25, hero.name, {
            fontSize: '16px',
            color: '#ffffff',
            fontFamily: 'Arial',
            fontStyle: 'bold'
        });
        container.add(nameText);

        // HP bar
        const hpBarBg = this.add.rectangle(-140, 0, 100, 12, 0x000000, 0.5);
        hpBarBg.setOrigin(0, 0.5);
        const hpBar = this.add.rectangle(-140, 0, 100, 12, COLORS.success, 1);
        hpBar.setOrigin(0, 0.5);
        hpBar.setName('hpBar');

        const hpText = this.add.text(-90, 0, `${hero.currentHP}/${hero.maxHP}`, {
            fontSize: '12px',
            color: '#ffffff',
            fontFamily: 'Arial'
        }).setOrigin(0.5);
        hpText.setName('hpText');

        container.add([hpBarBg, hpBar, hpText]);

        // Shield
        // Shield display with Icon instead of text
        const shieldIcon = this.add.text(-140, 20, '🛡', {
            fontSize: '16px'
        }).setOrigin(0, 0.5);
        shieldIcon.setName('shieldIcon'); // Useful if we want to animate it later

        const shieldValue = this.add.text(-120, 20, `${hero.shield}`, {
            fontSize: '14px',
            color: '#ffffff', // White number for contrast
            fontFamily: 'Arial',
            fontStyle: 'bold'
        }).setOrigin(0, 0.5);
        shieldValue.setName('shieldText'); // Keeping name for update logic

        container.add([shieldIcon, shieldValue]);

        // Dice display area - only 1 die per hero
        const diceY = 0;
        const diceStartX = 180;
        const diceContainers: Phaser.GameObjects.Container[] = [];

        const diceContainer = this.createDiceSlot(hero.id, 0, diceStartX, diceY);
        container.add(diceContainer);
        diceContainers.push(diceContainer);

        this.diceContainers.set(hero.id, diceContainers);

        return container;
    }

    private createDiceSlot(heroId: string, index: number, x: number, y: number): Phaser.GameObjects.Container {
        // Create 3D dice
        const dice3D = new Dice3D(this, 0, 0, 60);
        const container = dice3D.getContainer();
        container.setPosition(x, y);

        // Store the Dice3D instance
        if (!this.diceAnimations.has(heroId)) {
            this.diceAnimations.set(heroId, []);
        }
        this.diceAnimations.get(heroId)!.push(dice3D);

        // Create invisible click zone
        const clickZone = this.add.rectangle(0, 0, 70, 70, 0x000000, 0);
        clickZone.setInteractive({ useHandCursor: true });

        // Click handler
        clickZone.on('pointerdown', () => {
            this.onDiceClicked(heroId, index);
        });

        // Hover handler for tooltip
        clickZone.on('pointerover', (pointer: Phaser.Input.Pointer) => {
            const hero = this.gameState.heroes.find(h => h.id === heroId);
            if (hero && hero.currentRolls[index]) {
                const roll = hero.currentRolls[index];
                const desc = this.getDiceDescription(roll.face);
                // Show unified graphical dice tooltip
                this.diceTooltip.show(desc, hero.dice.faces, roll.face, pointer.x, pointer.y + 80);
            }
        });

        clickZone.on('pointerout', () => {
            this.diceTooltip.hide();
        });

        container.add(clickZone);

        // Lock icon
        const lockIcon = this.add.text(25, -25, '🔒', {
            fontSize: '16px'
        }).setOrigin(0.5).setVisible(false);
        lockIcon.setName('lockIcon');
        container.add(lockIcon);

        // Assign icon
        const assignIcon = this.add.text(-25, -25, '✓', {
            fontSize: '18px',
            color: '#51cf66',
            fontStyle: 'bold'
        }).setOrigin(0.5).setVisible(false);
        assignIcon.setName('assignIcon');
        container.add(assignIcon);

        return container;
    }

    private createEnemyPanel(): void {
        const { width, height } = this.cameras.main;
        const startX = width - 200;

        // Initial Centering Logic
        const spacing = 100;
        const totalHeight = this.gameState.enemies.length * spacing;

        // Calculate playable area center
        const topBarHeight = 100;
        const bottomBarHeight = 250;
        const playableHeight = height - topBarHeight - bottomBarHeight;
        const adjustedCenterY = topBarHeight + (playableHeight / 2);

        const startY = adjustedCenterY - (totalHeight / 2) + (spacing / 2);

        this.gameState.enemies.forEach((enemy, index) => {
            const y = startY + index * spacing;
            const container = this.createEnemyDisplay(enemy, startX, y);
            this.enemyContainers.set(enemy.id, container);
        });
    }

    private createEnemyDisplay(enemy: Enemy, x: number, y: number): Phaser.GameObjects.Container {
        const container = this.add.container(x, y).setDepth(10);

        // Panel
        const panel = this.add.rectangle(0, 0, 180, 80, COLORS.panel, 0.8);
        panel.setStrokeStyle(2, COLORS.danger);
        panel.setInteractive({ useHandCursor: true });
        panel.setName('panel');
        container.add(panel);

        // Click handler for targeting
        panel.on('pointerdown', () => {
            this.onEnemyClicked(enemy.id);
        });

        // Name
        const nameText = this.add.text(0, -25, enemy.name, {
            fontSize: '14px',
            color: '#ffffff',
            fontFamily: 'Arial',
            fontStyle: 'bold'
        }).setOrigin(0.5);
        container.add(nameText);

        // HP bar
        const hpBarBg = this.add.rectangle(-70, 0, 140, 15, 0x000000, 0.5);
        hpBarBg.setOrigin(0, 0.5);
        const hpBar = this.add.rectangle(-70, 0, 140, 15, COLORS.danger, 1);
        hpBar.setOrigin(0, 0.5);
        hpBar.setName('hpBar');

        const hpText = this.add.text(0, 0, `${enemy.currentHP}/${enemy.maxHP}`, {
            fontSize: '12px',
            color: '#ffffff',
            fontFamily: 'Arial'
        }).setOrigin(0.5);
        hpText.setName('hpText');

        container.add([hpBarBg, hpBar, hpText]);



        // Intent Icon (shows what enemy will do)
        const intentIcon = this.add.text(-110, 0, '', {
            fontSize: '24px'
        }).setOrigin(0.5);
        intentIcon.setName('intentIcon');
        container.add(intentIcon);

        // Damage indicator (shows total incoming damage)
        const damageIndicator = this.add.text(0, 35, '', {
            fontSize: '14px',
            color: '#ff4757',
            fontFamily: 'Arial',
            fontStyle: 'bold'
        }).setOrigin(0.5).setVisible(false);
        damageIndicator.setName('damageIndicator');
        container.add(damageIndicator);



        // Enemy Dice 3D
        const dice3D = new Dice3D(this, 0, 0, 50); // Slightly smaller than hero dice
        const diceContainer = dice3D.getContainer();
        diceContainer.setPosition(-150, 0); // Left of the panel
        container.add(diceContainer);
        this.enemyDiceAnimations.set(enemy.id, dice3D);

        // Tooltip interaction
        const hitArea = this.add.rectangle(0, 0, 50, 50, 0x000000, 0);
        hitArea.setInteractive({ useHandCursor: true });
        diceContainer.add(hitArea);

        hitArea.on('pointerover', (pointer: Phaser.Input.Pointer) => {
            if (this.currentPhase === 'ENEMY_ROLL' && this.isAnimating) return; // Don't show while rolling logic runs? Or maybe let it show.

            const faceIndex = enemy.lastRolledFaceIndex;
            if (enemy.dice.faces[faceIndex]) {
                const face = enemy.dice.faces[faceIndex];
                const desc = this.getDiceDescription(face);
                // Show unified graphical dice tooltip
                this.diceTooltip.show(desc, enemy.dice.faces, face, pointer.x, pointer.y + 60);
            }
        });

        hitArea.on('pointerout', () => {
            this.diceTooltip.hide();
        });

        return container;
    }

    private createControlPanel(): void {
        const { width, height } = this.cameras.main;
        const panelY = height - 60;

        createPanel(this, width / 2, panelY, width - 40, 100);

        // Phase indicator
        this.phaseText = this.add.text(width / 2, panelY - 45, 'PHASE: LOCK & REROLL', {
            fontSize: '16px',
            color: '#ffd32a',
            fontFamily: 'Arial',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        // Reroll button and counter
        this.rerollButton = createButton(
            this,
            width / 2 - 150,
            panelY,
            'REROLL',
            () => this.onRerollClicked(),
            120,
            40
        );

        this.rerollText = this.add.text(width / 2 - 150, panelY + 30,
            `Rerolls: ${this.gameState.rerollsRemaining}`, {
            fontSize: '14px',
            color: '#ffffff',
            fontFamily: 'Arial'
        }).setOrigin(0.5);

        // Confirm button
        this.confirmButton = createButton(
            this,
            width / 2 + 150,
            panelY,
            'START TARGETING',
            () => this.onConfirmClicked(),
            160,
            40
        );

        // Get text from button container
        this.confirmButtonText = this.confirmButton.getAll().find(obj => obj.type === 'Text') as Phaser.GameObjects.Text;

        // Undo Button
        this.undoButton = createButton(
            this,
            width / 2 + 320, // To the right of Confirm
            panelY,
            'UNDO',
            () => this.onUndoClicked(),
            80,
            40
        );
        this.undoButton.setAlpha(0); // Initially hidden

        // Instructions
        this.add.text(width / 2, panelY - 30,
            'Click dice to LOCK • REROLL unlocked dice • Click START when ready', {
            fontSize: '12px',
            color: '#a4b0be',
            fontFamily: 'Arial'
        }).setOrigin(0.5);
    }

    private onDiceClicked(heroId: string, diceIndex: number): void {
        const hero = this.gameState.heroes.find(h => h.id === heroId);
        if (!hero || !hero.currentRolls[diceIndex]) return;

        const roll = hero.currentRolls[diceIndex];

        // REROLL PHASE: Lock/Unlock dice
        if (this.currentPhase === 'REROLL') {
            this.combatManager.toggleDiceLock(heroId, diceIndex);
            this.updateDiceUI(heroId);
            return;
        }

        // TARGETING PHASE: Select/Deselect dice for targeting
        if (this.currentPhase === 'TARGETING') {
            // If clicking the same die, deselect it
            if (this.selectedDice && this.selectedDice.heroId === heroId &&
                this.selectedDice.diceIndex === diceIndex) {
                this.selectedDice = null;
                this.updateAllDiceUI();
                return;
            }

            // If already assigned, strictly prevent interaction
            if (roll.assigned) {
                return;
            }

            // Select this die for targeting (if it needs a target)
            if (roll.face.type !== 'blank') {
                // Deselect previous die
                if (this.selectedDice) {
                    const oldHeroId = this.selectedDice.heroId;
                    this.selectedDice = null;
                    this.updateDiceUI(oldHeroId);
                }

                this.selectedDice = { heroId, diceIndex };
                this.updateAllDiceUI();
            }
        }
    }

    private onHeroClicked(targetId: string): void {
        if (this.currentPhase !== 'TARGETING') return;
        if (!this.selectedDice) return;

        const { heroId: sourceHeroId, diceIndex } = this.selectedDice;

        const result = this.combatManager.executeDiceAction(sourceHeroId, diceIndex, targetId);

        if (result.success) {
            const container = this.heroContainers.get(targetId);
            if (container) {
                const color = result.type === 'heal' ? '#20bf6b' :
                    result.type === 'shield' ? '#5352ed' : '#ffffff';
                createFloatingText(this, container.x, container.y - 30, result.message, color);
            }

            this.selectedDice = null;
            this.updateAllUI();
            this.updateAllDiceUI();
        }
    }

    private onEnemyClicked(enemyId: string): void {
        // Check if there's a pending ability (like Cleave)
        if (this.pendingAbility) {
            this.executeAbilityOnTarget(enemyId);
            return;
        }

        // Only allow targeting in TARGETING phase
        if (this.currentPhase !== 'TARGETING') return;
        if (!this.selectedDice) return;

        const { heroId, diceIndex } = this.selectedDice;

        const result = this.combatManager.executeDiceAction(heroId, diceIndex, enemyId);

        if (result.success) {
            const container = this.enemyContainers.get(enemyId);
            if (container) {
                createFloatingText(this, container.x, container.y - 30, result.message, '#ff4757');
            }

            this.selectedDice = null;
            this.updateAllUI();
            this.updateAllDiceUI();
        }
    }

    private onRerollClicked(): void {
        if (this.currentPhase !== 'REROLL') return;
        if (this.gameState.rerollsRemaining > 0 && !this.isAnimating) {
            this.combatManager.rerollUnlocked();
            this.animateDiceRoll();
        }
    }

    private onUndoClicked(): void {
        if (this.currentPhase !== 'TARGETING' || !this.lastSnapshot) return;

        // Restore state
        this.gameState.restoreFromSnapshot(this.lastSnapshot);

        // Re-collect mana (since snapshot was pre-collection)
        this.combatManager.collectManaDice();

        // Stay in TARGETING phase (Reset assignments only)
        this.currentPhase = 'TARGETING';
        this.phaseText.setText('PHASE: TARGET ASSIGNMENT');
        this.confirmButtonText.setText('CONFIRM & END TURN');
        this.rerollButton.setAlpha(0.5); // Reroll remains disabled
        this.undoButton.setAlpha(1); // Keep Undo available

        // Clear selection
        this.selectedDice = null;

        // Force full UI update based on restored state
        this.updateAllUI();
        this.updateAllDiceUI();
    }

    private onConfirmClicked(): void {
        if (this.currentPhase === 'REROLL') {
            // Save state before changes
            this.lastSnapshot = this.gameState.createSnapshot();

            // Move to TARGETING phase
            this.currentPhase = 'TARGETING';
            this.phaseText.setText('PHASE: TARGET ASSIGNMENT');
            this.confirmButtonText.setText('CONFIRM & END TURN');
            this.rerollButton.setAlpha(0.5); // Disable reroll button visually
            this.undoButton.setAlpha(1); // Show undo

            // Show phase announcement
            this.showPhaseAnnouncement('TARGETING');

            // Collect mana immediately for spell usage
            this.combatManager.collectManaDice();

            this.updateAllUI();
        } else if (this.currentPhase === 'TARGETING') {
            // Start resolution
            this.currentPhase = 'RESOLVING';
            this.resolvePlayerTurn();
        }
    }

    private resolvePlayerTurn(): void {
        // Auto-assign blanks and resolve
        const results = this.combatManager.resolvePlayerTurn();

        // Show results
        this.showEffectResults(results);

        // Wait for all animations to finish
        const totalDuration = Math.max(1500, results.length * 1000 + 1000);

        // Wait then check victory or enemy turn
        this.time.delayedCall(totalDuration, () => {
            if (this.gameState.isVictorious()) {
                this.handleVictory();
            } else {
                this.executeEnemyTurn();
            }
        });
    }

    private executeEnemyTurn(): void {
        // Show enemy turn announcement
        this.showPhaseAnnouncement('ENEMY_TURN');

        const results = this.combatManager.resolveEnemyTurn();

        this.showEffectResults(results);

        // Wait for all animations to finish
        const totalDuration = Math.max(1500, results.length * 1000 + 1000);

        this.time.delayedCall(totalDuration, () => {
            if (this.gameState.isDefeated()) {
                this.handleDefeat();
            } else {
                // Increment turn counter before next player turn
                this.turnCounter++;
                this.animateEnemyRolls();
            }
        });
    }

    private async animateEnemyRolls(): Promise<void> {
        this.currentPhase = 'ENEMY_ROLL';
        this.phaseText.setText('ENEMY TURN: ROLLING...');

        // Ensure UI is clean before starting (no old arrows)
        this.updateAllUI(false);
        this.isAnimating = true;

        try {
            // Step 1: Roll Dice (Wait for animations)
            await this.rollAllEnemyDice();

            // Step 2: Show Intent Arrows (Wait for tween)
            // Small pause for readability after dice land
            await this.wait(300);
            await this.showEnemyIntentsWithAnimation();

            // Step 3: Apply Immediate Effects (Stun visuals)
            // Small pause to let player see the arrow pointing to target
            await this.wait(400);
            this.applySequentialIntents();
            this.updateAllUI(true); // Show updated statuses (Stun Overlay)

            // Step 4: Final Pause before passing turn
            await this.wait(500);

        } catch (error) {
            console.error("Error during enemy roll animation sequence:", error);
        } finally {
            // Always ensure we proceed to player turn
            this.isAnimating = false;
            this.startPlayerTurn();
        }
    }

    private rollAllEnemyDice(): Promise<void> {
        return new Promise((resolve) => {
            const enemies = this.gameState.enemies.filter(e => e.isAlive());
            if (enemies.length === 0) {
                resolve();
                return;
            }

            let completed = 0;
            enemies.forEach(enemy => {
                const dice3D = this.enemyDiceAnimations.get(enemy.id);
                if (dice3D) {
                    dice3D.getContainer().setVisible(true);
                    const faces = enemy.getEffectiveFaces();
                    const resultIndex = enemy.lastRolledFaceIndex;

                    dice3D.roll(resultIndex, faces, () => {
                        completed++;
                        if (completed >= enemies.length) {
                            resolve();
                        }
                    });
                } else {
                    completed++;
                    if (completed >= enemies.length) {
                        resolve();
                    }
                }
            });
        });
    }

    private showEnemyIntentsWithAnimation(): Promise<void> {
        return new Promise((resolve) => {
            // Use existing draw logic but force animation and hook into completion
            this.drawEnemyIntents(true, resolve);
        });
    }

    private wait(ms: number): Promise<void> {
        return new Promise(resolve => this.time.delayedCall(ms, resolve));
    }

    /**
     * Applies status effects that should happen visually after the intent arrow (e.g. Stun)
     */
    private applySequentialIntents(): void {
        this.gameState.enemies.forEach(enemy => {
            if (enemy.isAlive() && enemy.currentIntent) {
                if (enemy.currentTargetId) {
                    const target = this.gameState.heroes.find(h => h.id === enemy.currentTargetId);
                    if (target) {
                        if (enemy.currentIntent.type === 'stun_attack') {
                            // Apply Stun Duration 1 (Immediate block of current turn)
                            target.addStatus('stunned', 1, 1);

                            const heroContainer = this.heroContainers.get(target.id);
                            if (heroContainer) {
                                createFloatingText(this, heroContainer.x, heroContainer.y - 40, 'Stunned!', '#ff6b6b');
                            }
                        } else if (enemy.currentIntent.type === 'vulnerable_attack') {
                            // Apply Vulnerable Duration 5
                            target.addStatus('vulnerable', 1, 5);

                            const heroContainer = this.heroContainers.get(target.id);
                            if (heroContainer) {
                                createFloatingText(this, heroContainer.x, heroContainer.y - 40, 'Vulnerable!', '#e67e22');
                            }
                        }
                    }
                }
            }
        });
    }

    private startPlayerTurn(): void {
        this.combatManager.rollAllDice();
        this.gameState.rerollsRemaining = 3;

        this.currentPhase = 'REROLL';
        this.phaseText.setText('HEROES ROLLING...');
        this.confirmButtonText.setText('START TARGETING');
        this.rerollButton.setAlpha(1);
        this.undoButton.setAlpha(0);
        this.lastSnapshot = null;

        // Check for stunned heroes
        const stunnedHeroes = this.gameState.heroes.filter(h =>
            h.isAlive() && h.statuses.some(s => s.id === 'stunned')
        );

        if (stunnedHeroes.length > 0) {
            // Show stun warning announcement
            const heroNames = stunnedHeroes.map(h => h.name).join(', ');
            const message = stunnedHeroes.length === 1
                ? `${heroNames} is Stunned!`
                : `${heroNames} are Stunned!`;

            this.showPhaseAnnouncement('STUNNED', message);
        } else {
            // Show normal phase announcement
            this.showPhaseAnnouncement('REROLL');
        }

        this.animateDiceRoll();

        this.time.delayedCall(1000, () => {
            this.phaseText.setText('PHASE: LOCK & REROLL');
        });
    }

    private showEffectResults(results: any[]): void {
        results.forEach((result, index) => {
            this.time.delayedCall(index * 1000, () => {
                const source = [...this.gameState.heroes, ...this.gameState.enemies]
                    .find(e => e.id === result.sourceId);
                const target = [...this.gameState.heroes, ...this.gameState.enemies]
                    .find(e => e.id === result.targetId);

                if (target) {
                    const targetContainer = this.heroContainers.get(result.targetId) ||
                        this.enemyContainers.get(result.targetId);

                    if (targetContainer) {
                        // Show arrow for debuffs
                        if (result.effectType === 'debuff' && source) {
                            const sourceContainer = this.heroContainers.get(result.sourceId) ||
                                this.enemyContainers.get(result.sourceId);

                            if (sourceContainer) {
                                this.showTargetArrow(sourceContainer, targetContainer);
                            }
                        }

                        // Determine color based on effect type
                        const color = result.effectType === 'damage' ? '#ff4757' :
                            result.effectType === 'heal' ? '#20bf6b' :
                                result.effectType === 'shield' ? '#5352ed' :
                                    result.effectType === 'debuff' ? '#ff6b6b' : '#ffffff';

                        // Show floating text
                        createFloatingText(this, targetContainer.x, targetContainer.y - 30,
                            result.message, color);

                        // For stun specifically, show large indicator immediately
                        if (result.message.toLowerCase().includes('stun')) {
                            const stunIcon = this.add.text(targetContainer.x, targetContainer.y - 80, '💫 STUNNED! 💫', {
                                fontSize: '24px',
                                color: '#ff6b6b',
                                fontFamily: 'Arial',
                                fontStyle: 'bold',
                                stroke: '#000000',
                                strokeThickness: 4
                            }).setOrigin(0.5);

                            // Animate and destroy
                            this.tweens.add({
                                targets: stunIcon,
                                y: targetContainer.y - 120,
                                alpha: 0,
                                duration: 2000,
                                ease: 'Power2',
                                onComplete: () => {
                                    stunIcon.destroy();
                                }
                            });
                        }
                    }
                }

                this.updateAllUI();
            });
        });
    }

    private showTargetArrow(sourceContainer: Phaser.GameObjects.Container, targetContainer: Phaser.GameObjects.Container): void {
        const arrow = this.add.graphics();
        arrow.lineStyle(4, 0xff6b6b, 1);
        arrow.setDepth(100);

        // Draw arrow from source to target
        const startX = sourceContainer.x;
        const startY = sourceContainer.y;
        const endX = targetContainer.x;
        const endY = targetContainer.y;

        // Draw line
        arrow.beginPath();
        arrow.moveTo(startX, startY);
        arrow.lineTo(endX, endY);
        arrow.strokePath();

        // Draw arrowhead
        const angle = Math.atan2(endY - startY, endX - startX);
        const arrowSize = 15;
        arrow.fillStyle(0xff6b6b, 1);
        arrow.beginPath();
        arrow.moveTo(endX, endY);
        arrow.lineTo(
            endX - arrowSize * Math.cos(angle - Math.PI / 6),
            endY - arrowSize * Math.sin(angle - Math.PI / 6)
        );
        arrow.lineTo(
            endX - arrowSize * Math.cos(angle + Math.PI / 6),
            endY - arrowSize * Math.sin(angle + Math.PI / 6)
        );
        arrow.closePath();
        arrow.fillPath();

        // Fade out and destroy
        this.tweens.add({
            targets: arrow,
            alpha: 0,
            duration: 1500,
            delay: 500,
            onComplete: () => {
                arrow.destroy();
            }
        });
    }

    private handleVictory(): void {
        SaveManager.saveRun(this.gameState);
        this.registry.set('gameState', this.gameState);
        this.scene.start('RewardScene');
    }

    private handleDefeat(): void {
        SaveManager.clearSave();
        this.scene.start('GameOverScene', {
            encounterNumber: this.gameState.encounterNumber,
            seed: this.gameState.seed
        });
    }

    private updateAllUI(showIntents: boolean = true): void {
        // Update heroes
        this.gameState.heroes.forEach(hero => {
            this.updateHeroUI(hero.id);
            this.updateDiceUI(hero.id);
        });

        // Update enemies
        this.gameState.enemies.forEach(enemy => {
            this.updateEnemyUI(enemy.id);
        });

        // Update controls
        this.rerollText.setText(`Rerolls: ${this.gameState.rerollsRemaining}`);

        // Draw enemy intents (visual telegraphing)
        // Refresh positions first to ensure arrows originate correctly
        this.refreshEnemyPositions();

        if (showIntents) {
            this.drawEnemyIntents();
        } else {
            this.targetsGraphics.clear();
        }

        // Update spell panel
        this.updateSpellPanel();
    }

    private refreshEnemyPositions(): void {
        const { width, height } = this.cameras.main;
        const startX = width - 200;

        // 1. Check for newly summoned enemies
        this.gameState.enemies.forEach(enemy => {
            if (!this.enemyContainers.has(enemy.id)) {
                // Determine spawn Y (will be corrected by animation below, but start centered)
                const startY = (height / 2);

                // Create with Alpha 0 (Invisible start)
                const container = this.createEnemyDisplay(enemy, startX + 50, startY);
                container.setAlpha(0);
                this.enemyContainers.set(enemy.id, container);
            }
        });

        // Filter alive enemies
        const aliveEnemies = this.gameState.enemies.filter(e => e.isAlive());
        const deadEnemies = this.gameState.enemies.filter(e => !e.isAlive());

        // Calculate dynamic spacing
        const spacing = 100;
        const totalHeight = aliveEnemies.length * spacing;

        // Center vertically based on how many are alive
        // Calculate playable area center
        const topBarHeight = 100;
        const bottomBarHeight = 250;
        const playableHeight = height - topBarHeight - bottomBarHeight;
        const adjustedCenterY = topBarHeight + (playableHeight / 2);

        const startY = adjustedCenterY - (totalHeight / 2) + (spacing / 2);

        // Animate alive enemies to new positions
        aliveEnemies.forEach((enemy, index) => {
            const container = this.enemyContainers.get(enemy.id);
            const dice3D = this.enemyDiceAnimations.get(enemy.id); // Get 3D dice wrapper directly

            if (container) {
                container.setVisible(true);
                container.setAlpha(1);

                // Tween to new position for smooth reorder
                if (!container.visible || container.alpha === 0) {
                    container.setVisible(true);
                    container.setAlpha(0);
                    // Start slightly offset for entry effect
                    container.x = startX + 50;
                }

                this.tweens.add({
                    targets: container,
                    x: startX, // Ensure X is correct
                    y: startY + (index * spacing),
                    alpha: 1, // Fade in if new
                    duration: 300,
                    ease: 'Power2' // Back.out might be too bouncy for reorder, sticking to Power2
                });

                // Important: Update the interactive hit area or ensure interaction works at new pos
                // (Container interaction usually follows position, so should be fine)
            }
        });

        // Hide dead enemies
        deadEnemies.forEach(enemy => {
            const container = this.enemyContainers.get(enemy.id);
            if (container) {
                // Determine if this is a recent death for animation purposes? 
                // For now just hide/fade out
                if (container.visible) {
                    this.tweens.add({
                        targets: container,
                        alpha: 0,
                        scaleX: 0.8,
                        scaleY: 0.8,
                        duration: 300,
                        onComplete: () => {
                            container.setVisible(false);
                            // Also hide dice container if needed, though it's usually child?
                            // Checked createEnemyDisplay: dice is CHILD of container. Good.
                        }
                    });
                }
            }
        });
    }

    private updateHeroUI(heroId: string): void {
        const hero = this.gameState.heroes.find(h => h.id === heroId);
        const container = this.heroContainers.get(heroId);
        if (!hero || !container) return;

        const hpBar = container.getByName('hpBar') as Phaser.GameObjects.Rectangle;
        const hpText = container.getByName('hpText') as Phaser.GameObjects.Text;
        const shieldText = container.getByName('shieldText') as Phaser.GameObjects.Text;
        const shieldIcon = container.getByName('shieldIcon') as Phaser.GameObjects.Text;

        const hpPercent = hero.currentHP / hero.maxHP;
        hpBar.setScale(hpPercent, 1);
        hpText.setText(`${hero.currentHP}/${hero.maxHP}`);
        if (shieldText) {
            shieldText.setText(`${hero.shield}`);

            const activeColor = '#00d4ff'; // Neon Cyan
            const inactiveColor = '#555555'; // Dark Gray
            const hasShield = hero.shield > 0;

            shieldText.setColor(hasShield ? activeColor : inactiveColor);

            if (shieldIcon) {
                // Dim the icon if no shield, make it full alpha if active
                shieldIcon.setAlpha(hasShield ? 1 : 0.3);
            }
        }

        // Check for stun status
        const isStunned = hero.statuses.some(s => s.id === 'stunned');

        // Remove old stun indicators
        const oldOverlay = container.getByName('stunOverlay');
        const oldIcon = container.getByName('stunIcon');
        const oldText = container.getByName('stunText');
        if (oldOverlay) oldOverlay.destroy();
        if (oldIcon) oldIcon.destroy();
        if (oldText) oldText.destroy();

        if (isStunned) {
            // Dark overlay
            const overlay = this.add.rectangle(0, 0, 60, 60, 0x000000, 0.6);
            overlay.setName('stunOverlay');
            container.add(overlay);

            // Large stun icon
            const stunIcon = this.add.text(0, -10, '💫', {
                fontSize: '40px'
            }).setOrigin(0.5);
            stunIcon.setName('stunIcon');
            container.add(stunIcon);

            // Pulsing animation for icon
            this.tweens.add({
                targets: stunIcon,
                scale: { from: 1, to: 1.2 },
                alpha: { from: 0.8, to: 1 },
                duration: 600,
                yoyo: true,
                repeat: -1
            });

            // STUNNED text
            const stunText = this.add.text(0, 25, 'STUNNED', {
                fontSize: '14px',
                color: '#ff6b6b',
                fontFamily: 'Arial',
                fontStyle: 'bold',
                stroke: '#000000',
                strokeThickness: 3
            }).setOrigin(0.5);
            stunText.setName('stunText');
            container.add(stunText);

            // Pulsing animation for text
            this.tweens.add({
                targets: stunText,
                alpha: { from: 0.7, to: 1 },
                duration: 500,
                yoyo: true,
                repeat: -1
            });
        }


        // Check for vulnerable status
        const isVulnerable = hero.statuses.some(s => s.id === 'vulnerable');

        const oldVulnIcon = container.getByName('vulnIcon');
        const oldVulnText = container.getByName('vulnText');
        if (oldVulnIcon) oldVulnIcon.destroy();
        if (oldVulnText) oldVulnText.destroy();

        if (isVulnerable) {
            // Icon in top-right(ish) corner
            const vulnIcon = this.add.text(25, -25, '💔', {
                fontSize: '22px'
            }).setOrigin(0.5);
            vulnIcon.setName('vulnIcon');
            container.add(vulnIcon);

            this.tweens.add({
                targets: vulnIcon,
                scale: { from: 1, to: 1.2 },
                alpha: { from: 0.8, to: 1 },
                duration: 700,
                yoyo: true,
                repeat: -1
            });

            // Vulnerable Text
            const vulnText = this.add.text(25, -10, 'VULNERABLE', {
                fontSize: '10px',
                color: '#e67e22',
                fontFamily: 'Arial',
                fontStyle: 'bold',
                stroke: '#000000',
                strokeThickness: 2
            }).setOrigin(0.5);
            vulnText.setName('vulnText');
            container.add(vulnText);

            this.tweens.add({
                targets: vulnText,
                alpha: { from: 0.7, to: 1 },
                duration: 700,
                yoyo: true,
                repeat: -1
            });
        }
    }

    private updateDiceUI(heroId: string): void {
        const hero = this.gameState.heroes.find(h => h.id === heroId);
        const containers = this.diceContainers.get(heroId);
        if (!hero || !containers) return;

        // Check if hero has Battle Cry buff
        const battleCryBuff = hero.statuses.find(s => s.id === 'battle_cry');

        hero.currentRolls.forEach((roll, index) => {
            const container = containers[index];
            const lockIcon = container.getByName('lockIcon') as Phaser.GameObjects.Text;
            const assignIcon = container.getByName('assignIcon') as Phaser.GameObjects.Text;

            lockIcon.setVisible(false);
            assignIcon.setVisible(roll.assigned);

            // Remove old buff indicator if exists
            const oldBuffIndicator = container.getByName('buffIndicator');
            if (oldBuffIndicator) {
                oldBuffIndicator.destroy();
            }

            // Add Battle Cry buff indicator for attack dice
            if (battleCryBuff && (roll.face.type === 'attack' || roll.face.type === 'ranged')) {
                const buffIndicator = this.add.text(25, 25, `+${battleCryBuff.value}`, {
                    fontSize: '16px',
                    color: '#ffd700', // Gold color
                    fontStyle: 'bold',
                    stroke: '#000000',
                    strokeThickness: 2
                }).setOrigin(0.5);
                buffIndicator.setName('buffIndicator');
                container.add(buffIndicator);

                // Pulsing animation
                this.tweens.add({
                    targets: buffIndicator,
                    scale: { from: 1, to: 1.2 },
                    alpha: { from: 0.8, to: 1 },
                    duration: 500,
                    yoyo: true,
                    repeat: -1
                });
            }

            // Visual feedback
            if (this.currentPhase === 'REROLL' && roll.locked) {
                // Dim locked dice only during reroll phase
                container.setAlpha(0.1);
            } else if (roll.assigned) {
                // Dim used/assigned dice
                container.setAlpha(0.2);
            } else {
                // Fully visible in Targeting phase (if not used)
                container.setAlpha(1);
            }

            // Highlight if selected
            if (this.selectedDice && this.selectedDice.heroId === heroId &&
                this.selectedDice.diceIndex === index) {
                // Add some visual feedback for selection
                container.setScale(1.1);
            } else {
                container.setScale(1);
            }
        });
    }

    private updateAllDiceUI(): void {
        this.gameState.heroes.forEach(hero => {
            this.updateDiceUI(hero.id);
        });
    }

    private updateEnemyUI(enemyId: string): void {
        const enemy = this.gameState.enemies.find(e => e.id === enemyId);
        const container = this.enemyContainers.get(enemyId);
        if (!enemy || !container) return;

        const hpBar = container.getByName('hpBar') as Phaser.GameObjects.Rectangle;
        const hpText = container.getByName('hpText') as Phaser.GameObjects.Text;
        const damageIndicator = container.getByName('damageIndicator') as Phaser.GameObjects.Text;

        const hpPercent = enemy.currentHP / enemy.maxHP;
        hpBar.setScale(hpPercent, 1);
        hpText.setText(`${enemy.currentHP}/${enemy.maxHP}`);

        // Calculate total incoming damage from assigned dice
        let totalIncomingDamage = 0;
        this.gameState.heroes.forEach(hero => {
            hero.currentRolls.forEach(roll => {
                if (roll.assigned && roll.targetId === enemyId && roll.face.type === 'attack') {
                    totalIncomingDamage += roll.face.value;
                }
            });
        });

        // Show damage indicator if there's incoming damage
        if (totalIncomingDamage > 0) {
            damageIndicator.setText(`⚔ -${totalIncomingDamage} DMG`);
            damageIndicator.setVisible(true);
        } else {
            damageIndicator.setVisible(false);
        }

        // Hide if dead
        if (!enemy.isAlive()) {
            container.setAlpha(0.3);
        }
    }

    private getDiceDescription(face: DiceFace): string {
        switch (face.type) {
            case 'attack':
                return `Deals ${face.value} damage to 1 enemy`;
            case 'shield':
                return `Prevents ${face.value} damage to self/ally`;
            case 'heal':
                return `Restores ${face.value} HP to 1 ally`;
            case 'mana':
                return `Grants ${face.value} MP`;
            case 'regen':
                return `Heals 1 HP for ${face.value} turns`;
            case 'ranged':
                return `Ranged: ${face.value} damage to any enemy`;
            case 'evade':
                return `Evade physical damage for ${face.value} turn`;
            case 'holy_nova':
                return `Deals ${face.value} damage to ALL enemies & Heals ${face.value} to ALL allies`;
            case 'mass_shield':
                return `Shields ${face.value} damage to ALL allies`;
            case 'buff':
                return `Buffs target by ${face.value}`;
            case 'blank':
                return `Does nothing`;
            case 'shield_spike':
                return `Gain ${face.value} Shield, Deal ${face.value} DMG to 1 target`;
            default:
                return `${face.type} ${face.value}`;
        }
    }

    /**
     * Animate all dice rolling with 3D effect
     */
    private animateDiceRoll(): void {
        this.isAnimating = true;

        // Filter heroes that need animation (alive + not locked dice)
        const animatingHeroes = this.gameState.heroes.filter(h =>
            h.isAlive() &&
            h.currentRolls.length > 0 &&
            !h.currentRolls[0].locked
        );

        let animationsCompleted = 0;
        const totalAnimations = animatingHeroes.length;

        // If no animations needed (all locked or dead), finish immediately
        if (totalAnimations === 0) {
            this.isAnimating = false;
            this.updateAllUI();
            return;
        }

        this.gameState.heroes.forEach((hero) => {
            if (!hero.isAlive() || hero.currentRolls.length === 0) return;

            const roll = hero.currentRolls[0];

            // Skip animation if locked
            if (roll.locked) return;

            const dice3DArray = this.diceAnimations.get(hero.id);
            if (!dice3DArray || !dice3DArray[0]) return;

            const dice3D = dice3DArray[0];

            // Get all 6 faces of this hero's die
            const allFaces = hero.dice.faces;

            // Find which face was rolled (0-5)
            let rolledFaceIndex = 0;
            for (let i = 0; i < allFaces.length; i++) {
                if (allFaces[i].type === roll.face.type &&
                    allFaces[i].value === roll.face.value &&
                    allFaces[i].target === roll.face.target) {
                    rolledFaceIndex = i;
                    break;
                }
            }

            // Trigger 3D roll animation showing all 6 faces
            dice3D.roll(rolledFaceIndex, allFaces, () => {
                animationsCompleted++;
                if (animationsCompleted >= totalAnimations) {
                    this.isAnimating = false;
                    this.updateAllUI();
                }
            });
        });
    }

    private drawEnemyIntents(animated: boolean = false, onComplete?: () => void): void {
        this.targetsGraphics.clear();
        this.targetsGraphics.alpha = animated ? 0 : 1;

        if (animated) {
            this.tweens.add({
                targets: this.targetsGraphics,
                alpha: 1,
                duration: 15,
                ease: 'Power2',
                onComplete: () => {
                    if (onComplete) onComplete();
                }
            });
        } else {
            if (onComplete) onComplete();
        }

        this.gameState.enemies.forEach(enemy => {
            const container = this.enemyContainers.get(enemy.id);
            if (!container || !enemy.isAlive() || !enemy.currentIntent) return;

            // Update intent icon
            const intentIcon = container.getByName('intentIcon') as Phaser.GameObjects.Text;
            let icon = '';
            let color = '#ffffff';

            switch (enemy.currentIntent.type) {
                case 'attack':
                case 'heavyAttack': icon = '⚔'; color = '#ff4757'; break;
                case 'aoe': icon = '💥'; color = '#ff6b6b'; break; // AOE
                case 'buff': icon = '💪'; color = '#ffa502'; break;
                case 'shield_spike': icon = '🛡️⚔'; color = '#5352ed'; break;
                case 'stun_attack': icon = '💫'; color = '#ff6b6b'; break;
                case 'silence_attack': icon = '🔇'; color = '#9b59b6'; break;
                case 'vulnerable_attack': icon = '🎯'; color = '#e67e22'; break;
                case 'poison_attack': icon = '☠️'; color = '#27ae60'; break;
                case 'blank': icon = '...'; color = '#a4b0be'; break;
                case 'wait': icon = '⏳'; color = '#a4b0be'; break;
                case 'revive': icon = '♻'; color = '#20bf6b'; break;
                default: icon = '?';
            }

            // Hide intent icon and damage text as they are now redundant with the dice display
            intentIcon.setVisible(false);

            // Show damage amount if applicable (Below arrow start)
            let damageText = container.getByName('intentDamageText') as Phaser.GameObjects.Text;
            if (damageText) {
                damageText.setVisible(false);
            }


            // Draw line to target(s)
            const launchPos = this.getEnemyLaunchPosition(enemy.id);
            if (!launchPos) return;

            // Aggressive actions (attacks)
            const isAggressive = ['attack', 'heavyAttack', 'aoe', 'shield_spike', 'reckless_attack', 'holy_nova'].includes(enemy.currentIntent.type);

            // Debuff actions that show arrow (Stun, Poison, Vulnerable)
            const isDebuffArrow = ['stun_attack', 'poison_attack', 'vulnerable_attack'].includes(enemy.currentIntent.type);

            if (isAggressive) {
                if (['aoe', 'holy_nova'].includes(enemy.currentIntent.type)) {
                    // Draw lines to all heroes
                    this.gameState.heroes.forEach(hero => {
                        const targetPos = this.getHeroTargetPosition(hero.id);
                        if (targetPos) {
                            this.drawIntentCurve(launchPos.x, launchPos.y, targetPos.x, targetPos.y, 0xff6b6b);
                        }
                    });
                } else if (enemy.currentTargetId) {
                    const targetPos = this.getHeroTargetPosition(enemy.currentTargetId);
                    if (targetPos) {
                        this.drawIntentCurve(launchPos.x, launchPos.y, targetPos.x, targetPos.y, 0xff4757);
                    }
                }
            } else if (isDebuffArrow && enemy.currentTargetId) {
                // Draw debuff arrow
                const targetPos = this.getHeroTargetPosition(enemy.currentTargetId);
                if (targetPos) {
                    // Color based on type
                    let color = 0xff6b6b;
                    if (enemy.currentIntent.type === 'poison_attack') color = 0x27ae60;
                    else if (enemy.currentIntent.type === 'vulnerable_attack') color = 0xe67e22;
                    else if (enemy.currentIntent.type === 'silence_attack') color = 0x9b59b6; // Silence too just in case

                    this.drawIntentCurve(launchPos.x, launchPos.y, targetPos.x, targetPos.y, color);
                }
            }
        });
    }

    private getEnemyLaunchPosition(enemyId: string): { x: number, y: number } | null {
        const container = this.enemyContainers.get(enemyId);
        if (!container) return null;

        // Use the dice position as the launch point
        const dice3D = this.enemyDiceAnimations.get(enemyId);
        if (dice3D) {
            const diceContainer = dice3D.getContainer();
            // Launch from the left side of the dice
            // Dice container is at -150 relative to enemy container
            // We want it to exit from the left side
            return {
                x: container.x + diceContainer.x - 30,
                y: container.y + diceContainer.y
            };
        }

        // Fallback to intent icon if dice not found (shouldn't happen)
        const intentIcon = container.getByName('intentIcon') as Phaser.GameObjects.Text;
        if (!intentIcon) return null;

        return {
            x: container.x + intentIcon.x - 20,
            y: container.y + intentIcon.y
        };
    }

    private getHeroTargetPosition(heroId: string): { x: number, y: number } | null {
        const heroContainer = this.heroContainers.get(heroId);
        const diceContainers = this.diceContainers.get(heroId);

        if (!heroContainer || !diceContainers || diceContainers.length === 0) return null;

        // Target the first die slot
        const firstDie = diceContainers[0];

        // "Extremo derecho del dado"
        // Die is at x=180 (center). Width is ~70. Right edge is ~215.
        // We add a small margin (+5) so the arrow touches the frame nicely.
        return {
            x: heroContainer.x + firstDie.x + 40,
            y: heroContainer.y + firstDie.y
        };
    }

    private drawIntentCurve(x1: number, y1: number, x2: number, y2: number, color: number): void {
        const curve = new Phaser.Curves.CubicBezier(
            new Phaser.Math.Vector2(x1, y1),
            // CONTROL POINT 1: Ajusta qué tanto sale la flecha hacia la izquierda desde el enemigo
            // Cambia el valor '-300' para modificar la curva de salida.
            // Ejemplo: -100 (curva cerrada), -500 (curva muy amplia).
            new Phaser.Math.Vector2(x1 - 300, y1),

            // CONTROL POINT 2: Ajusta qué tanto entra la flecha hacia la derecha al objetivo
            // Cambia el valor '+300' para modificar la curva de llegada.
            // Ejemplo: x2 + 100 (entrada directa), x2 + 500 (entrada amplia).
            new Phaser.Math.Vector2(x2 + 300, y2),
            new Phaser.Math.Vector2(x2, y2)
        );

        // Thicker and more opaque line
        this.targetsGraphics.lineStyle(4, color, 0.8);
        curve.draw(this.targetsGraphics);

        // Arrow head
        // Calculamos el ángulo DESDE el objetivo HACIA el punto de control para dibujar la "cola" de la flecha hacia atrás
        const angle = Phaser.Math.Angle.Between(x2, y2, x2 + 300, y2);

        this.targetsGraphics.fillStyle(color, 1);

        // CONFIGURACIÓN DE LA PUNTA DE LA FLECHA
        const arrowSize = 15; // Cambia esto para hacer la flecha más larga o corta
        const arrowWidth = 0.5; // Cambia el ángulo de apertura (en radianes). 0.5 es estándar.

        this.targetsGraphics.fillTriangle(
            x2, y2, // La punta exacta en el objetivo
            x2 + arrowSize * Math.cos(angle - arrowWidth), y2 + arrowSize * Math.sin(angle - arrowWidth),
            x2 + arrowSize * Math.cos(angle + arrowWidth), y2 + arrowSize * Math.sin(angle + arrowWidth)
        );
    }

    /**
     * Spell System UI and Logic
     */
    private createSpellPanel(): void {
        const { width, height } = this.cameras.main;
        const centerX = width / 2;
        const startY = height - 160;

        // Container (make it wider for abilities)
        const panel = this.add.container(centerX, startY);

        // Background (wider)
        const bg = this.add.rectangle(0, 0, 900, 70, COLORS.panel, 0.9);
        bg.setStrokeStyle(2, COLORS.primary);
        panel.add(bg);

        // Mana Counter
        // Mana Counter (Main)
        this.manaText = this.add.text(-420, -10, `MANA: ${this.gameState.combatMana}`, {
            fontSize: '24px',
            color: '#9b59b6',
            fontFamily: 'Arial',
            fontStyle: 'bold'
        }).setOrigin(0, 0.5);
        panel.add(this.manaText);

        // Mana Counter (Next Turn Forecast)
        this.manaNextText = this.add.text(-420, 15, `(Next: 0)`, {
            fontSize: '12px',
            color: '#a4b0be',
            fontFamily: 'Arial'
        }).setOrigin(0, 0.5);
        panel.add(this.manaNextText);

        // Spells
        // 1. Circle of Healing (Heal All + Dmg All)
        const spell1 = createButton(this, -210, 0, 'Circle of Healing', () => {
            this.castSpell('circle_healing');
        }, 150, 45);
        this.spellButtons.set('circle_healing', spell1);
        panel.add(spell1);

        // 2. Shield Wall (Shield All + Dmg All)
        const spell2 = createButton(this, -40, 0, 'Shield Wall', () => {
            this.castSpell('shield_wall');
        }, 140, 45);
        this.spellButtons.set('shield_wall', spell2);
        panel.add(spell2);

        // Tooltips for spells
        const spell1Bg = spell1.list[0] as Phaser.GameObjects.Rectangle;
        spell1Bg.on('pointerover', () => this.tooltip.show("Cost: 3 Mana\nHeal 1 All Allies\nDeal 1 All Enemies"));
        spell1Bg.on('pointerout', () => this.tooltip.hide());

        const spell2Bg = spell2.list[0] as Phaser.GameObjects.Rectangle;
        spell2Bg.on('pointerover', () => this.tooltip.show("Cost: 3 Mana\nShield 1 All Allies\nDeal 1 All Enemies"));
        spell2Bg.on('pointerout', () => this.tooltip.hide());

        // === WARRIOR ABILITIES ===
        const warrior = this.gameState.heroes.find(h => h.name === 'Warrior');
        if (warrior && warrior.abilities && warrior.abilities.length > 0) {
            warrior.abilities.forEach((ability, index) => {
                const xPos = 120 + (index * 150);

                const abilityBtn = createButton(
                    this,
                    xPos,
                    0,
                    ability.name,
                    () => this.tryUseAbility(warrior.id, ability.id),
                    140,
                    45
                );

                this.abilityButtons.set(ability.id, abilityBtn);
                panel.add(abilityBtn);

                // Add uses counter below button
                const usesText = this.add.text(xPos, 25, `${ability.usesRemaining}/${ability.usesPerBattle}`, {
                    fontSize: '12px',
                    color: '#e74c3c',
                    fontFamily: 'Arial',
                    fontStyle: 'bold'
                }).setOrigin(0.5);
                panel.add(usesText);
                abilityBtn.setData('usesText', usesText);

                // Tooltip
                const abilityBg = abilityBtn.list[0] as Phaser.GameObjects.Rectangle;
                abilityBg.on('pointerover', () => this.tooltip.show(ability.description));
                abilityBg.on('pointerout', () => this.tooltip.hide());
            });
        }
    }

    private updateSpellPanel(): void {
        if (!this.manaText) return;

        // Update Mana Text
        this.manaText.setText(`MANA: ${this.gameState.combatMana}`);

        // Update Next Mana Forecast
        const nextTurnMana = Math.floor(this.gameState.combatMana / 3);
        this.manaNextText.setText(`(Next: ${nextTurnMana})`);

        // Update Buttons (Enable/Disable based on cost)
        const cost = 3;
        const hasMana = this.gameState.combatMana >= cost;
        const isPlayerTurn = (this.currentPhase === 'TARGETING' || this.currentPhase === 'REROLL');

        // Update Spell 1
        const s1 = this.spellButtons.get('circle_healing');
        if (s1) {
            s1.setAlpha(hasMana && isPlayerTurn ? 1 : 0.5);
        }

        const s2 = this.spellButtons.get('shield_wall');
        if (s2) {
            s2.setAlpha(hasMana && isPlayerTurn ? 1 : 0.5);
        }

        // Update Warrior Abilities
        const warrior = this.gameState.heroes.find(h => h.name === 'Warrior');
        if (warrior && warrior.abilities) {
            warrior.abilities.forEach(ability => {
                const abilityBtn = this.abilityButtons.get(ability.id);
                if (!abilityBtn) return;

                // Update uses text
                const usesText = abilityBtn.getData('usesText') as Phaser.GameObjects.Text;
                if (usesText) {
                    usesText.setText(`${ability.usesRemaining}/${ability.usesPerBattle}`);
                }

                // Check if can use (simplified - just check uses for now)
                const canUse = ability.usesRemaining > 0 && isPlayerTurn;
                abilityBtn.setAlpha(canUse ? 1 : 0.5);
            });
        }
    }

    private castSpell(spellId: string): void {
        const cost = 3;

        if (this.currentPhase !== 'TARGETING' && this.currentPhase !== 'REROLL') return;
        if (this.gameState.combatMana < cost) return;

        this.gameState.combatMana -= cost;

        if (spellId === 'circle_healing') {
            // Heal 1 all allies
            this.gameState.heroes.filter(h => h.isAlive()).forEach(h => {
                const val = h.heal(1);
                createFloatingText(this, this.heroContainers.get(h.id)!.x, this.heroContainers.get(h.id)!.y - 30, `+${val} HP`, '#20bf6b');
            });
            // Damage 1 all enemies
            this.gameState.enemies.filter(e => e.isAlive()).forEach(e => {
                const val = e.takeDamage(1);
                createFloatingText(this, this.enemyContainers.get(e.id)!.x, this.enemyContainers.get(e.id)!.y - 30, `-${val} HP`, '#ff4757');
            });
        } else if (spellId === 'shield_wall') {
            // Shield 1 all allies
            this.gameState.heroes.filter(h => h.isAlive()).forEach(h => {
                h.addShield(1);
                createFloatingText(this, this.heroContainers.get(h.id)!.x, this.heroContainers.get(h.id)!.y - 30, `+1 Shield`, '#5352ed');
            });
            // Damage 1 all enemies
            this.gameState.enemies.filter(e => e.isAlive()).forEach(e => {
                const val = e.takeDamage(1);
                createFloatingText(this, this.enemyContainers.get(e.id)!.x, this.enemyContainers.get(e.id)!.y - 30, `-${val} HP`, '#ff4757');
            });
        }

        this.updateAllUI();
    }

    private tryUseAbility(heroId: string, abilityId: string): void {
        const hero = this.gameState.heroes.find(h => h.id === heroId);
        if (!hero) return;

        const ability = hero.abilities.find(a => a.id === abilityId);
        if (!ability) return;

        const context: any = {
            turn: this.gameState.encounterNumber,
            heroes: this.gameState.heroes,
            enemies: this.gameState.enemies,
            diceAssignedThisTurn: this.combatManager.diceAssignedThisTurn,
            attackDiceAssignedThisTurn: this.combatManager.attackDiceAssignedThisTurn
        };

        // Check if hero is stunned
        const isStunned = hero.statuses.some(s => s.id === 'stunned');
        if (isStunned) {
            const heroContainer = this.heroContainers.get(heroId);
            if (heroContainer) {
                createFloatingText(this, heroContainer.x, heroContainer.y - 50, 'Stunned!', '#ff6b6b');
            }
            return;
        }

        // Check if can use
        if (!ability.canUse(hero, context)) {
            console.log(`❌ Cannot use ${ability.name}:`, {
                usesRemaining: ability.usesRemaining,
                phase: this.currentPhase,
                context
            });

            // Visual feedback
            const heroContainer = this.heroContainers.get(heroId);
            if (heroContainer) {
                const reason = ability.usesRemaining === 0 ? 'No uses left!' : 'Cannot use now!';
                createFloatingText(this, heroContainer.x, heroContainer.y - 50, reason, '#e74c3c');
            }
            return;
        }

        // For Cleave, need target selection
        if (abilityId === 'warrior_cleave') {
            if (this.gameState.enemies.length === 0) return;

            // Set pending ability for target selection
            this.pendingAbility = { heroId, abilityId };

            // Visual feedback
            this.phaseText.setText('SELECT TARGET FOR CLEAVE');
            this.phaseText.setColor('#e74c3c');

            console.log('✅ Cleave ready - waiting for target selection');
            return;
        }

        // Battle Cry, Second Wind (no target needed)
        const result = ability.use(hero, context);

        // Visual feedback
        const heroContainer = this.heroContainers.get(heroId);
        if (heroContainer) {
            createFloatingText(this, heroContainer.x, heroContainer.y - 50, result.message, '#f39c12');
        }
        this.updateAllUI();
    }

    private executeAbilityOnTarget(targetId: string): void {
        if (!this.pendingAbility) return;

        const hero = this.gameState.heroes.find(h => h.id === this.pendingAbility!.heroId);
        if (!hero) {
            this.pendingAbility = null;
            return;
        }

        const ability = hero.abilities.find(a => a.id === this.pendingAbility!.abilityId);
        if (!ability) {
            this.pendingAbility = null;
            return;
        }

        const context: any = {
            turn: this.gameState.encounterNumber,
            heroes: this.gameState.heroes,
            enemies: this.gameState.enemies,
            diceAssignedThisTurn: this.combatManager.diceAssignedThisTurn,
            attackDiceAssignedThisTurn: this.combatManager.attackDiceAssignedThisTurn,
            targetId: targetId
        };

        const result = ability.use(hero, context);

        // Visual feedback
        if (result.success) {
            result.affectedTargets.forEach(affectedId => {
                const container = this.enemyContainers.get(affectedId);
                if (container) {
                    createFloatingText(this, container.x, container.y - 50, 'CLEAVE!', '#e74c3c');
                }
            });
        }

        // Clear pending ability
        this.pendingAbility = null;

        // Reset phase text to normal
        this.phaseText.setText(`PHASE: ${this.currentPhase}`);
        this.phaseText.setColor('#ecf0f1');

        this.updateAllUI();
    }

    /**
     * Show Phase Announcement
     */
    private showPhaseAnnouncement(phase: GamePhase | string, customMessage?: string): void {
        const { width, height } = this.cameras.main;

        // Create container if it doesn't exist
        if (!this.phaseAnnouncementContainer) {
            this.phaseAnnouncementContainer = this.add.container(width / 2, height / 2 - 100);
            this.phaseAnnouncementContainer.setDepth(1000); // Always on top
        }

        // Clear previous announcement
        this.phaseAnnouncementContainer.removeAll(true);

        // Get phase info
        const phaseInfo = this.getPhaseInfo(phase);

        // Simple text announcement
        const text = this.add.text(0, 0, phaseInfo.title, {
            fontSize: '48px',
            color: phaseInfo.colorHex,
            fontFamily: 'Arial',
            fontStyle: 'bold',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.phaseAnnouncementContainer.add(text);

        // Custom message or turn counter
        if (customMessage) {
            const messageText = this.add.text(0, 60, customMessage, {
                fontSize: '20px',
                color: '#ecf0f1',
                fontFamily: 'Arial',
                stroke: '#000000',
                strokeThickness: 3
            }).setOrigin(0.5);
            this.phaseAnnouncementContainer.add(messageText);
        } else if (phase === 'REROLL') {
            const turnText = this.add.text(0, 60, `Turn ${this.turnCounter}`, {
                fontSize: '24px',
                color: '#ecf0f1',
                fontFamily: 'Arial',
                stroke: '#000000',
                strokeThickness: 3
            }).setOrigin(0.5);
            this.phaseAnnouncementContainer.add(turnText);
        }

        // Animations
        this.phaseAnnouncementContainer.setAlpha(0);
        this.phaseAnnouncementContainer.setScale(0.9);

        // Quick fade in
        this.tweens.add({
            targets: this.phaseAnnouncementContainer,
            alpha: 1,
            scale: 1,
            duration: 200,
            ease: 'Power2'
        });

        // Auto-hide after shorter delay
        this.time.delayedCall(1200, () => {
            this.hidePhaseAnnouncement();
        });
    }

    private hidePhaseAnnouncement(): void {
        if (!this.phaseAnnouncementContainer) return;

        this.tweens.add({
            targets: this.phaseAnnouncementContainer,
            alpha: 0,
            duration: 200,
            ease: 'Power2',
            onComplete: () => {
                this.phaseAnnouncementContainer.removeAll(true);
            }
        });
    }

    private getPhaseInfo(phase: GamePhase | string): { title: string; icon: string; color: number; colorHex: string } {
        switch (phase) {
            case 'ENEMY_ROLL':
                return {
                    title: 'Enemy Planning',
                    icon: '👹',
                    color: 0x9b59b6,
                    colorHex: '#9b59b6'
                };
            case 'REROLL':
                return {
                    title: 'Roll Dice',
                    icon: '🎲',
                    color: 0x3498db,
                    colorHex: '#3498db'
                };
            case 'TARGETING':
                return {
                    title: 'Assign Dice',
                    icon: '🎯',
                    color: 0xe74c3c,
                    colorHex: '#e74c3c'
                };
            case 'RESOLVING':
                return {
                    title: 'Resolving',
                    icon: '⚡',
                    color: 0xf39c12,
                    colorHex: '#f39c12'
                };
            // Extra states (not in GamePhase but useful)
            case 'ENEMY_TURN':
                return {
                    title: 'Enemy Turn',
                    icon: '⚔️',
                    color: 0xe67e22,
                    colorHex: '#e67e22'
                };
            case 'STUNNED':
                return {
                    title: '💫 STUNNED 💫',
                    icon: '💫',
                    color: 0xff6b6b,
                    colorHex: '#ff6b6b'
                };
            case 'VICTORY':
                return {
                    title: 'Victory!',
                    icon: '🎉',
                    color: 0x2ecc71,
                    colorHex: '#2ecc71'
                };
            case 'DEFEAT':
                return {
                    title: 'Defeat',
                    icon: '💀',
                    color: 0x95a5a6,
                    colorHex: '#95a5a6'
                };
            default:
                return {
                    title: String(phase),
                    icon: '❓',
                    color: 0x95a5a6,
                    colorHex: '#95a5a6'
                };
        }
    }
}
