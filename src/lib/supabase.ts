import { createBrowserClient, createServerClient, isBrowser } from '@supabase/ssr';
import { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY } from '$env/static/public';

export const createSupabaseClient = (
    fetch?: typeof globalThis.fetch,
    cookies?: {
        get: (key: string) => string | undefined;
        set: (key: string, value: string, options: object) => void;
        remove: (key: string, options: object) => void;
    }
) => {
    if (isBrowser()) {
        return createBrowserClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY);
    }

    return createServerClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY, {
        cookies: {
            get: (key) => cookies?.get(key),
            set: (key, value, options) => cookies?.set(key, value, options),
            remove: (key, options) => cookies?.remove(key, options)
        },
        global: { fetch }
    });
};
