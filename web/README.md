# Tidemurmur · strona produktowa

Samodzielny landing oryginalnego odtwarzacza ambientu. Zaczyna się nad mglistym jeziorem, niżej można odsłuchać trzy nagrania, a na końcu zobaczyć ekrany mobilnej aplikacji. Bez logowania, zewnętrznych usług, fikcyjnych linków do sklepów i automatycznego odtwarzania.

![Desktop i telefon: zrzuty działającego landingu](docs/Tidemurmur-Web.png)

## Uruchomienie lokalnie na Windows

1. Rozpakuj ZIP. Otwórz **site/index.html** dwuklikiem w aktualnym Chrome lub Edge. Zostaw folder **assets** obok strony. Nie potrzeba npm ani połączenia z internetem.
2. Jeśli przeglądarka ogranicza odtwarzanie z pliku lokalnego lub wolisz serwer, w katalogu projektu uruchom **node tools/serve.mjs** (Node.js 22+). Otwórz **http://127.0.0.1:4177**. Serwer wiąże tylko interfejs loopback. Na telefonie możesz skopiować kompletny folder **site** do środowiska mogącego otworzyć pliki lokalne; nic nie zostaje wystawione w sieci.
3. Dotknij **Play soundscape** i ponownie, by zrobić pauzę. Sekcja **Soundscapes** ma trzy karty, odtwarzacz z przewijaniem, zmianą nagrania i wyciszaniem. Zmiana nagrania strzałką utrzymuje odtwarzanie albo pauzę. Po końcu utwór nie uruchamia następnego bez decyzji. Obie akcje pokazują ten sam rzeczywisty stan jednego odtwarzacza.
4. **App preview** otwiera część z prawdziwymi zrzutami. Na dużym ekranie przewijanie przechyla telefon w hero i obraca go w drugim pokazie. Precyzyjny wskaźnik subtelnie go przechyla. Na dotyku zostaje przewijanie i trzy przyciski podglądu; przy ustawieniu „Ogranicz ruch” makiety są nieruchome. To strony demonstracyjne, nie instalacja i nie zamiennik pełnej aplikacji: biblioteka i timer w makiecie są opisanymi obrazami z aplikacji, a odsłuch jest interaktywny.

Klip z rzeczywistej strony: [Tidemurmur-Motion.mp4](docs/Tidemurmur-Motion.mp4). Jest bez ścieżki dźwiękowej. Utwory są w witrynie.

## Eksport i testy

**site/** to gotowy eksport statyczny; wystarczy zachować całą jego zawartość. Brak plików do budowania, runtime albo kluczy. Repo zawiera dodatkowo pomocniczy serwer HTTP z obsługą zakresu bajtów dla testów przewijania i skrypty Playwright.

~~~powershell
npm ci
npx playwright install chromium
npm test
npm run gallery
~~~

Testy i generowanie planszy korzystają z lokalnego serwera; tylko instalacja narzędzi wymaga internetu. Do odtworzenia klipu opcjonalnie wykonaj **npm run motion**, a następnie:

~~~powershell
ffmpeg -framerate 24 -i captures/video/frame-%03d.jpg -c:v libx264 -crf 20 -pix_fmt yuv420p -movflags +faststart docs/Tidemurmur-Motion.mp4
~~~

Kod jest niezależny od mobilnego repo. Zrzuty źródłowej aplikacji, czcionka, logo i audio są lokalnie dołączone; szczegóły w [ASSETS.md](docs/ASSETS.md). [QA i źródła projektowe](docs/QA.md). Brak domeny, wdrożenia i remote Git.

Instrukcja opcjonalnego eksportu do Cloudflare Pages: [DEPLOY.md](docs/DEPLOY.md).


Pakiet repozytorium zachowuje kod, fonty, zasoby i testy; archiwalne nagrania i zrzuty QA są poza repo. Instrukcje pełnego lokalnego dema: [README główny](../README.md).
