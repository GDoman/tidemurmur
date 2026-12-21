# Kontrola jakości Tidemurmur

**13 grudnia 2026.** Niezależne demo zbudowane w Expo SDK 58. Cel: słuchacz ma włączyć dźwięk jednym dotknięciem, nie przechodzić przez konfigurację ani wyszukiwarkę. Na pierwszym ekranie zostają pejzaż, tytuł, oś nagrania i transport. Lista i wyłącznik pojawiają się na żądanie.

## Zastosowane zasady

Cztery odnośniki wskazują publiczne wersje źródeł. Zostały użyte jako kryteria lokalnego briefu, nie zainstalowane jako wtyczki. Nie znamy rewizji z nagrania.

1. [Impeccable](https://github.com/pbakaus/impeccable/blob/main/.agents/skills/impeccable/SKILL.md): pojedyncza dominująca akcja z jasnym kołem i nazwą nagrania; miarą sukcesu jest bezpośrednia droga do odtwarzania i powrotu do biblioteki.
2. [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/main/.claude/skills/ui-ux-pro-max/SKILL.md): spójne kontrastowe motywy, DM Sans, ikony Lucide, wspólne przyciski o minimalnym polu 48 × 48, etykiety, stan zaznaczenia oraz dostępna oś z krokami po 5 s i obsługą strzałek w webie.
3. [No AI Design Slop](https://github.com/MengTo/Skills/blob/main/agent-skills/ui/no-ai-design-slop/SKILL.md): przegląd rzeczywistych zrzutów. Zmniejszono nadmierną pustą przestrzeń w bibliotece, usunięto poprzedni komunikat o błędzie po ponowieniu importu, ukryto dla technologii asystujących przyciski za otwartym panelem. Zamiast zmyślonego wizualizatora zwykły pasek w importach.
4. [Animate Expo](https://github.com/emilkowalski/skills/blob/main/skills/animate-expo/SKILL.md): przejścia między zdjęciami przez opacity, panele po osi Y, uchwyt umożliwiający zmianę kierunku i zamknięcie. Ustabilizowano obiekt obsługi gestu: wcześniej po przerysowaniu podglądu pasek wracał do miejsca przyłożenia palca. Test potwierdza przeciągnięcie z 25% do 75%. Włączona redukcja ruchu wyłącza przejścia i skalowanie. Przyciski są alternatywą dla gestów.

## Zweryfikowane

- **TypeScript:** npm run check bez błędów. **12/12** testów logiki: kolejka, pozycja, etykiety, ulubione, czas, sanitacja metadanych i nazw, limity, różne znormalizowane fale.
- **10/10** testów Playwright w Chromium na eksporcie Expo Web, z emulacją dotyku. Trzy pełne przebiegi dla 320 × 640 (z redukcją ruchu), 390 × 844 i 430 × 932. Dodatkowo: import własnego MP3, duplikaty, uszkodzony plik, symulowane anulowanie, brak obiektu w IndexedDB, ponowne otwarcie, kasowanie z potwierdzeniem, reset, długa nazwa, szybkie zmiany i przewijanie. Gest otwierania i zamykania, Escape oraz test powiększenia wybranych stopni pisma o ok. 20% przez CSS. [25 rzeczywistych zrzutów](previews/) oraz [plansza](Tidemurmur.png).
- **Audio:** pomiar analizatorem Web Audio na wyjściu odtwarzacza dla każdego utworu. Szczyty próbek w ostatnim przebiegu: Lunar Tide 0,201; Still Water 0,206; Pine Island 0,235; próg testu 0,005. To potwierdza dekodowanie i obecność sygnału, nie odsłuch akustyczny telefonu. Automatyczne przejście po zakończeniu utworu, zatrzymanie przez End of track oraz anulowanie wyłącznika. Sprawdzenie minutowego wyłącznika z przyspieszonym zegarem ściennym i zdarzeniami symulującymi tło/powrót.
- **Eksport:** Expo Web zakończony. Osobne pliki Hermes .hbc dla Androida i iOS, po ok. 4,4 MB, oraz pozycje MP3, obrazów i czcionek w eksporcie. To nie jest kompilacja natywna.

## Do weryfikacji na telefonie

Brak Android SDK/ADB, emulatora, fizycznego sprzętu i macOS/Xcode. Nie uruchomiono natywnych wersji Android/iOS. Pozostają do sprawdzenia lokalny import przez systemowy picker, trwałość po zamknięciu procesu, kolizje audio z rozmowami, Bluetooth, wycięcia ekranu, TalkBack / VoiceOver, faktyczna haptyka i sprzętowy Wstecz. Modal ma natywny onRequestClose. Praca w tle i pod blokadą została celowo wyłączona. Przeglądarki i urządzenia mogą różnić się obsługą kontenerów i kodeków.
