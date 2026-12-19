import type { ReactNode } from 'react';
import {View} from 'react-native';

import { useTranslation } from '../i18n/useTranslation';
import {themedStyles} from '../theme';
import { AppText } from './AppText';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}

export function ScreenHeader({ title, subtitle, action }: ScreenHeaderProps) {
  // The header is the first thing on every screen, so it follows the language
  // the app speaks: Arabic is right-aligned, English left-aligned.
  const { dir } = useTranslation();
  const alignment = dir === 'ltr' ? styles.ltr : undefined;

  return (
    <View style={styles.row}>
      <View style={styles.textBlock}>
        <AppText variant="title" style={alignment}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="subtitle" style={[styles.subtitle, alignment]}>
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
  ltr: {
    textAlign: 'left',
    writingDirection: 'ltr',
  },
  action: {
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
