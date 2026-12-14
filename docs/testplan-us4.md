# Testplan för US-4 Avboka en beställning

Underlag: `krav/user-stories.md` (US-4, och bryttiden i US-1), `openapi.yaml` (DELETE /bestallningar/{id}), `src/bestallningar.ts`, `src/leverans.ts`, `src/betalning.ts`, `src/app.ts`.

## Risker

Sannolikhet (S) och konsekvens (K) från 1 (låg) till 3 (hög).

| Risk | Område | Vad kan gå fel | För vem | Hur det märks | S | K | Varför |
|------|--------|----------------|---------|---------------|---|---|--------|
| Risk 1 | Teknik | Bryttiden för avbokning räknas i fel tidszon eller fel vid sommartid och vintertid. | Kund och kök | Kunden nekas avbokning för tidigt, eller avbokar efter att kassen är packad och får pengarna tillbaka. | 2 | 3 | Bryttiden har redan gett en incident (vecka 46), och efter bryttiden har köket börjat packa. |
| Risk 2 | Teknik | Två avbokningar av samma beställning skickas samtidigt och båda återbetalas. | Företaget | Kunden får pengarna tillbaka två gånger. | 2 | 3 | Kontrollen "redan avbokad" och återbetalningen sker inte i ett steg, och ett dubbelklick räcker. |
| Risk 3 | Teknik | Betaltjänsten svarar inte vid återbetalning, men beställningen markeras ändå som `AVBOKAD`. | Kund | Beställningen är avbokad men pengarna kommer aldrig. | 2 | 3 | Betaltjänsten är extern och kan sluta svara; kravet säger inget om detta fall. |
| Risk 4 | Teknik | Pengarna återbetalas men beställningen blir inte `AVBOKAD`. | Företaget och kök | Kassen packas och levereras fast kunden fått pengarna tillbaka. | 1 | 3 | Två steg som måste lyckas tillsammans. |
| Risk 5 | Data | En avbokad beställning finns kvar i plocklistan. | Kök | Köket packar en kasse som ingen har betalat för. | 2 | 3 | Plocklistan och avbokningen hänger ihop men testas ofta var för sig. |
| Risk 6 | Data | Fel belopp återbetalas (utan frakt, utan rabatt, eller dubbelt). | Kund och företaget | Kunden får tillbaka för lite eller för mycket. | 2 | 2 | Kravet säger "beloppet" men inte om frakten ingår. |
| Risk 7 | Data | Rabattkoden `VALKOMMEN20` kan inte användas igen efter att den första beställningen avbokats, eller kan användas flera gånger genom att beställa och avboka. | Kund och företaget | Kunden nekas rabatten, eller får den många gånger. | 2 | 2 | US-2 räknar "tidigare betald beställning", och kravet säger inte om en avbokad räknas. |
| Risk 8 | Säkerhet | Vem som helst kan avboka en annan kunds beställning genom att gissa beställningsnumret. | Kund | Kundens beställning avbokas utan att kunden vill det, och ingen kasse kommer. | 3 | 3 | Beställningsnumren är lätta att gissa (`b-5001`, `b-5002`), och kravet nämner ingen inloggning (SAL F2). |
| Risk 9 | Säkerhet | Avbokningar loggas inte, så det går inte att se vem som avbokade. | Företaget | Vid en klagan går det inte att visa vad som hände. | 2 | 2 | Avbokning flyttar pengar och bör kunna spåras (SAL F9). |
| Risk 10 | Användning | Kunden får inget meddelande, eller två meddelanden vid dubbel avbokning. | Kund | Kunden vet inte om avbokningen gick igenom. | 2 | 2 | Aviseringen är en extern tjänst som anropas utan att svaret väntas in. |
| Risk 11 | Användning | Andra avbokningen av samma beställning ger ett svar som ser ut som ett fel, eller som om en ny återbetalning gjorts. | Kund | Kunden blir osäker på om pengarna kommer en eller två gånger. | 2 | 1 | Kravet säger bara att ingen ny återbetalning görs, inte vad kunden ska se. |

### Indata med gränser

| Indata | Gräns | Gränsvärden att testa |
|--------|-------|-----------------------|
| Tidpunkt för avbokning | bryttiden, söndag 23.59 svensk tid veckan före leveransveckan | Söndag 23:59:00, söndag 23:59:59 (OSÄKER), måndag 00:00:00. |
| Bryttid på vintern | svensk tid är UTC+1 | 2026-W46: söndag 8 november 2026 23:59 svensk tid = 22:59 UTC. |
| Bryttid på sommaren | svensk tid är UTC+2 | 2026-W27: söndag 28 juni 2026 23:59 svensk tid = 21:59 UTC. |
| Bryttid över årsskiftet | ISO-vecka 1 | 2027-W01: söndag 3 januari 2027 23:59 svensk tid. |
| Beställningens status | `BETALD` eller `AVBOKAD` | Betald, avbokad en gång, avbokad två gånger. |
| Beställningsnummer | måste finnas | Finns, finns inte (`b-9999`), tomt. |

## Testfall

