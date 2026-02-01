<script lang="ts">
    import "../lib/styles/glitch.css";
    import VideoBackground from "$lib/components/VideoBackground.svelte";
</script>

<VideoBackground />
<div class="app-content">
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

    .app-content {
        position: relative;
        z-index: 10;
        min-height: 100vh;
    }
</style>
