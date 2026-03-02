import Phaser from 'phaser';

/**
 * Color palette for the game
 */
export const COLORS = {
    background: 0x0a0a0a,
    panel: 0x1a1a2e,
    panelBorder: 0x16213e,
    primary: 0x00d4ff,
    secondary: 0xff6b6b,
    success: 0x51cf66,
    warning: 0xffd93d,
    danger: 0xff6b6b,

    // Dice colors
    attack: 0xff4757,      // Red
    shield: 0x8B4513,      // Brown
    heal: 0x20bf6b,        // Green
    mana: 0x9b59b6,        // Purple
    buff: 0xffa502,        // Orange
    blank: 0xe0e0e0,       // Light gray

    // New types colors
    regen: 0x2ecc71,       // Light Green
    ranged: 0xc0392b,      // Dark Red
    evade: 0xf1c40f,       // Yellow
    holy_nova: 0x00b894,  // Teal Green
    mass_shield: 0xf39c12,// Golden

    // UI
    buttonNormal: 0x2d3561,
    buttonHover: 0x3d4574,
    buttonPressed: 0x1d2551,
    text: 0xffffff,
    textDark: 0xa4b0be,
    tooltipBg: 0x000000,
    tooltipBorder: 0xffffff
};

/**
 * Dice type configuration
 */
export interface DiceVisualConfig {
    color: number;
    label: string;
    icon: string;
}

export const DICE_VISUALS: Record<string, DiceVisualConfig> = {
    attack: { color: COLORS.attack, label: 'ATK', icon: '⚔' },
    shield: { color: COLORS.shield, label: 'DEF', icon: '🛡' },
    heal: { color: COLORS.heal, label: 'HEAL', icon: '❤' },
    mana: { color: COLORS.mana, label: 'MANA', icon: '✨' },
    buff: { color: COLORS.buff, label: 'BUFF', icon: '↑' },
    blank: { color: COLORS.blank, label: '---', icon: '○' },

    // New visuals
    regen: { color: COLORS.regen, label: 'REGN', icon: '♻' },
    ranged: { color: COLORS.ranged, label: 'RANG', icon: '🏹' },
    evade: { color: COLORS.evade, label: 'EVA', icon: '💨' },
    holy_nova: { color: COLORS.holy_nova, label: 'NOVA', icon: '💚' },
    mass_shield: { color: COLORS.mass_shield, label: 'MASS', icon: '🛡' },
    shield_spike: { color: COLORS.shield, label: 'SPIKE', icon: '🛡⚔' }, // Shield + Spike
    summon: { color: COLORS.shield, label: 'SUMM', icon: '💀' }, // Shield color as requested
    rage: { color: COLORS.buff, label: 'RAGE', icon: '😡' },
    reckless_attack: { color: 0x8b0000, label: 'B-ATK', icon: '🩸' }, // Dark Red
    revive: { color: 0xffa502, label: 'RESS', icon: '✝' }, // Golden/Orange

    // Debug Mage / Special Attacks
    poison_attack: { color: 0x27ae60, label: 'PSN', icon: '☠️' }, // Green
    stun_attack: { color: 0xff6b6b, label: 'STUN', icon: '💫' }, // Red
    silence_attack: { color: 0x9b59b6, label: 'MUTE', icon: '🔇' }, // Purple
    vulnerable_attack: { color: 0xe67e22, label: 'VULN', icon: '🎯' } // Orange
};

/**
 * Create a simple button
 */
