# Incidentanalys: betalda kassar saknas hos köket (vecka 46)

Arbete 5 i kursprojektet. Föreläsning: D3-F5 Felsökning och grundorsak.
Underlag: loggarna i `incident/`, larmet i `incident/README.md` och mina arbetspass (se `sessions/2026-12-14.md`).

## 1. Vad hände? (symptomet)

Måndag 9 november 2026 kl. 09.12 ringde sju kunder till kundtjänst.
De hade betalat för en kasse till vecka 46 och fått en bekräftelse.
Köket hade packat 44 kassar enligt plocklistan. De sju fanns inte med.

Kunderna: k-2118, k-2764, k-2033, k-2907, k-2450, k-2281, k-2615.

## 2. Tidslinje

Loggarna skriver tid i UTC (världstid). Svensk tid är UTC plus 1 timme (vintertid).

| Svensk tid | UTC | Tjänst | Händelse | Korrelations-id | Källa |
|---|---|---|---|---|---|
| sön 22.04 | 21.04 | order | Bryttidskontroll. Bryttiden i koden är måndag 00.00 UTC (01.00 svensk tid) | req-57aba7 | order.jsonl rad 2 |
| sön 23.41 | 22.41 | order | Ny version 2.14.1 startas ("snabbare utskrift av plocklistan") | – | order.jsonl rad 96–97 |
| sön 23.52 | 22.52 | betalning | Banken börjar svara långsamt. Nytt försök efter väntan | – | betalning.jsonl |
| mån 00.00 | 23.00 | order | Plocklistan startar. Schemat är "måndag 00:00 Europe/Stockholm" | jobb-plocklista-2026-W46 | order.jsonl rad 121 |
| mån 00.00 | 23.00 | order | Plocklistan skapas med 44 beställningar och skickas till köket | jobb-plocklista-2026-W46 | order.jsonl rad 122–123 |
| mån 00.03 | 23.03 | order | b-7458 (k-2118) tas emot. Kontrollen säger "före bryttid" | req-52240d | order.jsonl rad 125 |
| mån 00.05 | 23.05 | betalning | Sista långsamma svaret från banken | – | betalning.jsonl |
| mån 00.11 | 23.11 | order | b-7460 (k-2764) tas emot, 45 900 öre debiteras | req-f83605 | order.jsonl rad 131 |
| mån 00.19–00.57 | 23.19–23.57 | order | Fem drabbade till tas emot. Sist b-7467 (k-2615) | req-303a45 (den sista) | order.jsonl rad 136–154 |
| mån 01.00 | 00.00 | order | Bryttiden enligt koden passeras | – | order.jsonl rad 2 |
| mån 01.04 | 00.04 | order | Första avvisningen: "efter bryttid" | req-38f553 | order.jsonl rad 157 |
| mån 09.12 | 08.12 | api | Kundtjänst slår upp de sju beställningarna. Alla finns i systemet | – | api.jsonl rad 374–389 |

**Påverkan:** 7 beställningar är betalda och bekräftade men saknas hos köket. Summa 791 600 öre (7 916 kronor).

## 3. Hypoteser

En hypotes är en förklaring som går att pröva mot loggarna.

| Hypotes | Talar för | Talar emot | Läge |
|---|---|---|---|
| 1. Bryttiden räknas i fel tidszon | Kravet säger söndag 23.59 (`krav/user-stories.md` rad 19). Koden ger måndag 00.00 UTC (order.jsonl rad 2). Plocklistan körs måndag 00.00 svensk tid (rad 121). Alla sju beställde mellan 00.00 och 01.00 svensk tid | Inget i loggarna | **Bekräftad** genom test (del 4) |
| 2. Nya versionen 2.14.1 orsakade felet | Den startades 19 minuter före plocklistan | Bryttiden är samma före (rad 2) och efter (rad 125) den nya versionen. Plocklistan tog med b-7457, den sista före midnatt (rad 122) | **Avfärdad.** Lucka: loggen har bara en körning av plocklistan, så förra veckans schema syns inte |
| 3. Banken svarade långsamt | Banken var långsam samma natt, 23.52–00.05 svensk tid | 10 kunder fick nytt försök, bara 1 av dem (k-2118) är drabbad. 6 av de 7 drabbade beställde efter 00.05, när banken fungerade igen. Kunder med nytt försök före midnatt kom med i plocklistan | **Avfärdad** (avfärdat spår) |

