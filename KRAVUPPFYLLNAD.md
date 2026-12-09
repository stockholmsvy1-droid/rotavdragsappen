# Kravuppfyllnad

Avstämning mot *Kravspecifikation: Rotavdragsapp*, version 1.0. Gäller appens version 1.0.0
(2026-12-09). Alla krav är kontrollerade i webbläsaren, på dator och i mobilformat (375 px).

| # | Krav | Uppfyllt | Så ser du det i appen |
|---|---|---|---|
| 1 | Planera och maximera rotavdrag | Ja | Efter guiden visas ert totala avdrag. *Jämför upplägg* visar bästa fördelning mellan delägare och bästa uppdelning över årsskiftet, och hur mycket mer ni kan få. |
| 2 | Använda appen utan konto | Ja | Guiden möter dig direkt. Ingen inloggning, ingen server. Svaren sparas bara i webbläsaren. |
| 3 | Steg-för-steg-guide på vardagssvenska | Ja | Fyra steg med två till fyra frågor i taget. Begrepp som arbetskostnad och värdeår förklaras där de används, och regelguiden har en ordlista. |
| 4 | Exportera sammanställning | Ja | Knappen *Skriv ut eller spara som PDF* efter uträkningen ger en utskriftsvänlig sammanställning med uppgifter, belopp per ägare, uträkning och varningar. |
| 5 | Tvåstegsberäkning för en eller flera delägare | Ja | Steg 1: andel av arbetskostnaden × 30 %. Steg 2: det lägsta av steg 1 och personens kvarvarande utrymme (tak minus redan använt). Upp till sex delägare. Räknefunktionerna är testade (`tests/berakning.test.js`). |
| 6 | Simulering och jämförelse av upplägg | Ja | *Testa andra upplägg*: reglage för fördelning, val av år och uppdelning över årsskiftet. Allt räknas om direkt, och upplägg kan jämföras och väljas med *Använd*. |
| 7 | Pedagogisk uträkning med källhänvisning | Ja | *Så har vi räknat* visar varje steg. Under varje steg och varning öppnar *Vilken regel gäller?* regeln, lagrummet och en länk till källan. |
| 8 | Sökbar regelguide med räkneexempel | Ja | Fliken *Regelguide*: sök t.ex. ”takbyte” och se om arbetet ger rotavdrag (villa och bostadsrätt för sig) med ett räkneexempel. Även villkor, fem räkneexempel och en ordlista. |
| 9 | Varningar vid tak, regelbrott och gränsfall | Ja | Röda rutor (*Går inte*) när ett villkor inte är uppfyllt, gula (*Varning*) när taket slår i eller vid gränsfall, blå (*Bra att veta*) när någon närmar sig taket. |
| 10 | Årsmärkning och årsskiftespåminnelse | Ja | Beskattningsåret syns vid resultatet och i varje steg. En notis berättar vad som gäller om betalningen sker efter årsskiftet. I november–januari visas en påminnelse överst. |
| 11 | Snabb och mobilanpassad upplevelse | Ja | Byggd mobil först. Allt räknas i webbläsaren och uppdateras medan du skriver; ett fält längst ner visar avdraget direkt. |
| 12 | Lätt att underhålla och uppdatera | Ja | Allt regelunderlag finns i `js/regler.js`. `UNDERHALL.md` beskriver steg för steg vad som ändras inför ett nytt år. Räkneexemplen räknas automatiskt med årets belopp. |
| 13 | Versionshantering och kontrollstämpel | Ja | Version och datum för senaste regelkontroll syns i sidfoten och under *Om appen*. Ändringar loggas i `CHANGELOG.md` och i git med versionstaggar. |

## Begränsningar och öppna punkter

- **Lagrum:** Kapitlet (67 kap. inkomstskattelagen) och lag (2009:194) 7, 8 och 17 §§ är
  kontrollerade. De enskilda paragraferna inom 67 kap. kunde inte stämmas av ordagrant mot
  lagtexten vid kontrollen och bör kontrolleras. Detta står även under *Om appen*.
- **2027:** Beloppen är markerade som preliminära. Inga beslutade ändringar var kända 2026-12-09.
- **Skattebegränsningen** (avdraget kan inte bli större än personens skatt) visas som en påminnelse.
  Appen frågar inte efter inkomst.
- **Rutavdrag:** appen frågar inte efter använt rutavdrag (det är ett framtida önskemål i
  kravspecen). Den varnar när någon kan påverkas av det gemensamma taket på 75 000 kr.
- **Uppdelning över årsskiftet** räknar med samma fördelning mellan delägarna båda åren och med
  att ingen har använt något av nästa års tak.

## Framtida önskemål (avsnitt 3 i kravspecen)

Inte gjorda i denna version, enligt kravspecen: delbar länk till medägare, checklista inför
fakturering och samordning med rutavdrag.