export function createButton(
    scene: Phaser.Scene,
    x: number,
    y: number,
    text: string,
    onClick: () => void,
    width: number = 120,
    height: number = 40
): Phaser.GameObjects.Container {
    const container = scene.add.container(x, y);

    const bg = scene.add.rectangle(0, 0, width, height, COLORS.buttonNormal, 1);
    bg.setStrokeStyle(2, COLORS.primary);
    bg.setInteractive({ useHandCursor: true });

    const label = scene.add.text(0, 0, text, {
        fontSize: '16px',
        color: '#ffffff',
        fontFamily: 'Arial'
    }).setOrigin(0.5);

    container.add([bg, label]);

    // Hover effects
    bg.on('pointerover', () => {
        bg.setFillStyle(COLORS.buttonHover);
    });

    bg.on('pointerout', () => {
        bg.setFillStyle(COLORS.buttonNormal);
    });

    bg.on('pointerdown', () => {
        bg.setFillStyle(COLORS.buttonPressed);
    });

    bg.on('pointerup', () => {
        bg.setFillStyle(COLORS.buttonHover);
        onClick();
    });

    container.setSize(width, height);
    return container;
}

/**
 * Create a panel background
 */
export function createPanel(
    scene: Phaser.Scene,
    x: number,
    y: number,
    width: number,
    height: number
): Phaser.GameObjects.Rectangle {
    const panel = scene.add.rectangle(x, y, width, height, COLORS.panel, 0.9);
    panel.setStrokeStyle(2, COLORS.panelBorder);
    return panel;
}

/**
 * Create floating damage/heal text
 */
export function createFloatingText(
    scene: Phaser.Scene,
    x: number,
    y: number,
    text: string,
    color: string = '#ffffff'
): Phaser.GameObjects.Text {
    const floatingText = scene.add.text(x, y, text, {
        fontSize: '20px',
        color: color,
        fontFamily: 'Arial',
        fontStyle: 'bold'
    }).setOrigin(0.5);

    // Animate
    scene.tweens.add({
        targets: floatingText,
        y: y - 50,
        alpha: 0,
        duration: 1000,
        ease: 'Power2',
        onComplete: () => {
            floatingText.destroy();
        }
    });

    return floatingText;
}

/**
 * Creates a tooltip that follows the mouse
 */
export class Tooltip {
    private container: Phaser.GameObjects.Container;
    private background: Phaser.GameObjects.Rectangle;
    private text: Phaser.GameObjects.Text;
    private scene: Phaser.Scene;

    constructor(scene: Phaser.Scene) {
        this.scene = scene;
        this.container = scene.add.container(0, 0).setDepth(1000).setVisible(false);

        this.background = scene.add.rectangle(0, 0, 0, 0, COLORS.tooltipBg, 0.9);
        this.background.setStrokeStyle(1, COLORS.tooltipBorder);

        this.text = scene.add.text(0, 0, '', {
            fontSize: '12px',
            color: '#ffffff',
            fontFamily: 'Arial',
            align: 'left',
            wordWrap: { width: 200 }
        }).setOrigin(0.5);

        this.container.add([this.background, this.text]);

        // Follow pointer
        scene.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
            this.container.setPosition(pointer.x + 15, pointer.y + 15);
        });
    }

    show(message: string): void {
        this.text.setText(message);
        const bounds = this.text.getBounds();
        const padding = 10;

        this.background.setSize(bounds.width + padding * 2, bounds.height + padding * 2);
        this.container.setVisible(true);
    }

    hide(): void {
        this.container.setVisible(false);
    }
}

/**
 * Visual tooltip showing all 6 faces of a die
 */
export class DiceTooltip {
    private container: Phaser.GameObjects.Container;
    private background: Phaser.GameObjects.Rectangle;
    private facesContainer: Phaser.GameObjects.Container;
    private descriptionText: Phaser.GameObjects.Text;
    private titleText: Phaser.GameObjects.Text;
    private scene: Phaser.Scene;

