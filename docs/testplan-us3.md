# Testplan för US-3 Registrera kund

Underlag: `krav/user-stories.md` (US-3), `openapi.yaml` (POST /kunder, GET /kunder/{id}), `src/kunder.ts`, `src/app.ts`.

## Risker

Sannolikhet (S) och konsekvens (K) från 1 (låg) till 3 (hög).

| Risk | Område | Vad kan gå fel | För vem | Hur det märks | S | K | Varför |
|------|--------|----------------|---------|---------------|---|---|--------|
| Risk 1 | Data | Postnummer på gränsen till leveransområdet (09999, 10000, 19999, 20000) hamnar på fel sida. | Kund och företaget | Kunder utanför området godtas och kassen kan inte levereras, eller kunder inom området nekas. | 2 | 3 | Gränsvärden är en vanlig felkälla, och fel här betyder en kasse som inte går att leverera. |
| Risk 2 | Data | Postnummer skrivet med mellanslag (`114 55`) nekas, trots att det är det vanliga sättet att skriva det i Sverige. | Kund | Kunden får `OGILTIGT_POSTNUMMER` för ett riktigt postnummer. | 3 | 2 | De flesta svenskar skriver postnumret med mellanslag. |
| Risk 3 | Data | Samma e-postadress registreras två gånger med olika stora bokstäver eller mellanslag (`Anna@Example.com`, ` anna@example.com`). | Kund | Två konton för samma person, och `EPOST_FINNS` fungerar inte. | 2 | 2 | E-postadresser skrivs ofta med olika stora bokstäver. |
| Risk 4 | Data | Ogiltig e-postadress godtas (saknar @, saknar domän) eller giltig nekas (plus-tecken, ny toppdomän). | Kund | Kunden får aldrig meddelanden, eller kan inte registrera sig. | 2 | 2 | Kravet säger "giltig" utan att säga vad det betyder. |
| Risk 5 | Data | Namn med bara mellanslag godtas som namn. | Kök | Tom etikett på kassen. | 2 | 2 | Ett namn av mellanslag ser ifyllt ut men är tomt. |
| Risk 6 | Teknik | Etiketten blir fel för namn med ett ord, tre ord, bindestreck, å, ä, ö eller extra mellanslag. | Kök och kund | Etiketten visar fel namn, eller utskriften kraschar. | 3 | 2 | Kravet visar bara ett exempel med två enkla namn. |
| Risk 7 | Teknik | Två registreringar med samma e-post samtidigt ger två kunder. | Kund | Dubbla konton. | 1 | 2 | Kräver två anrop på exakt samma gång. |
| Risk 8 | Säkerhet | Allergier (hälsouppgift, känslig enligt GDPR) visas för fler än de som packar kassen: på etiketten, i loggar eller i svaret från GET /kunder/{id}. | Kund | Vem som helst med ett kundnummer kan läsa kundens allergier. | 3 | 3 | Kravet säger att uppgiften bara används för att packa rätt kasse, och kundnummer är lätta att gissa (`k-1001`). |
| Risk 9 | Säkerhet | `EPOST_FINNS` avslöjar vilka e-postadresser som är kunder (user enumeration). | Kund | En angripare kan testa e-postadresser och se vilka som är kunder. | 2 | 2 | Felkoden står i kravet, men den ger information till vem som helst. |
| Risk 10 | Säkerhet | Kod eller HTML i namnet (`<script>`) körs när namnet visas i webbläsaren eller på etiketten. | Kund och kök | Script körs i någon annans webbläsare (XSS). | 2 | 3 | Namnet är fri text från användaren (SAL F4). |
| Risk 11 | Säkerhet | Mycket långa värden (namn, e-post, många allergier) godtas utan gräns. | Företaget | Servern blir långsam eller minnet tar slut. | 1 | 2 | Kravet säger ingen maxlängd. |
| Risk 12 | Användning | Kunden får bara en felkod fast flera fält är fel. | Kund | Kunden rättar ett fel i taget och skickar flera gånger. | 2 | 1 | Kravet säger inte om alla fel ska visas eller bara det första. |
| Risk 13 | Användning | Kunden kan inte rätta eller ta bort sina allergier. | Kund | Fel kasse packas, och kunden kan riskera sin hälsa. | 2 | 3 | Kravet nämner bara att kunden "kan ange" allergier. |

