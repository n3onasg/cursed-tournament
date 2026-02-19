<script lang="ts">
  import { onMount } from "svelte";
  import {
    curseConfig,
    sessionHistory,
    loadConfig,
    forceLoadConfig,
    toggleCurse,
    clearHistory,
    updateDuration,
    resetToDefault,
  } from "$lib/curseStore";
  import { tierNames, tierColors, type CurseConfig } from "$lib/types";

  let animationDuration = 10;

  onMount(async () => {
    const response = await fetch("/cursed_conf.json");
    const config: CurseConfig = await response.json();

    // Config store handles merge logic now, so we just pass it
    loadConfig(config);

    // Subscribe to store to keep local var in sync if needed,
    // OR just initialize local var from store
    if ($curseConfig) {
      animationDuration = $curseConfig.session.animationDuration;
    }
  });

  function handleDurationChange() {
    updateDuration(animationDuration);
  }

  function handleToggle(id: string, event: Event) {
    const target = event.target as HTMLInputElement;
    toggleCurse(id, target.checked);
  }

  function handleClearHistory() {
    if (confirm("Czy na pewno chcesz wyczyścić historię sesji?")) {
      clearHistory();
    }
  }

  async function handleResetToDefault() {
    if (
      confirm(
        "Czy na pewno chcesz przywrócić domyślny zestaw klątw? Obecna konfiguracja zostanie utracona.",
      )
    ) {
      const ok = await resetToDefault();
      if (ok) {
        if ($curseConfig) {
          animationDuration = $curseConfig.session.animationDuration;
        }
        alert("✅ Przywrócono domyślny zestaw klątw!");
      } else {
        alert("❌ Nie udało się załadować domyślnej konfiguracji.");
      }
    }
  }

  function getTierColor(tier: number): string {
    return tierColors[tier] || "#ffffff";
  }

  function getTierName(tier: number): string {
    return tierNames[tier] || "Unknown";
  }

  let fileInput: HTMLInputElement;

  function handleLoadCurses() {
    fileInput?.click();
  }

  async function handleFileSelect(event: Event) {
    const target = event.target as HTMLInputElement;
    const file = target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const raw = JSON.parse(text);

      // Validate basic structure
      if (!raw.curses || !Array.isArray(raw.curses)) {
        alert('Nieprawidłowa struktura pliku - brak tablicy "curses"');
        return;
      }

      // Normalize each curse to match the expected Curse interface
      const normalizedCurses = raw.curses.map((c: any, i: number) => ({
        id: c.id || `imported_${i}_${Date.now()}`,
        name: c.name || `Klątwa ${i + 1}`,
        tier: c.tier || 1,
        icon: c.icon || "icons/default_curse.svg",
        description: c.description || c.desc || "",
        gameSettings: c.gameSettings || {},
        enabled: c.enabled !== undefined ? c.enabled : true,
      }));

      // Build full config with defaults for missing session
      const normalizedConfig: CurseConfig = {
        version: raw.version || "1.0",
        session: {
          historyEnabled: raw.session?.historyEnabled ?? true,
          animationDuration:
            raw.session?.animationDuration ?? animationDuration,
        },
        curses: normalizedCurses,
      };

      // Force-replace config entirely (not merge)
      forceLoadConfig(normalizedConfig);

      if (normalizedConfig.session?.animationDuration) {
        animationDuration = normalizedConfig.session.animationDuration;
      }

      alert(`✅ Wczytano ${normalizedCurses.length} klątw!`);
    } catch (e) {
      alert("❌ Błąd wczytywania pliku: " + (e as Error).message);
    }

    // Reset input
    target.value = "";
  }

  $: cursesByTier =
    $curseConfig?.curses.reduce(
      (acc, curse) => {
        if (!acc[curse.tier]) acc[curse.tier] = [];
        acc[curse.tier].push(curse);
        return acc;
      },
      {} as Record<number, typeof $curseConfig.curses>,
    ) || {};
</script>

<svelte:head>
  <title>⚙️ Konfiguracja - Cursed Tournament</title>
  <link
    href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;700&display=swap"
    rel="stylesheet"
  />
</svelte:head>

