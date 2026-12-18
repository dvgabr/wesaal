import type { ReactNode } from 'react';
import {View, type StyleProp, type ViewStyle} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { rtl, themedStyles } from '../theme';

interface ScreenProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
}

/**
 * The page frame: warm ivory, safe area respected, and explicitly RTL so the
 * Arabic layout is mirrored from the first frame on any platform.
 */
export function Screen({ children, style, edges = ['top'] }: ScreenProps) {
  return (
    <SafeAreaView edges={edges} style={styles.safe}>
      <View style={[styles.inner, style]}>{children}</View>
    </SafeAreaView>
  );
}

const styles = themedStyles((c) => ({
  safe: {
    flex: 1,
    ...rtl,
    backgroundColor: c.background,
  },
  inner: {
    flex: 1,
    ...rtl,
    backgroundColor: c.background,
  },
}));
