# Tre nivåer och grindar

Arbete 2 i kursprojektet. Föreläsning: D3-F2 Tre nivåer och grindar.

## 1. Antal tester och körtid per nivå

### Före (startläget)

Jag räknade testerna i den första versionen i git (commit `10eef46`). Körtiden mätte jag 2026-12-14.

| Nivå | Antal tester | Andel | Körtid | Så mätte jag |
|---|---|---|---|---|
| Enhet | 11 | 38 % | – | `npm run fordelning` på commit `10eef46` |
| Integration | 4 | 14 % | – | samma |
| E2e | 14 | 48 % | 3,6 sekunder | `npm run test:e2e`, 14 av 14 gröna |
| Totalt | 29 | | | |

När jag körde `npm test` (enhet och integration) tog det 128 millisekunder för 30 tester. Då fanns redan två nya filer med: `incident-k2764.test.ts` och `pris-mutanter.test.ts`.

**Det här såg jag i siffrorna:**
- Det fanns fler e2e-tester än enhetstester. Det ska vara tvärtom.
- E2e-testerna tog 3,6 sekunder. Enhets- och integrationstesterna tog tillsammans under 0,2 sekunder.
- Åtta av de fjorton e2e-testerna (`tests/e2e/pris.spec.ts`) kontrollerar bara priser. Ett pris räknas i en enda funktion, så det kan jag testa med enhetstester i stället.

**Det här ska jag kunna förklara om räkningen:** `npm run fordelning` räknar rader som börjar med `test(`. En rad med `test.each` räknas som ett test, fast den kör flera. Därför visar `fordelning` 8 tester i `pris-mutanter.test.ts`, men vitest visar 14.

### Efter

Fylls i när arbete 2 är klart.

| Nivå | Antal tester | Andel | Körtid |
|---|---|---|---|
| Enhet | | | |
| Integration | | | |
| E2e | | | |
| Totalt | | | |
