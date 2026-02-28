import { writable, derived, get } from 'svelte/store';
import type { Curse, CurseConfig, SessionHistory } from './types';
import { createBrowserClient } from '@supabase/ssr';
import { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY } from '$env/static/public';

// Supabase client for config sync
let supabaseClient: ReturnType<typeof createBrowserClient> | null = null;

function getSupabase() {
    if (typeof window === 'undefined') return null;
    if (!supabaseClient) {
        supabaseClient = createBrowserClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY);
    }
    return supabaseClient;
}

// Main curse configuration store
const storedConfig = typeof localStorage !== 'undefined'
    ? localStorage.getItem('curseConfig')
    : null;

export const curseConfig = writable<CurseConfig | null>(storedConfig ? JSON.parse(storedConfig) : null);

// Debounce timer for Supabase saves
let saveTimeout: ReturnType<typeof setTimeout> | null = null;

// Subscribe to persist config (localStorage + Supabase)
curseConfig.subscribe((value) => {
    if (typeof localStorage !== 'undefined' && value) {
        localStorage.setItem('curseConfig', JSON.stringify(value));
    }
    // Debounced save to Supabase
    if (value && typeof window !== 'undefined') {
        if (saveTimeout) clearTimeout(saveTimeout);
        saveTimeout = setTimeout(() => saveConfigToSupabase(value), 500);
    }
});

// Session history - persisted to localStorage
const storedHistory = typeof localStorage !== 'undefined'
    ? localStorage.getItem('curseHistory')
    : null;

export const sessionHistory = writable<SessionHistory>({
    drawnCurses: storedHistory ? JSON.parse(storedHistory).drawnCurses : []
});

// Subscribe to persist history
sessionHistory.subscribe((value) => {
    if (typeof localStorage !== 'undefined') {
        localStorage.setItem('curseHistory', JSON.stringify(value));
    }
});

// Current drawn curse
export const currentCurse = writable<Curse | null>(null);

// Animation state
export const isDrawing = writable<boolean>(false);
export const isRevealing = writable<boolean>(false);

// Derived: available curses (enabled and not in history)
export const availableCurses = derived(
    [curseConfig, sessionHistory],
    ([$config, $history]) => {
        if (!$config) return [];

        const drawnIds = new Set($history.drawnCurses.map(d => d.curse.id));
        return $config.curses.filter(c => c.enabled && !drawnIds.has(c.id));
    }
);

// Actions
export function loadConfig(config: CurseConfig) {
    curseConfig.update(current => {
        // If user loaded a custom config, don't overwrite it with server default
        if (current?.customConfig) return current;

        if (!current) return config;
        // Merge: keep user's curse enabled/disabled settings, but update session from server
        return {
            ...config,
            session: {
                ...config.session,
                animationDuration: current.session?.animationDuration ?? config.session.animationDuration
            },
            curses: config.curses.map(serverCurse => {
                const storedCurse = current.curses.find(c => c.id === serverCurse.id);
                return storedCurse ? { ...serverCurse, enabled: storedCurse.enabled } : serverCurse;
            })
        };
    });
}

// Force-replace entire config (used when loading from file)
export function forceLoadConfig(config: CurseConfig) {
    const configWithFlag = { ...config, customConfig: true };
    curseConfig.set(configWithFlag);
}

// Reset to default server config
export async function resetToDefault() {
    try {
        const response = await fetch('/cursed_conf.json');
        const config: CurseConfig = await response.json();
        // Clear customConfig flag and set fresh server config
        curseConfig.set({ ...config, customConfig: false });
        return true;
    } catch (e) {
        console.error('Failed to reset config:', e);
        return false;
    }
}

export function updateDuration(seconds: number) {
    curseConfig.update(config => {
        if (!config) return null;
        return {
            ...config,
            session: {
                ...config.session,
                animationDuration: seconds
            }
        };
    });
}

