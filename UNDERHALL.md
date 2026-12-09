# Underhåll av regelunderlaget

Allt som kan ändras när reglerna ändras finns i **en fil: `js/regler.js`**. Appens kod
(`app.js`, `berakning.js`) läser därifrån och behöver normalt inte röras.

## Inför ett nytt beskattningsår (görs i december eller januari)

1. **Kontrollera reglerna** hos Skatteverket och i lagtexten:
   - [Så fungerar rotavdraget](https://www.skatteverket.se/privat/fastigheterochbostad/rotarbeteochrutarbete/safungerarrotavdraget.4.5947400c11f47f7f9dd80004014.html)
   - [Ger arbetet rätt till rotavdrag?](https://www.skatteverket.se/privat/fastigheterochbostad/rotarbeteochrutarbete/gerarbetetratttillrotavdrag)
   - [Inkomstskattelagen 67 kap.](https://rkrattsbaser.gov.se/sfst?bet=1999:1229) och
     [lag (2009:194)](https://rkrattsbaser.gov.se/sfst?bet=2009:194)
   - Regeringens budgetproposition och riksdagens beslut för det nya året.
2. **Uppdatera beloppen** i `ar` i `js/regler.js`:
   - Ändra det nya årets `status` från `'preliminärt'` till `'fastställt'` när beloppen är beslutade.
   - Lägg till året efter genom att kopiera det senaste året och sätta `status: 'preliminärt'`.
     Då kan användarna simulera betalning över nästa årsskifte.
   - Gamla år kan tas bort när ingen längre kan betala det året. Appen visar bara år från och
     med innevarande år.
   - Skriv en kort `kommentar` om vad som gäller.
3. **Gå igenom `regler`** (villkor, lagrum, källor) och **`arbeten`** (vad som ger avdrag).
   Ändra texten, `status` (villa m.fl.) eller `br` (bostadsrätt) vid behov.
4. **Uppdatera kontrollstämpeln** överst i filen:
   - `version.kontrollerad` = dagens datum (ÅÅÅÅ-MM-DD)
   - `version.regelunderlag` = t.ex. `'2027.1'`
   - `version.app` = höj versionsnumret (se nedan)
   - `version.oppet` = det som inte hunnit kontrolleras, eller tom sträng
5. **Kör testerna**: `node tests/berakning.test.js`. Om du ändrat procent eller tak kan
   testerna som räknar med 30 procent och 50 000 kr behöva uppdateras.
6. **Öppna appen** och kontrollera guiden, regelguiden och *Om appen*.
7. **Skriv i `CHANGELOG.md`** vad som ändrats, committa och tagga versionen:

   ```bash
   git commit -am "Regelunderlag 2027.1"
   git tag v1.1.0
   git push --follow-tags
   ```

## Versionsnummer

`STORT.MELLAN.LITET`, till exempel 1.2.0:

- **LITET** – rättade texter eller stavfel.
- **MELLAN** – nytt regelunderlag, nya belopp eller nya arbeten.
- **STORT** – större ändring av hur appen fungerar.

## Var finns vad i `js/regler.js`

| Del | Innehåll | Ändras när |
|---|---|---|
| `version` | appens version, regelunderlagets version, kontrolldatum | varje ändring |
| `ar` | procentsats, tak för rot, tak för rot + rut, status per år | nytt år eller nytt beslut |
| `kallor` | länkar till Skatteverket och lagtext | om en länk slutar fungera |
| `regler` | villkor med förklaring, lagrum och källa | ändrade villkor |
| `arbeten` | vanliga arbeten och om de ger rotavdrag | ändrad praxis eller nya frågor |
| `rakneexempel` | exempel i regelguiden; beloppen räknas automatiskt | sällan |
| `begrepp` | ordlista på vardagssvenska | sällan |

Räkneexemplen räknas fram med det valda årets regler, så de blir automatiskt rätt när procent
eller tak ändras.

## Kända öppna punkter

- Paragrafhänvisningarna inom 67 kap. inkomstskattelagen är inte avstämda ordagrant mot
  lagtexten (lagtexten gick inte att hämta vid kontrollen 2026-12-09). Kapitlet och lag
  (2009:194) 7, 8 och 17 §§ är kontrollerade.
- 2027 års belopp är preliminära: inga beslutade ändringar var kända 2026-12-09.
