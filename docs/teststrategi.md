# Teststrategi för Matkassen

Arbete 1 i kursprojektet. Föreläsning: D3-F1 Riskbaserad testdesign.

Underlag:
- Kraven i `krav/user-stories.md` och kontraktet i `openapi.yaml`
- Agentens testplaner: `docs/testplan-us1.md`, `docs/testplan-us3.md`, `docs/testplan-us4.md` och US-2 i `matning/korningar/`
- Verksamhetens åtta punkter (föreläsning 1, del 4)
- Incidenten vecka 46 (`docs/incident.md`)

Belopp skrivs i öre, som i koden. 800 kr = 80000 öre.

## Utgångsläget

Täckning före mitt arbete (`npm run test:tackning`). Täckning visar vilken kod testerna kör, inte om resultatet kontrolleras.

| Fil | Radtäckning | Grentäckning | Vad det visar |
|---|---|---|---|
| pris.ts | 95,65 % | 84,61 % | Hög täckning, men frakten och momsen är fel mot kravet. Testerna kör raderna utan att jämföra med kravet |
| leverans.ts | 48,14 % | 40 % | Bryttiden var dåligt testad. Där hände incidenten |
| kunder.ts | 96,29 % | 59,09 % | Hög radtäckning, men postnummer med mellanslag och ett enda namn testas inte |
| rabattkoder.ts | 20 % | 14,28 % | Nästan otestad |

## 1. Riskmatris

S = sannolikhet, K = konsekvens, båda 1–3. Värde = S × K.

| Id | Risk: vad händer, för vem | S | K | Värde | Källa | Skäl |
|---|---|---|---|---|---|---|
| R1 | Momsen på kvittot räknas fel. Kund och bokföring får fel belopp | 3 | 3 | 9 | US-2:6, verksamheten | Samma formel på varje kvitto. Verksamheten: moms = belopp × 12 / 112 |
| R2 | En beställning tas emot efter att plocklistan skapats. Kunden betalar men kassen packas inte | 3 | 3 | 9 | US-1:3, verksamheten, incidenten | Har hänt (vecka 46). Före incidenten: S 2, värde 6. Höjd till S 3 eftersom felet har inträffat. Söndag kväll är veckans topp |
| R3 | Frakt tas ut fast summan ger fri frakt. Kunden betalar 59 kr för mycket | 3 | 2 | 6 | US-2:5, verksamheten | Regeln har en gräns. Två snabbkassar kostar exakt 800 kr och är vanligast |
| R4 | Kunden debiteras men ingen beställning skapas, eller debiteras två gånger, när betaltjänsten strular | 1 | 3 | 3 | US-1:4, verksamheten | Betaltjänsten ägs av en annan leverantör. Sällsynt, men pengar utan vara |
| R5 | Rabattkoden för första beställningen ger rabatt flera gånger | 2 | 2 | 4 | US-2:3, agenten | Flera villkor samtidigt. rabattkoder.ts har 20 % täckning |
| R6 | Ett felmeddelande hjälper inte kunden att rätta sitt fel | 2 | 1 | 2 | US-3:2, agenten | Kunden kan oftast gissa vad som är fel |
| R7 | En kasse har fel namn i listan | 1 | 1 | 1 | US-2, agenten | Syns direkt och rättas på en minut |
| R8 | Registrering med en e-post som redan finns svarar 400 i stället för 409. Webbsidan visar fel meddelande | 3 | 1 | 3 | openapi.yaml, agenten | Felet finns i koden nu (`src/kunder.ts` rad 40). Konsekvensen är liten för kunden |
| R9 | Postnummer med mellanslag (114 55) nekas. Kunden kan inte registrera sig | 3 | 2 | 6 | US-3:2, verksamheten | De flesta skriver postnummer med mellanslag |
| R10 | Etiketten kraschar eller blir fel för kunder med ett enda namn. Kassen får ingen etikett | 3 | 2 | 6 | US-3:6, verksamheten | Alla har inte för- och efternamn. Kravet visar bara ett exempel |
| R11 | Allergier hamnar i loggar, testdata eller hos fel person | 2 | 3 | 6 | US-3:5, verksamheten, agenten | Hälsouppgifter är känsliga personuppgifter enligt dataskyddsförordningen |
| R12 | Någon beställer eller avbokar i en annan kunds namn genom att gissa kundnummer eller beställningsnummer | 3 | 3 | 9 | agenten | Numren går i ordning (k-1001, k-1002) och det finns ingen inloggning |

