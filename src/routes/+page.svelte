<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import { gsap } from "gsap";
  import { fade } from "svelte/transition";
  import {
    curseConfig,
    currentCurse,
    isDrawing,
    isRevealing,
    sessionHistory,
    availableCurses,
    loadConfig,
    drawCurse,
    confirmCurse,
    resetCurrentCurse,
    removeCurseFromHistory,
    loadConfigFromSupabase,
  } from "$lib/curseStore";
  import {
    maps,
    currentMap,
    isMapDrawing,
    isMapRevealing,
    mapHistory,
    drawMap,
    confirmMap,
    resetCurrentMap,
    removeMapFromHistory,
  } from "$lib/mapStore";
  import { tierNames, tierColors, type CurseConfig } from "$lib/types";
  import RitualButton from "$lib/components/RitualButton.svelte";
  import CurseCarousel from "$lib/components/CurseCarousel.svelte";
  import MapCarousel from "$lib/components/MapCarousel.svelte";
  import { soundEngine } from "$lib/soundEngine";
  import { greenScreenActive, toggleGreenScreen } from "$lib/greenScreenStore";
  import type { PageData } from "./$types";

  export let data: PageData;

  let ritualClicks = 0;
  let ritualThreshold = 10;
  let canDraw = true;
  let animationComplete = false;
  let headerRef: HTMLElement;
  let ritualRef: HTMLElement;
  let isFlashing = false;
  let carouselCurses: typeof $availableCurses = []; // Snapshot of curses for carousel
  let isPentagramAnimating = false;
  let isPentagramFadingOut = false;
  let isCarouselAppearing = false;
  let pentagramGifSrc = "";
  let isMuted =
    typeof sessionStorage !== "undefined" &&
    sessionStorage.getItem("isMuted") === "true";
  let showNav = false;
  let bgAudioEl: HTMLAudioElement | undefined;

  // Map drawing state
  let mapAnimationComplete = false;
  let isMapCarouselAppearing = false;
  let carouselMaps = [...$maps];

  function handleReset() {
    animationComplete = false;
    isRevealing.set(false);
    canDraw = true;
    ritualClicks = 0;
    isPentagramAnimating = false;
    isPentagramFadingOut = false;
    isCarouselAppearing = false;
    pentagramGifSrc = "";
    carouselCurses = []; // Clear snapshot
    // Music continues playing (doesn't stop on reset)
    resetCurrentCurse();
  }

  function handleMapReset() {
    mapAnimationComplete = false;
    isMapRevealing.set(false);
    isMapDrawing.set(false);
    isMapCarouselAppearing = false;
    resetCurrentMap();
  }

  function handleDrawMap() {
    if ($isMapDrawing) return;

    // Start carousel immediately
    carouselMaps = [...$maps];
    isMapCarouselAppearing = true;
    isMapDrawing.set(true);
    soundEngine.startSpinning(5);

    // Draw the map after a delay
    setTimeout(() => {
      drawMap();
      isMapCarouselAppearing = false;
    }, 100);
  }

  function toggleMute() {
    isMuted = !isMuted;
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.setItem("isMuted", String(isMuted));
    }
    if (bgAudioEl) {
      bgAudioEl.volume = isMuted ? 0 : 0.5;
    }
  }

  function handleWheel(e: WheelEvent) {
    if (e.deltaY > 0) {
      showNav = true;
    } else if (window.scrollY <= 0) {
      showNav = false;
    }
  }

  onMount(async () => {
    // Try to load config from Supabase first (cross-device sync)
    const supabaseConfig = await loadConfigFromSupabase();
    if (supabaseConfig) {
      // Use Supabase config — this overrides localStorage
      curseConfig.set(supabaseConfig);
    } else {
      // Fallback: load from static JSON file
      const response = await fetch("/cursed_conf.json");
      const config: CurseConfig = await response.json();
      loadConfig(config);
    }

    // Try to play background music audio element
    if (bgAudioEl) {
      bgAudioEl.volume = isMuted ? 0 : 0.5;
      bgAudioEl.play().catch(() => {
        // Autoplay blocked - will retry on first click
      });
    }

    // Listen for wheel to show nav
    window.addEventListener("wheel", handleWheel, { passive: true });

    // Fallback: start music on first user interaction
    const startMusicOnInteraction = () => {
      if (bgAudioEl && bgAudioEl.paused) {
        bgAudioEl.play().catch(() => {});
      }
      document.removeEventListener("click", startMusicOnInteraction);
    };
    document.addEventListener("click", startMusicOnInteraction);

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

  onDestroy(() => {
    if (typeof window !== "undefined") {
      window.removeEventListener("wheel", handleWheel);
    }
  });

  function handleRitualClick() {
    // If revealing is done, this click acts as a reset (same as Accept Fate)
    if ($isRevealing && animationComplete) {
      handleReset();
      return;
    }

    if (!canDraw || $isDrawing) return;

    ritualClicks++;

    // Sound effect - rising pitch click
    soundEngine.ritualClick(ritualClicks, ritualThreshold);

    // Blood splash effect on click
    createBloodSplash();

    if (ritualClicks >= ritualThreshold) {
      playPentagramAnimation();
    }
  }

  function createBloodSplash() {
    isFlashing = true;
    setTimeout(() => {
      isFlashing = false;
    }, 150);
  }

  function playPentagramAnimation() {
    canDraw = false;
    isPentagramAnimating = true;
    isPentagramFadingOut = false;
    // Force GIF reload by appending timestamp
    pentagramGifSrc = `/cursed turnament/pentagram-flames-loop.gif?t=${Date.now()}`;
    // Music already playing from page load

    // After ~5s (1 second before GIF ends at ~6s), start blur fade-out
    setTimeout(() => {
      isPentagramFadingOut = true;
      // After blur fade-out completes (~1s), switch to carousel
      setTimeout(() => {
        isPentagramAnimating = false;
        isPentagramFadingOut = false;
        ritualClicks = 0;
        isCarouselAppearing = true;
        startDrawing();
        // Remove appearing class after animation
        setTimeout(() => {
          isCarouselAppearing = false;
        }, 1000);
      }, 1000);
    }, 5000);
  }

  async function startDrawing() {
    isDrawing.set(true);
    resetCurrentCurse();

    // Snapshot curses BEFORE drawing to prevent mismatch
    carouselCurses = [...$availableCurses];

    const duration = $curseConfig?.session.animationDuration || 5;

    // Start spinning sound
    soundEngine.startSpinning(duration);

    setTimeout(() => {
      drawCurse();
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
  {#if !$greenScreenActive}
  <div class="bg-effects">
    <div class="blood-flash" class:active={isFlashing}></div>
    <div class="blood-mist"></div>
  </div>
  {/if}

  <!-- Header -->
  <header bind:this={headerRef}>
    <div class="logo-stack">
      <img
        src="/cursed turnament/Full_png_final-z-cieniem.png"
        alt="Cursed Tournament Logo"
        class="logo-base"
      />
      <img
        src="/cursed turnament/ezgif-22b3bcd24b42c741.gif"
        alt="Cursed Tournament Animated"
        class="logo-animated"
      />
    </div>
  </header>

  <!-- Control Section -->
  <section class="control-section" bind:this={ritualRef}>
    {#if !$isDrawing && !($isRevealing && !animationComplete)}
      <!-- Pentagram with optional GIF overlay -->
      <div class="pentagram-container">
        <RitualButton
          clicks={ritualClicks}
          threshold={ritualThreshold}
          disabled={$isDrawing || $availableCurses.length === 0}
          drawing={$isDrawing}
          on:click={handleRitualClick}
        >
          <div class="ritual-inner-content">
            {#if $isRevealing && animationComplete}
              <span
                class="skull-icon pulse"
                style="color: #ff0000; cursor: pointer;">↺</span
              >
              <span class="label">AGAIN?</span>
            {:else}
              <span class="counter">{ritualClicks}</span>
              <span class="label">SACRIFICES</span>
            {/if}
          </div>
        </RitualButton>
        {#if isPentagramAnimating}
          <div class="pentagram-overlay">
            <img
              src={pentagramGifSrc}
              alt="Pentagram Animation"
              class="pentagram-gif"
              class:blur-fade-out={isPentagramFadingOut}
            />
          </div>
        {/if}
      </div>
    {:else}
      <!-- Carousel replaces pentagram during drawing -->
      <div class="carousel-wrapper" class:appearing={isCarouselAppearing}>
        <CurseCarousel
          curses={carouselCurses.length > 0 ? carouselCurses : $availableCurses}
          spinning={$isDrawing}
          targetCurse={$currentCurse}
          on:complete={() => {
            isDrawing.set(false);
            isRevealing.set(true);
            animationComplete = true;
            confirmCurse();
            soundEngine.stopSpinning();
            soundEngine.playReveal();
          }}
        />
      </div>
    {/if}
  </section>

  <!-- Map Carousel Overlay -->
  {#if $isMapDrawing}
    <div class="map-carousel-overlay" transition:fade={{ duration: 300 }}>
      <div class="carousel-wrapper" class:appearing={isMapCarouselAppearing}>
        <MapCarousel
          maps={carouselMaps}
          spinning={$isMapDrawing}
          targetMap={$currentMap}
          on:complete={() => {
            isMapDrawing.set(false);
            isMapRevealing.set(true);
            mapAnimationComplete = true;
            confirmMap();
            soundEngine.stopSpinning();
            soundEngine.playReveal();
          }}
        />
      </div>
    </div>
  {/if}

  <!-- Spotlight Section (Visible after animation complete) -->
  {#if animationComplete && $currentCurse}
    <div class="spotlight-overlay" transition:fade={{ duration: 300 }}>
      <div
        class="spotlight-card"
        style="--tier-color: {getTierColor($currentCurse.tier)}"
      >
        <div class="spotlight-tier">
          💀 {getTierName($currentCurse.tier)} 💀
        </div>
        <div class="spotlight-icon">
          {#if $currentCurse.icon}
            <img src={$currentCurse.icon} alt={$currentCurse.name} />
          {:else}
            <span class="skull-char">💀</span>
          {/if}
        </div>
        <div class="spotlight-name">{$currentCurse.name}</div>
        <div class="spotlight-description">{$currentCurse.description}</div>
        <button class="next-curse-btn graphic-btn-red" on:click={handleReset}>
          ✅ This is The Way
        </button>
      </div>
    </div>
  {/if}

  <!-- Map Spotlight Section -->
  {#if mapAnimationComplete && $currentMap}
    <div class="spotlight-overlay" transition:fade={{ duration: 300 }}>
      <div class="spotlight-card map-spotlight-card">
        <div class="map-spotlight-image">
          <img src={$currentMap.image} alt={$currentMap.name} />
          <div class="map-spotlight-name-overlay">
            <span class="map-spotlight-name">{$currentMap.name}</span>
          </div>
        </div>
        <button
          class="next-curse-btn graphic-btn-red"
          on:click={handleMapReset}
        >
          ✅ This is The Way
        </button>
      </div>
    </div>
  {/if}

  <!-- History -->
  {#if $sessionHistory.drawnCurses.length > 0}
    <img
      src="/cursed turnament/lobby_lib_i4a.png"
      alt=""
      class="graphic-separator history-separator"
    />
    <section class="history glass-panel">
      <h3>Wylosowane Klątwy</h3>
      <div class="history-list">
        {#each $sessionHistory.drawnCurses as entry, i}
          <div
            class="history-item has-tooltip"
            style="--tier-color: {getTierColor(entry.curse.tier)}"
            data-tooltip={entry.curse.description}
          >
            <span class="history-number">#{i + 1}</span>
            <span class="history-name">{entry.curse.name}</span>
            <button
              class="history-remove"
              title="Cofnij klątwę"
              on:click={() => removeCurseFromHistory(i)}>✖</button
            >
          </div>
        {/each}
      </div>
    </section>
  {/if}

  <!-- Navigation + Mute (visible on scroll down) -->
  <nav class:nav-visible={showNav}>
    <a href="/config" class="nav-link graphic-btn">⚙️ Konfiguracja</a>
    <button
      class="nav-link graphic-btn map-draw-btn"
      on:click={handleDrawMap}
      disabled={$isMapDrawing}
    >
      🗺️ Losuj Mapę
    </button>
    {#if !data.session}
      <a href="/login" class="nav-link graphic-btn">👤 Zaloguj</a>
    {:else}
      <span class="nav-info">Logged as {data.session.user.email}</span>
    {/if}
    <button
      class="mute-btn graphic-btn"
      on:click={toggleMute}
      title={isMuted ? "Włącz muzykę" : "Wycisz muzykę"}
    >
      {isMuted ? "🔇" : "🔊"}
    </button>
    <button
      class="green-screen-btn graphic-btn"
      class:gs-active={$greenScreenActive}
      on:click={toggleGreenScreen}
      title={$greenScreenActive ? "Wyłącz Green Screen" : "Włącz Green Screen"}
    >
      🟢 {$greenScreenActive ? "GS ON" : "GS"}
    </button>
  </nav>

  <!-- Background Music (autoplay, loop) -->
  <audio
    bind:this={bgAudioEl}
    src="/cursed turnament/CursedAudio.mp3"
    autoplay
    loop
    preload="auto"
    volume="0.5"
  ></audio>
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
    justify-content: flex-start;
    padding: 0.5rem 2rem 2rem 2rem;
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

  /* Header */
  header {
    text-align: center;
    z-index: 1;
    margin-bottom: 1.5rem;
    margin-top: 0.5rem;
  }

  .subtitle {
    font-size: 1.2rem;
    color: #aaa;
    letter-spacing: 0.5em;
    text-transform: uppercase;
  }

  /* === HEADER LOGO (stacked layers) === */
  .logo-stack {
    position: relative;
    display: block;
    margin: 0 auto 0.5rem auto;
    width: 500px;
    max-width: 95%;
  }

  .logo-base {
    display: block;
    width: 100%;
    height: auto;
    filter: drop-shadow(0 0 15px rgba(255, 0, 0, 0.4));
  }

  .logo-animated {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
    mix-blend-mode: screen;
    pointer-events: none;
    -webkit-mask-image: radial-gradient(
      ellipse 85% 80% at center,
      black 40%,
      transparent 100%
    );
    mask-image: radial-gradient(
      ellipse 85% 80% at center,
      black 40%,
      transparent 100%
    );
  }

  /* === GRAPHIC SEPARATOR === */
  .graphic-separator {
    display: block;
    margin: 1.2rem auto 0 auto;
    width: 80%;
    max-width: 400px;
    height: auto;
    opacity: 0.7;
    mix-blend-mode: lighten;
    filter: drop-shadow(0 0 6px rgba(255, 0, 0, 0.3));
    transition:
      opacity 0.3s,
      filter 0.3s;
  }

  .graphic-separator:hover {
    opacity: 0.9;
    filter: drop-shadow(0 0 12px rgba(255, 0, 0, 0.6));
  }

  .history-separator {
    margin-top: 2.5rem;
    margin-bottom: -0.5rem;
  }

  /* Control Section */
  .control-section {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    z-index: 10;
    width: 100%;
    position: relative;
    margin-top: 1rem;
  }

  .ritual-inner-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  }

  .skull-icon {
    font-size: 3rem;
    margin-bottom: 0.5rem;
    display: block;
    filter: drop-shadow(0 0 10px rgba(255, 0, 0, 0.5));
  }

  .spinning {
    animation: spinSkull 1s linear infinite;
  }

  @keyframes spinSkull {
    to {
      transform: rotate(360deg);
    }
  }

  .pulse {
    animation: pulseSkull 1s infinite alternate;
  }

  @keyframes pulseSkull {
    from {
      transform: scale(1);
      opacity: 0.8;
    }
    to {
      transform: scale(1.2);
      opacity: 1;
      text-shadow: 0 0 20px #ff0000;
    }
  }

  .counter {
    font-size: 4rem;
    font-weight: 900;
    color: #ff0000;
    text-shadow: 0 0 20px #ff0000;
    line-height: 1;
  }

  /* === PENTAGRAM ANIMATION === */
  .pentagram-container {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .pentagram-overlay {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(calc(-50% - 10px), -50%);
    width: 250px;
    height: 250px;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 20;
    animation: pentagramFadeIn 0.5s ease-out;
    pointer-events: none;
  }

  .pentagram-gif {
    width: 120%;
    height: 120%;
    object-fit: cover;
    object-position: 48% 50%;
    mix-blend-mode: screen;
    filter: drop-shadow(0 0 25px rgba(255, 0, 0, 0.6));
    transition:
      filter 1s ease-in,
      opacity 1s ease-in;
    opacity: 1;
  }

  .pentagram-gif.blur-fade-out {
    filter: blur(15px) drop-shadow(0 0 40px rgba(255, 0, 0, 0.8));
    opacity: 0;
  }

  @keyframes pentagramFadeIn {
    from {
      opacity: 0;
      transform: translate(calc(-50% - 10px), -50%) scale(0.7);
    }
    to {
      opacity: 1;
      transform: translate(calc(-50% - 10px), -50%) scale(1);
    }
  }

  .label {
    font-size: 1rem;
    color: #aa0000;
    letter-spacing: 0.2em;
    margin-top: 0.5rem;
  }

  .carousel-wrapper {
    width: 100%;
    display: flex;
    justify-content: center;
    opacity: 1;
    transform: translateY(0);
    pointer-events: auto;
    margin-top: 2rem;
  }

  .carousel-wrapper.appearing {
    animation: carouselBlurIn 1s ease-out forwards;
  }

  @keyframes carouselBlurIn {
    from {
      opacity: 0;
      filter: blur(15px);
      transform: translateY(10px) scale(0.95);
    }
    to {
      opacity: 1;
      filter: blur(0px);
      transform: translateY(0) scale(1);
    }
  }

  /* Result Actions - Description and Button */
  .result-actions {
    margin-top: 2rem;
    z-index: 10;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    max-width: 600px;
    width: 100%;
  }

  .result-name {
    font-size: 2.5rem;
    color: #fff;
    font-family: "Cinzel", serif;
    margin-bottom: 1rem;
    text-shadow: 0 0 10px #ff0000;
  }

  .result-desc {
    margin-bottom: 2rem;
    padding: 1.5rem;
    border: 1px solid #440000;
  }

  .result-desc p {
    color: #ccc;
    font-size: 1.1rem;
    line-height: 1.5;
  }

  .accept-btn {
    background: transparent;
    border: 1px solid var(--tier-color, #ff0000);
    color: var(--tier-color, #ff0000);
    padding: 0.5rem 2rem;
    cursor: pointer;
    font-family: "Cinzel", serif;
    font-size: 1.5rem;
    transition: all 0.2s;
    text-transform: uppercase;
    letter-spacing: 2px;
  }

  .accept-btn:hover {
    background: var(--tier-color, #ff0000);
    color: #000;
    box-shadow: 0 0 20px var(--tier-color, #ff0000);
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
    align-items: center;
    padding: 0.5rem;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    color: #aaa;
  }

  .history-item span:first-child {
    color: var(--tier-color);
    margin-right: 1rem;
  }

  .history-name {
    flex: 1;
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
    bottom: calc(100% + 8px);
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
    max-width: 320px;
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
    bottom: calc(100% + 2px);
    transform: translateX(-50%);
    border: 6px solid transparent;
    border-top-color: var(--tier-color, #aa0000);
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

  .history-remove {
    background: none;
    border: 1px solid rgba(255, 0, 0, 0.3);
    color: #aa0000;
    cursor: pointer;
    font-size: 0.9rem;
    padding: 0.15rem 0.4rem;
    border-radius: 3px;
    transition: all 0.3s;
    margin-left: 0.5rem;
  }

  .history-remove:hover {
    background: rgba(255, 0, 0, 0.2);
    color: #ff4444;
    border-color: #ff4444;
  }

  /* === GRAPHIC BUTTONS === */
  .graphic-btn {
    position: relative;
    background: linear-gradient(
      180deg,
      rgba(60, 20, 20, 0.9) 0%,
      rgba(30, 8, 8, 0.95) 100%
    );
    border: 1px solid #551111;
    border-top-color: #772222;
    border-bottom-color: #330808;
    color: #ccc;
    padding: 0.7rem 1.8rem;
    text-decoration: none;
    transition: all 0.3s;
    display: inline-block;
    margin: 0 0.5rem;
    font-family: "Cinzel", serif;
    font-size: 0.85rem;
    letter-spacing: 1px;
    text-transform: uppercase;
    text-shadow: 0 1px 3px #000;
    box-shadow:
      0 2px 8px rgba(0, 0, 0, 0.5),
      inset 0 1px 0 rgba(255, 255, 255, 0.05);
    text-align: center;
  }

  .graphic-btn:hover {
    background: linear-gradient(
      180deg,
      rgba(100, 25, 25, 0.95) 0%,
      rgba(50, 12, 12, 0.95) 100%
    );
    border-color: #993333;
    color: #ff9966;
    box-shadow:
      0 0 15px rgba(255, 50, 0, 0.3),
      inset 0 1px 0 rgba(255, 255, 255, 0.1);
    transform: scale(1.03);
  }

  .graphic-btn:active {
    transform: scale(0.97);
  }

  .graphic-btn-red {
    background: linear-gradient(
      180deg,
      rgba(120, 15, 15, 0.95) 0%,
      rgba(60, 5, 5, 0.95) 100%
    );
    border-color: #882222;
    border-top-color: #aa3333;
    color: #ffccaa;
    padding: 1rem 2.5rem;
    font-size: 1.1rem;
    box-shadow:
      0 0 20px rgba(255, 0, 0, 0.2),
      inset 0 1px 0 rgba(255, 255, 255, 0.08);
  }

  .graphic-btn-red:hover {
    background: linear-gradient(
      180deg,
      rgba(160, 20, 20, 0.95) 0%,
      rgba(80, 8, 8, 0.95) 100%
    );
    border-color: #cc4444;
    color: #fff;
    box-shadow:
      0 0 30px rgba(255, 0, 0, 0.4),
      inset 0 1px 0 rgba(255, 255, 255, 0.15);
  }

  .nav-info {
    color: #888;
    margin-left: 1rem;
    font-size: 0.9rem;
  }

  /* === SPOTLIGHT OVERLAY === */
  .spotlight-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.85);
    z-index: 200;
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 2rem;
  }

  .spotlight-card {
    background: rgba(10, 5, 5, 0.98);
    border: 3px solid var(--tier-color);
    box-shadow:
      0 0 50px var(--tier-color),
      0 0 100px rgba(255, 0, 0, 0.3),
      inset 0 0 30px rgba(0, 0, 0, 0.8);
    padding: 3rem;
    text-align: center;
    max-width: 500px;
    width: 100%;
    animation: spotlightAppear 0.6s ease-out;
  }

  @keyframes spotlightAppear {
    from {
      transform: scale(0.5);
      opacity: 0;
    }
    to {
      transform: scale(1);
      opacity: 1;
    }
  }

  .spotlight-tier {
    color: var(--tier-color);
    font-size: 1rem;
    font-weight: bold;
    text-transform: uppercase;
    letter-spacing: 3px;
    margin-bottom: 1.5rem;
  }

  .spotlight-icon {
    width: 120px;
    height: 120px;
    margin: 0 auto 1.5rem;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .spotlight-icon img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    filter: drop-shadow(0 0 15px var(--tier-color));
  }

  .spotlight-icon .skull-char {
    font-size: 5rem;
  }

  .spotlight-name {
    font-family: "Cinzel", serif;
    font-size: 2.5rem;
    font-weight: bold;
    color: #fff;
    text-transform: uppercase;
    text-shadow: 0 0 20px var(--tier-color);
    margin-bottom: 1rem;
  }

  .spotlight-description {
    color: #aaa;
    font-size: 1.1rem;
    line-height: 1.6;
    margin-bottom: 2rem;
    padding: 0 1rem;
  }

  .next-curse-btn {
    border: none;
    color: #fff;
    padding: 1rem 2.5rem;
    cursor: pointer;
    font-family: "Cinzel", serif;
    font-size: 1.3rem;
    text-transform: uppercase;
    letter-spacing: 2px;
    transition: all 0.3s ease;
    text-shadow:
      0 0 8px rgba(0, 0, 0, 0.8),
      0 1px 3px #000;
    filter: drop-shadow(0 0 10px rgba(255, 0, 0, 0.4));
  }

  .next-curse-btn:hover {
    filter: drop-shadow(0 0 20px rgba(255, 0, 0, 0.7)) brightness(1.3);
    color: #ffddcc;
    transform: scale(1.05);
  }

  /* === MUTE BUTTON (inside nav) === */
  .mute-btn {
    font-size: 1.1rem;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  /* === NAV HIDDEN UNTIL SCROLL === */
  nav {
    opacity: 0;
    transform: translateY(20px);
    pointer-events: none;
    transition:
      opacity 0.4s ease,
      transform 0.4s ease;
  }

  nav.nav-visible {
    opacity: 1;
    transform: translateY(0);
    pointer-events: auto;
  }

  /* === MAP CAROUSEL OVERLAY === */
  .map-carousel-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.85);
    z-index: 150;
    display: flex;
    justify-content: center;
    align-items: center;
  }

  /* === MAP SPOTLIGHT === */
  .map-spotlight-card {
    max-width: 700px;
    padding: 0;
    overflow: hidden;
    border: 3px solid #aa3300;
    box-shadow:
      0 0 50px rgba(170, 51, 0, 0.6),
      0 0 100px rgba(255, 100, 0, 0.2),
      inset 0 0 30px rgba(0, 0, 0, 0.8);
  }

  .map-spotlight-image {
    position: relative;
    width: 100%;
    aspect-ratio: 16 / 9;
    overflow: hidden;
  }

  .map-spotlight-image img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .map-spotlight-name-overlay {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    height: 33.33%;
    background: linear-gradient(
      to top,
      rgba(0, 0, 0, 0.95) 0%,
      rgba(0, 0, 0, 0.7) 60%,
      transparent 100%
    );
    display: flex;
    align-items: flex-end;
    justify-content: center;
    padding-bottom: 1rem;
  }

  .map-spotlight-name {
    font-family: "Cinzel", serif;
    font-size: 2.5rem;
    font-weight: bold;
    color: #fff;
    text-transform: uppercase;
    text-shadow:
      0 0 20px #aa3300,
      0 0 40px rgba(170, 51, 0, 0.5);
    letter-spacing: 3px;
  }

  .map-spotlight-card .next-curse-btn {
    width: 100%;
    border-radius: 0;
    padding: 1.2rem 2rem;
    border-top: 2px solid #aa3300;
    background: rgba(10, 5, 5, 0.98);
  }

  /* === MAP DRAW BUTTON === */
  .map-draw-btn {
    font-size: 0.95rem;
    cursor: pointer;
  }

  .map-draw-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  /* === GREEN SCREEN BUTTON === */
  .green-screen-btn {
    font-size: 0.85rem;
    cursor: pointer;
    transition: all 0.3s;
  }

  .green-screen-btn.gs-active {
    background: linear-gradient(
      180deg,
      rgba(0, 180, 0, 0.9) 0%,
      rgba(0, 100, 0, 0.95) 100%
    ) !important;
    border-color: #00ff00 !important;
    color: #fff !important;
    box-shadow: 0 0 20px rgba(0, 255, 0, 0.4);
    animation: gsGlow 2s ease-in-out infinite alternate;
  }

  @keyframes gsGlow {
    from {
      box-shadow: 0 0 10px rgba(0, 255, 0, 0.3);
    }
    to {
      box-shadow: 0 0 25px rgba(0, 255, 0, 0.6);
    }
  }
</style>
