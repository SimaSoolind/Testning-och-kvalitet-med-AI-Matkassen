# Testplan för US-1 Lägga en beställning

Underlag: `krav/user-stories.md` (US-1), `openapi.yaml` (POST /bestallningar), `src/bestallningar.ts`, `src/leverans.ts`, `src/betalning.ts`, `src/avisering.ts`.

## Risker

Sannolikhet (S) och konsekvens (K) från 1 (låg) till 3 (hög).

| Risk | Område | Vad kan gå fel | För vem | Hur det märks | S | K | Varför |
|------|--------|----------------|---------|---------------|---|---|--------|
| Risk 1 | Teknik | Bryttiden räknas i fel tidszon eller fel vid sommartid och vintertid. | Kund och kök | Kunden nekas för tidigt, eller beställer efter att plocklistan är gjord och får ingen kasse. | 2 | 3 | Tidszoner har redan gett en incident (vecka 46), och ett fel betyder betald kasse som aldrig packas. |
| Risk 2 | Teknik | Betaltjänsten svarar inte, men en beställning skapas ändå, eller pengar dras utan att en beställning skapas. | Kund och företaget | Beställning utan betalning, eller kund som betalat utan att få något. | 2 | 3 | Betaltjänsten är extern och kan sluta svara när som helst; felet gäller pengar. |
| Risk 3 | Teknik | Meddelandet med leveransdagen skickas inte, eller skickas innan beställningen är sparad. | Kund | Kunden får inget meddelande, eller ett meddelande om en beställning som inte finns. | 2 | 2 | Aviseringen är en extern tjänst som anropas utan att svaret väntas in. |
| Risk 4 | Teknik | Samma beställning skickas två gånger (dubbelklick, nytt försök efter långsamt svar). | Kund | Två beställningar och två dragningar på kontot. | 2 | 3 | Kravet säger inget om dubbla anrop, och kunden betalar dubbelt. |
| Risk 5 | Data | Antal utanför 1–3, eller antal som inte är ett heltal (1,5, text, tomt), godtas. | Kund och kök | Beställning på 0, 4 eller 1,5 kassar. | 1 | 2 | Gränsen står tydligt i kravet, men indata från användaren kan ha vilken form som helst. |
| Risk 6 | Data | Leveransvecka i fel format, i det förflutna eller som inte finns (vecka 00, vecka 54) godtas. | Kund och kök | Beställning till en vecka som aldrig levereras. | 2 | 2 | Veckan kommer som text från klienten. |
| Risk 7 | Data | Veckor runt årsskiftet (vecka 53 och vecka 1) får fel bryttid. | Kund | Kunden nekas eller godtas fel dag vid nyår. | 2 | 2 | ISO-veckor över årsskiftet är en vanlig felkälla. |
| Risk 8 | Säkerhet | Någon beställer i en annan kunds namn genom att skicka in den kundens kundnummer. | Kund | En annan kund debiteras för en kasse hen inte beställt. | 3 | 3 | Kundnumret är lätt att gissa (`k-1001`, `k-1002`) och kravet nämner ingen inloggning. |
| Risk 9 | Säkerhet | Felsvar visar interna detaljer (stack trace, betaltjänstens fel). | Företaget | Felsvaret innehåller mer än felkoden. | 1 | 2 | Okända fel kan läcka information som hjälper en angripare (SAL F5). |
| Risk 10 | Användning | Meddelandet säger fel leveransdag eller bara veckonummer. | Kund | Kunden vet inte vilket datum kassen kommer. | 2 | 2 | Kravet säger "leveransdagen" men inte hur den ska skrivas. |
| Risk 11 | Användning | Flera fel på en gång ger en felkod som inte hjälper kunden (till exempel `BRYTTID_PASSERAD` när antalet också är fel). | Kund | Kunden rättar fel sak först. | 2 | 1 | Kravet säger inte i vilken ordning felen kontrolleras. |

### Indata med gränser

