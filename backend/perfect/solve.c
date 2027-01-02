/*
  Solves the Royal Game of Ur for the rules in logic/engine.ts and writes the result to a file.

  For every position it finds the exact chance that the player about to roll wins when both players
  play perfectly. It starts from finished games and works backwards (value iteration), handling
  positions with the most finished pieces first, because a finished piece never comes back.

  Build and run (about 11 minutes on 4 cores, 2.5 GB of memory, 276 MB written):
    cc -O3 -pthread solve.c -o solve -lm && ./solve ur-solution.bin

  The file holds one 16-bit number per position: 0 is a certain loss, 65535 a certain win.
  solutionTable.ts describes the order, and must match write_table below.
*/
#include <math.h>
#include <pthread.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

#define SQUARES 14
#define PIECES 7
#define BOARDS (1 << SQUARES)
#define SHARED 0xFF0 /* path squares 4 to 11 */
#define SAFE_SQUARE 7
#define ROSETTES ((1 << 3) | (1 << SAFE_SQUARE) | (1 << 13))
#define THREADS 4
#define TOLERANCE 2e-7
#define SIDES 21920 /* ways to place one player's pieces */

static const double ROLL_CHANCE[5] = {1 / 16., 4 / 16., 6 / 16., 4 / 16., 1 / 16.};

/* A side is one player's pieces: a board mask and the pieces still in reserve. */
static int side_id[BOARDS][PIECES + 1], side_board[SIDES], side_reserve[SIDES];
static int first_side[PIECES + 2]; /* sides are grouped by number of finished pieces */
static float *win;                 /* win[me * SIDES + opponent] */

/* The threads read values that others may be updating. Either version is fine: it converges. */
static inline float get(int me, int opponent) {
  float value;
  __atomic_load(&win[(size_t)me * SIDES + opponent], &value, __ATOMIC_RELAXED);
  return value;
}

static double backed_up_value(int me, int opponent) {
  int my_board = side_board[me], my_reserve = side_reserve[me];
  int their_board = side_board[opponent], their_reserve = side_reserve[opponent];
  double pass = 1 - get(opponent, me), sum = ROLL_CHANCE[0] * pass;

  for (int roll = 1; roll < 5; roll++) {
    double best = -1;
    for (int from = my_reserve ? -1 : 0; from + roll <= SQUARES; from++) {
      if (from >= 0 && !(my_board >> from & 1)) continue;
      int to = from + roll;
      int board = from < 0 ? my_board : my_board & ~(1 << from);
      int reserve = from < 0 ? my_reserve - 1 : my_reserve;
      double value;
      if (to == SQUARES) {
        value = board == 0 && reserve == 0 ? 1 : 1 - get(opponent, side_id[board][reserve]);
      } else {
        int bit = 1 << to, next_opponent = opponent;
        if (my_board & bit) continue;
        if (to == SAFE_SQUARE && their_board & bit) continue;
        if (SHARED & bit & their_board) next_opponent = side_id[their_board & ~bit][their_reserve + 1];
        int next = side_id[board | bit][reserve];
        value = ROSETTES & bit ? get(next, next_opponent) : 1 - get(next_opponent, next);
      }
      if (value > best) best = value;
    }
    sum += ROLL_CHANCE[roll] * (best < 0 ? pass : best);
  }
  return sum;
}

static int my_finished, their_finished, next_side;
static double largest_change[THREADS];

static void *sweep_worker(void *argument) {
  long thread = (long)argument;
  double largest = 0;
  for (;;) {
    int start = __atomic_fetch_add(&next_side, 16, __ATOMIC_RELAXED);
    if (start >= first_side[my_finished + 1]) break;
    for (int me = start; me < start + 16 && me < first_side[my_finished + 1]; me++) {
      for (int opponent = first_side[their_finished]; opponent < first_side[their_finished + 1]; opponent++) {
        if (side_board[me] & side_board[opponent] & SHARED) continue;
        float value = backed_up_value(me, opponent);
        double change = fabs(value - get(me, opponent));
        if (change > largest) largest = change;
        __atomic_store(&win[(size_t)me * SIDES + opponent], &value, __ATOMIC_RELAXED);
      }
    }
  }
  largest_change[thread] = largest;
  return NULL;
}

