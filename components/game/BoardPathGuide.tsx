import { HOME_FREDOKA_FONT_FAMILY } from '@/src/home/homeTheme';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Polygon } from 'react-native-svg';

export type BoardPathGuideKind = 'paths' | 'finish' | 'shared' | 'rosette';

interface Point {
  x: number;
  y: number;
}

interface BoardPathGuideProps {
  kind: BoardPathGuideKind;
  /** Square centres in the order a checker visits them, ending with the exit. */
  lightPath: Point[];
  darkPath: Point[];
  sharedSquares: Point[];
  safeRosettes: Point[];
  squareSize: number;
}

export const PATH_GUIDE_COLORS = { light: '#2F80ED', dark: '#E2572B' } as const;
const CASING = '#FFF6E0';
const ARROW_EVERY = 3;

/** Keeps the two routes side by side where they share squares. */
const shiftPath = (path: Point[], dx: number) => path.map((point) => ({ x: point.x + dx, y: point.y }));

const toPathData = (path: Point[]) =>
  path.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ');

const getArrows = (path: Point[], size: number) =>
  path.slice(1).flatMap((to, index) => {
    const isLast = index === path.length - 2;
    if (!isLast && index % ARROW_EVERY !== 1) return [];

    const from = path[index];
    const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    const ux = (to.x - from.x) / length;
    const uy = (to.y - from.y) / length;
    const tip = isLast
      ? { x: to.x + ux * size, y: to.y + uy * size }
      : { x: (from.x + to.x) / 2 + ux * size, y: (from.y + to.y) / 2 + uy * size };
    const base = { x: tip.x - ux * size * 1.7, y: tip.y - uy * size * 1.7 };

    return [
      [
        `${tip.x},${tip.y}`,
        `${base.x - uy * size},${base.y + ux * size}`,
        `${base.x + uy * size},${base.y - ux * size}`,
      ].join(' '),
    ];
  });

const Route = ({ color, path, strokeWidth }: { color: string; path: Point[]; strokeWidth: number }) => {
  const d = toPathData(path);
  return (
    <>
      <Path d={d} stroke={CASING} strokeWidth={strokeWidth + 3} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <Path d={d} stroke={color} strokeWidth={strokeWidth} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      {getArrows(path, strokeWidth * 1.7).map((points) => (
        <Polygon key={points} points={points} fill={color} stroke={CASING} strokeWidth={1.5} />
      ))}
    </>
  );
};

/** The tutorial's drawing of where checkers go. Purely visual: the card beside it says the same in words. */
export const BoardPathGuide: React.FC<BoardPathGuideProps> = ({
  kind,
  lightPath,
  darkPath,
  sharedSquares,
  safeRosettes,
  squareSize,
}) => {
  if (lightPath.length < 2 || darkPath.length < 2) return null;

  const strokeWidth = Math.max(3, squareSize * 0.075);
  const offset = strokeWidth * 1.3;
  const lightSide = Math.sign(lightPath[0].x - darkPath[0].x) || 1;
  const light = shiftPath(lightPath, lightSide * offset);
  const dark = shiftPath(darkPath, -lightSide * offset);
  const markedSquares = kind === 'shared' ? sharedSquares : kind === 'rosette' ? safeRosettes : [];
  const finishSquare = kind === 'finish' ? lightPath[lightPath.length - 2] : null;

  const renderLabel = (text: string, path: Point[], color: string) => (
    <View style={[styles.label, { backgroundColor: color, left: path[0].x - 45, top: path[0].y - squareSize * 0.85 }]}>
      <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={styles.labelText}>
        {text}
      </Text>
    </View>
  );

  return (
    <View
      testID={`board-path-guide-${kind}`}
      aria-hidden
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.layer}
    >
      <Svg width="100%" height="100%" style={styles.svg}>
        {kind === 'paths' ? <Route color={PATH_GUIDE_COLORS.dark} path={dark} strokeWidth={strokeWidth} /> : null}
        {kind === 'paths' || kind === 'finish' ? (
          <Route color={PATH_GUIDE_COLORS.light} path={kind === 'finish' ? lightPath : light} strokeWidth={strokeWidth} />
        ) : null}
      </Svg>
      {(finishSquare ? [finishSquare] : markedSquares).map((point) => (
        <View
          key={`${point.x}-${point.y}`}
          style={[
            styles.square,
            {
              left: point.x - squareSize / 2,
              top: point.y - squareSize / 2,
              width: squareSize,
              height: squareSize,
            },
          ]}
        />
      ))}
      {kind === 'paths' ? (
        <>
          {renderLabel('You', light, PATH_GUIDE_COLORS.light)}
          {renderLabel('Opponent', dark, PATH_GUIDE_COLORS.dark)}
        </>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 40,
  },
  svg: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'visible',
  },
  square: {
    position: 'absolute',
    borderRadius: 8,
    borderWidth: 4,
    borderColor: '#FFE27A',
    backgroundColor: 'rgba(255, 226, 122, 0.18)',
  },
  label: {
    position: 'absolute',
    width: 90,
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: CASING,
    paddingVertical: 2,
  },
  labelText: {
    color: '#FFFFFF',
    fontFamily: HOME_FREDOKA_FONT_FAMILY,
    fontSize: 14,
    lineHeight: 18,
  },
});
