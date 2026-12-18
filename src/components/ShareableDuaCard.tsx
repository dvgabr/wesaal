import * as Sharing from 'expo-sharing';
import { X } from 'lucide-react-native';
import { useRef, useState, type ComponentRef } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { colors, fonts, radii, themedStyles } from '../theme';
import { shareText } from '../utils/share';
import { PrimaryButton } from './PrimaryButton';

interface ShareableDuaCardProps {
  visible: boolean;
  text: string;
  name: string;
  source?: string;
  dateLabel: string;
  onClose: () => void;
}

/**
 * A dua as a picture: the text, whose memory it is for, and the day.
 *
 * The capture needs a real device, so on the web the card still previews and
 * the button offers the text instead; nothing pretends a picture was made.
 */
export function ShareableDuaCard({
  visible,
  text,
  name,
  source,
  dateLabel,
  onClose,
}: ShareableDuaCardProps) {
  const cardRef = useRef<ComponentRef<typeof View>>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const canCapture = Platform.OS !== 'web';

  const handleShare = async () => {
    setStatus(null);
    if (!canCapture) {
      await shareText(`${text}\n\nفي ذكرى ${name} · ${dateLabel}`);
      setStatus('مشاركة الصورة تعمل على الموبايل، وهنا تمت مشاركة النص.');
      return;
    }
    try {
      setBusy(true);
      const uri = await captureRef(cardRef, { format: 'png', quality: 1, result: 'tmpfile' });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'مشاركة الدعاء' });
      setStatus('تم تجهيز الصورة.');
    } catch {
      setStatus('تعذّر تجهيز الصورة. جرّب مشاركة النص.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="إغلاق" />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>بطاقة الدعاء</Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="إغلاق"
              style={styles.close}
            >
              <X size={16} color={colors.textSecondary} strokeWidth={2} />
            </Pressable>
          </View>

          <View ref={cardRef} collapsable={false} style={styles.card}>
            <Text style={styles.cardLabel}>في ذكرى</Text>
            <Text style={styles.cardName}>{name}</Text>
            <Text style={styles.cardDua}>{text}</Text>
            {source ? <Text style={styles.cardSource}>{source}</Text> : null}
            <View style={styles.cardFooter}>
              <Text style={styles.cardDate}>{dateLabel}</Text>
              <Text style={styles.cardBrand}>ذكرى</Text>
            </View>
          </View>

          <PrimaryButton
            label={busy ? 'جارٍ التجهيز…' : canCapture ? 'مشاركة كصورة' : 'مشاركة النص'}
            onPress={handleShare}
            disabled={busy}
          />
          {status ? <Text style={styles.status}>{status}</Text> : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = themedStyles((c) => ({
  overlay: { flex: 1, backgroundColor: 'rgba(17, 22, 20, 0.42)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: c.background,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 24,
    gap: 14,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: {
    fontFamily: fonts.bold,
    fontSize: 17,
    lineHeight: 26,
    color: c.text,
    writingDirection: 'rtl',
  },
  close: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: c.tile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: c.surface,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.border,
    padding: 22,
    gap: 6,
  },
  cardLabel: {
    fontFamily: fonts.medium,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  cardName: {
    fontFamily: fonts.bold,
    fontSize: 20,
    lineHeight: 30,
    color: c.primary,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  cardDua: {
    fontFamily: fonts.dua,
    fontSize: 19,
    lineHeight: 34,
    color: c.text,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 4,
  },
  cardSource: {
    fontFamily: fonts.regular,
    fontSize: 10.5,
    lineHeight: 18,
    color: c.textMuted,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.divider,
  },
  cardDate: {
    fontFamily: fonts.regular,
    fontSize: 10.5,
    lineHeight: 18,
    color: c.textMuted,
    writingDirection: 'rtl',
  },
  cardBrand: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    lineHeight: 18,
    color: c.accent,
    writingDirection: 'rtl',
  },
  status: {
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 19,
    color: c.textSecondary,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
}));