export function drawCurse(): Curse | null {
    const available = get(availableCurses);

    if (available.length === 0) {
        console.warn('No available curses to draw!');
        return null;
    }

    // Resurrection mechanic: add extra copies based on history length
    // Each previously drawn curse adds another Resurrection to the pool
    const history = get(sessionHistory);
    const resurrectionCurse = available.find(c => c.id === 'resurrection_curse');
    let drawPool = [...available];

    if (resurrectionCurse) {
        const extraCopies = history.drawnCurses.length; // 1 extra per drawn curse
        for (let i = 0; i < extraCopies; i++) {
            drawPool.push(resurrectionCurse);
        }
    }

    // Use crypto for true randomness
    const randomIndex = crypto.getRandomValues(new Uint32Array(1))[0] % drawPool.length;
    const drawn = drawPool[randomIndex];

    // Handle Ultimate Curse (combo)
    if (drawn.id === 'ultimate_curse') {
        const othersAvailable = available.filter(c => c.id !== 'ultimate_curse');
        if (othersAvailable.length >= 2) {
            const indices = new Set<number>();
            while (indices.size < 2) {
                const idx = crypto.getRandomValues(new Uint32Array(1))[0] % othersAvailable.length;
                indices.add(idx);
            }
            const comboCurses = Array.from(indices).map(i => othersAvailable[i]);

            const comboCurse: Curse = {
                ...drawn,
                description: `${comboCurses[0].name} + ${comboCurses[1].name}`,
                gameSettings: {
                    ...drawn.gameSettings,
                    combo: true
                }
            };

            currentCurse.set(comboCurse);
            // Do NOT add to history yet - wait for confirmCurse()
            return comboCurse;
        }
    }

    currentCurse.set(drawn);
    // Do NOT add to history yet - wait for confirmCurse()
    return drawn;
}

// Call this AFTER animation completes to add curse to history
export function confirmCurse() {
    const curse = get(currentCurse);
    if (curse) {
        addToHistory(curse);
    }
}

function addToHistory(curse: Curse) {
    sessionHistory.update(h => ({
        drawnCurses: [
            ...h.drawnCurses,
            {
                curse,
                timestamp: Date.now()
            }
        ]
    }));
}

export function toggleCurse(id: string, enabled: boolean) {
    curseConfig.update(config => {
        if (!config) return config;
        return {
            ...config,
            curses: config.curses.map(c =>
                c.id === id ? { ...c, enabled } : c
            )
        };
    });
}

export function clearHistory() {
    sessionHistory.set({ drawnCurses: [] });
    currentCurse.set(null);
}

export function resetCurrentCurse() {
    currentCurse.set(null);
}

// Remove a specific curse from history (returns it to the drawing pool)
export function removeCurseFromHistory(index: number) {
    sessionHistory.update(h => ({
        drawnCurses: h.drawnCurses.filter((_, i) => i !== index)
    }));
}

// === SUPABASE SYNC ===

async function saveConfigToSupabase(config: CurseConfig) {
    const sb = getSupabase();
    if (!sb) return;

    try {
        const { data: { user } } = await sb.auth.getUser();
        if (!user) return;

        await sb.from('user_config').upsert({
            user_id: user.id,
            curse_config: config,
            updated_at: new Date().toISOString()
        }, { onConflict: 'user_id' });
    } catch (e) {
        console.warn('Failed to save config to Supabase:', e);
    }
}

export async function loadConfigFromSupabase(): Promise<CurseConfig | null> {
    const sb = getSupabase();
    if (!sb) return null;

    try {
        const { data: { user } } = await sb.auth.getUser();
        if (!user) return null;

        const { data, error } = await sb.from('user_config')
            .select('curse_config')
            .eq('user_id', user.id)
            .single();

        if (error || !data) return null;
        return data.curse_config as CurseConfig;
    } catch (e) {
        console.warn('Failed to load config from Supabase:', e);
        return null;
    }
}
