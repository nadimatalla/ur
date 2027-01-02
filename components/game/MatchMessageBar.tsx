import { urTheme } from '@/constants/urTheme';
import { HOME_FREDOKA_FONT_FAMILY } from '@/src/home/homeTheme';
import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { AccessibilityInfo, Platform, StyleSheet, Text, View } from 'react-native';

interface MatchMessageBarProps {
  text: string | null;
  /** The side of the board whose player this is about. */
  side: 'left' | 'right';
  /** True when something has just happened, false for the quiet "whose turn" line. */
  isEvent: boolean;
  /** Extra detail for screen readers, spoken instead of the visible text. */
  announcement?: string | null;
  bottomInset?: number;
  isNarrow: boolean;
  /** Keeps the bar inside a side column this wide. */
  columnWidth?: number;
}

export const MatchMessageBar: React.FC<MatchMessageBarProps> = ({
  text,
  side,
  isEvent,
  announcement,
  bottomInset = 0,
  isNarrow,
  columnWidth,
}) => {
  const spoken = announcement ?? text;

  React.useEffect(() => {
    if (spoken && Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(spoken);
    }
  }, [spoken]);

  return (
    <View
      pointerEvents="none"
      style={[
        styles.wrap,
        isNarrow ? styles.wrapNarrow : styles.wrapWide,
        { bottom: bottomInset + (columnWidth ? 6 : 14) },
        columnWidth ? { left: 6, width: columnWidth - 6 } : null,
      ]}
    >
      <Text accessibilityLiveRegion="polite" style={styles.spokenOnly}>
        {spoken}
      </Text>
      {text ? (
        <View
          testID="match-message-bar"
          aria-hidden
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[styles.bar, isEvent && styles.barEvent]}
        >
          {side === 'left' ? <MaterialIcons name="arrow-back" size={18} color={urTheme.colors.goldBright} /> : null}
          <Text maxFontSizeMultiplier={1.3} style={[styles.text, isEvent && styles.textEvent]}>
            {text}
          </Text>
          {side === 'right' ? <MaterialIcons name="arrow-forward" size={18} color={urTheme.colors.goldBright} /> : null}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    zIndex: 30,
  },
  wrapNarrow: {
    left: 12,
    right: 12,
    alignItems: 'center',
  },
  wrapWide: {
    left: 24,
    width: '30%',
    maxWidth: 380,
    alignItems: 'flex-start',
  },
  bar: {
    minHeight: 40,
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(240, 192, 64, 0.35)',
    backgroundColor: 'rgba(40, 25, 14, 0.94)',
  },
  barEvent: {
    borderColor: urTheme.colors.goldBright,
  },
  text: {
    flexShrink: 1,
    color: urTheme.colors.parchment,
    fontFamily: HOME_FREDOKA_FONT_FAMILY,
    fontSize: 14,
    lineHeight: 19,
    textAlign: 'center',
  },
  textEvent: {
    color: urTheme.colors.ivory,
  },
  spokenOnly: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    overflow: 'hidden',
  },
});
