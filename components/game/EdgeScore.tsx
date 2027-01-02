import { boxShadow, textShadow } from '@/constants/styleEffects';
import { ProgressionRankIcon } from '@/components/progression/ProgressionRankIcon';
import { urTheme, urTextures, urTypography } from '@/constants/urTheme';
import React, { useCallback } from 'react';
import { Image, StyleProp, StyleSheet, Text, View, ViewStyle, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { AnimatedScoreValue } from './AnimatedScoreValue';

interface EdgeScoreProps {
  side: 'light' | 'dark';
  title?: string;
  rankTitle?: string | null;
  score: number;
  maxScore: number;
  active?: boolean;
  align?: 'left' | 'right';
  style?: StyleProp<ViewStyle>;
}

const SIDE_ACCENTS = {
  light: {
    accent: '#FFD24A',
    glow: 'rgba(255, 218, 74, 0.46)',
    flash: 'rgba(255, 244, 176, 0.9)',
    tint: 'rgba(255, 190, 62, 0.14)',
    border: 'rgba(255, 224, 112, 0.98)',
    shadow: '#FFD84F',
  },
  dark: {
    accent: '#8FD6FF',
    glow: 'rgba(84, 192, 255, 0.44)',
    flash: 'rgba(204, 244, 255, 0.86)',
    tint: 'rgba(54, 144, 255, 0.16)',
    border: 'rgba(150, 222, 255, 0.98)',
    shadow: '#68C8FF',
  },
} as const;

export const EdgeScore: React.FC<EdgeScoreProps> = ({
  side,
  title,
  rankTitle = null,
  score,
  maxScore,
  active = false,
  align = 'left',
  style,
}) => {
  const { width } = useWindowDimensions();
  const isMobile = width < 760;
  const isRightAligned = align === 'right';
  const accent = SIDE_ACCENTS[side];
  const celebration = useSharedValue(0);
  const defaultTitle = side.toUpperCase();
  const resolvedTitle = title?.trim() || defaultTitle;
  const usesCustomTitle = resolvedTitle !== defaultTitle;
  const rankIconSize = isMobile ? 22 : 28;
  const rankIconOffset = isMobile ? 2 : 4;
  const contentRankOffsetStyle = rankTitle
    ? isRightAligned
      ? { paddingLeft: rankIconSize - 2 }
      : { paddingRight: rankIconSize - 2 }
    : null;
  const rankIconSlotStyle = rankTitle
    ? isRightAligned
      ? { left: rankIconOffset, top: rankIconOffset }
      : { right: rankIconOffset, top: rankIconOffset }
    : null;

  const triggerCelebration = useCallback(() => {
    cancelAnimation(celebration);
    celebration.value = 0;
    celebration.value = withSequence(
      withTiming(1, {
        duration: 180,
        easing: Easing.out(Easing.cubic),
      }),
      withTiming(0, {
        duration: 480,
        easing: Easing.inOut(Easing.quad),
      }),
    );
  }, [celebration]);

  const shellAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + celebration.value * (isMobile ? 0.045 : 0.035) }],
  }));

  const glowAnimatedStyle = useAnimatedStyle(() => ({
    opacity: 0.08 + celebration.value * 0.32,
    transform: [
      { scaleX: 1.18 + celebration.value * 0.34 },
      { scaleY: 1.08 + celebration.value * 0.16 },
    ],
  }));

  const flashAnimatedStyle = useAnimatedStyle(() => ({
    opacity: celebration.value * 0.2,
  }));
  const activeWrapStyle = active
    ? {
        borderColor: accent.border,
        ...boxShadow({
          color: accent.shadow,
          opacity: 0.5,
          blurRadius: 20,
          spreadDistance: 3,
          elevation: 12,
        }),
      }
    : null;

  return (
    <Animated.View
      accessible
      accessibilityLabel={`${resolvedTitle} score ${score} of ${maxScore}`}
      style={[
        styles.wrap,
        isMobile && styles.mobileWrap,
        isRightAligned && styles.rightWrap,
        activeWrapStyle,
        shellAnimatedStyle,
        style,
      ]}
    >
      <Image source={urTextures.lapisMosaic} resizeMode="cover" style={styles.texture} />
      <View style={[styles.tintOverlay, { backgroundColor: accent.tint }]} />
      <Animated.View pointerEvents="none" style={[styles.scoreGlow, { backgroundColor: accent.glow }, glowAnimatedStyle]} />
      <Animated.View pointerEvents="none" style={[styles.flashOverlay, { backgroundColor: accent.flash }, flashAnimatedStyle]} />
      <View style={styles.topGlow} />
      <View style={[styles.edgeAccent, isRightAligned ? styles.rightAccent : styles.leftAccent, { backgroundColor: accent.accent }]} />
      <View style={[styles.innerBorder, isMobile && styles.mobileInnerBorder]} />
      {rankTitle ? (
        <View pointerEvents="none" style={[styles.rankIconSlot, rankIconSlotStyle]}>
          <ProgressionRankIcon
            title={rankTitle}
            size={rankIconSize}
            accessibilityLabel={`${resolvedTitle} rank badge: ${rankTitle}`}
          />
        </View>
      ) : null}

      <View style={[styles.content, isRightAligned && styles.rightContent, contentRankOffsetStyle]}>
        <Text
          maxFontSizeMultiplier={1.3}
          numberOfLines={1}
          style={[
            styles.label,
            isMobile && styles.mobileLabel,
            isRightAligned && styles.rightText,
            usesCustomTitle && styles.namedLabel,
            usesCustomTitle && isMobile && styles.mobileNamedLabel,
          ]}
        >
          {resolvedTitle}
        </Text>
        <View style={[styles.scoreRow, isMobile && styles.mobileScoreRow, isRightAligned && styles.rightScoreRow]}>
          <AnimatedScoreValue
            value={score}
            maxValue={maxScore}
            compact={isMobile}
            align={align}
            onScoreIncrease={triggerCelebration}
          />
          <Text style={[styles.divider, isMobile && styles.mobileDivider, isRightAligned && styles.rightText]}>/</Text>
          <Text style={[styles.maxScore, isMobile && styles.mobileMaxScore, isRightAligned && styles.rightText]}>
            {maxScore}
          </Text>
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    minWidth: 112,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: urTheme.radii.md,
    borderWidth: 1,
    borderColor: 'rgba(200, 152, 30, 0.76)',
    backgroundColor: 'rgba(9, 13, 20, 0.86)',
    overflow: 'hidden',
    ...urTheme.shadow.soft,
  },
  mobileWrap: {
    minWidth: 74,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: urTheme.radii.sm,
  },
  rightWrap: {
    alignItems: 'flex-end',
  },
  texture: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.2,
  },
  tintOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  scoreGlow: {
    position: 'absolute',
    left: -30,
    right: -30,
    top: -22,
    bottom: -22,
    borderRadius: urTheme.radii.lg + 10,
  },
  flashOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  topGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '50%',
    backgroundColor: 'rgba(255, 232, 194, 0.09)',
  },
  edgeAccent: {
    position: 'absolute',
    top: 5,
    bottom: 5,
    width: 3,
    borderRadius: urTheme.radii.pill,
    opacity: 0.94,
  },
  leftAccent: {
    left: 5,
  },
  rightAccent: {
    right: 5,
  },
  innerBorder: {
    ...StyleSheet.absoluteFillObject,
    margin: 4,
    borderRadius: urTheme.radii.sm + 1,
    borderWidth: 1,
    borderColor: 'rgba(248, 228, 188, 0.2)',
  },
  mobileInnerBorder: {
    margin: 3,
    borderRadius: urTheme.radii.xs + 1,
  },
  content: {
    alignItems: 'flex-start',
  },
  rankIconSlot: {
    position: 'absolute',
    zIndex: 2,
  },
  rightContent: {
    alignItems: 'flex-end',
  },
  label: {
    ...urTypography.label,
    color: 'rgba(241, 230, 208, 0.86)',
    fontSize: 12,
    letterSpacing: 1.5,
  },
  namedLabel: {
    fontSize: 12,
    letterSpacing: 0.45,
  },
  mobileLabel: {
    fontSize: 12,
    lineHeight: 15,
    letterSpacing: 0.4,
  },
  mobileNamedLabel: {
    fontSize: 12,
    letterSpacing: 0,
  },
  scoreRow: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  mobileScoreRow: {
    marginTop: 2,
    gap: 2,
  },
  rightScoreRow: {
    justifyContent: 'flex-end',
  },
  divider: {
    ...urTypography.title,
    color: 'rgba(242, 232, 213, 0.72)',
    fontSize: 30,
    lineHeight: 34,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    ...textShadow({
      color: '#040302',
      offset: { width: 0, height: 1 },
      blurRadius: 2,
    }),
  },
  mobileDivider: {
    fontSize: 18,
    lineHeight: 20,
  },
  maxScore: {
    ...urTypography.title,
    color: '#F7E9CD',
    fontSize: 30,
    lineHeight: 34,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    ...textShadow({
      color: '#040302',
      offset: { width: 0, height: 1 },
      blurRadius: 2,
    }),
  },
  mobileMaxScore: {
    fontSize: 18,
    lineHeight: 20,
  },
  rightText: {
    textAlign: 'right',
  },
});
