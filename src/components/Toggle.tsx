import { useEffect, useRef } from 'react';
import {Animated, Pressable, View} from 'react-native';

import { rtl, themedStyles } from '../theme';
import { tapFeedback } from '../utils/haptics';

interface ToggleProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
  accessibilityLabel: string;
}

const TRACK_WIDTH = 52;
const TRACK_HEIGHT = 30;
const THUMB = 26;

/**
 * A hand-drawn switch instead of the platform one: it mirrors correctly in
 * RTL and keeps the same calm palette on iOS, Android and the web build.
 *
 * The thumb is placed from the right edge and travels left when it turns on.
 * `marginStart` used to do that, but it resolves against `I18nManager.isRTL`,
 * which is still false on a first launch (the forced flag only reaches the
 * native layer on the next cold start) — so the switch moved the wrong way
 * until the app was restarted. `marginRight` means the same thing everywhere.
 */
export function Toggle({ value, onValueChange, accessibilityLabel }: ToggleProps) {
  const travel = useRef(new Animated.Value(value ? TRACK_WIDTH - THUMB - 4 : 0)).current;

  useEffect(() => {
    Animated.timing(travel, {
      toValue: value ? TRACK_WIDTH - THUMB - 4 : 0,
      duration: 180,
      useNativeDriver: false,
    }).start();
  }, [travel, value]);

  return (
    <Pressable
      onPress={() => {
        tapFeedback();
        onValueChange(!value);
      }}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={accessibilityLabel}
      hitSlop={8}
    >
      <View style={[styles.track, value && styles.trackOn]}>
        <Animated.View style={[styles.thumb, { marginRight: travel }]} />
      </View>
    </Pressable>
  );
}

const styles = themedStyles((c) => ({
  track: {
    ...rtl,
    width: TRACK_WIDTH,
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
    backgroundColor: c.border,
    padding: 2,
    justifyContent: 'center',
  },
  trackOn: {
    backgroundColor: c.primary,
  },
  thumb: {
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    backgroundColor: c.white,
  },
}));
