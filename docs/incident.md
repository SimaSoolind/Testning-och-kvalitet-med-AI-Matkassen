# Incidentanalys: betalda kassar saknas hos köket (vecka 46)

Arbete 5 i kursprojektet. Föreläsning: D3-F5 Felsökning och grundorsak.
Det här använde jag: loggarna i `incident/`, larmet i `incident/README.md` och mina arbetspass (se `sessions/2026-12-14.md`).

## 1. Vad hände? (symptomet)

Måndag 9 november 2026 kl. 09.12 ringde sju kunder till kundtjänst.
De hade betalat för en kasse till vecka 46 och fått en bekräftelse.
Köket hade packat 44 kassar enligt plocklistan. De sju kassarna fanns inte med.

Kunderna: k-2118, k-2764, k-2033, k-2907, k-2450, k-2281, k-2615.

Symptomet är det kunderna märkte. Grundorsaken är felet i systemet. Den letade jag efter.

## 2. Tidslinje

Loggarna skriver tid i UTC, som är världstid. Svensk tid är UTC plus 1 timme på vintern. Jag skrev båda.

| Svensk tid | UTC | Tjänst | Det här hände | Korrelations-id | Källa |
|---|---|---|---|---|---|
| sön 22.04 | 21.04 | order | Bryttidskontroll. Bryttiden i koden är måndag 00.00 UTC (01.00 svensk tid) | req-57aba7 | order.jsonl rad 2 |
| sön 23.41 | 22.41 | order | Ny version 2.14.1 startas ("snabbare utskrift av plocklistan") | – | order.jsonl rad 96–97 |
| sön 23.52 | 22.52 | betalning | Banken börjar svara långsamt. Nytt försök efter väntan | – | betalning.jsonl |
| mån 00.00 | 23.00 | order | Plocklistan startar. Schemat är "måndag 00:00 Europe/Stockholm" | jobb-plocklista-2026-W46 | order.jsonl rad 121 |
| mån 00.00 | 23.00 | order | Plocklistan skapas med 44 beställningar och skickas till köket | jobb-plocklista-2026-W46 | order.jsonl rad 122–123 |
| mån 00.03 | 23.03 | order | b-7458 (k-2118) tas emot. Kontrollen säger "före bryttid" | req-52240d | order.jsonl rad 125 |
| mån 00.05 | 23.05 | betalning | Sista långsamma svaret från banken | – | betalning.jsonl |
| mån 00.11 | 23.11 | order | b-7460 (k-2764) tas emot, 45 900 öre dras | req-f83605 | order.jsonl rad 131 |
| mån 00.19–00.57 | 23.19–23.57 | order | Fem drabbade till tas emot. Den sista är b-7467 (k-2615) | req-303a45 (den sista) | order.jsonl rad 136–154 |
| mån 01.00 | 00.00 | order | Bryttiden enligt koden passeras | – | order.jsonl rad 2 |
| mån 01.04 | 00.04 | order | Första avvisningen: "efter bryttid" | req-38f553 | order.jsonl rad 157 |
| mån 09.12 | 08.12 | api | Kundtjänst slår upp de sju beställningarna. Alla finns i systemet | – | api.jsonl rad 374–389 |

**Det här såg jag:** listan till köket använde svensk tid, men kontrollen av beställningar använde världstid. Under en timme tog systemet emot beställningar som köket aldrig fick se.

**Påverkan:** 7 beställningar är betalda och bekräftade men saknas hos köket. Summa 791 600 öre (7 916 kronor).

## 3. Hypoteser

En hypotes är en möjlig förklaring som jag prövar mot loggarna. Jag avfärdar en hypotes med en loggrad, inte med en känsla.

| Hypotes | Talar för | Talar emot | Mitt beslut |
|---|---|---|---|
| 1. Bryttiden räknas i fel tidszon | Kravet säger söndag 23.59 (`krav/user-stories.md` rad 19). Koden ger måndag 00.00 UTC (order.jsonl rad 2). Plocklistan körs måndag 00.00 svensk tid (rad 121). Alla sju beställde mellan 00.00 och 01.00 svensk tid | Inget i loggarna | **Bekräftad.** Jag bevisade den med ett test (del 4) |
| 2. Nya versionen 2.14.1 orsakade felet | Den startades 19 minuter före plocklistan | Bryttiden är samma före (rad 2) och efter (rad 125) den nya versionen. Plocklistan tog med b-7457, den sista före midnatt (rad 122) | **Avfärdad.** Lucka: loggen har bara en körning av plocklistan, så jag ser inte förra veckans schema |
| 3. Banken svarade långsamt | Banken var långsam samma natt, 23.52–00.05 svensk tid | 10 kunder fick nytt försök, men bara 1 av dem (k-2118) är drabbad. 6 av de 7 drabbade beställde efter 00.05, när banken fungerade igen. Kunder med nytt försök före midnatt kom med på plocklistan | **Avfärdad.** Det här är mitt avfärdade spår |

