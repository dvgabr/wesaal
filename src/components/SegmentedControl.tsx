import { StyleSheet, Text, View } from 'react-native';

import {themedStyles, fonts, radii, rtl, activeTextDirection} from '../theme';
import { PressableScale } from './PressableScale';

interface Segment<T extends string> {
  key: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  segments: Segment<T>[];
  value: T;
  onChange: (key: T) => void;
  /** Names the group, so two controls on one screen stay distinguishable. */
  accessibilityLabel?: string;
}

export function SegmentedControl<T extends string>({
  segments,
  value,
  onChange,
  accessibilityLabel,
}: SegmentedControlProps<T>) {
  return (
    <View
      style={styles.track}
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
    >
      {segments.map((segment) => {
        const active = segment.key === value;
        return (
          <PressableScale
            key={segment.key}
            onPress={() => onChange(segment.key)}
            haptic
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={
              accessibilityLabel ? `${accessibilityLabel}: ${segment.label}` : segment.label
            }
            style={styles.pressable}
          >
            <View style={[styles.segment, active && styles.activeSegment]}>
              <Text style={[styles.label, active && styles.activeLabel]} numberOfLines={1}>
                {segment.label}
              </Text>
            </View>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = themedStyles((c) => ({
  track: {
    ...rtl,
    flexDirection: 'row',
    backgroundColor: c.tile,
    borderRadius: radii.pill,
    padding: 4,
    gap: 4,
  },
  pressable: {
    flex: 1,
  },
  segment: {
    height: 40,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  activeSegment: {
    backgroundColor: c.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.border,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    lineHeight: 20,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
    textAlign: 'center',
  },
  activeLabel: {
    fontFamily: fonts.semibold,
    color: c.primary,
  },
}));
