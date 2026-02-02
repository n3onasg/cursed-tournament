<script lang="ts">
    import { onMount, afterUpdate, createEventDispatcher } from "svelte";
    import { gsap } from "gsap";
    import type { Curse } from "$lib/types";
    import { tierNames, tierColors } from "$lib/types";

    const dispatch = createEventDispatcher();

    export let curses: Curse[] = [];
    export let targetCurse: Curse | null = null;
    export let spinning = false;

    let container: HTMLElement;
    let carouselStrip: HTMLElement;
    let isBlurred = false;

    // Create a display set that loops visually
    $: displayCurses = [...curses, ...curses, ...curses, ...curses, ...curses];

    let tween: gsap.core.Tween;

    $: if (spinning && carouselStrip) {
        startSpinning();
    }

    $: if (targetCurse && carouselStrip && spinning) {
        stopAtCurse(targetCurse);
    }

    function startSpinning() {
        if (tween) tween.kill();
        isBlurred = true;

        // Infinite loop animation moving left - SLOWER
        gsap.set(carouselStrip, { xPercent: 0 });

        tween = gsap.to(carouselStrip, {
            xPercent: -50,
            duration: 4, // Slower spin
            ease: "none",
            repeat: -1,
            modifiers: {
                xPercent: gsap.utils.unitize((x) => parseFloat(x) % 50),
            },
        });
    }

    function stopAtCurse(target: Curse) {
        if (tween) tween.kill();

        const cardWidth = 240;
        const targetIndexInSource = curses.findIndex((c) => c.id === target.id);

        // Get current position
        const stripWidth = carouselStrip.scrollWidth;
        const currentX = gsap.getProperty(carouselStrip, "x") as number;
        const currentXPercent = gsap.getProperty(
            carouselStrip,
            "xPercent",
        ) as number;

        // Convert xPercent to pixels and add to x
        const totalCurrentX = currentX + (currentXPercent / 100) * stripWidth;

        // Reset xPercent and set current position as x
        gsap.set(carouselStrip, { xPercent: 0, x: totalCurrentX });

        const containerWidth = container.clientWidth;
        const centerOffset = containerWidth / 2 - cardWidth / 2;

        // Find target position - we want to land on the 3rd set of curses
        const targetIndexInStrip = curses.length * 2 + targetIndexInSource;
        const targetX = -1 * (targetIndexInStrip * cardWidth) + centerOffset;

        // Calculate how much more we need to travel (always move left/negative)
        let distanceToTarget = targetX - totalCurrentX;

        // If we're already past the target, add another full loop
        if (distanceToTarget > 0) {
            distanceToTarget -= curses.length * cardWidth;
        }

        // Ensure we travel at least one full set for dramatic effect
        if (Math.abs(distanceToTarget) < curses.length * cardWidth) {
            distanceToTarget -= curses.length * cardWidth;
        }

        const finalX = totalCurrentX + distanceToTarget;

        gsap.to(carouselStrip, {
            x: finalX,
            duration: 3,
            ease: "power4.out",
            onComplete: () => {
                isBlurred = false;
                dispatch("complete");
            },
        });
    }

    function getTierColor(tier: number): string {
        return tierColors[tier] || "#ffffff";
    }
</script>

<div class="carousel-window" bind:this={container}>
    <div
        class="carousel-strip"
        class:blurred={isBlurred}
        bind:this={carouselStrip}
    >
        {#each displayCurses as curse, i}
            <div class="carousel-card-wrap">
                <!-- Mini Curse Card Style -->
                <div
                    class="mini-curse-card"
                    style="--tier-color: {getTierColor(curse.tier)}"
                >
                    <div class="card-border"></div>
                    <div class="mini-tier">
                        💀 {tierNames[curse.tier]} 💀
                    </div>
                    <div class="mini-icon">
                        {#if curse.icon}
                            <img src={curse.icon} alt={curse.name} />
                        {:else}
                            <span class="skull-char">💀</span>
                        {/if}
                    </div>
                    <div class="mini-name glitch-text">{curse.name}</div>
                </div>
            </div>
        {/each}
    </div>
    <div class="center-marker"></div>
</div>

<style>
    .carousel-window {
        width: 100vw;
        max-width: none;
        height: 280px;
        overflow: hidden;
        position: relative;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(0, 0, 0, 0.6);
        border-top: 2px solid #330000;
        border-bottom: 2px solid #330000;
        margin-top: 2rem;
        display: flex;
        align-items: center;
        mask-image: linear-gradient(
            90deg,
            transparent 0%,
            black 5%,
            black 95%,
            transparent 100%
        );
        flex-shrink: 0;
    }

    .carousel-strip {
        display: flex;
        /* No gap, padding handled by wrap */
        transform: translateX(0);
        transition: filter 0.3s ease;
    }

    .carousel-strip.blurred {
        filter: blur(3px);
    }

    .carousel-card-wrap {
        width: 240px; /* Fixed width for calculations */
        height: 240px;
        display: flex;
        justify-content: center;
        align-items: center;
        flex-shrink: 0;
        padding: 10px;
    }

    .mini-curse-card {
        width: 100%;
        height: 100%;
        background: rgba(10, 5, 5, 0.95);
        border: 2px solid var(--tier-color);
        box-shadow:
            0 0 15px rgba(0, 0, 0, 0.8),
            inset 0 0 20px rgba(0, 0, 0, 0.5);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 1rem;
        position: relative;
        text-align: center;
    }

    .mini-tier {
        color: var(--tier-color);
        font-size: 0.7rem;
        font-weight: bold;
        text-transform: uppercase;
        margin-bottom: 0.5rem;
        letter-spacing: 1px;
    }

    .mini-icon {
        width: 60px;
        height: 60px;
        margin-bottom: 0.5rem;
        display: flex;
        align-items: center;
        justify-content: center;
    }

    .mini-icon img {
        width: 100%;
        height: 100%;
        object-fit: contain;
        filter: drop-shadow(0 0 5px var(--tier-color));
    }

    .skull-char {
        font-size: 3rem;
        line-height: 1;
    }

    .mini-name {
        color: #fff;
        font-family: "Cinzel", serif;
        font-size: 1rem;
        font-weight: bold;
        text-transform: uppercase;
        line-height: 1.2;
        text-shadow: 0 0 5px var(--tier-color);
        word-break: break-word;
    }

    .center-marker {
        position: absolute;
        left: 50%;
        top: 0;
        bottom: 0;
        width: 4px;
        background: linear-gradient(
            to bottom,
            transparent,
            #ffcc00,
            transparent
        );
        transform: translateX(-50%);
        pointer-events: none;
        z-index: 20;
        box-shadow: 0 0 20px #ffcc00;
    }
</style>
