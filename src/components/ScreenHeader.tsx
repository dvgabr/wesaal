import type { ReactNode } from 'react';
import {View} from 'react-native';

import {themedStyles, typography} from '../theme';
import { TranslatedText } from './TranslatedText';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}

export function ScreenHeader({ title, subtitle, action }: ScreenHeaderProps) {
  return (
    <View style={styles.row}>
      <View style={styles.textBlock}>
        <TranslatedText text={title} style={typography.screenTitle} />
        {subtitle ? (
          <TranslatedText text={subtitle} style={[typography.screenSubtitle, styles.subtitle]} />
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
