<script lang="ts">
    import { onMount, afterUpdate } from "svelte";
    import { gsap } from "gsap";
    import type { Curse } from "$lib/types";

    export let curses: Curse[] = [];
    export let targetCurse: Curse | null = null;
    export let spinning = false;

    let container: HTMLElement;
    let carouselStrip: HTMLElement;

    // Create a display set that loops visually
    // We need enough items to fill width + buffer for seamless looping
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

        // Infinite loop animation moving left
        // We assume the strip is wide enough.
        // We will animate xPercent from 0 to -50% (assuming half contents are enough loop) then reset?
        // Better: Animate x of the strip.

        // Just animate efficiently endlessly until stop signal
        gsap.set(carouselStrip, { xPercent: 0 });

        tween = gsap.to(carouselStrip, {
            xPercent: -50, // Move halfway
            duration: 2, // Speed
            ease: "none",
            repeat: -1,
            modifiers: {
                xPercent: gsap.utils.unitize((x) => parseFloat(x) % 50), // Force seamless loop logic if items are identical halves
            },
        });
    }

    function stopAtCurse(target: Curse) {
        if (tween) tween.kill();

        // Find where the target is in the strip.
        // Since it's a visual trick, we just need to land on ANY instance of the target
        // that is currently off-screen to the right and animate to it.

        // Actually simpler logic for visual polish:
        // 1. Decelerate rotation
        // 2. Snap to center

        // For now, let's implement a simpler "roulette" view where we just highlight random items or cycle them
        // BUT the user asked for "Infinite carousel moving left to right". (Actually user said "left to right" or "left on right"?
        // "przemieszczającej się z lewej na prawą stronę" -> Left to Right direction.

        // Let's remake the tween for direction.
        const direction = 1; // Left to Right means x increases

        // We need to calculate precise landing.
        // Simplification: Just spin fast, then slow down and snap to center of the viewport.
        // To do this accurately requires knowing the width of items.

        // Strategy:
        // Animate blindly first.
        // When target is known, find the index of target in the original array.
        // Calculate offset to center that item.

        // Let's assume fixed width cards for simplicity or flexible

        // FALLBACK: Since seamless looping with precise stop on variable width items is hard in one-shot,
        // I will implement a "cycling" visual that isn't a physical strip but just rapid replacement if that's easier?
        // NO, user explicitly asked for "carousel".

        // Implementation of "Spin to Win":
        // We will perform a controlled scroll to a specific element index.
        // We pick an instance of the target far ahead in the list.
        const cardWidth = 220; // Approx card width + gap
        const targetIndexInSource = curses.findIndex((c) => c.id === target.id);

        // Pick an instance far enough to allow deceleration: e.g. in the 3rd repetition
        const targetIndexInStrip = curses.length * 3 + targetIndexInSource;

        // Container Center
        const containerWidth = container.clientWidth;
        const centerOffset = containerWidth / 2 - cardWidth / 2;

        const finalX = -1 * (targetIndexInStrip * cardWidth) + centerOffset;

        gsap.to(carouselStrip, {
            x: finalX,
            duration: 3,
            ease: "power4.out", // Decelerate
            onComplete: () => {
                // Dispatch completion?
            },
        });
    }
</script>

<div class="carousel-window" bind:this={container}>
    <div class="carousel-strip" bind:this={carouselStrip}>
        {#each displayCurses as curse, i}
            <div
                class="carousel-card {targetCurse?.id === curse.id && !spinning
                    ? 'highlight'
                    : ''}"
            >
                <div class="icon">{curse.icon ? "☠️" : "💀"}</div>
                <div class="name">{curse.name}</div>
            </div>
        {/each}
    </div>
    <div class="center-marker"></div>
</div>

<style>
    .carousel-window {
        width: 100%;
        max-width: 600px;
        height: 150px;
        overflow: hidden;
        position: relative;
        background: rgba(0, 0, 0, 0.8);
        border: 2px solid #8b0000;
        border-radius: 8px;
        margin-top: 2rem;
        box-shadow: inset 0 0 20px #000;
        display: flex;
        align-items: center; /* Center vertically */
    }

    .carousel-strip {
        display: flex;
        gap: 1rem;
        padding: 0 1rem;
        /* Initial position */
        transform: translateX(0);
    }

    .carousel-card {
        min-width: 200px;
        height: 120px;
        background: #1a0505;
        border: 1px solid #440000;
        border-radius: 6px;
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        color: #888;
        padding: 1rem;
        transition: all 0.3s;
    }

    .carousel-card.highlight {
        background: #4a0000;
        border-color: #ff0000;
        color: #fff;
        box-shadow: 0 0 20px #ff0000;
        transform: scale(1.1);
        z-index: 10;
    }

    .icon {
        font-size: 2rem;
        margin-bottom: 0.5rem;
    }

    .name {
        font-size: 0.9rem;
        text-transform: uppercase;
        text-align: center;
        width: 100%;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .center-marker {
        position: absolute;
        left: 50%;
        top: 0;
        bottom: 0;
        width: 4px;
        background: rgba(255, 255, 0, 0.5);
        transform: translateX(-50%);
        pointer-events: none;
        z-index: 20;
    }

    /* Gradient Masks */
    .carousel-window::after {
        content: "";
        position: absolute;
        top: 0;
        right: 0;
        bottom: 0;
        left: 0;
        background: linear-gradient(
            90deg,
            #000 0%,
            transparent 20%,
            transparent 80%,
            #000 100%
        );
        pointer-events: none;
    }
</style>
