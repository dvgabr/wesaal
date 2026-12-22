import type { ReactNode } from 'react';
import {View} from 'react-native';

import {themedStyles, typography} from '../theme';
import { TranslatedText } from './TranslatedText';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  /** Set when the header sits on a colour block and has to read light. */
  onDark?: boolean;
}

export function ScreenHeader({ title, subtitle, action, onDark = false }: ScreenHeaderProps) {
  return (
    <View style={styles.row}>
      <View style={styles.textBlock}>
        <TranslatedText
          text={title}
          style={[typography.screenTitle, onDark && styles.titleOnDark]}
        />
        {subtitle ? (
          <TranslatedText
            text={subtitle}
            style={[typography.screenSubtitle, styles.subtitle, onDark && styles.subtitleOnDark]}
          />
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
    display:'flex',
    alignItems:'flex-start',
    flex: 1,
    gap: 2,
  },
  titleOnDark: {
    color: c.onBlock,
  },
  subtitle: {
    color: c.textSecondary,
  },
  subtitleOnDark: {
    color: 'rgba(255,255,255,0.74)',
  },
  action: {
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
