import { StyleSheet, View } from 'react-native';

import {themedStyles} from '../theme';

/** A quiet gold rule used to separate sections without a hard line. */
export function Ornament({ width = 46 }: { width?: number }) {
  return (
    <View style={styles.row}>
      <View style={[styles.line, { width }]} />
      <View style={styles.diamond} />
      <View style={[styles.line, { width }]} />
    </View>
  );
}

const styles = themedStyles((c) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  line: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: c.border,
  },
  diamond: {
    width: 5,
    height: 5,
    backgroundColor: c.accent,
    transform: [{ rotate: '45deg' }],
  },
}));