### Riskmatrisen som rutnät

| Sannolikhet ↓ / Konsekvens → | 1 liten | 2 kännbar | 3 allvarlig |
|---|---|---|---|
| **3 trolig** | R8 | R3, R9, R10 | R1, R2, R12 |
| **2 möjlig** | R6 | R5 | R11 |
| **1 osannolik** | R7 | | R4 |

### Antal risker per värde

| Riskvärde | Antal | Vad det betyder |
|---|---|---|
| 6–9 | 7 (R1, R2, R3, R9, R10, R11, R12) | Testas först: vanliga fallet, gränserna och felfallen |
| 3–4 | 3 (R4, R5, R8) | Regeln och dess gränser testas |
| 1–2 | 2 (R6, R7) | Testas inte. Skälet står i del 3 |

R4 har värde 3 men konsekvens 3. Den testas ändå, eftersom felet gäller pengar.

## 2. Testfall

Förväntat resultat är räknat ur kravet eller verksamhetens svar, inte ur koden.

| Id | Risk | Indata | Förväntat resultat | Gränsvärde | Nivå |
|---|---|---|---|---|---|
| TF-1.1 | R1 | Att betala 60800 öre | Moms 6514 öre (60800 × 12 / 112 = 6514,3, avrundat) | | |
| TF-1.2 | R1 | Att betala 45900 öre | Moms 4918 öre (45900 × 12 / 112 = 4917,9, avrundat) | | |
| TF-2.1 | R2 | Vecka 2026-W46, beställning söndag 8 nov 23:59:59 svensk tid (22:59:59 UTC) | Beställningen tas emot | JA, sista sekunden före | |
| TF-2.2 | R2 | Vecka 2026-W46, beställning måndag 9 nov 00:00:00 svensk tid (23:00:00 UTC) | 409 `BRYTTID_PASSERAD`, ingen debitering | JA, på gränsen | |
| TF-2.3 | R2 | Vecka 2026-W27 (sommartid), söndag 28 juni 23:59:59 svensk tid (21:59:59 UTC) | Beställningen tas emot | JA, sommartid | |
| TF-2.4 | R2 | Vecka 2026-W27, måndag 29 juni 00:00:00 svensk tid (22:00:00 UTC) | 409 `BRYTTID_PASSERAD` | JA, sommartid | |
| TF-3.1 | R3 | Summa efter rabatt 79999 öre | Frakt 5900 öre | JA, under gränsen | |
| TF-3.2 | R3 | Summa efter rabatt 80000 öre (två snabbkassar) | Frakt 0 öre | JA, på gränsen | |
| TF-3.3 | R3 | Summa efter rabatt 80001 öre | Frakt 0 öre | JA, över gränsen | |
| TF-4.1 | R4 | Betaltjänsten svarar inte | Ingen beställning skapas, felet `BETALTJANST_SVARAR_INTE` | | |
| TF-5.1 | R5 | Koden `VALKOMMEN20` för en kund som redan har en betald beställning | Felet `RABATTKOD_BARA_FORSTA` | | |
| TF-8.1 | R8 | Registrering med en e-post som redan finns | 409 `EPOST_FINNS` (enligt `openapi.yaml`) | | |
| TF-9.1 | R9 | Postnummer `114 55` | Kunden skapas, postnumret sparas som `11455` | | |
| TF-9.2 | R9 | Postnummer `09999` och `20000` | `UTANFOR_LEVERANSOMRADE` | JA, utanför på båda sidor | |
| TF-9.3 | R9 | Postnummer `10000` och `19999` | Kunden skapas | JA, innanför på båda sidor | |
| TF-10.1 | R10 | Kund med namnet `Svensson`, postnummer 11455 | Etiketten skapas utan krasch. Exakt text är en fråga till verksamheten (del 4) | | |

