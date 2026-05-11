# Fake Radio

Mobilný-first webový prototyp interaktívnej **FM ladičky** herného typu (escape room, LARP, zážitkové súťaže): hráči hľadajú frekvenciu, na ktorej začne hrať váš MP3. **Bez prihlásenia, databázy a backendu** — len statické súbory vhodné pre Vercel, Netlify alebo vlastný hosting.

## Správanie

- Zobrazuje staré „rádio“ s veľkým displejom frekvencie (napr. `91.7 FM`).
- Ladenie: **koliesko** (ťahanie prstom alebo myšou), tlačidlá **+ / −** (krok `0.1`), **Bump +** (jeden krok nahor), **Reset dial**.
- Rozsah **87,5 – 108,0** FM; výpočty používajú `clampFrequency` / `roundFrequency`, aby sa nevytvárali floatové chyby.
- Pri zhode s položkou v konfigurácii sa prehrá MP3 z `public/audio/`; inak stav **„No signal“**. Voliteľný jemný **šum** (Web Audio, nie druhý `<audio>` prvok) keď nie je signál — vypnete ho v konfigurácii.
- Mobilné prehliadače často blokujú autoplay: po prvej interakcii kolieskom alebo **±** sa aktivuje odblokovanie. Ak ani potom `play()` zlyhá, zobrazí sa „**Tap to tune signal**“.

## Konfigurovanie hier

### Kde sú frekvencie a MP3

Všetko je v **`src/config/radioStations.ts`**:

| Konštanta | Význam |
|-----------|--------|
| `MIN_FREQUENCY`, `MAX_FREQUENCY`, `STEP` | rozsah a krok ladenia |
| `DEFAULT_FREQUENCY` | počiatočná frekvencia po načítaní |
| `STATIONS` | pole „tajných“ staníc |
| `ENABLE_STATIC_HISS` | či počúvať šum bez signálu (nastavte na `false` pre úplné ticho pri „No signal“) |
| `STATIC_HISS_GAIN` | hlasitosť šumu |

Každá položka v `STATIONS` môže mať:

- `frequency`, `title`, `audioSrc`
- nepovinne `description`, `successMessage` (stav po zámku signálu, napr. „Signal locked“)

### Nahratie súborov

Do **`public/audio/`** vložte MP3 s názvami zhodnými s cestami v konfigurácii, napr.:

- `station-883.mp3`, `station-917.mp3`, `station-964.mp3`, `station-1028.mp3`

Podrobnosti: [`public/audio/README.md`](public/audio/README.md).

### Pridanie novej frekvencie

1. Nahraj súbor do `public/audio/`.
2. V `STATIONS` pridaj záznam s `frequency`, `audioSrc: '/audio/nazov.mp3'` a textami.

Ak súbor počas vývoja chýba, aplikácia by nemala spadnúť — zobrazí sa informácia o nedostupnom audio.

---

## Lokálny vývoj

```bash
npm install
npm run dev
```

Otvor `http://localhost:5173`.

## Build

```bash
npm run build
npm run preview
```

Výstup je priečinok **`dist/`** — ten deployujte.

---

## Deploy (Vercel)

1. Repozitár pripoj k Vercel.
2. **Build command:** `npm run build`  
   **Output directory:** `dist`
3. Audio pridaj do `public/audio/` pred buildom alebo v CI skopíruj tak, aby vo výstupe boli súbory v `dist/audio/`.

Netreba server-side env ani databázu.

## Deploy (Netlify)

- Build: `npm run build`  
- Publish directory: `dist`

## Vlastná doména / statické hosting

Nasaj obsah priečinka `dist/` ľubovoľným CDN alebo vhostovaním ako statické súbory.

---

## Technológie

Vite · React · TypeScript — bez extra knižníc na logiku rádia.
