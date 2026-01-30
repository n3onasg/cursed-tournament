<script lang="ts">
  import { onMount } from "svelte";
  import {
    curseConfig,
    currentCurse,
    isDrawing,
    isRevealing,
    sessionHistory,
    availableCurses,
    loadConfig,
    drawCurse,
    resetCurrentCurse,
  } from "$lib/curseStore";
  import { tierNames, tierColors, type CurseConfig } from "$lib/types";

  let ritualClicks = 0;
  let ritualThreshold = 10;
  let canDraw = true;

  onMount(async () => {
    // Load curse configuration
    const response = await fetch("/cursed_conf.json");
    const config: CurseConfig = await response.json();
    loadConfig(config);
  });

  function handleRitualClick() {
    if (!canDraw || $isDrawing) return;

    ritualClicks++;

    // Visual feedback
    const circle = document.querySelector(".ritual-circle");
    if (circle) {
      circle.classList.add("pulse");
      setTimeout(() => circle.classList.remove("pulse"), 200);
    }

    if (ritualClicks >= ritualThreshold) {
      startDrawing();
    }
  }

  async function startDrawing() {
    canDraw = false;
    isDrawing.set(true);
    ritualClicks = 0;
    resetCurrentCurse();

    // Animation duration from config
    const duration = $curseConfig?.session.animationDuration || 10;

    // Simulate curse cycling animation
    const cycleInterval = setInterval(() => {
      if ($availableCurses.length > 0) {
        const randomIndex = Math.floor(Math.random() * $availableCurses.length);
        currentCurse.set($availableCurses[randomIndex]);
      }
    }, 100);

    // After animation, reveal the final curse
    setTimeout(() => {
      clearInterval(cycleInterval);
      isDrawing.set(false);
      isRevealing.set(true);

      // Draw the actual curse
      drawCurse();

      // Reset after reveal
      setTimeout(() => {
        isRevealing.set(false);
        canDraw = true;
      }, 3000);
    }, duration * 1000);
  }

  function getTierColor(tier: number): string {
    return tierColors[tier] || "#ffffff";
  }

  function getTierName(tier: number): string {
    return tierNames[tier] || "Unknown";
  }
</script>

<svelte:head>
  <title>🔥 Cursed Tournament - Quake Champions</title>
  <link
    href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;700;900&family=MedievalSharp&display=swap"
    rel="stylesheet"
  />
</svelte:head>

