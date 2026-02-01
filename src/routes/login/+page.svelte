<script lang="ts">
    import { createBrowserClient } from "@supabase/ssr";
    import {
        PUBLIC_SUPABASE_URL,
        PUBLIC_SUPABASE_ANON_KEY,
    } from "$env/static/public";
    import { goto } from "$app/navigation";

    let email = "";
    let password = "";
    let loading = false;
    let error = "";

    const supabase = createBrowserClient(
        PUBLIC_SUPABASE_URL,
        PUBLIC_SUPABASE_ANON_KEY,
    );

    async function handleLogin() {
        loading = true;
        error = "";

        const { error: authError } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        if (authError) {
            error = authError.message;
            loading = false;
            return;
        }

        goto("/");
    }
</script>

<svelte:head>
    <title>Login - Cursed Tournament</title>
    <link
        href="https://fonts.googleapis.com/css2?family=Creepster&family=Metal+Mania&display=swap"
        rel="stylesheet"
    />
</svelte:head>

<div class="login-container">
    <!-- Blood drips from top -->
    <div class="blood-drips">
        {#each Array(12) as _, i}
            <div
                class="drip"
                style="left: {i * 8 +
                    Math.random() * 4}%; animation-delay: {Math.random() *
                    3}s; height: {50 + Math.random() * 100}px;"
            ></div>
        {/each}
    </div>

    <div class="login-box">
        <div class="skull-icon">💀</div>
        <h1 class="title">CURSED TOURNAMENT</h1>
        <p class="subtitle">Enter the Arena</p>

        {#if error}
            <div class="error-message">
                ⚠️ {error}
            </div>
        {/if}

        <form on:submit|preventDefault={handleLogin}>
            <div class="input-group">
                <label for="email">📧 Email</label>
                <input
                    id="email"
                    type="email"
                    bind:value={email}
                    placeholder="warrior@arena.com"
                    required
                    disabled={loading}
                />
            </div>

            <div class="input-group">
                <label for="password">🔐 Password</label>
                <input
                    id="password"
                    type="password"
                    bind:value={password}
                    placeholder="••••••••"
                    required
                    disabled={loading}
                />
            </div>

            <button type="submit" class="login-btn" disabled={loading}>
                {#if loading}
                    <span class="spinner"></span> ENTERING...
                {:else}
                    ⚔️ ENTER ARENA ⚔️
                {/if}
            </button>
        </form>
    </div>

    <!-- Floating skulls -->
    <div class="floating-skulls">
        {#each Array(5) as _, i}
            <div
                class="skull"
                style="left: {10 + i * 20}%; animation-delay: {i * 0.5}s;"
            >
                💀
            </div>
        {/each}
    </div>
</div>

<style>
    :global(body) {
        margin: 0;
        padding: 0;
        background: #0a0a0a;
    }

    .login-container {
        min-height: 100vh;
        display: flex;
        justify-content: center;
        align-items: center;
        background: radial-gradient(ellipse at center, #1a0505 0%, #0a0a0a 70%),
            url("data:image/svg+xml,%3Csvg viewBox='0 0 100 100' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' /%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.05'/%3E%3C/svg%3E");
        position: relative;
        overflow: hidden;
    }

    .blood-drips {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 200px;
        pointer-events: none;
    }

    .drip {
        position: absolute;
        top: 0;
        width: 8px;
        background: linear-gradient(to bottom, #8b0000, #4a0000);
        border-radius: 0 0 50% 50%;
        animation: drip 4s infinite ease-in;
        box-shadow: 0 0 10px rgba(139, 0, 0, 0.5);
    }

    @keyframes drip {
        0%,
        100% {
            transform: scaleY(0.3);
            opacity: 0.7;
        }
        50% {
            transform: scaleY(1);
            opacity: 1;
        }
    }

    .login-box {
        background: linear-gradient(
            145deg,
            rgba(20, 5, 5, 0.95),
            rgba(10, 0, 0, 0.98)
        );
        border: 2px solid #8b0000;
        border-radius: 20px;
        padding: 3rem;
        width: 100%;
        max-width: 400px;
        box-shadow:
            0 0 50px rgba(139, 0, 0, 0.3),
            inset 0 0 30px rgba(0, 0, 0, 0.5);
        position: relative;
        z-index: 10;
    }

    .skull-icon {
        font-size: 4rem;
        text-align: center;
        margin-bottom: 1rem;
        filter: drop-shadow(0 0 20px rgba(139, 0, 0, 0.8));
        animation: pulse-skull 2s infinite;
    }

    @keyframes pulse-skull {
        0%,
        100% {
            transform: scale(1);
        }
        50% {
            transform: scale(1.1);
        }
    }

    .title {
        font-family: "Metal Mania", "Creepster", cursive;
        font-size: 2.5rem;
        text-align: center;
        color: #ff3333;
        text-shadow:
            0 0 10px #ff0000,
            0 0 20px #8b0000,
            2px 2px 0 #4a0000;
        margin: 0;
        letter-spacing: 2px;
    }

    .subtitle {
        text-align: center;
        color: #888;
        font-family: "Metal Mania", sans-serif;
        font-size: 1.1rem;
        margin-top: 0.5rem;
        margin-bottom: 2rem;
    }

    .error-message {
        background: rgba(139, 0, 0, 0.3);
        border: 1px solid #ff3333;
        border-radius: 8px;
        padding: 0.75rem 1rem;
        color: #ff6666;
        margin-bottom: 1.5rem;
        text-align: center;
    }

    .input-group {
        margin-bottom: 1.5rem;
    }

    .input-group label {
        display: block;
        color: #cc9999;
        margin-bottom: 0.5rem;
        font-size: 0.9rem;
        font-family: "Metal Mania", sans-serif;
    }

    .input-group input {
        width: 100%;
        padding: 1rem;
        background: rgba(0, 0, 0, 0.6);
        border: 2px solid #4a0000;
        border-radius: 10px;
        color: #fff;
        font-size: 1rem;
        transition: all 0.3s ease;
        box-sizing: border-box;
    }

    .input-group input:focus {
        outline: none;
        border-color: #ff3333;
        box-shadow: 0 0 15px rgba(255, 0, 0, 0.3);
    }

    .input-group input::placeholder {
        color: #555;
    }

    .login-btn {
        width: 100%;
        padding: 1rem 2rem;
        background: linear-gradient(145deg, #8b0000, #4a0000);
        border: 2px solid #ff3333;
        border-radius: 10px;
        color: #fff;
        font-family: "Metal Mania", cursive;
        font-size: 1.3rem;
        cursor: pointer;
        transition: all 0.3s ease;
        text-shadow: 0 0 10px rgba(255, 0, 0, 0.5);
        margin-top: 1rem;
    }

    .login-btn:hover:not(:disabled) {
        background: linear-gradient(145deg, #a00000, #6a0000);
        box-shadow: 0 0 30px rgba(255, 0, 0, 0.5);
        transform: translateY(-2px);
    }

    .login-btn:disabled {
        opacity: 0.7;
        cursor: not-allowed;
    }

    .spinner {
        display: inline-block;
        width: 16px;
        height: 16px;
        border: 2px solid transparent;
        border-top-color: #fff;
        border-radius: 50%;
        animation: spin 0.8s linear infinite;
    }

    @keyframes spin {
        to {
            transform: rotate(360deg);
        }
    }

    .floating-skulls {
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        pointer-events: none;
    }

    .skull {
        position: absolute;
        font-size: 2rem;
        opacity: 0.1;
        animation: float-skull 6s infinite ease-in-out;
    }

    @keyframes float-skull {
        0%,
        100% {
            transform: translateY(0) rotate(0deg);
            opacity: 0.1;
        }
        50% {
            transform: translateY(-30px) rotate(10deg);
            opacity: 0.2;
        }
    }
</style>
