# 🔮 Cursed Tournament - Instrukcja odtworzenia projektu

Data hibernacji: **2026-03-06**

## Architektura

| Usługa | Szczegóły |
|--------|-----------|
| **Framework** | SvelteKit + TypeScript + Vite |
| **Hosting** | Vercel (adapter-vercel) |
| **Baza danych** | Supabase (PostgreSQL) |
| **Biblioteki** | GSAP, Three.js, Supabase Auth |
| **Repo** | `decomura/cursed-tournament` (GitHub) |

## Supabase - konfiguracja

| Parametr | Wartość |
|----------|--------|
| **Project ID** | `athvljpnggfqoidltftn` |
| **Region** | `eu-west-1` (Ireland) |
| **URL** | `https://athvljpnggfqoidltftn.supabase.co` |
| **Anon Key** | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0aHZsanBuZ2dmcW9pZGx0ZnRuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk5Nzg1ODgsImV4cCI6MjA4NTU1NDU4OH0.8RGQQYC672OLjj6wpO-FUvPb346tDGpWWovXkHbif2g` |
| **Publishable Key** | `sb_publishable_HDyIRbHcxLR4852pd7mdQw_brWsK7e5` |

### Schemat bazy danych

**Tabela `public.user_config`** (RLS włączony):

| Kolumna | Typ | Opis |
|---------|-----|------|
| `user_id` | `uuid` (PK, FK → auth.users.id) | ID użytkownika |
| `curse_config` | `jsonb` | Konfiguracja klątw |
| `updated_at` | `timestamptz` (default: now()) | Ostatnia aktualizacja |

### Polityki RLS

| Nazwa | Operacja | Warunek |
|-------|----------|---------|
| Users can read own config | SELECT | `auth.uid() = user_id` |
| Users can insert own config | INSERT | `auth.uid() = user_id` |
| Users can update own config | UPDATE | `auth.uid() = user_id` |

### Migracja

```sql
-- Migracja: 20260228120046_create_user_config_table
CREATE TABLE public.user_config (
    user_id uuid PRIMARY KEY REFERENCES auth.users(id),
    curse_config jsonb,
    updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.user_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own config" ON public.user_config
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own config" ON public.user_config
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own config" ON public.user_config
    FOR UPDATE USING (auth.uid() = user_id);
```

## Krok po kroku: odtworzenie projektu

### 1. Przywróć Supabase

Projekt Supabase jest **wstrzymany** (paused), nie usunięty. Można go przywrócić:

**Opcja A - Dashboard:**
1. Zaloguj się na [supabase.com/dashboard](https://supabase.com/dashboard)
2. Znajdź projekt `cursed-tournament`
3. Kliknij "Restore project"

**Opcja B - API / MCP:**
```
restore_project(project_id: "athvljpnggfqoidltftn")
```

### 2. Zweryfikuj dane

Po przywróceniu sprawdź, czy dane `user_config` są obecne. Jeśli nie, załaduj backup:

```sql
-- Sprawdź dane
SELECT count(*) FROM public.user_config;

-- Jeśli puste, załaduj backup z pliku backup/user_config_backup.json
```

### 3. Skonfiguruj zmienne środowiskowe

Skopiuj `.env.example` do `.env` i uzupełnij:

```
PUBLIC_SUPABASE_URL=https://athvljpnggfqoidltftn.supabase.co
PUBLIC_SUPABASE_ANON_KEY=<anon key z tabeli powyżej>
```

### 4. Podłącz Vercel

1. Zaloguj się na [vercel.com](https://vercel.com)
2. Importuj repo `decomura/cursed-tournament` z GitHub
3. Ustaw zmienne środowiskowe (jak powyżej)
4. Deploy powinien uruchomić się automatycznie

### 5. Uruchom lokalnie

```bash
npm install
npm run dev
```

## Backup danych

Pełny backup danych `user_config` (3 wiersze) znajduje się w:
- `backup/user_config_backup.json`
