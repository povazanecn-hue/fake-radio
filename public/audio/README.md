# Audio pre Fake Radio

Sem vložte MP3 súbory, ktoré mapujete v `src/config/radioStations.ts` (pole `STATIONS`, pole `audioSrc`).

## Predvolené názvy (príklad)

| Súbor | Frekvencia (FM) |
|-------|-----------------|
| `station-883.mp3` | 88.3 |
| `station-917.mp3` | 91.7 |
| `station-964.mp3` | 96.4 |
| `station-1028.mp3` | 102.8 |

Po builde budú dostupné pod URL `/audio/<názov súboru>`.

## Chýbajúci súbor

Ak MP3 ešte nie je nahratý alebo server vráti chybu, rozhranie zobrazí hlášku o nedostupnom audio a ostane použiteľné.

## Deploy

Pridajte súbory do tohto priečinka **pred** `npm run build`, alebo skopírujte pri CI do `dist/audio/` pred publikovaním.
