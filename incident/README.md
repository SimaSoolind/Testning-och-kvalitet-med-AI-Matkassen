# Incident: betalda kassar saknas hos köket

## Larmet

Måndag 9 november 2026 kl. 09.12 hör kundtjänst av sig:

> Sju kunder har ringt i morse. De har betalat för en kasse till vecka 46 och fått
> en bekräftelse, men köket säger att deras beställningar inte finns med.
> Köket har packat 44 kassar enligt plocklistan. Kunderna är k-2118, k-2764, k-2033,
> k-2907, k-2450, k-2281 och k-2615.

## Loggarna

Mappen innehåller loggarna från Matkassens fyra tjänster, från söndag kl. 22.00
till måndag kl. 09.30 svensk tid.

| Fil | Tjänst | Vad den gör |
|---|---|---|
| `api.jsonl` | api | Tar emot anropen från webbsidan och kundtjänst |
| `order.jsonl` | order | Kontrollerar bryttiden, skapar beställningar och plocklistan |
| `betalning.jsonl` | betalning | Debiterar kunden via bankens gateway |
| `avisering.jsonl` | avisering | Skickar meddelanden till kunden |

Varje rad är en händelse i JSON:

| Fält | Innehåll |
|---|---|
| `ts` | Tidpunkt i UTC (ISO 8601) |
| `tjanst` | Tjänsten som skrev raden |
| `niva` | `info`, `varning` eller `fel` |
| `korrelationsId` | Samma värde på alla rader som hör till samma anrop, i alla fyra tjänsterna |
| `handelse` | Vad som hände |

Övriga fält beror på händelsen.
