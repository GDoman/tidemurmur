# Statyczna wersja Tidemurmur dla Cloudflare Pages

Domena docelowa: https://tidemurmur.domangaul.com/. Landing pod /, pełna aplikacja Expo Web pod /demo/. Wersja źródłowa site/index.html pozostaje niezależna i działa również z dysku bez pełnego eksportu aplikacji.

1. W repo **aplikacji** (obok app.json) wyeksportuj Expo z prefiksem ścieżek:

~~~powershell
$env:TIDEMURMUR_WEB_BASE = "/demo"
npx expo export --platform web --max-workers 2 --output-dir ..\tidemurmur-expo
Remove-Item Env:TIDEMURMUR_WEB_BASE
~~~

2. W repo **landingu** (obok tego README) przygotuj nowy katalog, który jeszcze nie istnieje:

~~~powershell
node tools/cloudflare-export.mjs ../tidemurmur-pages ../tidemurmur-expo
~~~

3. Wygenerowane index.html i _headers muszą znajdować się bezpośrednio u góry ZIP; demo/index.html wewnątrz folderu demo. **Do Cloudflare nie wgrywa się repo ani źródłowego ZIP.** Wygenerowany katalog jest statyczny, bez Functions i źródeł. Zweryfikowany zestaw zawiera 37 plików i maksymalny rozmiar pojedynczego zasobu 3 056 058 B, w limicie eksportu panelowego 1000 plików i 25 MiB na plik. [Instrukcja Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/).
4. Site i demo mają meta noindex, a reguła _headers obejmuje oba HTML-e i zasoby. Noindex nie blokuje otwarcia publicznego linku. Dane importowane zostają w IndexedDB przeglądarki; nie są częścią serwera ani WWW. Bundle nie ma zależności wykonawczych od usług zewnętrznych. Fonty są normalnymi statycznymi zasobami pod assets/fonts, nie pod node_modules (który Cloudflare może ignorować).
5. Sprawdź HTTPS, / i /demo/, odświeżenie /demo/, działające media oraz rzeczywisty X-Robots-Tag. Nie podmieniaj DNS Atlasu. Dane lokalne każdego hosta są niezależne.

Test Chromium na 320 × 640 i 1440 × 900: brak autoplay, otwarcie przez link z lokalnego landingu i bezpośrednią ścieżkę, odświeżenie, pauza, seek z klawiatury, trwały stan serc i prywatny plik z IndexedDB. Brak uploadów lub połączeń poza lokalnym originem. Zestaw regresji odtwarzacza pod /demo/ obejmuje też gesty, licznik, timer, reset i odtwarzanie wszystkich trzech próbek. Lokalny test nie zastępuje testu właściwych nagłówków i odpowiedzi na żywej domenie.
