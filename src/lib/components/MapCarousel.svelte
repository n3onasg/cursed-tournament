<script lang="ts">
    import { onMount, createEventDispatcher } from "svelte";
    import { gsap } from "gsap";
    import type { GameMap } from "$lib/mapStore";

    const dispatch = createEventDispatcher();

    export let maps: GameMap[] = [];
    export let targetMap: GameMap | null = null;
    export let spinning = false;

    let container: HTMLElement;
    let carouselStrip: HTMLElement;
    let isBlurred = false;

    // Create a display set that loops visually
    $: displayMaps = [...maps, ...maps, ...maps, ...maps, ...maps];

    let tween: gsap.core.Tween;

    $: if (spinning && carouselStrip) {
        startSpinning();
    }

    $: if (targetMap && carouselStrip && spinning) {
        stopAtMap(targetMap);
    }

    function startSpinning() {
        if (tween) tween.kill();
        isBlurred = true;

        gsap.set(carouselStrip, { xPercent: 0 });

        tween = gsap.to(carouselStrip, {
            xPercent: -50,
            duration: 4,
            ease: "none",
            repeat: -1,
            modifiers: {
                xPercent: gsap.utils.unitize((x) => parseFloat(x) % 50),
            },
        });
    }

    function stopAtMap(target: GameMap) {
        if (tween) tween.kill();

        const cardWidth = 300; // 16:9 cards are wider
        const targetIndexInSource = maps.findIndex(
            (m) => m.name === target.name,
        );

        const stripWidth = carouselStrip.scrollWidth;
        const currentX = gsap.getProperty(carouselStrip, "x") as number;
        const currentXPercent = gsap.getProperty(
            carouselStrip,
            "xPercent",
        ) as number;

        const totalCurrentX = currentX + (currentXPercent / 100) * stripWidth;
        gsap.set(carouselStrip, { xPercent: 0, x: totalCurrentX });

        const containerWidth = container.clientWidth;
        const centerOffset = containerWidth / 2 - cardWidth / 2;

        const targetIndexInStrip = maps.length * 2 + targetIndexInSource;
        const targetX = -1 * (targetIndexInStrip * cardWidth) + centerOffset;

        let distanceToTarget = targetX - totalCurrentX;

        if (distanceToTarget > 0) {
            distanceToTarget -= maps.length * cardWidth;
        }

        if (Math.abs(distanceToTarget) < maps.length * cardWidth) {
            distanceToTarget -= maps.length * cardWidth;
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
</script>

<div class="carousel-window" bind:this={container}>
    <div
        class="carousel-strip"
        class:blurred={isBlurred}
        bind:this={carouselStrip}
    >
        {#each displayMaps as map, i}
            <div class="carousel-card-wrap">
                <div class="mini-map-card">
                    <div class="card-border"></div>
                    <div class="mini-map-image">
                        <img src={map.image} alt={map.name} />
                    </div>
                    <div class="mini-map-name">{map.name}</div>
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
        height: 200px;
        overflow: hidden;
        position: relative;
        margin-left: calc(-50vw + 50%);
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
        transform: translateX(0);
        transition: filter 0.3s ease;
    }

    .carousel-strip.blurred {
        filter: blur(3px);
    }

    .carousel-card-wrap {
        width: 300px;
        height: 180px;
        display: flex;
        justify-content: center;
        align-items: center;
        flex-shrink: 0;
        padding: 8px;
    }

    .mini-map-card {
        width: 100%;
        height: 100%;
        background: rgba(10, 5, 5, 0.95);
        border: 2px solid #aa3300;
        box-shadow:
            0 0 15px rgba(0, 0, 0, 0.8),
            inset 0 0 20px rgba(0, 0, 0, 0.5);
        display: flex;
        flex-direction: column;
        position: relative;
        overflow: hidden;
        border-radius: 4px;
    }

    .mini-map-image {
        flex: 1;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: center;
    }

    .mini-map-image img {
        width: 100%;
        height: 100%;
        object-fit: cover;
    }

    .mini-map-name {
        color: #fff;
        font-family: "Cinzel", serif;
        font-size: 0.75rem;
        font-weight: bold;
        text-transform: uppercase;
        text-align: center;
        padding: 0.3rem 0.5rem;
        background: rgba(0, 0, 0, 0.85);
        text-shadow: 0 0 5px #aa3300;
        letter-spacing: 1px;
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
