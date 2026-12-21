# Tidemurmur

Portfolio demo. [Otwórz działające demo](https://tidemurmur.domangaul.com/).

- `app/`: źródła aplikacji mobilnej, zależności przypięte w pliku lock.
- `web/`: źródła landingu i skrypty do podglądu / eksportu.

## Start

W `app/`: Node.js 24 LTS, `npm ci`, `npm run web` albo `npx expo start --go` z Expo Go zgodnym z SDK 58. Testy: `npm run check` i `npm test`.

## Landing z pełnym demem

W `app/` wykonaj `npm ci` i eksport do `dist/` z ustawionym `TIDEMURMUR_WEB_BASE=/demo`. W PowerShell: `$env:TIDEMURMUR_WEB_BASE='/demo'; npm run build:web; Remove-Item Env:TIDEMURMUR_WEB_BASE`. W Bash: `TIDEMURMUR_WEB_BASE=/demo npm run build:web`. W `web/` skopiuj landing i demo do świeżego katalogu: `node tools/cloudflare-export.mjs dist-pages ../app/dist`. Uruchom `python -m http.server 4177 --bind 127.0.0.1 --directory dist-pages`. Sam landing: `npm start`.

## Materiały

Niezależna implementacja inspirowana pokazem Codesistency, nie kod autora pokazu ani jego zasoby. Opis pochodzenia i licencje zasobów w dokumentacji komponentów. Publikacja kodu nie nadaje dodatkowej licencji całemu projektowi. Produkty, zamówienia i przykładowe dane są fikcyjne. Repo nie zawiera kont, kluczy, danych użytkowników ani gotowych instalatorów.
