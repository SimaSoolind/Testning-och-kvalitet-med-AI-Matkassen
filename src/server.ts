import { createServer } from 'node:http';

import { skapaApp } from './app';
import { standardregister } from './kunder';
import { loggTillKonsol } from './logg';

const port = Number(process.env.PORT ?? 3000);

const server = createServer(skapaApp({ kunder: standardregister, logg: loggTillKonsol }));

server.listen(port, () => {
  console.log(`Matkassen körs på http://localhost:${port}`);
});
