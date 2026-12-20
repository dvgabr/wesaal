import { Check, Copy, RefreshCw, Share2 } from 'lucide-react-native';
import {Text, View} from 'react-native';

import { useTranslation } from '../i18n/useTranslation';
import {themedStyles, colors, fonts, activeTextDirection, activeTextAlign} from '../theme';
import { Card } from './Card';
import { IconButton } from './IconButton';

interface DuaCardProps {
  text: string;
  source?: string;
  copied: boolean;
  onNext: () => void;
  onCopy: () => void;
  onShare: () => void;
}

export function DuaCard({ text, source, copied, onNext, onCopy, onShare }: DuaCardProps) {
  const { t } = useTranslation();
  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View style={styles.labelRow}>
          <View style={styles.dot} />
          <Text style={styles.label}>{t('duaCard.label')}</Text>
        </View>
        <View style={styles.actions}>
          <IconButton
            accessibilityLabel={t('duaCard.next')}
            onPress={onNext}
            icon={<RefreshCw size={16} color={colors.primary} strokeWidth={1.9} />}
          />
          <IconButton
            accessibilityLabel={t('duaCard.copy')}
            onPress={onCopy}
            icon={
              copied ? (
                <Check size={16} color={colors.primary} strokeWidth={2.1} />
              ) : (
                <Copy size={16} color={colors.primary} strokeWidth={1.9} />
              )
            }
          />
          <IconButton
            accessibilityLabel={t('duaCard.share')}
            onPress={onShare}
            icon={<Share2 size={16} color={colors.primary} strokeWidth={1.9} />}
          />
        </View>
      </View>

      <Text style={styles.dua}>{text}</Text>
      {source ? <Text style={styles.source}>{source}</Text> : null}
    </Card>
  );
}

const styles = themedStyles((c) => ({
  card: {
    paddingTop: 14,
    paddingBottom: 18,
    gap: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: c.accent,
  },
  label: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.semibold,
    fontSize: 12,
    lineHeight: 20,
    color: c.accentText,
    writingDirection: activeTextDirection(),
  },
  actions: {
    flexDirection: 'row',
    gap: 6,
  },
  dua: {
    fontFamily: fonts.dua,
    fontSize: 21,
    lineHeight: 39,
    color: c.text,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 10,
  },
  source: {
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 20,
    color: c.textMuted,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 8,
  },
}));
