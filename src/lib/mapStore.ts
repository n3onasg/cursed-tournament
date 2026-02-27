import { writable, get } from 'svelte/store';

export interface GameMap {
    name: string;
    image: string;
}

export interface MapHistory {
    drawnMaps: { map: GameMap; timestamp: number }[];
}

// All maps from MAP_POOL
const ALL_MAPS: GameMap[] = [
    { name: 'Awoken', image: '/cursed turnament/MAP_POOL/Awoken.webp' },
    { name: 'Blood Covenant', image: '/cursed turnament/MAP_POOL/Blood Covenant.webp' },
    { name: 'Blood Run', image: '/cursed turnament/MAP_POOL/Blood Run.webp' },
    { name: 'Corrupted Keep', image: '/cursed turnament/MAP_POOL/Corrupted Keep.webp' },
    { name: 'Crucible', image: '/cursed turnament/MAP_POOL/Crucible.webp' },
    { name: 'Deep Embrace', image: '/cursed turnament/MAP_POOL/Deep Embrace.webp' },
    { name: 'Exile', image: '/cursed turnament/MAP_POOL/Exile.webp' },
    { name: 'Insomnia', image: '/cursed turnament/MAP_POOL/Insomnia.webp' },
    { name: 'The Longest Yard', image: '/cursed turnament/MAP_POOL/The Longest Yard.webp' },
    { name: 'The Molten Falls', image: '/cursed turnament/MAP_POOL/The Molten Falls.webp' },
    { name: 'The Ruins of Sarnath', image: '/cursed turnament/MAP_POOL/The Ruins of Sarnath.webp' },
    { name: 'Tower of Koth', image: '/cursed turnament/MAP_POOL/Tower of Koth.webp' },
    { name: 'Vale of Pnath', image: '/cursed turnament/MAP_POOL/Vale of Pnath.webp' },
];

// Stores
export const maps = writable<GameMap[]>(ALL_MAPS);
export const currentMap = writable<GameMap | null>(null);
export const isMapDrawing = writable<boolean>(false);
export const isMapRevealing = writable<boolean>(false);

// History persisted to localStorage
const storedMapHistory = typeof localStorage !== 'undefined'
    ? localStorage.getItem('mapHistory')
    : null;

export const mapHistory = writable<MapHistory>({
    drawnMaps: storedMapHistory ? JSON.parse(storedMapHistory).drawnMaps : []
});

mapHistory.subscribe((value) => {
    if (typeof localStorage !== 'undefined') {
        localStorage.setItem('mapHistory', JSON.stringify(value));
    }
});

// Draw a random map (maps can repeat)
export function drawMap(): GameMap | null {
    const allMaps = get(maps);
    if (allMaps.length === 0) return null;

    const randomIndex = crypto.getRandomValues(new Uint32Array(1))[0] % allMaps.length;
    const drawn = allMaps[randomIndex];
    currentMap.set(drawn);
    return drawn;
}

// Confirm and add to history
export function confirmMap() {
    const map = get(currentMap);
    if (map) {
        mapHistory.update(h => ({
            drawnMaps: [...h.drawnMaps, { map, timestamp: Date.now() }]
        }));
    }
}

// Reset current map
export function resetCurrentMap() {
    currentMap.set(null);
}

// Remove map from history
export function removeMapFromHistory(index: number) {
    mapHistory.update(h => ({
        drawnMaps: h.drawnMaps.filter((_, i) => i !== index)
    }));
}
