# 📜 Instrukcja tworzenia klątw — Cursed Tournament

## Jak wczytać plik z klątwami?
W aplikacji, na stronie **⚙️ Konfiguracja**, kliknij przycisk **„📂 Wczytaj klątwy z pliku"** i wskaż swój plik `.json`.

> **⚠️ UWAGA:** Wczytanie pliku **ZASTĘPUJE** cały aktualny zestaw klątw — nie dodaje nowych do istniejących!

---

## Struktura pliku JSON

```json
{
    "version": "1.0",
    "session": {
        "historyEnabled": true,
        "animationDuration": 10
    },
    "curses": [
        {
            "id": "moja_nowa_klatwa",
            "name": "Moja Nowa Klątwa",
            "tier": 2,
            "icon": "/icons/moja_nowa_klatwa.png",
            "description": "Opis co się dzieje po wylosowaniu tej klątwy",
            "gameSettings": {},
            "enabled": true
        }
    ]
}
```

---

## Opis pól klątwy

| Pole | Typ | Wymagane | Opis |
|------|-----|----------|------|
| `id` | tekst | ✅ | Unikalny identyfikator, **małe litery, bez spacji** (użyj `_`). Np. `no_armor_curse` |
| `name` | tekst | ✅ | Nazwa wyświetlana w aplikacji. Np. `"No Armor Curse"` |
| `tier` | liczba | ✅ | Poziom trudności: **1**, **2**, **3** lub **4** (patrz tabela niżej) |
| `icon` | tekst | ✅ | Ścieżka do ikony (patrz sekcja **Grafiki**) |
| `description` | tekst | ✅ | Opis klątwy widoczny graczom po wylosowaniu |
| `gameSettings` | obiekt | ✅ | Ustawienia gry (może być pusty `{}` jeśli klątwa jest „honor system") |
| `enabled` | true/false | ✅ | Czy klątwa jest aktywna w puli losowania |

---

## Tiery (poziomy trudności)

| Tier | Nazwa | Kolor | Przeznaczenie |
|------|-------|-------|---------------|
| **1** | Minor | 🟢 Zielony | Łagodne utrudnienia |
| **2** | Major | 🟡 Żółty | Odczuwalne zmiany rozgrywki |
| **3** | Brutal | 🟠 Pomarańczowy | Poważne utrudnienia |
| **4** | Cursed Soul | 🔴 Czerwony | Ekstremalnie trudne, game-changing |

---

## Ustawienia gry (`gameSettings`)

Wszystkie pola są **opcjonalne**. Dodaj tylko te, które klątwa wymaga:

| Pole | Typ | Opis |
|------|-----|------|
| `forcedChampion` | tekst | Wymusza konkretnego championa. Wpisz `"TAJEMNICZY"` dla losowego |
| `startingWeapon` | tekst | Wymusza broń startową. Np. `"WYRZUTNIA_RAKIET"`, `"GWOŹDZIARKA"`, `"MIOTACZ_BŁYSKAWIC"`, `"RĘKAWICA"` |
| `instagibWeapons` | true/false | Tryb instagib (jeden strzał = kill) |
| `friendlyFire` | true/false | Obrażenia od sojuszników |
| `selfDamage` | true/false | Obrażenia od własnych ataków |
| `abilitiesActive` | false | Wyłączenie umiejętności championów |
| `armorSpawns` | false | Wyłączenie pancerzy na mapie |
| `ammoSpawns` | false | Wyłączenie amunicji na mapie |
| `healthSpawns` | false | Wyłączenie apteczek na mapie |
| `weaponSpawns` | false | Wyłączenie broni na mapie |
| `powerupSpawns` | false | Wyłączenie power-upów na mapie |
| `external` | true | Klątwa wymaga zewnętrznej akcji (nie zmienia ustawień gry bezpośrednio) |
| `honorSystem` | true | Klątwa opiera się na "honor system" — gracze sami egzekwują zasadę |
| `specialPlayer` | tekst | Wskazuje specjalnego gracza. Np. `"BIENIAS"` |
| `combo` | true | Klątwa losuje i łączy inne klątwy |
| `comboCount` | liczba | Ile klątw ma wylosować combo (używaj z `combo: true`) |

### Przykłady kombinacji:

**Klątwa zmieniająca ustawienia serwera:**
```json
"gameSettings": {
    "armorSpawns": false,
    "healthSpawns": false
}
```

**Klątwa „honor system" (gracze sami egzekwują):**
```json
"gameSettings": {
    "external": true,
    "honorSystem": true
}
```

**Klątwa combo (losuje 2 inne klątwy):**
```json
"gameSettings": {
    "combo": true,
    "comboCount": 2
}
```

---

## 🎨 Grafiki (ikony klątw)

### Wymagania techniczne:
- **Format:** PNG (preferowany) lub SVG
- **Rozmiar:** ~512x512 px (kwadratowe)
- **Wielkość pliku:** poniżej 150 KB (optymalne 60-100 KB)
- **Tło:** przezroczyste (transparent)
- **Styl:** mroczny, klimatyczny, pasujący do motywu „gore/Quake"

### Jak podlinkować ikonę:

**Opcja A — ikona wgrana do aplikacji (zalecane):**
1. Umieść plik PNG w folderze `static/icons/`
2. Nazwij plik tak samo jak `id` klątwy, np. `moja_nowa_klatwa.png`
3. W JSON ustaw: `"icon": "/icons/moja_nowa_klatwa.png"`

**Opcja B — brak własnej ikony:**
- Użyj domyślnej: `"icon": "/icons/default_curse.svg"`

### Nazewnictwo plików ikon:
- Używaj **małych liter**
- Używaj **podkreślników `_`** zamiast spacji
- Nazwa powinna odpowiadać `id` klątwy
- ✅ `no_armor_curse.png`
- ❌ `No Armor Curse.png`
- ❌ `noArmor.png`

---

## ❌ Czego NIE robić

1. **Nie używaj spacji w `id`** — używaj podkreślników: `moja_klatwa` ✅, `moja klatwa` ❌
2. **Nie używaj polskich znaków w `id`** — `rekawica` ✅, `rękawica` ❌
3. **Nie powtarzaj `id`** — każda klątwa musi mieć unikalne ID
4. **Nie używaj tier poza 1-4** — tylko wartości `1`, `2`, `3`, `4`
5. **Nie pomijaj `curses` array** — plik MUSI zawierać `"curses": [...]`
6. **Nie wstawiaj komentarzy do JSON** — JSON nie obsługuje komentarzy (`//` czy `/* */`)
7. **Nie zapominaj o przecinkach** — między klątwami, ale **NIE po ostatnim elemencie**
8. **Nie używaj ikon większych niż 500 KB** — spowalniają animację losowania

---

## ✅ Checklist przed wczytaniem pliku

- [ ] Plik ma rozszerzenie `.json`
- [ ] JSON jest poprawny (zwaliduj np. na [jsonlint.com](https://jsonlint.com))
- [ ] Każda klątwa ma unikalne `id`
- [ ] Każda klątwa ma `tier` 1-4
- [ ] Ikony są w odpowiednim folderze lub użyto domyślnej
- [ ] Brak polskich znaków w `id` i nazwach plików ikon
- [ ] Brak zduplikowanych przecinków / brakujących cudzysłowów

---

## Wzorcowy plik

Plik `szablon_klatwy.json` w tym samym folderze zawiera gotowy wzorzec z przykładami klątw z każdego tieru. Użyj go jako punktu wyjścia.