### Indata med gränser

| Indata | Gräns | Gränsvärden att testa |
|--------|-------|-----------------------|
| Postnummer, form | fem siffror | `11455` (fem), `1145` (fyra), `114555` (sex), `1145A`, `114 55` (OSÄKER), tomt. |
| Postnummer, leveransområde | börjar på 10 till 19 | `09999`, `10000`, `19999`, `20000`. |
| Namn | får inte saknas | tomt, bara mellanslag, ett tecken (`A`). |
| Namn, längd | ingen gräns i kravet | Mycket långt namn, till exempel 10 000 tecken (OSÄKER). |
| E-post | giltig | `anna@example.com`, `anna@example`, `anna.example.com`, `@example.com`, `anna@`, `anna+mat@example.com`. |
| E-post, dubblett | redan registrerad | Exakt samma adress, samma adress med stora bokstäver, samma adress med mellanslag före. |
| Namn till etikett | förnamn och efternamn | Ett ord, två ord, tre ord, bindestreck, å/ä/ö, extra mellanslag mellan orden. |

## Testfall

| Id | Risk | Indata | Förväntat resultat (ur kravet) |
|----|------|--------|--------------------------------|
| Test 1 | Risk 1 | Namn `Anna Svensson`, e-post `anna@example.com`, postnummer `11455` | Status 201. Kunden skapas och får ett kundnummer. |
| Test 2 | Risk 1 | Postnummer `10000`, övrigt giltigt | Status 201. Kunden skapas. |
| Test 3 | Risk 1 | Postnummer `19999`, övrigt giltigt | Status 201. Kunden skapas. |
| Test 4 | Risk 1 | Postnummer `09999`, övrigt giltigt | Status 400, felet `UTANFOR_LEVERANSOMRADE`. Ingen kund skapas. |
| Test 5 | Risk 1 | Postnummer `20000`, övrigt giltigt | Status 400, felet `UTANFOR_LEVERANSOMRADE`. Ingen kund skapas. |
| Test 6 | Risk 1 | Postnummer `1145` (fyra siffror) | Status 400, felet `OGILTIGT_POSTNUMMER`. |
| Test 7 | Risk 1 | Postnummer `114555` (sex siffror) | Status 400, felet `OGILTIGT_POSTNUMMER`. |
| Test 8 | Risk 1 | Postnummer `1145A` | Status 400, felet `OGILTIGT_POSTNUMMER`. |
| Test 9 | Risk 1 | Postnummer saknas | Status 400, felet `OGILTIGT_POSTNUMMER`. |
| Test 10 | Risk 2 | Postnummer `114 55` | OSÄKER. Kravet säger inte om mellanslag är tillåtet. Om ja: status 201 och postnumret sparas som `11455`. |
| Test 11 | Risk 5 | Namn saknas | Status 400, felet `NAMN_SAKNAS`. |
| Test 12 | Risk 5 | Namn är bara mellanslag `"   "` | Status 400, felet `NAMN_SAKNAS`. |
| Test 13 | Risk 4 | E-post `anna.example.com` (saknar @) | Status 400, felet `OGILTIG_EPOST`. |
| Test 14 | Risk 4 | E-post `anna@` (saknar domän) | Status 400, felet `OGILTIG_EPOST`. |
| Test 15 | Risk 4 | E-post `anna@example` (saknar toppdomän) | OSÄKER. Kravet säger inte vad "giltig" betyder. |
| Test 16 | Risk 4 | E-post `anna+mat@example.com` | Status 201. Plus-tecken är tillåtet i en riktig e-postadress. OSÄKER om verksamheten håller med. |
| Test 17 | Risk 3 | Registrera `anna@example.com` två gånger | Andra gången: status 409, felet `EPOST_FINNS` (status ur openapi.yaml). Bara en kund finns. |
| Test 18 | Risk 3 | Registrera `anna@example.com`, sedan `Anna@Example.COM` | OSÄKER. Troligen status 409, `EPOST_FINNS`, eftersom det är samma brevlåda. |
| Test 19 | Risk 3 | Registrera `anna@example.com`, sedan ` anna@example.com ` med mellanslag | OSÄKER. Troligen status 409, `EPOST_FINNS`. |
| Test 20 | Risk 7 | Två registreringar med samma e-post skickas samtidigt | En lyckas med status 201, den andra får status 409, `EPOST_FINNS`. |
| Test 21 | Risk 12 | Namn saknas och postnummer `1145` | OSÄKER. Kravet säger inte om båda felen eller bara ett ska visas. |
| Test 22 | Risk 6 | Kund `Anna Svensson`, postnummer `11455`, skriv ut etikett | `A. SVENSSON, 11455` (exemplet i kravet). |
| Test 23 | Risk 6 | Kund `åsa öberg`, postnummer `11455` | `Å. ÖBERG, 11455`. |
| Test 24 | Risk 6 | Kund `Anna Maria Svensson` | OSÄKER. Troligen `A. SVENSSON, ...`, men kravet säger inte vilket ord som är efternamn. |
| Test 25 | Risk 6 | Kund `Anna Svensson-Berg` | `A. SVENSSON-BERG, ...`. |
| Test 26 | Risk 6 | Kund `Madonna` (ett ord) | OSÄKER. Kravet säger inte vad etiketten ska visa när efternamn saknas. Etiketten får inte krascha. |
| Test 27 | Risk 6 | Kund `Anna   Svensson` (flera mellanslag) | `A. SVENSSON, ...`. |
| Test 28 | Risk 8 | Kund med allergin `nötter`, skriv ut etikett | Etiketten visar bara initial, efternamn och postnummer, inte allergin. |
| Test 29 | Risk 8 | Kund med allergin `nötter`, hämta kunden med GET /kunder/{id} utan inloggning | OSÄKER. Kravet säger att allergier bara används för packning. Troligen ska svaret inte visa allergier till någon utan behörighet. |
| Test 30 | Risk 8 | Kund med allergier registreras, läs serverns logg | Loggen innehåller inte allergierna. |
| Test 31 | Risk 13 | Kund utan allergier | Status 201. Kunden skapas med en tom lista med allergier. |
| Test 32 | Risk 9 | Registrera en e-post som redan finns, jämför svaret med en ny e-post | OSÄKER. Kravet kräver `EPOST_FINNS`, vilket avslöjar att adressen finns. Verksamheten behöver bestämma om det är acceptabelt. |
| Test 33 | Risk 10 | Namn `<script>alert(1)</script> Svensson` | Status 201 eller 400 (OSÄKER). Om kunden skapas visas namnet som text och skriptet körs aldrig. |
| Test 34 | Risk 11 | Namn med 10 000 tecken | OSÄKER. Kravet säger ingen maxlängd. |
| Test 35 | Risk 4 | Ogiltig JSON i anropet | Status 400. Svaret innehåller bara en felkod, ingen stack trace. |

## Frågor till verksamheten

1. Får kunden skriva postnumret med mellanslag (`114 55`)?
2. Gäller hela intervallet 10000–19999, eller finns postnummer i det intervallet som ni inte levererar till?
3. Vad räknas som en "giltig" e-postadress? Räcker det med `namn@domän.toppdomän`?
4. Är `Anna@Example.com` och `anna@example.com` samma kund?
5. Ska kunden se alla fel på en gång, eller bara ett?
6. Vilket ord är efternamnet när namnet har tre ord? Vad ska etiketten visa när kunden bara har ett namn?
7. Finns det en längsta längd för namn, e-post och allergier?
8. Vem får se kundens allergier? Ska de synas när någon hämtar kunden via API:et?
9. Hur länge sparas allergierna, och kan kunden ändra eller ta bort dem (GDPR)?
10. Är det acceptabelt att `EPOST_FINNS` visar att en adress redan är kund, eller ska svaret se likadant ut oavsett?
11. Får namnet innehålla tecken som `<` och `>`, eller ska de avvisas?
12. Ska kundnumret visas för kunden, och ska det vara svårt att gissa?
