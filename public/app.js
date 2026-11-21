const FELTEXTER = {
  NAMN_SAKNAS: 'Fyll i ditt namn.',
  OGILTIG_EPOST: 'E-postadressen ser inte ut att stämma.',
  OGILTIGT_POSTNUMMER: 'Postnumret ska ha fem siffror.',
  UTANFOR_LEVERANSOMRADE: 'Vi levererar tyvärr inte till det postnumret.',
  EPOST_FINNS: 'Det finns redan en kund med den e-postadressen.',
  OGILTIGT_ANTAL: 'Du kan beställa mellan 1 och 3 kassar.',
  OKAND_RABATTKOD: 'Rabattkoden finns inte.',
  RABATTKOD_UTGANGEN: 'Rabattkoden har gått ut.',
  RABATTKOD_BARA_FORSTA: 'Rabattkoden gäller bara din första beställning.',
  BRYTTID_PASSERAD: 'Det är för sent att ändra den här leveransveckan.',
  BETALTJANST_SVARAR_INTE: 'Betalningen gick inte igenom. Försök igen.',
};

const formular = document.querySelector('#bestall');
const felmeddelande = document.querySelector('#felmeddelande');
const kvitto = document.querySelector('#kvitto');
let aktuellBestallning = null;

function kronor(ore) {
  return `${(ore / 100).toFixed(2).replace('.', ',')} kr`;
}

async function anropa(metod, sokvag, data) {
  const svar = await fetch(sokvag, {
    method: metod,
    headers: data ? { 'content-type': 'application/json' } : {},
    body: data ? JSON.stringify(data) : undefined,
  });
  const innehall = await svar.json();
  if (!svar.ok) throw new Error(innehall.fel ?? 'INTERNT_FEL');
  return innehall;
}

function visaFel(kod) {
  felmeddelande.textContent = FELTEXTER[kod] ?? 'Något gick fel. Försök igen.';
  felmeddelande.hidden = false;
}

function visaKvitto(bestallning) {
  aktuellBestallning = bestallning;
  const falt = {
    id: bestallning.id,
    vecka: bestallning.vecka,
    delsumma: kronor(bestallning.delsummaOre),
    rabatt: kronor(bestallning.rabattOre),
    frakt: kronor(bestallning.fraktOre),
    attBetala: kronor(bestallning.attBetalaOre),
    moms: kronor(bestallning.momsOre),
    status: bestallning.status === 'BETALD' ? 'Betald' : 'Avbokad',
  };
  for (const [namn, varde] of Object.entries(falt)) {
    kvitto.querySelector(`[data-falt="${namn}"]`).textContent = varde;
  }
  kvitto.hidden = false;
}

async function fyllIVal() {
  const [kassar, veckor] = await Promise.all([
    anropa('GET', '/kassar'),
    anropa('GET', '/leveransveckor'),
  ]);
  formular.kasse.replaceChildren(
    ...kassar.map((k) => new Option(`${k.namn} (${kronor(k.prisOre)})`, k.id)),
  );
  formular.vecka.replaceChildren(...veckor.map((v) => new Option(v, v)));
}

formular.addEventListener('submit', async (handelse) => {
  handelse.preventDefault();
  felmeddelande.hidden = true;
  kvitto.hidden = true;
  const varden = Object.fromEntries(new FormData(formular));
  try {
    const kund = await anropa('POST', '/kunder', {
      namn: varden.namn,
      epost: varden.epost,
      postnummer: varden.postnummer,
    });
    const bestallning = await anropa('POST', '/bestallningar', {
      kundId: kund.id,
      kasse: varden.kasse,
      antal: Number(varden.antal),
      vecka: varden.vecka,
      rabattkod: varden.rabattkod || undefined,
    });
    visaKvitto(bestallning);
  } catch (fel) {
    visaFel(fel.message);
  }
});

document.querySelector('#avboka').addEventListener('click', async () => {
  try {
    visaKvitto(await anropa('DELETE', `/bestallningar/${aktuellBestallning.id}`));
  } catch (fel) {
    visaFel(fel.message);
  }
});

fyllIVal();