static double sweep(int mine, int theirs) {
  pthread_t threads[THREADS];
  my_finished = mine;
  their_finished = theirs;
  next_side = first_side[mine];
  for (long i = 0; i < THREADS; i++) pthread_create(&threads[i], NULL, sweep_worker, (void *)i);
  double largest = 0;
  for (int i = 0; i < THREADS; i++) {
    pthread_join(threads[i], NULL);
    if (largest_change[i] > largest) largest = largest_change[i];
  }
  return largest;
}

/*
  Order: the 8 shared squares as a base-3 number (0 empty, 1 mine, 2 theirs), then my private squares
  and reserve, then theirs. A private value runs over squares 0-3 as bits 0-3 and 12-13 as bits 4-5.
*/
static int private_to_board(int value) { return (value & 15) | (value >> 4) << 12; }

static long write_table(FILE *file) {
  long written = 0;
  for (int shared = 0; shared < 6561; shared++) {
    int mine = 0, theirs = 0;
    for (int square = 4, rest = shared; square < 12; square++, rest /= 3) {
      if (rest % 3 == 1) mine |= 1 << square;
      if (rest % 3 == 2) theirs |= 1 << square;
    }
    for (int p = 0; p < 64; p++) {
      int my_board = mine | private_to_board(p);
      for (int my_reserve = 0; my_reserve <= PIECES - __builtin_popcount(my_board); my_reserve++) {
        int me = side_id[my_board][my_reserve];
        for (int q = 0; q < 64; q++) {
          int their_board = theirs | private_to_board(q);
          for (int their_reserve = 0; their_reserve <= PIECES - __builtin_popcount(their_board); their_reserve++) {
            int opponent = side_id[their_board][their_reserve];
            double value = me == first_side[PIECES] ? 1 : opponent == first_side[PIECES] ? 0 : get(me, opponent);
            uint16_t packed = (uint16_t)lround(value * 65535);
            uint8_t bytes[2] = {packed & 255, packed >> 8};
            fwrite(bytes, 1, 2, file);
            written++;
          }
        }
      }
    }
  }
  return written;
}

int main(int argc, char **argv) {
  if (argc != 2) {
    fprintf(stderr, "Usage: %s <output file>\n", argv[0]);
    return 1;
  }
  int sides = 0;
  for (int finished = 0; finished <= PIECES; finished++) {
    first_side[finished] = sides;
    for (int board = 0; board < BOARDS; board++) {
      int reserve = PIECES - finished - __builtin_popcount(board);
      if (reserve < 0) continue;
      side_id[board][reserve] = sides;
      side_board[sides] = board;
      side_reserve[sides++] = reserve;
    }
  }
  first_side[PIECES + 1] = sides;

  win = malloc((size_t)SIDES * SIDES * sizeof *win);
  FILE *file = fopen(argv[1], "wb");
  if (!win || !file) {
    fprintf(stderr, "Not enough memory, or the output file cannot be written.\n");
    return 1;
  }
  for (size_t i = 0; i < (size_t)SIDES * SIDES; i++) win[i] = 0.5f;

  for (int total = 2 * (PIECES - 1); total >= 0; total--) {
    for (int a = PIECES - 1; a >= 0; a--) {
      int b = total - a;
      if (b < 0 || b > a) continue;
      double change;
      do {
        change = sweep(a, b);
        if (a != b) change = fmax(change, sweep(b, a));
      } while (change > TOLERANCE);
      printf("Solved %d finished against %d\n", a, b);
      fflush(stdout);
    }
  }

  int start = side_id[0][PIECES];
  printf("The first player wins %.4f%% of games\n", 100 * get(start, start));
  long written = write_table(file);
  if (fclose(file) != 0) {
    fprintf(stderr, "The output file could not be written.\n");
    return 1;
  }
  printf("Wrote %ld positions\n", written);
  return 0;
}
