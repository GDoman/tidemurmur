# Tidemurmur

Mobilny odtwarzacz ambientu. **Dotknij Play** na ekranie Lunar Tide, przesuń palcem po przebiegu, otwórz bibliotekę od dołu i wybierz Pine Island. Interfejs po angielsku, bez logowania, z trzema własnymi nagraniami i importem z urządzenia. Bez backendu, kluczy API ani przesyłania nagrań do zewnętrznej usługi.

![Cztery zrzuty działającego interfejsu Expo Web](docs/Tidemurmur.png)

## Windows i Android

Rozpakuj ZIP np. do C:\dev. W PowerShell przejdź do katalogu z package.json. Potrzebny Node.js 24 LTS z npm (testowano 24.24.0). Pierwsza instalacja wymaga internetu. Nie potrzeba globalnego expo-cli ani Xcode.

~~~powershell
npm ci
npx expo start --go
~~~

Uruchom [Expo Go zgodne z SDK 58](https://expo.dev/go) na Androidzie. W tej samej zaufanej sieci Wi-Fi zeskanuj kod QR wyświetlony w terminalu. Gdy zapora systemu Windows pyta o dostęp do sieci, wybierz wyłącznie sieć prywatną. Komputer udostępnia lokalny serwer developerski, nie zamykaj terminala w trakcie testów.

- Alternatywnie: **npm run web** w przeglądarce. Nie jest to test natywnego telefonu.
- Z Android Studio, Android SDK, JDK i działającym emulatorem lub urządzeniem do debugowania: **npx expo run:android** generuje projekt natywny i uruchamia lokalny build debug. [Instrukcja Expo](https://docs.expo.dev/guides/local-app-development/).
- Podgląd iPhone'a: zgodne Expo Go. Lokalny build iOS wymaga macOS i Xcode. Nie uruchomiono buildów zdalnych ani publikacji. ZIP zawiera źródła, plik blokady wersji, testy i multimedia, bez node_modules, APK i IPA.

## Jak sprawdzić

1. **Play / Pause**, poprzedni i następny utwór, przewijanie dotknięciem lub przeciągnięciem. Nagrania przechodzą kolejno w pętli. Wybór utworu z listy albo Up next uruchamia go od początku. Zmiana strzałkami zachowuje pauzę.
2. **Library** lub gest w górę na dolnym pasku. Serce zapisuje utwór w Favorites. Minipanel na dole pozwala sterować bez wychodzenia z biblioteki. Dotknij tytułu miniodtwarzacza, aby wrócić. Panel można też opuścić za uchwyt, dotknąć poza nim lub zamknąć krzyżykiem.
3. **Księżyc** u góry: wyłącznik 1/5/10/15/30/60 min albo na koniec utworu. Dotknij ponownie, żeby anulować. Timer korzysta z czasu zegarowego, a nie liczby sekund odtworzonych. Po przejściu aplikacji do tła dźwięk jest wstrzymywany. Po powrocie termin sprawdzany jest ponownie; timer nie przeżywa zamknięcia procesu. To odtwarzacz pierwszoplanowy, nie usługa grająca pod blokadą.
4. **Library → Import** przyjmuje po jednym pliku MP3, M4A, AAC lub WAV do 40 MiB, jeśli system ma odpowiedni dekoder. Wypróbuj jeden z plików MP3 z katalogu assets. Nazwy powtórzone dostają kolejne numery. Importy mają prosty pasek czasu, nie sztuczną falę ani fikcyjną analizę albumu. Nie czytamy tagów ID3. Wspólny motyw morza w tle i symbol nuty na liście zastępują okładkę.
5. Przy restarcie wracają ostatni utwór, pozycja (zapis także co 3 s), ulubione i prywatne kopie importów. Muzyka nigdy nie rusza sama po otwarciu. **Library → Imports → kosz** usuwa kopię. **Library → All tracks → Reset library** resetuje dane po potwierdzeniu, bez usuwania plików źródłowych użytkownika.

## Dlaczego taki stos

React Native 0.88.2, TypeScript, Expo SDK 58 i [expo-audio 58.0.12](https://docs.expo.dev/versions/latest/sdk/audio/) dają wspólny interfejs odtwarzania, bieżącej pozycji, zakończenia i błędów dla Androida, iOS i webu. Przebieg wbudowanych utworów pochodzi z dekodowania MP3, a jego biała część z czasu prawdziwego odtwarzacza. Trzy oryginalne syntezowane sceny stereo znajdują się w assets. Do użycia aplikacji **nie trzeba** generować ich ponownie.

[Systemowy wybór pliku](https://docs.expo.dev/versions/latest/sdk/document-picker/) ogranicza dostęp do wybranego nagrania. Po sprawdzeniu długości na telefonie zapisujemy kopię w katalogu dokumentów aplikacji przez [expo-file-system](https://docs.expo.dev/versions/latest/sdk/filesystem/), w przeglądarce jako Blob w IndexedDB. Metadane, pozycja i serca trafiają do AsyncStorage. Nie trzeba pozwalać na nagrywanie przez mikrofon. Dane są lokalne, nie są sejfem szyfrowanym. Wyczyszczenie danych aplikacji lub witryny może je usunąć. Wersja developerska pobiera kod i zasoby z Metro; aplikacja nie korzysta ze streamingu.

## Powtarzalne testy

~~~powershell
npm run check
npm test
npm run build:web
npx playwright install chromium
npm run e2e
node scripts/gallery.mjs
npm run build:native
~~~

Testy E2E uruchamiają własny serwer na 127.0.0.1:4279 i korzystają z lokalnego dist. Zapisują zrzuty do screens. Ręczne odtworzenie planszy wykonuj po testach. Ostatnie polecenie tworzy paczki JS/Hermes dla Androida i iOS, **nie** instalatory. Szczegóły: [kontrola jakości i decyzje projektowe](docs/QA.md), [źródła i prawa do materiałów](docs/ASSETS.md).

Nazwa wyświetlana i slug Expo to Tidemurmur / tidemurmur. Dotychczasowe niepubliczne klucze pamięci i natywne identyfikatory instalacji pozostały dla zgodności. Opcjonalny eksport osadzonego dema w /demo/ używa TIDEMURMUR_WEB_BASE=/demo, wersja uruchomiona lokalnie nie wymaga tego ustawienia.


Pakiet repozytorium zachowuje kod, fonty, zasoby i testy; archiwalne nagrania i zrzuty QA są poza repo. Instrukcje pełnego lokalnego dema: [README główny](../README.md).