<main class="container">
  <header>
    <h1>⚙️ KONFIGURACJA</h1>
    <a href="/" class="back-link">← Powrót do rytuału</a>
  </header>

  <!-- Session Settings -->
  <section class="section">
    <h2>📊 Sesja</h2>
    <div class="session-stats">
      <div class="stat">
        <span class="stat-label">Wylosowane klątwy:</span>
        <span class="stat-value">{$sessionHistory.drawnCurses.length}</span>
      </div>
      <div class="stat">
        <span class="stat-label">Dostępne klątwy:</span>
        <span class="stat-value">
          {$curseConfig?.curses.filter((c) => c.enabled).length || 0} / {$curseConfig
            ?.curses.length || 0}
        </span>
      </div>
      <button class="btn-danger" on:click={handleClearHistory}>
        🗑️ Wyczyść historię
      </button>

      <input
        type="file"
        accept=".json"
        bind:this={fileInput}
        on:change={handleFileSelect}
        style="display: none;"
      />
      <button class="btn-primary" on:click={handleLoadCurses}>
        📂 Wczytaj klątwy z pliku
      </button>
      <button class="btn-warning" on:click={handleResetToDefault}>
        🔄 Reset do domyślnych
      </button>
    </div>
  </section>

  <!-- Animation Settings -->
  <section class="section">
    <h2>🎬 Animacja</h2>
    <div class="setting-row">
      <label for="duration">Czas animacji losowania:</label>
      <input
        type="range"
        id="duration"
        min="3"
        max="30"
        bind:value={animationDuration}
        on:change={handleDurationChange}
      />
      <span class="duration-value">{animationDuration}s</span>
    </div>
  </section>

  <!-- Curses List -->
  <section class="section">
    <h2>🔥 Klątwy</h2>

    {#each [1, 2, 3, 4] as tier}
      {#if cursesByTier[tier]}
        <div class="tier-group" style="--tier-color: {getTierColor(tier)}">
          <h3 class="tier-header">
            Tier {tier} - {getTierName(tier)}
            <span class="tier-count">({cursesByTier[tier].length})</span>
          </h3>

          <div class="curses-grid">
            {#each cursesByTier[tier] as curse}
              <label class="curse-item" class:disabled={!curse.enabled}>
                <input
                  type="checkbox"
                  checked={curse.enabled}
                  on:change={(e) => handleToggle(curse.id, e)}
                />
                <div class="curse-info">
                  <span class="curse-name">{curse.name}</span>
                  <span class="curse-desc">{curse.description}</span>
                </div>
              </label>
            {/each}
          </div>
        </div>
      {/if}
    {/each}
  </section>

  <!-- History -->
  {#if $sessionHistory.drawnCurses.length > 0}
    <section class="section">
      <h2>📜 Wylosowane Klątwy</h2>
      <div class="history-full">
        {#each $sessionHistory.drawnCurses as entry, i}
          <div
            class="history-entry has-tooltip"
            style="--tier-color: {getTierColor(entry.curse.tier)}"
            data-tooltip={entry.curse.description}
          >
            <span class="entry-number">#{i + 1}</span>
            <span class="entry-name">{entry.curse.name}</span>
            <span class="entry-tier">{getTierName(entry.curse.tier)}</span>
            <span class="entry-time">
              {new Date(entry.timestamp).toLocaleTimeString("pl-PL")}
            </span>
          </div>
        {/each}
      </div>
    </section>
  {/if}
</main>

<style>
  :global(body) {
    background: #0a0a0a;
    color: #e0e0e0;
    font-family: "Cinzel", serif;
    min-height: 100vh;
  }

  .container {
    max-width: 900px;
    margin: 0 auto;
    padding: 2rem;
  }

  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 2rem;
    border-bottom: 1px solid #333;
    padding-bottom: 1rem;
  }

  h1 {
    font-size: 1.8rem;
    color: #aa0000;
  }

  .back-link {
    color: #666;
    text-decoration: none;
    font-size: 0.9rem;
    transition: color 0.3s;
  }

  .back-link:hover {
    color: #aa0000;
  }

  .section {
    background: #111;
    border: 1px solid #222;
    border-radius: 8px;
    padding: 1.5rem;
    margin-bottom: 1.5rem;
  }

  h2 {
    font-size: 1.2rem;
    color: #888;
    margin-bottom: 1rem;
    text-transform: uppercase;
    letter-spacing: 0.1em;
  }

  /* Session Stats */
  .session-stats {
    display: flex;
    gap: 2rem;
    align-items: center;
    flex-wrap: wrap;
  }

  .stat {
    display: flex;
    gap: 0.5rem;
  }

  .stat-label {
    color: #666;
  }

  .stat-value {
    color: #aa0000;
    font-weight: bold;
  }

  .btn-danger {
    background: #aa0000;
    color: white;
    border: none;
    padding: 0.5rem 1rem;
    border-radius: 4px;
    cursor: pointer;
    font-family: inherit;
    transition: background 0.3s;
  }

  .btn-danger:hover {
    background: #cc0000;
  }

  .btn-primary {
    background: #1a4a1a;
    color: #4ade80;
    border: 1px solid #4ade80;
    padding: 0.5rem 1rem;
    border-radius: 4px;
    cursor: pointer;
    font-family: inherit;
    transition: all 0.3s;
  }

  .btn-primary:hover {
    background: #2a5a2a;
    box-shadow: 0 0 10px rgba(74, 222, 128, 0.3);
  }

  .btn-warning {
    background: #4a3a0a;
    color: #fbbf24;
    border: 1px solid #fbbf24;
    padding: 0.5rem 1rem;
    border-radius: 4px;
    cursor: pointer;
    font-family: inherit;
    transition: all 0.3s;
  }

  .btn-warning:hover {
    background: #5a4a1a;
    box-shadow: 0 0 10px rgba(251, 191, 36, 0.3);
  }

  /* Animation Settings */
  .setting-row {
    display: flex;
    align-items: center;
    gap: 1rem;
  }

  .setting-row label {
    color: #888;
  }

  .setting-row input[type="range"] {
    flex: 1;
    max-width: 200px;
    accent-color: #aa0000;
  }

  .duration-value {
    color: #aa0000;
    font-weight: bold;
    min-width: 40px;
  }

  /* Tier Groups */
  .tier-group {
    margin-bottom: 1.5rem;
  }

  .tier-header {
    color: var(--tier-color);
    font-size: 1rem;
    margin-bottom: 0.75rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .tier-count {
    color: #666;
    font-size: 0.8rem;
  }

  .curses-grid {
    display: grid;
    gap: 0.5rem;
  }

  .curse-item {
    display: flex;
    align-items: flex-start;
    gap: 0.75rem;
    padding: 0.75rem;
    background: #0a0a0a;
    border: 1px solid #222;
    border-radius: 4px;
    cursor: pointer;
    transition: all 0.3s;
  }

  .curse-item:hover {
    border-color: var(--tier-color);
    background: rgba(170, 0, 0, 0.05);
  }

  .curse-item.disabled {
    opacity: 0.5;
  }

  .curse-item input[type="checkbox"] {
    accent-color: var(--tier-color);
    width: 18px;
    height: 18px;
    margin-top: 2px;
  }

  .curse-info {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .curse-name {
    color: var(--tier-color);
    font-weight: bold;
  }

  .curse-desc {
    color: #666;
    font-size: 0.85rem;
    font-family: Arial, sans-serif;
  }

  /* History */
  .history-full {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .history-entry {
    display: grid;
    grid-template-columns: 40px 1fr 100px 80px;
    gap: 1rem;
    padding: 0.5rem;
    background: #0a0a0a;
    border-left: 3px solid var(--tier-color);
    border-radius: 0 4px 4px 0;
  }

  .entry-number {
    color: #666;
  }

  .entry-name {
    color: var(--tier-color);
  }

  .entry-tier {
    color: #666;
    font-size: 0.85rem;
  }

  .entry-time {
    color: #444;
    font-size: 0.8rem;
    text-align: right;
  }

  /* === TOOLTIP === */
  .has-tooltip {
    position: relative;
    cursor: default;
  }

  .has-tooltip::after {
    content: attr(data-tooltip);
    position: absolute;
    left: 50%;
    top: calc(100% + 8px);
    transform: translateX(-50%);
    background: rgba(10, 5, 5, 0.96);
    color: #ccc;
    font-family: Arial, sans-serif;
    font-size: 0.8rem;
    line-height: 1.4;
    padding: 0.6rem 0.9rem;
    border: 1px solid var(--tier-color, #aa0000);
    border-radius: 4px;
    box-shadow:
      0 0 12px rgba(255, 0, 0, 0.15),
      0 4px 16px rgba(0, 0, 0, 0.6);
    white-space: normal;
    max-width: 400px;
    min-width: 180px;
    width: max-content;
    pointer-events: none;
    opacity: 0;
    visibility: hidden;
    transition:
      opacity 0.2s,
      visibility 0.2s;
    z-index: 50;
  }

  .has-tooltip::before {
    content: "";
    position: absolute;
    left: 50%;
    top: calc(100% + 2px);
    transform: translateX(-50%);
    border: 6px solid transparent;
    border-bottom-color: var(--tier-color, #aa0000);
    pointer-events: none;
    opacity: 0;
    visibility: hidden;
    transition:
      opacity 0.2s,
      visibility 0.2s;
    z-index: 51;
  }

  .has-tooltip:hover::after,
  .has-tooltip:hover::before {
    opacity: 1;
    visibility: visible;
  }
</style>