## 4. Grundorsak och hur felet återskapades

**Grundorsak:** `bryttid()` i `src/leverans.ts` räknade måndag 00.00 i UTC, inte i svensk tid.
Plocklistan körs måndag 00.00 svensk tid. Under en timme var en beställning "före bryttid" fast köket redan hade sin lista.

**Återskapat:** testet `tests/enhet/incident-k2764.test.ts` lägger k-2764:s beställning med klockslaget från loggen (23.11.09 UTC).
- Före rättningen: testet var **rött**. Beställningen togs emot och 45 900 öre debiterades.
- Efter rättningen: testet är **grönt**. Beställningen avvisas med 409 `BRYTTID_PASSERAD` och ingen debitering görs.
- `npm test`: 30 av 30 gröna (2026-12-08 och 2026-12-14).
- Commit: `ff0b64c`.

## 5. Regressionstestet: nivå och skäl

Ett regressionstest larmar om ett fel som redan är rättat kommer tillbaka.

- **Nivå:** enhetstest.
- **Skäl:** felet sitter i en enda funktion. Klockan skickas in som beroende, så testet kan välja klockslag utan server och utan riktig betaltjänst. Det går snabbt och pekar direkt på felet. Lägsta nivå som kan visa felet är den bästa.

## 6. Fem varför

1. Varför saknades kassarna? De kom in efter att plocklistan hade skickats.
2. Varför togs de emot? Kontrollen sa "före bryttid".
3. Varför sa kontrollen det? Bryttiden räknades som 00.00 UTC, alltså 01.00 svensk tid.
4. Varför räknades den i UTC? Koden använde världstid, och ingen regel sa vilken tidszon som gäller.
5. Varför upptäcktes det inte? Inget test prövade tiden runt svensk midnatt, och plocklistan och bryttiden har två olika källor.

## 7. Åtgärder: lindra, bota, förebygga

| Typ | Åtgärd | Läge |
|---|---|---|
| Lindra (hjälpa kunderna nu) | Packa de sju kassarna i efterhand eller betala tillbaka 791 600 öre | Verksamhetens beslut, inte fattat |
| Bota (ta bort orsaken) | `bryttid()` räknar svensk tid. Regressionstestet skyddar | Klart, commit `ff0b64c` |
| Förebygga (så att det inte händer igen) | Gränstester före, på och efter bryttiden, både vintertid och sommartid. Plocklistan och bryttiden ska ha samma källa | Gränstesterna ska skrivas |

## 8. Beslut som verksamheten ska fatta

- Kravet "söndag kl. 23.59" går att läsa på två sätt: gränsen 23.59.00 eller måndag 00.00.00. Nu tas söndag 23.59.30 emot och måndag 00.00.00 avvisas.
- Vad händer med de sju kunderna?

## 9. Rapport utan skuld

Felet berodde inte på en person. Systemet saknade två saker: en tydlig regel om tidszon i kravet, och ett test runt svensk midnatt. Båda åtgärdas ovan.

## 10. Ändring i riskmatrisen

Risken R2 i `docs/teststrategi.md` ("en beställning tas emot efter att plocklistan skapats"):
- **Före incidenten:** sannolikhet 2, konsekvens 3, värde 6.
- **Efter incidenten:** sannolikhet 3, konsekvens 3, värde 9.
- **Skäl:** felet har inträffat i drift. Testfall TF-2.1 till TF-2.4 lades till: gränsen före och på bryttiden, både vintertid och sommartid.
