/*
  Answers "how good is each move here?" from the solution file. Only the game server calls it, through
  the perfect_moves RPC, so it has no login of its own and must not be open to the internet.
*/
import { IncomingMessage, createServer } from 'node:http';

import { Side } from '../../logic/bot/position';
import { SolutionTable, isPossiblePosition } from './solutionTable';

const MAX_BODY_BYTES = 1024;

const readBody = async (request: IncomingMessage): Promise<string> => {
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    if (body.length > MAX_BODY_BYTES) throw new Error('Too large');
  }
  return body;
};

const parsePosition = (body: string): { me: Side; opponent: Side; roll: number } | null => {
  try {
    const { me, opponent, roll } = JSON.parse(body);
    const isRoll = Number.isInteger(roll) && roll >= 0 && roll <= 4;
    return isRoll && isPossiblePosition(me, opponent) ? { me, opponent, roll } : null;
  } catch {
    return null;
  }
};

const start = async () => {
  const table = await SolutionTable.open(process.env.SOLUTION_FILE ?? '/data/ur-solution.bin');
  const port = Number(process.env.PORT ?? 8080);

  createServer(async (request, response) => {
    const send = (status: number, value: unknown) => {
      response.writeHead(status, { 'content-type': 'application/json' });
      response.end(JSON.stringify(value));
    };

    try {
      if (request.method === 'GET' && request.url === '/health') return send(200, { ok: true });
      if (request.method !== 'POST' || request.url !== '/moves') return send(404, { error: 'Not found' });
      const position = parsePosition(await readBody(request));
      if (!position) return send(400, { error: 'Not a possible position' });
      send(200, { moves: await table.rateMoves(position.me, position.opponent, position.roll) });
    } catch (error) {
      console.error(error);
      send(500, { error: 'Lookup failed' });
    }
  }).listen(port, () => console.log(`Perfect play service ready on port ${port}`));
};

start().catch((error) => {
  console.error(error);
  process.exit(1);
});
