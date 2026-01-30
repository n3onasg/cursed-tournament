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
  <!-- BLOOD & GORE EFFECTS -->
  <div class="bg-effects">
    <div class="fog"></div>

    <!-- Kapiąca krew z góry -->
    <div class="blood-drips">
      <div class="blood-drip" style="--delay: 0s; --left: 5%;"></div>
      <div class="blood-drip" style="--delay: 0.7s; --left: 15%;"></div>
      <div class="blood-drip" style="--delay: 1.3s; --left: 25%;"></div>
      <div class="blood-drip" style="--delay: 0.4s; --left: 35%;"></div>
      <div class="blood-drip" style="--delay: 1.8s; --left: 45%;"></div>
      <div class="blood-drip" style="--delay: 0.9s; --left: 55%;"></div>
      <div class="blood-drip" style="--delay: 1.5s; --left: 65%;"></div>
      <div class="blood-drip" style="--delay: 0.2s; --left: 75%;"></div>
      <div class="blood-drip" style="--delay: 1.1s; --left: 85%;"></div>
      <div class="blood-drip" style="--delay: 0.6s; --left: 95%;"></div>
    </div>

    <!-- Plamy krwi na ścianach -->
    <div class="blood-splatters">
      <div class="splatter splatter-1"></div>
      <div class="splatter splatter-2"></div>
      <div class="splatter splatter-3"></div>
      <div class="splatter splatter-4"></div>
      <div class="splatter splatter-5"></div>
    </div>

    <!-- Kałuże krwi na dole -->
    <div class="blood-pools">
      <div class="blood-pool" style="--left: 10%; --size: 150px;"></div>
      <div class="blood-pool" style="--left: 40%; --size: 200px;"></div>
      <div class="blood-pool" style="--left: 70%; --size: 120px;"></div>
      <div class="blood-pool" style="--left: 90%; --size: 180px;"></div>
    </div>

    <!-- Pulsująca mgła krwi -->
    <div class="blood-mist"></div>

    <!-- Flesze krwi przy klikaniu -->
    <div class="blood-flash" class:active={ritualClicks > 0}></div>
  </div>

  <!-- Czaszki w tle -->
  <div class="skulls-bg">
    <span class="skull" style="--x: 8%; --y: 20%;">💀</span>
    <span class="skull" style="--x: 92%; --y: 15%;">💀</span>
    <span class="skull" style="--x: 5%; --y: 75%;">☠️</span>
    <span class="skull" style="--x: 95%; --y: 80%;">☠️</span>
    <span class="skull" style="--x: 50%; --y: 5%;">🦴</span>
  </div>

  <!-- Header z krwawym tekstem -->
  <header>
    <h1 class="title bloody-text">CURSED TOURNAMENT</h1>
    <p class="subtitle">☠️ QUAKE CHAMPIONS 2v2 ☠️</p>
    <div class="blood-underline"></div>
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
        class="curse-card gore-card"
        style="--tier-color: {getTierColor($currentCurse.tier)}"
      >
        <!-- Krew na karcie -->
        <div class="card-blood-drip"></div>
        <div class="card-blood-splatter"></div>

        <div class="curse-tier">💀 {getTierName($currentCurse.tier)} 💀</div>
        <div class="curse-icon">
          <img
            src={$currentCurse.icon || "/icons/default_curse.svg"}
            alt={$currentCurse.name}
          />
        </div>
        <h2 class="curse-name gore-text">{$currentCurse.name}</h2>
        <p class="curse-description">{$currentCurse.description}</p>

        <!-- Płomienie pod kartą -->
        <div class="card-flames">🔥</div>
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

  /* === BLOOD DRIPS - Kapiąca krew z góry === */
  .blood-drips {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
  }

  .blood-drip {
    position: absolute;
    top: -20px;
    left: var(--left);
    width: 8px;
    height: 0;
    background: linear-gradient(180deg, #8b0000 0%, #ff0000 50%, #660000 100%);
    border-radius: 0 0 50% 50%;
    animation: drip 3s ease-in infinite;
    animation-delay: var(--delay);
    box-shadow: 0 0 15px rgba(255, 0, 0, 0.6);
  }

  @keyframes drip {
    0% {
      height: 0;
      top: -20px;
      opacity: 0;
    }
    10% {
      opacity: 1;
    }
    50% {
      height: 100px;
    }
    100% {
      height: 40px;
      top: 100vh;
      opacity: 0;
    }
  }

  /* === BLOOD SPLATTERS - Plamy krwi === */
  .blood-splatters {
    position: absolute;
    width: 100%;
    height: 100%;
  }

  .splatter {
    position: absolute;
    background: radial-gradient(
      ellipse,
      #8b0000 0%,
      #660000 40%,
      transparent 70%
    );
    border-radius: 50%;
    opacity: 0.6;
    animation: splatterPulse 4s ease-in-out infinite alternate;
  }

  .splatter-1 {
    top: 5%;
    left: 3%;
    width: 120px;
    height: 80px;
    transform: rotate(-15deg);
  }
  .splatter-2 {
    top: 15%;
    right: 5%;
    width: 150px;
    height: 100px;
    transform: rotate(25deg);
    animation-delay: 0.5s;
  }
  .splatter-3 {
    bottom: 20%;
    left: 8%;
    width: 100px;
    height: 70px;
    transform: rotate(-30deg);
    animation-delay: 1s;
  }
  .splatter-4 {
    bottom: 10%;
    right: 10%;
    width: 180px;
    height: 90px;
    transform: rotate(10deg);
    animation-delay: 1.5s;
  }
  .splatter-5 {
    top: 40%;
    left: 2%;
    width: 80px;
    height: 60px;
    transform: rotate(-45deg);
    animation-delay: 2s;
  }

  @keyframes splatterPulse {
    from {
      opacity: 0.4;
      filter: brightness(0.8);
    }
    to {
      opacity: 0.7;
      filter: brightness(1.2);
    }
  }

  /* === BLOOD POOLS - Kałuże krwi na dole === */
  .blood-pools {
    position: absolute;
    bottom: 0;
    width: 100%;
    height: 100px;
  }

  .blood-pool {
    position: absolute;
    bottom: 0;
    left: var(--left);
    width: var(--size);
    height: 30px;
    background: radial-gradient(
      ellipse at center,
      #660000 0%,
      #440000 50%,
      transparent 80%
    );
    border-radius: 50%;
    animation: poolSpread 8s ease-in-out infinite alternate;
    box-shadow: 0 0 30px rgba(102, 0, 0, 0.5);
  }

  @keyframes poolSpread {
    from {
      transform: scaleX(0.9);
      opacity: 0.7;
    }
    to {
      transform: scaleX(1.1);
      opacity: 1;
    }
  }

  /* === BLOOD MIST - Pulsująca mgła krwi === */
  .blood-mist {
    position: absolute;
    width: 100%;
    height: 100%;
    background: radial-gradient(
      ellipse at center,
      rgba(139, 0, 0, 0.15) 0%,
      transparent 60%
    );
    animation: mistPulse 5s ease-in-out infinite;
  }

  @keyframes mistPulse {
    0%,
    100% {
      opacity: 0.3;
      transform: scale(1);
    }
    50% {
      opacity: 0.6;
      transform: scale(1.05);
    }
  }

  /* === BLOOD FLASH - Flesze przy kliknięciu === */
  .blood-flash {
    position: absolute;
    width: 100%;
    height: 100%;
    background: radial-gradient(
      circle at center,
      rgba(255, 0, 0, 0.3) 0%,
      transparent 50%
    );
    opacity: 0;
    transition: opacity 0.1s ease-out;
  }

  .blood-flash.active {
    animation: flashBlood 0.3s ease-out;
  }

  @keyframes flashBlood {
    0% {
      opacity: 0.8;
    }
    100% {
      opacity: 0;
    }
  }

  /* === SKULLS BACKGROUND - Czaszki w tle === */
  .skulls-bg {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 0;
  }

  .skull {
    position: absolute;
    left: var(--x);
    top: var(--y);
    font-size: 3rem;
    opacity: 0.15;
    filter: grayscale(100%) brightness(0.5);
    animation: skullFloat 10s ease-in-out infinite;
  }

  .skull:nth-child(2) {
    animation-delay: 2s;
  }
  .skull:nth-child(3) {
    animation-delay: 4s;
  }
  .skull:nth-child(4) {
    animation-delay: 6s;
  }
  .skull:nth-child(5) {
    animation-delay: 8s;
  }

  @keyframes skullFloat {
    0%,
    100% {
      transform: translateY(0) rotate(0deg);
    }
    50% {
      transform: translateY(-20px) rotate(5deg);
    }
  }

  /* === BLOODY TEXT - Krwawy tekst === */
  .bloody-text {
    position: relative;
  }

  .bloody-text::after {
    content: "";
    position: absolute;
    bottom: -10px;
    left: 50%;
    transform: translateX(-50%);
    width: 80%;
    height: 20px;
    background: linear-gradient(
      180deg,
      transparent 0%,
      rgba(139, 0, 0, 0.5) 100%
    );
    filter: blur(5px);
  }

  .blood-underline {
    width: 300px;
    height: 4px;
    background: linear-gradient(
      90deg,
      transparent,
      #8b0000,
      #ff0000,
      #8b0000,
      transparent
    );
    margin: 1rem auto 0;
    border-radius: 2px;
    box-shadow: 0 0 20px rgba(255, 0, 0, 0.5);
    animation: underlinePulse 2s ease-in-out infinite;
  }

  @keyframes underlinePulse {
    0%,
    100% {
      opacity: 0.7;
      transform: scaleX(0.95);
    }
    50% {
      opacity: 1;
      transform: scaleX(1.05);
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

  /* === GORE CARD - Efekty krwi na karcie klątwy === */
  .gore-card {
    position: relative;
    overflow: hidden;
  }

  .card-blood-drip {
    position: absolute;
    top: 0;
    left: 20%;
    width: 6px;
    height: 0;
    background: linear-gradient(180deg, #8b0000 0%, #ff0000 100%);
    border-radius: 0 0 50% 50%;
    animation: cardDrip 4s ease-in-out infinite;
    box-shadow: 0 0 10px rgba(255, 0, 0, 0.5);
  }

  .card-blood-drip::after {
    content: "";
    position: absolute;
    top: 0;
    left: 30px;
    width: 4px;
    height: 0;
    background: linear-gradient(180deg, #8b0000 0%, #660000 100%);
    border-radius: 0 0 50% 50%;
    animation: cardDrip 4s ease-in-out infinite 1s;
  }

  @keyframes cardDrip {
    0% {
      height: 0;
    }
    50% {
      height: 60px;
    }
    100% {
      height: 30px;
      opacity: 0;
    }
  }

  .card-blood-splatter {
    position: absolute;
    top: -20px;
    right: -20px;
    width: 80px;
    height: 80px;
    background: radial-gradient(
      ellipse,
      rgba(139, 0, 0, 0.6) 0%,
      transparent 70%
    );
    border-radius: 50%;
    transform: rotate(45deg);
    animation: splatterGlow 3s ease-in-out infinite alternate;
  }

  @keyframes splatterGlow {
    from {
      opacity: 0.5;
      filter: brightness(0.8);
    }
    to {
      opacity: 0.8;
      filter: brightness(1.3);
    }
  }

  /* Płomienie pod kartą */
  .card-flames {
    position: absolute;
    bottom: -15px;
    left: 50%;
    transform: translateX(-50%);
    font-size: 2rem;
    filter: brightness(1.5);
    animation: flameFlicker 0.2s ease-in-out infinite alternate;
  }

  @keyframes flameFlicker {
    from {
      transform: translateX(-50%) scale(1);
    }
    to {
      transform: translateX(-50%) scale(1.1);
    }
  }

  /* Gore text effect */
  .gore-text {
    text-shadow:
      0 0 10px var(--tier-color),
      0 0 20px var(--tier-color),
      2px 2px 4px #000;
  }

  /* === KRWAWE ELEMENTY HISTORII === */
  .history-item::before {
    content: "🩸";
    font-size: 0.7rem;
    margin-right: 0.3rem;
  }

  .history h3::before {
    content: "☠️ ";
  }

  .history h3::after {
    content: " ☠️";
  }
</style>
