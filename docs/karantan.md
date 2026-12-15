# Karantän

Tester som ibland blir röda utan att koden har ändrats. Föreläsning D3-F4, del 3.

Testerna ligger i `tests/instabila` och körs med `npm run test:instabila`. De stoppar inte `npm test`.
Mätt 2026-12-15 med `npm run upprepa -- 20 <fil>`.

| Test | Orsak | Röda av 20 | Ansvarig | Åtgärdas senast |
|------|-------|-----------|----------|-----------------|
| `avisering.test.ts`: kunden får ett meddelande när beställningen är lagd | Tid: testet väntar 120 millisekunder på ett meddelande som tar 60 till 140 millisekunder | 3 | Sima Soolind | 2027-01-15 |
| `betalning.test.ts`: en beställning blir betald och får en betalningsreferens | Externt beroende: den simulerade betaltjänsten svarar inte i 15 procent av anropen | 3 | Sima Soolind | 2027-01-15 |
| `kundregister.test.ts`: kunden går att hitta och registret innehåller en kund | Delat tillstånd: tre tester delar `standardregister` och bygger på att det första har körts först | 0 i vanlig ordning, 14 i slumpad ordning | Sima Soolind | 2027-01-15 |

## Rättning

| Test | Rättning |
|------|----------|
| avisering | Byt `SimuleradAviserare` mot en egen testdubblett som sparar meddelandet direkt. Ta bort `await vanta(120)`. |
| betalning | Låt testet bestämma om betaltjänsten svarar: `new SimuleradBetaltjanst({ felandel: 0, svarstidMs: 1 })`. Skriv ett eget test för när den inte svarar (`felandel: 1`): felet `BETALTJANST_SVARAR_INTE` och ingen beställning. |
| kundregister | Varje test skapar sitt eget `new Kundregister()` och sin egen kund. Använd inte `standardregister`. |

När ett test ger 0 röda av 20, även med `--sequence.shuffle`, flyttas det till `tests/enhet` och tas bort ur listan.

## Regler

- Ett test står här till datumet i tabellen, högst.
- Testet körs fortfarande, men det stoppar inte en ändring.
- När datumet har passerat rättas testet eller tas bort, med skäl.
