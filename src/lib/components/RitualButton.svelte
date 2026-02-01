<script lang="ts">
    import { onMount } from "svelte";
    import { gsap } from "gsap";

    export let clicks = 0;
    export let threshold = 10;
    export let disabled = false;
    export let drawing = false;

    let pathLength = 0;
    let pentagramPath: SVGPathElement;

    $: progress = Math.min(clicks / threshold, 1);
    $: isComplete = progress >= 1;
    $: dashOffset = pathLength * (1 - progress);

    onMount(() => {
        if (pentagramPath) {
            pathLength = pentagramPath.getTotalLength();
            // Set initial state
            gsap.set(pentagramPath, {
                strokeDasharray: pathLength,
                strokeDashoffset: pathLength,
            });
        }
    });

    // Animate stroke when progress changes
    $: if (pentagramPath) {
        gsap.to(pentagramPath, {
            strokeDashoffset: dashOffset,
            duration: 0.3,
            ease: "power2.out",
        });
    }
</script>

<button
    class="ritual-btn"
    class:disabled
    class:ignited={isComplete}
    class:drawing
    on:click
    {disabled}
>
    <div class="pentagram-container">
        <svg viewBox="0 0 100 100" class="pentagram-svg">
            <!-- Background Pentagram (faint) -->
            <path d="M50 5 L80 90 L5 35 L95 35 L20 90 Z" class="bg-path" />

            <!-- Foreground Animated Pentagram -->
            <path
                bind:this={pentagramPath}
                d="M50 5 L80 90 L5 35 L95 35 L20 90 Z"
                class="fg-path"
            />
        </svg>

        <div class="content">
            <slot />
        </div>

        <!-- Ignite Effects -->
        {#if isComplete || drawing}
            <div class="flames-container">
                <div class="fire"></div>
                <div class="fire"></div>
                <div class="fire"></div>
            </div>
            <div class="glow-ring"></div>
        {/if}
    </div>
</button>

<style>
    .ritual-btn {
        width: 250px;
        height: 250px;
        border-radius: 50%;
        background: radial-gradient(circle, #1a0505 0%, #000000 100%);
        border: 4px solid #330000;
        cursor: pointer;
        position: relative;
        padding: 0;
        transition:
            transform 0.2s,
            box-shadow 0.3s;
        overflow: hidden;
        display: flex;
        justify-content: center;
        align-items: center;
    }

    .ritual-btn:hover:not(:disabled) {
        transform: scale(1.05);
        border-color: #660000;
        box-shadow: 0 0 30px rgba(139, 0, 0, 0.4);
    }

    .ritual-btn:active:not(:disabled) {
        transform: scale(0.95);
    }

    .ritual-btn.disabled {
        cursor: not-allowed;
        opacity: 0.8;
    }

    .ritual-btn.drawing {
        animation: spin 3s linear infinite;
        border-color: #ff6600;
        box-shadow: 0 0 50px rgba(255, 100, 0, 0.6);
    }

    @keyframes spin {
        100% {
            transform: rotate(360deg) scale(1.1);
        }
    }

    .pentagram-container {
        width: 100%;
        height: 100%;
        position: relative;
        display: flex;
        justify-content: center;
        align-items: center;
    }

    .pentagram-svg {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        width: 80%;
        height: 80%;
        /* Rotate so top point is up - the points calculation assumed correct orientation but checking visual */
        /* M50 5 is top center. Correct. */
    }

    .bg-path {
        fill: none;
        stroke: #330000;
        stroke-width: 2;
        opacity: 0.5;
    }

    .fg-path {
        fill: none;
        stroke: #ff0000;
        stroke-width: 3;
        stroke-linecap: round;
        stroke-linejoin: round;
        filter: drop-shadow(0 0 5px #ff0000);
    }

    .content {
        position: relative;
        z-index: 10;
        pointer-events: none; /* Let clicks pass to button */
    }

    /* Ignite / Complete State */
    .ritual-btn.ignited .fg-path {
        stroke: #ff3300;
        filter: drop-shadow(0 0 10px #ff3300);
        /* Fill it on completion? No, keeping it as a rune usually looks better */
    }

    .ritual-btn.ignited .pentagram-svg {
        animation: pulse 1s ease-in-out infinite alternate;
    }

    @keyframes pulse {
        from {
            transform: translate(-50%, -50%) scale(1);
            filter: brightness(1);
        }
        to {
            transform: translate(-50%, -50%) scale(1.05);
            filter: brightness(1.5);
        }
    }

    /* Flames */
    .flames-container {
        position: absolute;
        bottom: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        mix-blend-mode: screen;
    }

    .fire {
        position: absolute;
        bottom: 10%;
        left: 50%;
        width: 60%;
        height: 60%;
        background: radial-gradient(
            ellipse at center,
            rgba(255, 100, 0, 0.5) 0%,
            transparent 70%
        );
        transform: translateX(-50%);
        filter: blur(10px);
        animation: flame flickering 0.5s infinite alternate;
        border-radius: 50% 50% 0 0;
    }

    .fire:nth-child(2) {
        width: 40%;
        height: 80%;
        background: rgba(255, 50, 0, 0.3);
        animation-duration: 0.7s;
        animation-delay: 0.1s;
    }

    @keyframes flame {
        0% {
            transform: translateX(-50%) scaleY(1) skewX(0deg);
            opacity: 0.6;
        }
        50% {
            transform: translateX(-51%) scaleY(1.1) skewX(-2deg);
            opacity: 0.8;
        }
        100% {
            transform: translateX(-49%) scaleY(1.05) skewX(2deg);
            opacity: 0.6;
        }
    }
</style>