<main class="container">
  <!-- Background Effects -->
  <div class="bg-effects">
    <div class="fog"></div>
    <div class="blood-drip"></div>
  </div>

  <!-- Header -->
  <header>
    <h1 class="title">CURSED TOURNAMENT</h1>
    <p class="subtitle">Quake Champions 2v2</p>
  </header>

  <!-- Ritual Circle -->
  <section class="ritual-section">
    <button
      class="ritual-circle"
      class:drawing={$isDrawing}
      class:revealing={$isRevealing}
      on:click={handleRitualClick}
      disabled={$isDrawing || $isRevealing || $availableCurses.length === 0}
    >
      <div class="ritual-inner">
        <div class="runes"></div>
        <div class="pentagram"></div>
        {#if !$currentCurse && !$isDrawing}
          <span class="ritual-text">
            {#if $availableCurses.length === 0}
              BRAK KLĄTW
            {:else}
              KLIKNIJ {ritualThreshold - ritualClicks}x
            {/if}
          </span>
        {:else if $isDrawing}
          <span class="ritual-text cycling">LOSOWANIE...</span>
        {:else}
          <span class="ritual-text">OBJAWIONE</span>
        {/if}
      </div>
      <div class="flames"></div>
    </button>

    <!-- Progress indicator -->
    {#if ritualClicks > 0 && !$isDrawing}
      <div class="progress-bar">
        <div
          class="progress-fill"
          style="width: {(ritualClicks / ritualThreshold) * 100}%"
        ></div>
      </div>
    {/if}
  </section>

  <!-- Curse Display -->
  {#if $currentCurse}
    <section
      class="curse-reveal"
      class:active={$isRevealing || (!$isDrawing && $currentCurse)}
    >
      <div
        class="curse-card"
        style="--tier-color: {getTierColor($currentCurse.tier)}"
      >
        <div class="curse-tier">{getTierName($currentCurse.tier)}</div>
        <div class="curse-icon">
          <img
            src={$currentCurse.icon}
            alt={$currentCurse.name}
            onerror="this.src='/icons/default_curse.png'"
          />
        </div>
        <h2 class="curse-name">{$currentCurse.name}</h2>
        <p class="curse-description">{$currentCurse.description}</p>
      </div>
    </section>
  {/if}

  <!-- History -->
  {#if $sessionHistory.drawnCurses.length > 0}
    <section class="history">
      <h3>Historia Sesji ({$sessionHistory.drawnCurses.length})</h3>
      <div class="history-list">
        {#each $sessionHistory.drawnCurses as entry, i}
          <div
            class="history-item"
            style="--tier-color: {getTierColor(entry.curse.tier)}"
          >
            <span class="history-number">#{i + 1}</span>
            <span class="history-name">{entry.curse.name}</span>
          </div>
        {/each}
      </div>
    </section>
  {/if}

  <!-- Navigation -->
  <nav>
    <a href="/config" class="nav-link">⚙️ Konfiguracja</a>
  </nav>
</main>

<style>
  :global(*) {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  :global(body) {
    background: #0a0a0a;
    color: #e0e0e0;
    font-family: "Cinzel", serif;
    min-height: 100vh;
    overflow-x: hidden;
  }

  .container {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 2rem;
    position: relative;
    background: radial-gradient(ellipse at center, #1a0505 0%, #0a0a0a 70%);
  }

  /* Background Effects */
  .bg-effects {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 0;
  }

  .fog {
    position: absolute;
    width: 100%;
    height: 100%;
    background: url("/fog.png") repeat;
    opacity: 0.1;
    animation: fogMove 60s linear infinite;
  }

  @keyframes fogMove {
    from {
      background-position: 0 0;
    }
    to {
      background-position: 1000px 1000px;
    }
  }

  /* Header */
  header {
    text-align: center;
    z-index: 1;
    margin-bottom: 2rem;
  }

  .title {
    font-size: 3.5rem;
    font-weight: 900;
    background: linear-gradient(135deg, #ff4444, #aa0000, #ff6666);
    background-clip: text;
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    text-shadow: 0 0 40px rgba(255, 0, 0, 0.5);
    letter-spacing: 0.2em;
    animation: titleGlow 3s ease-in-out infinite alternate;
  }

  @keyframes titleGlow {
    from {
      filter: drop-shadow(0 0 20px rgba(255, 0, 0, 0.5));
    }
    to {
      filter: drop-shadow(0 0 40px rgba(255, 0, 0, 0.8));
    }
  }

  .subtitle {
    font-size: 1.2rem;
    color: #888;
    letter-spacing: 0.5em;
    margin-top: 0.5rem;
  }

  /* Ritual Section */
  .ritual-section {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    z-index: 1;
  }

  .ritual-circle {
    width: 300px;
    height: 300px;
    border-radius: 50%;
    border: 3px solid #aa0000;
    background: radial-gradient(circle, #1a0505 0%, #0a0000 100%);
    cursor: pointer;
    position: relative;
    transition: all 0.3s ease;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow:
      0 0 30px rgba(170, 0, 0, 0.3),
      inset 0 0 60px rgba(0, 0, 0, 0.8);
  }

  .ritual-circle:hover:not(:disabled) {
    transform: scale(1.05);
    border-color: #ff4444;
    box-shadow:
      0 0 50px rgba(255, 0, 0, 0.5),
      inset 0 0 60px rgba(0, 0, 0, 0.8);
  }

  .ritual-circle:disabled {
    cursor: not-allowed;
    opacity: 0.7;
  }

  .ritual-circle.pulse {
    animation: ritualPulse 0.2s ease-out;
  }

  @keyframes ritualPulse {
    0% {
      transform: scale(1);
    }
    50% {
      transform: scale(1.1);
      box-shadow: 0 0 80px rgba(255, 0, 0, 0.8);
    }
    100% {
      transform: scale(1);
    }
  }

  .ritual-circle.drawing {
    animation: ritualSpin 2s linear infinite;
    border-color: #ff6600;
    box-shadow: 0 0 100px rgba(255, 100, 0, 0.8);
  }

  @keyframes ritualSpin {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }

  .ritual-circle.revealing {
    animation: ritualReveal 0.5s ease-out forwards;
    border-color: #ffff00;
    box-shadow: 0 0 150px rgba(255, 255, 0, 0.8);
  }

  @keyframes ritualReveal {
    0% {
      transform: scale(1);
    }
    50% {
      transform: scale(1.3);
    }
    100% {
      transform: scale(1);
    }
  }

  .ritual-inner {
    text-align: center;
    z-index: 2;
  }

  .ritual-text {
    font-size: 1.5rem;
    color: #aa0000;
    text-transform: uppercase;
    letter-spacing: 0.1em;
  }

  .ritual-text.cycling {
    animation: textFlicker 0.1s infinite;
  }

  @keyframes textFlicker {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.5;
    }
  }

  /* Progress Bar */
  .progress-bar {
    width: 300px;
    height: 6px;
    background: #1a0505;
    border-radius: 3px;
    margin-top: 1rem;
    overflow: hidden;
    border: 1px solid #aa0000;
  }

  .progress-fill {
    height: 100%;
    background: linear-gradient(90deg, #aa0000, #ff4444);
    transition: width 0.1s ease-out;
    box-shadow: 0 0 10px rgba(255, 0, 0, 0.5);
  }

  /* Curse Display */
  .curse-reveal {
    margin-top: 2rem;
    opacity: 0;
    transform: translateY(20px);
    transition: all 0.5s ease-out;
    z-index: 1;
  }

  .curse-reveal.active {
    opacity: 1;
    transform: translateY(0);
  }

  .curse-card {
    background: linear-gradient(135deg, #1a0505 0%, #0a0000 100%);
    border: 2px solid var(--tier-color);
    border-radius: 12px;
    padding: 2rem;
    text-align: center;
    min-width: 350px;
    box-shadow:
      0 0 30px color-mix(in srgb, var(--tier-color) 50%, transparent),
      inset 0 0 20px rgba(0, 0, 0, 0.5);
  }

  .curse-tier {
    font-size: 0.8rem;
    color: var(--tier-color);
    text-transform: uppercase;
    letter-spacing: 0.3em;
    margin-bottom: 1rem;
  }

  .curse-icon {
    width: 120px;
    height: 120px;
    margin: 0 auto 1rem;
    border-radius: 50%;
    background: #0a0000;
    border: 2px solid var(--tier-color);
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }

  .curse-icon img {
    width: 80%;
    height: 80%;
    object-fit: contain;
    filter: drop-shadow(0 0 10px var(--tier-color));
  }

  .curse-name {
    font-size: 1.8rem;
    color: var(--tier-color);
    margin-bottom: 0.5rem;
    text-transform: uppercase;
    letter-spacing: 0.1em;
  }

  .curse-description {
    font-size: 1rem;
    color: #aaa;
    font-family: "MedievalSharp", cursive;
  }

  /* History */
  .history {
    margin-top: 2rem;
    width: 100%;
    max-width: 500px;
    z-index: 1;
  }

  .history h3 {
    color: #666;
    font-size: 0.9rem;
    text-transform: uppercase;
    letter-spacing: 0.2em;
    margin-bottom: 0.5rem;
    text-align: center;
  }

  .history-list {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    justify-content: center;
  }

  .history-item {
    background: #1a0505;
    border: 1px solid var(--tier-color);
    border-radius: 4px;
    padding: 0.3rem 0.8rem;
    font-size: 0.8rem;
    display: flex;
    gap: 0.5rem;
  }

  .history-number {
    color: #666;
  }

  .history-name {
    color: var(--tier-color);
  }

  /* Navigation */
  nav {
    margin-top: 2rem;
    z-index: 1;
  }

  .nav-link {
    color: #666;
    text-decoration: none;
    font-size: 0.9rem;
    padding: 0.5rem 1rem;
    border: 1px solid #333;
    border-radius: 4px;
    transition: all 0.3s ease;
  }

  .nav-link:hover {
    color: #aa0000;
    border-color: #aa0000;
    background: rgba(170, 0, 0, 0.1);
  }
</style>
