<script lang="ts">
    import "../lib/styles/glitch.css";
    import VideoBackground from "$lib/components/VideoBackground.svelte";
    import { greenScreenActive } from "$lib/greenScreenStore";
</script>

{#if !$greenScreenActive}
    <VideoBackground />
{/if}
<div class="app-content" class:green-screen={$greenScreenActive}>
    <slot />
</div>

<style>
    :global(body) {
        margin: 0;
        padding: 0;
        background: #000;
        color: #fff;
        font-family: "Segoe UI", Tahoma, Geneva, Verdana, sans-serif;
        overflow-x: hidden;
    }

    :global(body.green-screen-body) {
        background: #00ff00 !important;
    }

    .app-content {
        position: relative;
        z-index: 10;
        min-height: 100vh;
    }

    .app-content.green-screen {
        background: #00ff00;
    }
</style>
