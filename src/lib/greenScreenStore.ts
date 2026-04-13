import { writable } from 'svelte/store';

// Persist green screen state in sessionStorage
const stored = typeof sessionStorage !== 'undefined' 
    ? sessionStorage.getItem('greenScreen') === 'true' 
    : false;

export const greenScreenActive = writable<boolean>(stored);

greenScreenActive.subscribe((value) => {
    if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem('greenScreen', String(value));
    }
});

export function toggleGreenScreen() {
    greenScreenActive.update(v => !v);
}
