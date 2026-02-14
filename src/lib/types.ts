// Curse type definitions
export interface GameSettings {
    forcedChampion?: string;
    startingWeapon?: string;
    instagibWeapons?: boolean;
    friendlyFire?: boolean;
    selfDamage?: boolean;
    abilitiesActive?: boolean;
    armorSpawns?: boolean;
    ammoSpawns?: boolean;
    healthSpawns?: boolean;
    weaponSpawns?: boolean;
    powerupSpawns?: boolean;
    external?: boolean;
    honorSystem?: boolean;
    specialPlayer?: string;
    combo?: boolean;
    comboCount?: number;
}

export interface Curse {
    id: string;
    name: string;
    tier: 1 | 2 | 3 | 4;
    icon: string;
    description: string;
    gameSettings: GameSettings;
    enabled: boolean;
}

export interface CurseConfig {
    version: string;
    session: {
        historyEnabled: boolean;
        animationDuration: number;
    };
    curses: Curse[];
    customConfig?: boolean;
}

export interface SessionHistory {
    drawnCurses: {
        curse: Curse;
        timestamp: number;
        matchId?: string;
    }[];
}

// Tier display helpers
export const tierNames: Record<number, string> = {
    1: 'Minor',
    2: 'Major',
    3: 'Brutal',
    4: 'Cursed Soul'
};

export const tierColors: Record<number, string> = {
    1: '#4ade80', // green
    2: '#facc15', // yellow
    3: '#f97316', // orange
    4: '#ef4444'  // red
};