| Indata | Gräns | Gränsvärden att testa |
|--------|-------|-----------------------|
| Antal kassar | 1 till 3 | 0, 1, 3, 4. Dessutom −1, 1,5, `"2"` (text) och tomt. |
| Bryttid | söndag 23.59 svensk tid veckan före leveransveckan | Söndag 23:59:00, söndag 23:59:59 (OSÄKER), måndag 00:00:00. |
| Bryttid på vintern | svensk tid är UTC+1 | 2026-W46: söndag 8 november 2026 23:59 svensk tid = 22:59 UTC. |
| Bryttid på sommaren | svensk tid är UTC+2 | 2026-W27: söndag 28 juni 2026 23:59 svensk tid = 21:59 UTC. |
| Bryttid samma dygn som sommartiden slutar | 25 oktober 2026 | 2026-W44: söndag 25 oktober 2026 23:59 svensk tid = 22:59 UTC. |
| Bryttid samma dygn som sommartiden börjar | 29 mars 2026 | 2026-W14: söndag 29 mars 2026 23:59 svensk tid = 21:59 UTC. |
| Leveransvecka över årsskiftet | ISO-vecka 1 | 2027-W01: söndag 3 januari 2027 23:59 svensk tid. |
| Veckonummer | 01 till 52 eller 53 | 00, 01, 53 (finns 2026), 54. |

## Testfall

