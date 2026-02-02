<script lang="ts">
    import { onMount } from "svelte";

    let videoElement: HTMLVideoElement;
    let loaded = false;

    onMount(() => {
        if (videoElement) {
            videoElement.addEventListener("loadeddata", () => {
                loaded = true;
            });

            // Ensure video keeps playing even after DOM changes
            const ensurePlayback = () => {
                if (videoElement && videoElement.paused) {
                    videoElement.play().catch(() => {});
                }
            };

            // Check periodically that video is playing
            const interval = setInterval(ensurePlayback, 1000);

            return () => clearInterval(interval);
        }
    });
</script>

<div class="video-container" class:loaded>
    <div class="overlay"></div>
    <div class="scanlines"></div>
    <div class="vignette"></div>

    <!-- Fallback background color while loading -->
    <div class="placeholder"></div>

    <video
        bind:this={videoElement}
        autoplay
        muted
        loop
        playsinline
        poster="/video/quake_poster.jpg"
        class="bg-video"
    >
        <source src="/video/quake_bg.mp4" type="video/mp4" />
        Your browser does not support the video tag.
    </video>
</div>

<style>
    .video-container {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100vh;
        z-index: -1;
        overflow: hidden;
        background: #000;
    }

    .bg-video {
        position: absolute;
        top: 50%;
        left: 50%;
        min-width: 100%;
        min-height: 100%;
        width: auto;
        height: auto;
        transform: translate(-50%, -50%);
        object-fit: cover;
        opacity: 0;
        transition: opacity 1.5s ease-in-out;
    }

    .loaded .bg-video {
        opacity: 0.6; /* Adjust opacity to blend with background */
    }

    .overlay {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: linear-gradient(
            135deg,
            rgba(20, 0, 0, 0.8) 0%,
            rgba(60, 0, 0, 0.4) 50%,
            rgba(20, 0, 0, 0.8) 100%
        );
        mix-blend-mode: multiply;
        z-index: 1;
    }

    .scanlines {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: linear-gradient(
            to bottom,
            rgba(255, 255, 255, 0),
            rgba(255, 255, 255, 0) 50%,
            rgba(0, 0, 0, 0.2) 50%,
            rgba(0, 0, 0, 0.2)
        );
        background-size: 100% 4px;
        z-index: 2;
        pointer-events: none;
        opacity: 0.3;
    }

    .vignette {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: radial-gradient(
            circle,
            rgba(0, 0, 0, 0) 60%,
            rgba(0, 0, 0, 0.8) 100%
        );
        z-index: 2;
        pointer-events: none;
    }

    .placeholder {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: #0a0000;
    }
</style>