| Id | Risk | Indata | Förväntat resultat (ur kravet) |
|----|------|--------|--------------------------------|
| Test 1 | Risk 1 | Betald beställning till 2026-W46, avbokas onsdag 4 november 2026 | Status 200. Beställningen får status `AVBOKAD`, beloppet återbetalas en gång, och kunden får ett meddelande. |
| Test 2 | Risk 1 | Betald beställning till 2026-W46, avbokas söndag 8 november 2026 23:59:00 svensk tid (22:59:00 UTC) | Status 200, status `AVBOKAD`, återbetalning görs. |
| Test 3 | Risk 1 | Betald beställning till 2026-W46, avbokas måndag 9 november 2026 00:00:00 svensk tid (23:00:00 UTC söndag) | Status 409, felet `BRYTTID_PASSERAD`. Beställningen är kvar som `BETALD`, ingen återbetalning görs. |
| Test 4 | Risk 1 | Betald beställning till 2026-W46, avbokas söndag 8 november 2026 23:59:30 svensk tid | OSÄKER. Beror på om "23.59" betyder minuten 23:59 ut eller exakt 23:59:00. |
| Test 5 | Risk 1 | Betald beställning till 2026-W27, avbokas söndag 28 juni 2026 23:59 svensk tid (21:59 UTC) | Status 200, status `AVBOKAD`. |
| Test 6 | Risk 1 | Betald beställning till 2026-W27, avbokas måndag 29 juni 2026 00:00 svensk tid (22:00 UTC söndag) | Status 409, `BRYTTID_PASSERAD`. |
| Test 7 | Risk 1 | Betald beställning till 2027-W01, avbokas måndag 4 januari 2027 00:00 svensk tid | Status 409, `BRYTTID_PASSERAD`. |
| Test 8 | Risk 1 | Betald beställning, avbokas under leveransveckan (tisdagen) | Status 409, `BRYTTID_PASSERAD`. |
| Test 9 | Risk 11 | Avbokad beställning avbokas igen före bryttiden | Ingen ny återbetalning görs. Totalt en återbetalning. Beställningen är kvar som `AVBOKAD`. OSÄKER vilken status och vilket svar kunden ska få. |
| Test 10 | Risk 11 | Avbokad beställning avbokas igen efter bryttiden | Ingen ny återbetalning görs. OSÄKER om svaret ska vara 200 eller 409 `BRYTTID_PASSERAD`. |
| Test 11 | Risk 2 | Två avbokningar av samma betalda beställning skickas samtidigt | Exakt en återbetalning görs. Beställningen har status `AVBOKAD`. |
| Test 12 | Risk 10 | Avbokad beställning avbokas igen | Kunden får inget nytt meddelande. OSÄKER, kravet säger bara att ingen ny återbetalning görs. |
| Test 13 | Risk 3 | Betald beställning, betaltjänsten svarar inte vid återbetalning | OSÄKER. Kravet säger inte vad som ska hända. Beställningen får i alla fall inte bli `AVBOKAD` utan att pengarna återbetalas eller att återbetalningen görs senare. |
| Test 14 | Risk 5 | Betald beställning till 2026-W46 avbokas, sedan hämtas plocklistan för 2026-W46 | Den avbokade beställningen finns inte i plocklistan. |
| Test 15 | Risk 5 | Avbokning efter bryttiden nekas, sedan hämtas plocklistan | Beställningen finns kvar i plocklistan som `BETALD`. |
| Test 16 | Risk 6 | Betald beställning med frakt och rabattkod avbokas | Beloppet som återbetalas är det belopp kunden betalade. OSÄKER om frakten ingår. |
| Test 17 | Risk 7 | Kundens första beställning med `VALKOMMEN20` avbokas, sedan ny beställning med `VALKOMMEN20` | OSÄKER. Kravet säger inte om en avbokad beställning räknas som "tidigare betald beställning". |
| Test 18 | Risk 8 | Beställningsnummer som inte finns (`b-9999`) | Status 404, felet `BESTALLNING_SAKNAS` (står i openapi.yaml, inte i kravet). Ingen återbetalning. |
| Test 19 | Risk 8 | Kund B avbokar kund A:s beställning | OSÄKER. Kravet saknar inloggning. Säkerhetskravet (SAL F2) säger att bara ägaren får avboka, troligen med status 403 eller 404. |
| Test 20 | Risk 9 | Lyckad avbokning, läs serverns logg | Loggen visar att beställningen avbokades, men inga kortuppgifter eller tokens. OSÄKER vilka uppgifter som ska loggas. |
| Test 21 | Risk 10 | Lyckad avbokning, aviseringstjänsten fungerar | Exakt ett meddelande till rätt kund om att beställningen är avbokad. |
| Test 22 | Risk 10 | Lyckad avbokning, aviseringstjänsten svarar inte | OSÄKER. Kravet säger inte om avbokningen ändå gäller. |
| Test 23 | Risk 4 | Lyckad avbokning, hämta beställningen med GET /bestallningar/{id} | Status 200. Beställningen har status `AVBOKAD`. |

## Frågor till verksamheten

1. Betyder "söndag kl. 23.59" att hela minuten 23:59 är tillåten (till 23:59:59), eller att det är stängt från 23:59:00?
2. Vad ska kunden få för svar när en redan avbokad beställning avbokas igen? Och vad gäller om det sker efter bryttiden?
3. Vad händer om betaltjänsten inte svarar vid återbetalning? Ska avbokningen nekas, eller ska återbetalningen göras senare?
4. Återbetalas hela beloppet, frakten inräknad?
5. Räknas en avbokad beställning som "tidigare betald beställning" för `VALKOMMEN20`?
6. Vem får avboka en beställning? Ska kunden vara inloggad, och vad ska den få se om den försöker avboka någon annans?
7. Ska kunden få ett meddelande om avbokningen även när aviseringstjänsten inte svarar? Ska det skickas igen senare?
8. Vad ska loggas vid en avbokning, och hur länge ska det sparas?
9. Kan kunden avboka en del av beställningen (till exempel 1 av 3 kassar), eller bara hela?
