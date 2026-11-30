import Phaser from 'phaser';
import { gameConfig } from '@/config/gameConfig';

const game = new Phaser.Game(gameConfig);

// Dev-only handle for automated playtests (not included in production builds).
if (import.meta.env.DEV) (window as unknown as { __game: Phaser.Game }).__game = game;
