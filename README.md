# Rotavdragsappen

En enkel webbapp som hjälper fastighetsägare och delägare att **planera och maximera rotavdraget**
inför en renovering. Ingen inloggning, ingen server – appen är ren HTML, CSS och JavaScript och
kan publiceras direkt med **GitHub Pages**.

> Appen är ett planeringsverktyg, inte ett besked från Skatteverket. Kontrollera alltid hos
> Skatteverket innan ni bestämmer er.

## Vad appen gör

- **Räkna** – en guide i fyra korta steg (bostaden, arbetet, betalningen, ägarna) som räknar ut
  rotavdraget i två steg: först 30 procent av arbetskostnaden, sedan jämförelse med varje persons
  tak (50 000 kr per år minus det som redan använts).
- **Testa andra upplägg** – ändra fördelningen mellan delägare eller dela upp betalningen över
  årsskiftet och se direkt hur avdraget ändras. Appen föreslår själv bästa fördelning och bästa
  uppdelning.
- **Så har vi räknat** – varje steg i uträkningen visas, med regel, lagrum och länk till källan.
- **Varningar** – när taket slår i, när ett villkor inte är uppfyllt (hyrd bostad, släkting som
  utför arbetet, kontant betalning …) och vid gränsfall som kräver kontroll hos Skatteverket.
- **Regelguide** – sök bland vanliga arbeten (t.ex. ”takbyte”), villkor, räkneexempel och ord.
- **Skriv ut / spara som PDF** – en sammanställning att ta med till delägare eller hantverkare.
- **Årsmärkning** – beskattningsåret syns vid uträkningen, med påminnelse om vad som gäller om
  betalningen sker efter årsskiftet.

Svaren sparas bara i webbläsarens `localStorage` så att de finns kvar vid omladdning. Inget skickas
någonstans.

## Köra lokalt

Öppna `index.html` direkt i webbläsaren, eller starta en enkel server i mappen:

```bash
python3 -m http.server 4322
```

och gå till <http://localhost:4322>.

## Testa räknefunktionerna

Kräver bara Node.js:

```bash
node tests/berakning.test.js
```

## Publicera med GitHub Pages

1. Skapa ett nytt repo på GitHub och pusha innehållet i den här mappen till grenen `main`.
2. Gå till **Settings → Pages**, välj **Deploy from a branch**, grenen `main` och mappen `/ (root)`.
3. Efter någon minut finns appen på `https://<användarnamn>.github.io/<repo>/`.

Filen `.nojekyll` gör att GitHub Pages visar filerna som de är (till exempel `UNDERHALL.md`).

## Struktur

```
rotavdragsapp/
├── index.html            – sidans skal: guiden, regelguiden och Om appen
├── css/style.css         – utseende, mobil först, och utskriftsvy
├── js/regler.js          – REGELUNDERLAGET: belopp per år, regler, lagrum, arbeten, exempel
├── js/berakning.js       – räknefunktionerna (tvåstegsberäkning, bästa fördelning)
├── js/app.js             – gränssnittet
├── tests/berakning.test.js
├── UNDERHALL.md          – så uppdaterar du regler och belopp inför ett nytt år
├── CHANGELOG.md          – versionshistorik
└── KRAVUPPFYLLNAD.md     – avstämning mot kravspecifikationen
```

## Version och regelkontroll

Version och datum för senaste regelkontroll står överst i `js/regler.js` och visas i appens sidfot
och under *Om appen*. Nuvarande version: **1.0.0**, regelunderlag **2026.1**, kontrollerat
**2026-12-09**.