    constructor(scene: Phaser.Scene) {
        this.scene = scene;
        this.container = scene.add.container(0, 0).setDepth(1001).setVisible(false);

        // Background
        // Modern stylized background
        // Fantasy RPG stylized background
        this.background = scene.add.rectangle(0, 0, 180, 220, 0x1a1510, 0.98); // Dark brown-black
        this.background.setStrokeStyle(3, 0xcfb53b); // Antique Gold border
        this.background.isFilled = true;

        // Title
        // Title
        // Title
        this.titleText = scene.add.text(0, -45, "POSIBLES CARAS", {
            fontSize: '10px',
            color: '#c0a080', // Parchment/Tan color
            fontFamily: 'Georgia, "Times New Roman", serif', // Serif font for fantasy feel
            fontStyle: 'bold',
            letterSpacing: 1
        }).setOrigin(0.5);

        // Description at the top
        // Description at the top
        this.descriptionText = scene.add.text(0, -80, '', {
            fontSize: '12px',
            color: '#f0e6d2', // Cream/White
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontStyle: 'italic', // Italic for flavor text feel
            align: 'center',
            wordWrap: { width: 160 }
        }).setOrigin(0.5);

        this.facesContainer = scene.add.container(0, 0);
        this.container.add([this.background, this.titleText, this.descriptionText, this.facesContainer]);
    }

    show(description: string, faces: import('../../game/entities/DiceFace').DiceFace[], currentFace: import('../../game/entities/DiceFace').DiceFace, x: number, y: number): void {
        this.descriptionText.setText(description);
        this.facesContainer.removeAll(true);

        // Draw 6 faces in a 3x2 grid
        const size = 35;
        const gap = 5;
        const startX = -((size + gap) * 1); // Centered
        const startY = -5;

        faces.forEach((face, index) => {
            const row = Math.floor(index / 3);
            const col = index % 3;

            const visual = DICE_VISUALS[face.type] || DICE_VISUALS['blank'];
            const faceX = startX + col * (size + gap);
            const faceY = startY + row * (size + gap);

            // Check if this is the active face
            const isCurrent = (face.type === currentFace.type && face.value === currentFace.value);

            if (isCurrent) {
                // Glow effect for current face
                const glow = this.scene.add.rectangle(faceX, faceY, size + 6, size + 6, 0xffff00, 0.4);
                this.facesContainer.add(glow);
            }

            // Face BG
            const bg = this.scene.add.rectangle(faceX, faceY, size, size, visual.color, 1);

            if (isCurrent) {
                bg.setStrokeStyle(3, 0xffff00); // Thick yellow border
            } else {
                bg.setStrokeStyle(1, 0xffffff);
            }

            // Icon
            const icon = this.scene.add.text(faceX, faceY - 5, visual.icon, {
                fontSize: '16px',
                color: (face.type === 'blank' || face.type === 'shield' || face.type === 'evade') ? '#000000' : '#ffffff'
            }).setOrigin(0.5);

            // Value
            const value = this.scene.add.text(faceX, faceY + 10, face.value > 0 ? face.value.toString() : '', {
                fontSize: '10px',
                fontStyle: 'bold',
                color: (face.type === 'blank' || face.type === 'shield' || face.type === 'evade') ? '#000000' : '#ffffff'
            }).setOrigin(0.5);

            this.facesContainer.add([bg, icon, value]);
        });

        // Current Face Footer
        const currentVisual = DICE_VISUALS[currentFace.type] || DICE_VISUALS['blank'];
        const footerY = 75;

        // Separator line
        // Separator line
        // Separator line
        const line = this.scene.add.line(0, 0, -70, footerY - 15, 70, footerY - 15, 0x8b4513); // Saddle Brown
        line.setLineWidth(2);
        line.setOrigin(0);

        const labelText = `Actual: ${currentVisual.icon} ${currentFace.value > 0 ? currentFace.value : ''} ${currentVisual.label}`;
        const label = this.scene.add.text(0, footerY, labelText, {
            fontSize: '12px',
            color: '#ffd700', // Gold
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        this.facesContainer.add([line, label]);

        // Final positioning
        this.container.setPosition(x + 20, y + 20);
        this.container.setVisible(true);
    }

    hide(): void {
        this.container.setVisible(false);
    }
}