## 3. Det jag inte testar, och varför

- **R7, kassens namn i listan (värde 1):** felet syns direkt, kostar inget och rättas på en minut.
- **R6, felmeddelanden som inte hjälper (värde 2):** kunden kan oftast gissa vad som är fel. Felkoderna testas ändå indirekt i de andra testfallen.
- **R12, ingen inloggning (värde 9):** det går inte att testa en inloggning som inte finns. Det är en lucka i kraven, inte ett fel i koden. Jag lyfter den som fråga till verksamheten i stället.
- **R11, allergier (värde 6):** testas inte med testfall nu. Den hanteras i arbete 3 (syntetisk testdata och dataskyddsbedömning), där inga riktiga allergier får finnas i testdatan.

## 4. Frågor till verksamheten

Svaren kommer från verksamhetens åtta punkter (föreläsning 1) och från incidenten.

- Vilken tidszon gäller bryttiden? **Svar:** svensk tid, sommar som vinter. Plocklistan skapas måndag 00.00 svensk tid.
- Ska postnummer med mellanslag godtas? **Svar:** ja.
- Finns kunder med ett enda namn? **Svar:** ja, och med dubbelnamn och efternamn i flera delar.
- Hur räknas momsen? **Svar:** priserna är inklusive moms, och momsen är beloppet × 12 / 112.
- Vilken beställning är vanligast? **Svar:** två snabbkassar, exakt 800 kr, med fri frakt.
- Är allergier känsliga? **Svar:** ja. De får inte hamna i loggar, testdata eller hos fel person.
- Kan betaltjänsten strula? **Svar:** ja. En kund får aldrig debiteras två gånger.
- När kommer flest beställningar? **Svar:** söndag kväll, ungefär en tredjedel de sista två timmarna före bryttiden.
- **Utan svar:** betyder "söndag kl. 23.59" gränsen 23.59.00 eller måndag 00.00.00?
- Vad ska etiketten visa för en kund med ett enda namn? **Mitt antagande:** hela namnet med stora bokstäver, till exempel GÖRAN, 19499. Samma svar som verksamheten gav i föreläsning D3-F3.
- **Utan svar:** ska kunder logga in? Utan inloggning kan vem som helst beställa och avboka i en annans namn (R12).

## 5. Vad agenten hittade, och vad bara verksamheten och jag hittade

| Agenten hittade | Bara verksamheten eller jag hittade |
|---|---|
| Bryttiden i fel tidszon och vid sommartid (US-1, risk 1) | Att plocklistan skapas måndag 00.00 svensk tid. Utan den uppgiften går felet inte att se i kraven |
| Postnummer med mellanslag och ett enda namn (US-3, risk 2 och 6) | Att två snabbkassar för exakt 800 kr är vanligast. Det gör frakten vid gränsen till ett dagligt fel |
| Ingen inloggning: beställa och avboka i någon annans namn (US-1 och US-4, risk 8) | Att en tredjedel av beställningarna kommer de sista två timmarna. Det höjer sannolikheten för R2 |
| Allergier kan läcka (US-3, risk 8) | Att testerna för momsen använde kodens egen formel som facit (granskningen i arbete 4) |
| 409 mot 400 för `EPOST_FINNS` (kontraktet mot koden) | Prioriteringen: vilka risker som testas först och vilka som väljs bort |

Agenten gav bredd: 35 risker och 90 testfall för tre användarberättelser. Riskmatrisen avgör vilka som blir tester.

## 6. Var i repot

- Fil: `docs/teststrategi.md`
- Agentens testplaner: `docs/testplan-us1.md`, `docs/testplan-us3.md`, `docs/testplan-us4.md`
- Commit: (fylls i efter commit)
