<script lang="ts">
  import { onMount } from "svelte";
  import { gsap } from "gsap";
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
  let headerRef: HTMLElement;
  let ritualRef: HTMLElement;

  onMount(async () => {
    // Load curse configuration
    const response = await fetch("/cursed_conf.json");
    const config: CurseConfig = await response.json();
    loadConfig(config);

    // GSAP Intro Animation
    const tl = gsap.timeline();

    tl.from(".glitch-title", {
      duration: 1.5,
      y: -50,
      opacity: 0,
      ease: "power4.out",
      stagger: 0.2,
    })
      .from(
        ".subtitle",
        {
          duration: 1,
          opacity: 0,
          letterSpacing: "1em",
          ease: "power2.out",
        },
        "-=1",
      )
      .from(
        ritualRef,
        {
          duration: 1.5,
          scale: 0.8,
          opacity: 0,
          rotation: -45,
          ease: "elastic.out(1, 0.5)",
        },
        "-=0.5",
      );
  });

  function handleRitualClick() {
    if (!canDraw || $isDrawing) return;

    ritualClicks++;

    // Visual feedback
    const circle = document.querySelector(".ritual-circle");
    if (circle) {
      circle.classList.add("pulse");
      gsap.to(circle, { scale: 1.1, duration: 0.1, yoyo: true, repeat: 1 });
      setTimeout(() => circle.classList.remove("pulse"), 200);
    }

    // Blood splash effect on click
    createBloodSplash();

    if (ritualClicks >= ritualThreshold) {
      startDrawing();
    }
  }

  function createBloodSplash() {
    // Logic for adding temporary splash effect overlay could go here
    const flash = document.querySelector(".blood-flash");
    if (flash) {
      flash.classList.add("active");
      setTimeout(() => flash.classList.remove("active"), 150);
    }
  }

  async function startDrawing() {
    canDraw = false;
    isDrawing.set(true);
    ritualClicks = 0;
    resetCurrentCurse();

    const duration = $curseConfig?.session.animationDuration || 10;

    // Simulate curse cycling animation
    const cycleInterval = setInterval(() => {
      if ($availableCurses.length > 0) {
        const randomIndex = Math.floor(Math.random() * $availableCurses.length);
        currentCurse.set($availableCurses[randomIndex]);
      }
    }, 80); // Faster cycling

    // After animation call
    setTimeout(() => {
      clearInterval(cycleInterval);
      isDrawing.set(false);
      isRevealing.set(true);

      drawCurse();

      // GSAP Reveal Animation
      gsap.fromTo(
        ".curse-card",
        { scale: 0.5, opacity: 0, rotationY: 180 },
        {
          scale: 1,
          opacity: 1,
          rotationY: 0,
          duration: 1.2,
          ease: "back.out(1.7)",
        },
      );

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
  <!-- BLOOD & GORE EFFECTS (Keep existing ones but refined) -->
  <div class="bg-effects">
    <div class="blood-flash"></div>
    <!-- Mist handled by video overlay now, but we can keep subtle blood mist -->
    <div class="blood-mist"></div>
  </div>

  <!-- Header -->
  <header bind:this={headerRef}>
    <div class="glitch-wrapper">
      <h1 class="title glitch-title glitch" data-text="CURSED TOURNAMENT">
        CURSED TOURNAMENT
      </h1>
    </div>
    <p class="subtitle">☠️ QUAKE CHAMPIONS 2v2 ☠️</p>
    <div class="blood-underline"></div>
  </header>

  <!-- Ritual Circle -->
  <section class="ritual-section" bind:this={ritualRef}>
    <button
      class="ritual-circle"
      class:drawing={$isDrawing}
      class:revealing={$isRevealing}
      on:click={handleRitualClick}
      disabled={$isDrawing || $isRevealing || $availableCurses.length === 0}
    >
      <div class="ritual-inner">
        <div class="pentagram"></div>
        {#if !$currentCurse && !$isDrawing}
          <div class="ritual-content">
            <span class="skull-icon">💀</span>
            <span class="ritual-text">
              {#if $availableCurses.length === 0}
                BRAK KLĄTW
              {:else}
                SUMMON ({ritualThreshold - ritualClicks})
              {/if}
            </span>
          </div>
        {:else if $isDrawing}
          <span class="ritual-text cycling glitch" data-text="LOSOWANIE..."
            >LOSOWANIE...</span
          >
        {:else}
          <span class="ritual-text glitch" data-text="OBJAWIONE">OBJAWIONE</span
          >
        {/if}
      </div>

      <!-- Energy Effects -->
      <div class="energy-ring"></div>
    </button>

    <!-- Progress indicator -->
    {#if ritualClicks > 0 && !$isDrawing}
      <div class="progress-container">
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
        class="curse-card gore-card"
        style="--tier-color: {getTierColor($currentCurse.tier)}"
      >
        <div class="curse-tier">💀 {getTierName($currentCurse.tier)} 💀</div>
        <div class="curse-icon">
          <img
            src={$currentCurse.icon || "/icons/default_curse.svg"}
            alt={$currentCurse.name}
          />
        </div>
        <h2 class="curse-name glitch" data-text={$currentCurse.name}>
          {$currentCurse.name}
        </h2>
        <p class="curse-description">{$currentCurse.description}</p>

        <button class="accept-btn" on:click={resetCurrentCurse}
          >ACCEPT FATE</button
        >
      </div>
    </section>
  {/if}

  <!-- History -->
  {#if $sessionHistory.drawnCurses.length > 0}
    <section class="history glass-panel">
      <h3>Historia Sesji</h3>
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
    <a href="/config" class="nav-link glass-btn">⚙️ Konfiguracja</a>
    {#if !$sessionHistory.username}
      <a href="/login" class="nav-link glass-btn">👤 Zaloguj</a>
    {/if}
  </nav>
</main>

<style>
  :global(*) {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  .container {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 2rem;
    position: relative;
    /* Removed background color/gradient to let video show through */
  }

  /* === Backgrund Effects === */
  .bg-effects {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 0;
  }

  .blood-mist {
    position: absolute;
    width: 100%;
    height: 100%;
    background: radial-gradient(
      circle,
      rgba(139, 0, 0, 0.1) 0%,
      transparent 70%
    );
    animation: mistPulse 5s ease-in-out infinite;
  }

  .blood-flash {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(255, 0, 0, 0.3);
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.1s;
    z-index: 100;
  }
  .blood-flash.active {
    opacity: 1;
  }

  /* Header */
  header {
    text-align: center;
    z-index: 1;
    margin-bottom: 3rem;
    margin-top: 2rem;
  }

  .title {
    font-size: 4rem;
    font-weight: 900;
    /* Transparent text to show video glitch effect if needed, but here simple white/red gradient */
    color: #fff;
    text-shadow: 0 0 20px #ff0000;
    margin-bottom: 0.5rem;
    font-family: "MedievalSharp", cursive; /* Or custom font if available */
  }

  .subtitle {
    font-size: 1.2rem;
    color: #aaa;
    letter-spacing: 0.5em;
    text-transform: uppercase;
  }

  .blood-underline {
    height: 4px;
    width: 100%;
    background: linear-gradient(90deg, transparent, #ff0000, transparent);
    box-shadow: 0 0 15px #ff0000;
    margin-top: 1rem;
    border-radius: 50%;
  }

  /* Ritual Section */
  .ritual-section {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    z-index: 1;
    perspective: 1000px;
  }

  .ritual-circle {
    width: 280px;
    height: 280px;
    border-radius: 50%;
    border: 4px solid rgba(255, 0, 0, 0.5);
    background: rgba(0, 0, 0, 0.6);
    backdrop-filter: blur(5px);
    cursor: pointer;
    position: relative;
    transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 0 30px rgba(139, 0, 0, 0.3);
    overflow: hidden;
  }

  .ritual-circle:hover:not(:disabled) {
    transform: scale(1.1);
    border-color: #ff0000;
    box-shadow: 0 0 50px rgba(255, 0, 0, 0.6);
  }

  .ritual-inner {
    z-index: 2;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .skull-icon {
    font-size: 3rem;
    margin-bottom: 0.5rem;
    display: block;
    filter: drop-shadow(0 0 10px rgba(255, 0, 0, 0.5));
  }

  .ritual-text {
    font-family: "Cinzel", serif;
    font-size: 1.2rem;
    color: #ffcccc;
    font-weight: bold;
    text-shadow: 0 0 5px #ff0000;
  }

  /* Progress Bar */
  .progress-container {
    width: 200px;
    height: 6px;
    background: rgba(50, 0, 0, 0.5);
    border-radius: 3px;
    margin-top: 2rem;
    border: 1px solid rgba(139, 0, 0, 0.5);
    position: relative;
    overflow: hidden;
  }

  .progress-fill {
    height: 100%;
    background: #ff0000;
    box-shadow: 0 0 10px #ff0000;
    transition: width 0.1s;
  }

  /* Curse Card */
  .curse-reveal {
    margin-top: 2rem;
    z-index: 10;
  }

  .curse-card {
    background: rgba(10, 0, 0, 0.9);
    border: 3px solid var(--tier-color);
    border-radius: 4px;
    padding: 2rem;
    text-align: center;
    max-width: 400px;
    box-shadow:
      0 0 40px rgba(0, 0, 0, 0.8),
      0 0 20px var(--tier-color);
    backdrop-filter: blur(10px);
    position: relative;
  }

  .curse-tier {
    color: var(--tier-color);
    font-weight: bold;
    margin-bottom: 1rem;
    text-transform: uppercase;
    letter-spacing: 2px;
  }

  .curse-name {
    font-size: 2rem;
    margin: 1rem 0;
    color: #fff;
    font-family: "Cinzel", serif;
  }

  .curse-description {
    color: #ccc;
    line-height: 1.6;
    margin-bottom: 1.5rem;
  }

  .accept-btn {
    background: transparent;
    border: 1px solid var(--tier-color);
    color: var(--tier-color);
    padding: 0.5rem 1.5rem;
    cursor: pointer;
    font-family: "Cinzel", serif;
    transition: all 0.2s;
    text-transform: uppercase;
  }

  .accept-btn:hover {
    background: var(--tier-color);
    color: #000;
    box-shadow: 0 0 15px var(--tier-color);
  }

  /* History Panel */
  .glass-panel {
    margin-top: 3rem;
    background: rgba(0, 0, 0, 0.6);
    backdrop-filter: blur(5px);
    padding: 1.5rem;
    border-left: 2px solid #333;
    max-width: 500px;
    width: 100%;
    z-index: 1;
  }

  .history h3 {
    font-size: 1.2rem;
    margin-bottom: 1rem;
    color: #888;
    border-bottom: 1px solid #333;
    padding-bottom: 0.5rem;
  }

  .history-item {
    display: flex;
    justify-content: space-between;
    padding: 0.5rem;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    color: #aaa;
  }

  .history-item span:first-child {
    color: var(--tier-color);
    margin-right: 1rem;
  }

  /* Buttons */
  .glass-btn {
    background: rgba(255, 255, 255, 0.1);
    border: 1px solid rgba(255, 255, 255, 0.2);
    color: #fff;
    padding: 0.5rem 1rem;
    text-decoration: none;
    transition: all 0.3s;
    display: inline-block;
    margin: 0 0.5rem;
  }

  .glass-btn:hover {
    background: rgba(255, 255, 255, 0.2);
    border-color: #fff;
    box-shadow: 0 0 10px rgba(255, 255, 255, 0.3);
  }
</style>