| Id | Risk | Indata | Förväntat resultat (ur kravet) |
|----|------|--------|--------------------------------|
| Test 1 | Risk 5 | Registrerad kund, 1 kasse, vecka före bryttid | Status 201. Beställningen har status `BETALD`. Kunden får ett meddelande med leveransdagen. |
| Test 2 | Risk 5 | Registrerad kund, 3 kassar, vecka före bryttid | Status 201, status `BETALD`, meddelande med leveransdagen. |
| Test 3 | Risk 5 | Antal 0 | Status 400, felet `OGILTIGT_ANTAL`. Ingen beställning skapas och inget dras. |
| Test 4 | Risk 5 | Antal 4 | Status 400, felet `OGILTIGT_ANTAL`. Ingen beställning skapas. |
| Test 5 | Risk 5 | Antal −1 | Status 400, felet `OGILTIGT_ANTAL`. |
| Test 6 | Risk 5 | Antal 1,5 | Status 400, felet `OGILTIGT_ANTAL`. OSÄKER om detta räknas som "färre än 1 eller fler än 3". |
| Test 7 | Risk 5 | Antal som text `"2"` eller saknas | OSÄKER. Troligen status 400, felet `OGILTIGT_ANTAL`. |
| Test 8 | Risk 1 | Vecka 2026-W46, klockan söndag 8 november 2026 23:59:00 svensk tid (22:59:00 UTC) | Status 201, beställningen skapas. |
| Test 9 | Risk 1 | Vecka 2026-W46, klockan måndag 9 november 2026 00:00:00 svensk tid (23:00:00 UTC söndag) | Status 409, felet `BRYTTID_PASSERAD`. Ingen beställning skapas. |
| Test 10 | Risk 1 | Vecka 2026-W46, klockan söndag 8 november 2026 23:59:30 svensk tid | OSÄKER. Beror på om "23.59" betyder minuten 23:59 ut eller exakt 23:59:00. |
| Test 11 | Risk 1 | Vecka 2026-W27, klockan söndag 28 juni 2026 23:59:00 svensk tid (21:59 UTC) | Status 201. |
| Test 12 | Risk 1 | Vecka 2026-W27, klockan måndag 29 juni 2026 00:00:00 svensk tid (22:00 UTC söndag) | Status 409, `BRYTTID_PASSERAD`. |
| Test 13 | Risk 1 | Vecka 2026-W44, klockan söndag 25 oktober 2026 23:59 svensk tid (22:59 UTC) | Status 201. Samma dygn som sommartiden slutar. |
| Test 14 | Risk 1 | Vecka 2026-W14, klockan måndag 30 mars 2026 00:00 svensk tid (22:00 UTC söndag) | Status 409, `BRYTTID_PASSERAD`. Samma dygn som sommartiden börjar. |
| Test 15 | Risk 7 | Vecka 2027-W01, klockan söndag 3 januari 2027 23:59 svensk tid | Status 201. |
| Test 16 | Risk 7 | Vecka 2027-W01, klockan måndag 4 januari 2027 00:00 svensk tid | Status 409, `BRYTTID_PASSERAD`. |
| Test 17 | Risk 6 | Vecka i det förflutna, till exempel 2026-W01 när klockan är december 2026 | Status 409, `BRYTTID_PASSERAD`. |
| Test 18 | Risk 6 | Vecka `2026-W54`, `2026-W00` och `vecka 46` | Status 400, felet `OGILTIG_VECKA` (står i openapi.yaml, inte i kravet). |
| Test 19 | Risk 6 | Vecka två år fram, till exempel 2028-W10 | OSÄKER. Kravet säger "en vecka som går att beställa till" men inte hur långt fram. |
| Test 20 | Risk 2 | Betaltjänsten svarar inte | Status 502, felet `BETALTJANST_SVARAR_INTE`. Ingen beställning finns efteråt, inget meddelande skickas, och beställningen syns inte i plocklistan. |
| Test 21 | Risk 2 | Betaltjänsten svarar mycket långsamt | OSÄKER. Kravet säger inte hur länge Matkassen ska vänta innan det räknas som "svarar inte". |
| Test 22 | Risk 2 | Betaltjänsten drar pengarna men svaret når aldrig Matkassen | OSÄKER. Kravet säger inte om pengarna ska återbetalas. |
| Test 23 | Risk 3 | Lyckad beställning, aviseringstjänsten fungerar | Exakt ett meddelande till rätt kund. Meddelandet innehåller leveransdagen, tisdagen i den beställda veckan (för 2026-W46: tisdag 10 november 2026). |
| Test 24 | Risk 3 | Lyckad beställning, aviseringstjänsten svarar inte | OSÄKER. Kravet säger inte om beställningen ändå ska gälla. |
| Test 25 | Risk 10 | Lyckad beställning till 2026-W46 | Meddelandet visar leveransdagen så att kunden förstår datumet. OSÄKER om "tisdag vecka 46" räcker eller om datumet 10 november ska stå. |
| Test 26 | Risk 4 | Samma beställning skickas två gånger direkt efter varandra | OSÄKER. Kravet säger inte om det ska bli en eller två beställningar. |
| Test 27 | Risk 8 | Kundnummer som inte finns (`k-9999`) | Status 404, felet `KUND_SAKNAS`. Ingen beställning, inget dras. |
| Test 28 | Risk 8 | Kundnummer saknas eller är tomt | Status 404, felet `KUND_SAKNAS`. OSÄKER om det i stället ska vara 400. |
| Test 29 | Risk 8 | Kund A skickar en beställning med kund B:s kundnummer | OSÄKER. Kravet saknar inloggning. Säkerhetskravet (SAL F2) säger att kundnumret ska komma från inloggningen, inte från body. |
| Test 30 | Risk 9 | Ogiltig JSON i anropet | Status 400. Svaret innehåller bara en felkod, ingen stack trace. |
| Test 31 | Risk 11 | Kund som inte finns och antal 4 | OSÄKER. Kravet säger inte vilket fel som visas först. |
| Test 32 | Risk 11 | Antal 4 och bryttiden passerad | OSÄKER. Kravet säger inte vilket fel som visas först. |

## Frågor till verksamheten

1. Betyder "söndag kl. 23.59" att hela minuten 23:59 är tillåten (till 23:59:59), eller att det är stängt från 23:59:00?
2. Vilka veckor "går att beställa till"? Hur långt fram får en kund beställa?
3. Ska meddelandet visa leveransdagens datum (till exempel "tisdag 10 november") eller räcker veckonumret?
4. Hur länge ska Matkassen vänta på betaltjänsten innan den räknas som "svarar inte"?
5. Om betaltjänsten drar pengarna men svaret försvinner: ska pengarna återbetalas automatiskt?
6. Om meddelandet inte går att skicka: gäller beställningen ändå? Ska meddelandet skickas igen?
7. Om samma beställning skickas två gånger: ska det bli två beställningar, eller ska den andra avvisas?
8. Hur visar kunden att den är den kunden? Ska kundnumret komma från inloggningen och inte från det kunden skickar in?
9. Är antal 1,5 eller antal som text ett `OGILTIGT_ANTAL`?
10. När flera fel finns på en gång: vilket fel ska kunden se först?
11. Får en kund ha flera beställningar till samma vecka, så att det totalt blir fler än 3 kassar?
