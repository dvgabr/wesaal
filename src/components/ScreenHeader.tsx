import type { ReactNode } from 'react';
import {View} from 'react-native';

import {themedStyles} from '../theme';
import { AppText } from './AppText';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}

export function ScreenHeader({ title, subtitle, action }: ScreenHeaderProps) {
  return (
    <View style={styles.row}>
      <View style={styles.textBlock}>
        <AppText variant="title">
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="subtitle" style={styles.subtitle}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

const styles = themedStyles((c) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  textBlock: {
    flex: 1,
    gap: 2,
  },
  subtitle: {
    color: c.textSecondary,
  },
  action: {
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
