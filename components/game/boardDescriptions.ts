import { isRosette, isWarZone } from '@/logic/constants';
import { getPathLength, getPathVariantDefinition } from '@/logic/pathVariants';
import type { GameState, MoveAction, PlayerColor } from '@/logic/types';

/** What a screen reader says for one square, for example "Your square 4, rosette, your checker". */
export const describeSquare = ({
  gameState,
  row,
  col,
  piece,
  viewer,
  moveFromHere,
}: {
  gameState: GameState;
  row: number;
  col: number;
  piece?: { color: PlayerColor };
  viewer: PlayerColor | null;
  moveFromHere?: MoveAction;
}): string => {
  const path = getPathVariantDefinition(gameState.matchConfig.pathVariant);
  const own = viewer ?? 'light';
  const other = own === 'light' ? 'dark' : 'light';
  const isHere = (coord: { row: number; col: number }) => coord.row === row && coord.col === col;
  const ownIndex = path[own].findIndex(isHere);
  const otherIndex = path[other].findIndex(isHere);
  const ownerName = (color: PlayerColor) =>
    viewer === null ? (color === 'light' ? "Light's" : "Dark's") : color === viewer ? 'Your' : "Opponent's";

  const name = isWarZone(row, col)
    ? `Shared square ${ownIndex + 1}`
    : ownIndex >= 0
      ? `${ownerName(own)} square ${ownIndex + 1}`
      : `${ownerName(other)} square ${otherIndex + 1}`;

  const parts = [name];
  if (isRosette(row, col)) parts.push('rosette');
  parts.push(piece ? `${ownerName(piece.color).toLowerCase()} checker` : 'empty');
  if (moveFromHere) {
    parts.push(
      moveFromHere.toIndex >= getPathLength(gameState.matchConfig.pathVariant)
        ? 'can go home'
        : `can move to square ${moveFromHere.toIndex + 1}`,
    );
  }

  return parts.join(', ');
};

/** Spoken once the dice stop, for example "Rolled 3. Two checkers can move: from your tray, and square 4." */
export const describeRoll = (gameState: GameState, validMoves: readonly MoveAction[]): string => {
  const count = validMoves.length;
  const places = validMoves.map((move) => (move.fromIndex === -1 ? 'from your tray' : `square ${move.fromIndex + 1}`));
  const list = places.length > 1 ? `${places.slice(0, -1).join(', ')} and ${places[places.length - 1]}` : places[0];
  return `Rolled ${gameState.rollValue}. ${count} ${count === 1 ? 'checker' : 'checkers'} can move: ${list}.`;
};
