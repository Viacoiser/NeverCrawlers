import Phaser from 'phaser';
import { DiceFace } from '../../game/entities/DiceFace';
import { DICE_VISUALS } from './UIHelpers';

/**
 * 2D Dice class that cycles through faces for animation
 */
export class Dice3D {
    private scene: Phaser.Scene;
    private container: Phaser.GameObjects.Container;
    private graphics: Phaser.GameObjects.Graphics;
    private mainText: Phaser.GameObjects.Text;
    private subText: Phaser.GameObjects.Text;
    private iconText: Phaser.GameObjects.Text;
    private size: number;
    private allFaces: DiceFace[] = [];

    constructor(scene: Phaser.Scene, x: number, y: number, size: number = 60) {
        this.scene = scene;
        this.size = size;
        this.container = scene.add.container(x, y);
        this.graphics = scene.add.graphics();

        // Icon (Top Center)
        this.iconText = scene.add.text(0, -15, '', {
            fontSize: '18px',
            color: '#ffffff',
            fontFamily: 'Arial',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        // Value (Center)
        this.mainText = scene.add.text(0, 3, '', {
            fontSize: '20px', // Slightly larger for better visibility
            color: '#ffffff',
            fontFamily: 'Arial',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        // Label (Bottom)
        this.subText = scene.add.text(0, 20, '', {
            fontSize: '10px',
            color: 'rgba(255,255,255,0.9)',
            fontFamily: 'Arial',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        this.container.add([this.graphics, this.iconText, this.mainText, this.subText]);
    }

    /**
     * Set the 6 faces that this die has
     */
    setFaces(faces: DiceFace[]): void {
        this.allFaces = faces;
    }

    /**
     * Draw a 2D rounded square dice
     */
    private drawDiceFace(face: DiceFace): void {
        const visual = DICE_VISUALS[face.type] || DICE_VISUALS['blank'];

        this.graphics.clear();

        // Background
        this.graphics.fillStyle(visual.color, 1);
        this.graphics.fillRoundedRect(-this.size / 2, -this.size / 2, this.size, this.size, 10);

        // Border
        if (face.type === 'summon') {
            this.graphics.lineStyle(4, 0xFFD700, 1.0); // Golden border
        } else {
            this.graphics.lineStyle(3, 0xffffff, 0.8);
        }
        this.graphics.strokeRoundedRect(-this.size / 2, -this.size / 2, this.size, this.size, 10);

        // Update texts
        this.iconText.setText(visual.icon);
        this.iconText.setColor(face.type === 'blank' || face.type === 'shield' ? '#000000' : '#ffffff');

        if (face.type === 'blank') {
            this.mainText.setText('');
            this.subText.setText('BLANK');
        } else {
            this.mainText.setText(face.value.toString());
            this.subText.setText(visual.label);
        }

        // Adjust text colors for better contrast on light backgrounds
        const textColor = (face.type === 'blank' || face.type === 'shield' || face.type === 'evade' || face.type === 'mass_shield') ? '#000000' : '#ffffff';
        this.mainText.setColor(textColor);
        this.subText.setColor(textColor);
        this.iconText.setColor(textColor);
    }

    /**
     * Animate dice roll cycling through all 6 faces randomly
     */
    roll(finalFaceIndex: number, allFaces: DiceFace[], onComplete?: () => void, finalFaceOverride?: DiceFace): void {
        this.allFaces = allFaces;

        // Store original position to prevent drift
        const startX = this.container.x;
        const startY = this.container.y;

        // Animation settings
        const duration = 600; // ms
        const tickRate = 50; // ms per face change
        const ticks = Math.floor(duration / tickRate);

        let currentTick = 0;

        // Sound effect placeholder (if sound manager existed)
        // this.scene.sound.play('click');

        const timer = this.scene.time.addEvent({
            delay: tickRate,
            callback: () => {
                // Show random face during animation to simulate "shuffling" possibilities
                const randomFace = allFaces[Math.floor(Math.random() * allFaces.length)];
                this.drawDiceFace(randomFace);

                // Shake relative to original position
                this.container.setPosition(
                    startX + (Math.random() * 4 - 2),
                    startY + (Math.random() * 4 - 2)
                );

                currentTick++;
            },
            repeat: ticks - 1
        });

        // Finish animation
        this.scene.time.delayedCall(duration, () => {
            // Reset position
            // We need to store original position or pass it, but usually container stays assigned
            // For now assuming slight drift is negligible or reset by parent, 
            // but let's just not drift too far by shaking around an origin.
            // Better approach: Shake is purely visual offset
            // Restore original position
            this.container.setPosition(startX, startY);

            // Show final face
            const finalFace = finalFaceOverride || allFaces[finalFaceIndex];
            this.drawDiceFace(finalFace);

            // Pop effect indicating stop
            this.scene.tweens.add({
                targets: this.container,
                scaleX: [1.2, 1],
                scaleY: [1.2, 1],
                duration: 200,
                ease: 'Back.out',
                onComplete: () => {
                    if (onComplete) onComplete();
                }
            });
        });
    }

    /**
     * Show specific face immediately
     */
    show(faceIndex: number, allFaces: DiceFace[]): void {
        this.allFaces = allFaces;
        if (faceIndex >= 0 && faceIndex < allFaces.length) {
            const face = allFaces[faceIndex];
            this.drawDiceFace(face);
        }
    }

    destroy(): void {
        this.container.destroy();
    }

    getContainer(): Phaser.GameObjects.Container {
        return this.container;
    }
}