## 4. Grundorsak och hur jag återskapade felet

**Grundorsaken:** funktionen `bryttid()` i `src/leverans.ts` räknade måndag 00.00 i världstid, inte i svensk tid. Plocklistan körs måndag 00.00 svensk tid. Därför sa kontrollen "före bryttid" under en timme, fast köket redan hade fått sin lista.

**Så återskapade jag felet:** testet `tests/enhet/incident-k2764.test.ts` lägger samma beställning som k-2764, med samma klockslag som i loggen (23.11.09 UTC). Klockan skickas in i koden, så testet kan välja tiden själv och ger samma resultat varje gång.
- Före rättningen var testet **rött**. Beställningen togs emot och 45 900 öre drogs.
- Efter rättningen är testet **grönt**. Beställningen får 409 `BRYTTID_PASSERAD` och inga pengar dras.
- `npm test`: alla gröna (2026-12-08 och 2026-12-14).
- Commit: `ff0b64c`.

## 5. Regressionstestet: nivå och varför

Ett regressionstest larmar om ett fel som redan är rättat kommer tillbaka.

- **Nivå:** enhetstest.
- **Varför:** felet sitter i en enda funktion. Testet behöver ingen server och ingen riktig betaltjänst. Det tog 70 millisekunder, och när det blir rött vet jag exakt var felet sitter. Jag skriver regressionstestet på den lägsta nivå som kan visa felet.

## 6. Fem varför

1. Varför saknades kassarna? Beställningarna kom in efter att plocklistan hade skickats.
2. Varför togs de emot? Kontrollen sa "före bryttid".
3. Varför sa kontrollen det? Bryttiden räknades som 00.00 världstid, alltså 01.00 svensk tid.
4. Varför räknades den i världstid? Koden använde världstid, och ingen regel sa vilken tidszon som gäller.
5. Varför upptäcktes det inte? Inget test prövade tiden runt svensk midnatt, och plocklistan och bryttiden har två olika källor.

## 7. Åtgärder: lindra, bota, förebygga

| Typ | Åtgärd | Läge |
|---|---|---|
| Lindra (hjälpa de drabbade nu) | Packa de sju kassarna i efterhand eller betala tillbaka 791 600 öre | Verksamhetens beslut, inte fattat |
| Bota (ta bort orsaken) | `bryttid()` räknar svensk tid. Regressionstestet skyddar | Klart, commit `ff0b64c` |
| Förebygga (så att det inte händer igen) | Gränstester före och på bryttiden, både vintertid och sommartid. Plocklistan och bryttiden ska ha samma källa | Testfallen finns i teststrategin (TF-2.1 till TF-2.4) |

## 8. Beslut som verksamheten ska fatta

Det här får inte jag som utvecklare bestämma. Mitt jobb är att visa frågorna.
- Kravet "söndag kl. 23.59" går att läsa på två sätt: gränsen 23.59.00 eller måndag 00.00.00. Nu tas söndag 23.59.30 emot och måndag 00.00.00 avvisas.
- Ska de sju kunderna få sin kasse eller pengarna tillbaka?

## 9. Rapport utan skuld

Felet berodde inte på en person. Systemet saknade två saker: en tydlig regel om tidszon i kravet, och ett test runt svensk midnatt. Båda åtgärdas ovan. Jag skriver vad i systemet som tillät felet, inte vem som gjorde fel, så att alla vågar berätta om fel och vi lär oss av dem.

## 10. Ändring i riskmatrisen

Risken R2 i `docs/teststrategi.md` ("en beställning tas emot efter att plocklistan skapats"):
- **Före incidenten:** sannolikhet 2, konsekvens 3, värde 6.
- **Efter incidenten:** sannolikhet 3, konsekvens 3, värde 9.
- **Varför:** felet har hänt i drift. Jag lade till testfallen TF-2.1 till TF-2.4: gränsen före och på bryttiden, både vintertid och sommartid.
