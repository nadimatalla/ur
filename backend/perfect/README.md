# Perfect bot

The Royal Game of Ur is solved for the rules in `logic/engine.ts` (the Finkel rules): the best move is
known in every position. The "Perfect" bot looks its moves up in that solution.

- `solve.c` works the solution out from the rules and writes it to a 276 MB file.
- `server.ts` is a small service that reads the file. It reads from disk, so it needs little memory.
- The game server calls it through the `perfect_moves` RPC. It is not open to the internet.

Without this service everything else works, and the perfect bot plays as well as the hard one.

## Setup

1. Make the solution file. This takes about 11 minutes on 4 cores and 2.5 GB of memory, so do it on a
   normal computer and copy the file to the server.

   ```bash
   mkdir -p backend/perfect/data
   cc -O3 -pthread backend/perfect/solve.c -o /tmp/solve -lm
   /tmp/solve backend/perfect/data/ur-solution.bin
   ```

2. Check it.

   ```bash
   npx --yes esbuild backend/perfect/verify.ts --bundle --platform=node --outfile=/tmp/verify.js
   node /tmp/verify.js backend/perfect/data/ur-solution.bin
   ```

3. Start the service with the rest of the stack by adding `--profile perfect` to the `docker compose` command.

If the rules in `logic/engine.ts` ever change, `solve.c` and `logic/bot/position.ts` must change too, and
the file must be made again.
