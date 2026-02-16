export interface Vector {
    x: number;
    y: number;
}

export interface Block {
    id: string;
    type: 'wood' | 'stone' | 'glass';
    x: number;
    y: number;
    width: number;
    height: number;
    density: number; // calculated from type usually, but can be overridden
}

export interface Enemy {
    id: string;
    x: number;
    y: number;
    radius: number;
}

export interface LevelData {
    name: string;
    blocks: Block[];
    enemies: Enemy[];
}

export type GameStatus = 'playing' | 'won' | 'lost' | 'idle';

export interface GameState {
    status: GameStatus;
    score: number;
    shots: number;
    maxShots: number;
    level: number;
}
