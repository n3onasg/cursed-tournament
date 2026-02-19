<script lang="ts">
    import { onMount, onDestroy } from "svelte";

    let videoElement: HTMLVideoElement;
    let loaded = false;
    let cleanupFns: (() => void)[] = [];

    function tryPlay() {
        if (!videoElement) return;
        videoElement.play().catch(() => {
            // If play fails, try resetting src as last resort
            setTimeout(() => {
                if (videoElement && videoElement.paused) {
                    videoElement.load();
                    videoElement.play().catch(() => {});
                }
            }, 500);
        });
    }

    function ensurePlayback() {
        if (!videoElement) return;

        // Video is paused — restart it
        if (videoElement.paused) {
            tryPlay();
            return;
        }

        // Video reports playing but readyState is too low (stuck/buffering)
        if (videoElement.readyState < 2) {
            tryPlay();
            return;
        }

        // Video somehow lost currentTime progression (frozen)
        // We track this with a data attribute
        const lastTime = parseFloat(videoElement.dataset.lastTime || "0");
        const now = videoElement.currentTime;
        if (
            Math.abs(now - lastTime) < 0.01 &&
            !videoElement.paused &&
            !videoElement.ended
        ) {
            // Time hasn't moved in 2 seconds — video is frozen
            videoElement.currentTime = videoElement.currentTime + 0.1;
            tryPlay();
        }
        videoElement.dataset.lastTime = String(now);
    }

    onMount(() => {
        if (!videoElement) return;

        // Mark as loaded when video data is ready
        const onLoaded = () => {
            loaded = true;
        };
        videoElement.addEventListener("loadeddata", onLoaded);
        cleanupFns.push(() =>
            videoElement?.removeEventListener("loadeddata", onLoaded),
        );

        // If already loaded (cached), set immediately
        if (videoElement.readyState >= 2) {
            loaded = true;
        }

        // Recovery events — restart on stall/error
        const onStalled = () => {
            tryPlay();
        };
        const onError = () => {
            setTimeout(() => {
                if (videoElement) {
                    videoElement.load();
                    videoElement.play().catch(() => {});
                    loaded = true; // Keep visible
                }
            }, 1000);
        };
        const onEnded = () => {
            tryPlay();
        }; // Shouldn't happen with loop, but safety net
        const onSuspend = () => {
            // Browser suspended download — try resuming after delay
            setTimeout(() => {
                tryPlay();
            }, 300);
        };

        videoElement.addEventListener("stalled", onStalled);
        videoElement.addEventListener("error", onError);
        videoElement.addEventListener("ended", onEnded);
        videoElement.addEventListener("suspend", onSuspend);
        cleanupFns.push(() => {
            videoElement?.removeEventListener("stalled", onStalled);
            videoElement?.removeEventListener("error", onError);
            videoElement?.removeEventListener("ended", onEnded);
            videoElement?.removeEventListener("suspend", onSuspend);
        });

        // Visibility change — resume when tab becomes visible again
        const onVisibility = () => {
            if (document.visibilityState === "visible") {
                tryPlay();
            }
        };
        document.addEventListener("visibilitychange", onVisibility);
        cleanupFns.push(() =>
            document.removeEventListener("visibilitychange", onVisibility),
        );

        // Periodic watchdog — every 2 seconds
        const interval = setInterval(ensurePlayback, 2000);
        cleanupFns.push(() => clearInterval(interval));

        // Initial play attempt
        tryPlay();
    });

    onDestroy(() => {
        cleanupFns.forEach((fn) => fn());
        cleanupFns = [];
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
        top: 0;
        left: 50%;
        transform: translateX(-50%);
        height: 100%;
        width: auto;
        min-width: 100%;
        object-fit: cover;
        object-position: center center;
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
