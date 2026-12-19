import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import { Check, Copy, MessageCircle, Share2, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts, radii, rtl, themedStyles, activeTextDirection, activeTextAlign} from '../theme';
import { successFeedback } from '../utils/haptics';
import { whatsappDeepLink, whatsappWebUrl } from '../utils/memorialShare';
import { shareText } from '../utils/share';
import { IconButton } from './IconButton';
import { PressableScale } from './PressableScale';
import { PrimaryButton } from './PrimaryButton';
import { useTranslation } from '../i18n/useTranslation';

interface MemorialShareSheetProps {
  visible: boolean;
  /** The composed text, built by `composeMemorialShare`. */
  text: string;
  /** The person's name, used in the title only. */
  name: string;
  onClose: () => void;
}

/**
 * The memorial as text you can hand over: read it first, then copy it, share
 * it through the phone's own sheet, or send it straight to WhatsApp.
 *
 * The text is shown exactly as it will be sent, so nothing leaves the app
 * that the user has not read on this screen.
 */
export function MemorialShareSheet({ visible, text, name, onClose }: MemorialShareSheetProps) {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setCopied(false);
    setStatus(null);
  }, [visible]);

  const handleCopy = async () => {
    await Clipboard.setStringAsync(text);
    successFeedback();
    setCopied(true);
    setStatus(t('share.copiedNote'));
    setTimeout(() => setCopied(false), 1800);
  };

  const handleShare = async () => {
    const shared = await shareText(text);
    setStatus(shared ? t('share.openedNote') : t('share.openFailed'));
  };

  const handleWhatsapp = async () => {
    // On the phone, WhatsApp's own scheme goes straight to the app. On the web
    // the same share travels by link, opened in a new tab so the app stays on
    // screen instead of being replaced by WhatsApp's page.
    if (Platform.OS === 'web') {
      const url = whatsappWebUrl(text);
      const opened = typeof window === 'undefined' ? null : window.open(url, '_blank', 'noopener');
      if (opened) {
        setStatus(t('share.whatsappTab'));
        return;
      }
    }
    try {
      await Linking.openURL(Platform.OS === 'web' ? whatsappWebUrl(text) : whatsappDeepLink(text));
      setStatus(t('share.whatsappOpened'));
      return;
    } catch {
      // A device without WhatsApp still has the share as a plain link.
      if (Platform.OS !== 'web') {
        try {
          await Linking.openURL(whatsappWebUrl(text));
          setStatus(t('share.whatsappOpened'));
          return;
        } catch {
          // falls through to the message below
        }
      }
    }
    setStatus(t('share.whatsappFailed'));
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          // A dismiss target for a finger, not a control: a screen reader
          // reaches the sheet's own close button instead of a second,
          // invisible «إغلاق» that covers the whole screen.
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        />
        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom, 20) },
          ]}
        >
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={styles.title}>{t('share.title')}</Text>
              <Text style={styles.subtitle}>{name ? t('share.subtitleNamed', { name }) : t('share.subtitlePlain')}</Text>
            </View>
            <IconButton
              accessibilityLabel={t('share.close')}
              onPress={onClose}
              size={34}
              icon={<X size={16} color={colors.textSecondary} strokeWidth={2} />}
            />
          </View>

          <ScrollView
            style={styles.scroll}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.body}
          >
            <View style={styles.previewCard}>
              <Text style={styles.previewText} selectable>
                {text}
              </Text>
            </View>

            <View style={styles.actions}>
              <PressableScale
                onPress={() => void handleCopy()}
                haptic
                accessibilityRole="button"
                accessibilityLabel={t('share.copyA11y')}
                style={styles.actionPressable}
              >
                <View style={styles.action}>
                  {copied ? (
                    <Check size={18} color={colors.primary} strokeWidth={2} />
                  ) : (
                    <Copy size={18} color={colors.primary} strokeWidth={1.8} />
                  )}
                  <Text style={styles.actionLabel}>{copied ? t('share.copied') : t('share.copy')}</Text>
                </View>
              </PressableScale>

              <PressableScale
                onPress={() => void handleShare()}
                haptic
                accessibilityRole="button"
                accessibilityLabel={t('share.shareA11y')}
                style={styles.actionPressable}
              >
                <View style={styles.action}>
                  <Share2 size={18} color={colors.primary} strokeWidth={1.8} />
                  <Text style={styles.actionLabel}>{t('share.share')}</Text>
                </View>
              </PressableScale>
            </View>

            <PrimaryButton
              label={t('share.whatsapp')}
              onPress={() => void handleWhatsapp()}
              icon={<MessageCircle size={18} color={colors.onPrimary} strokeWidth={1.9} />}
            />

            {status ? <Text style={styles.status}>{status}</Text> : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = themedStyles((c) => ({
  overlay: {
    flex: 1,
    ...rtl,
    backgroundColor: 'rgba(30, 41, 38, 0.32)',
    justifyContent: 'flex-end',
  },
  sheet: {
    ...rtl,
    backgroundColor: c.background,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    paddingHorizontal: 20,
    paddingTop: 10,
    maxHeight: '88%',
  },
  scroll: { flexGrow: 0, flexShrink: 1 },
  body: { gap: 14, paddingBottom: 8 },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: c.border,
    alignSelf: 'center',
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 10,
  },
  headerText: { flexShrink: 1, gap: 2 },
  title: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.bold,
    fontSize: 19,
    lineHeight: 30,
    color: c.text,
    writingDirection: activeTextDirection(),
  },
  subtitle: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 20,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  previewCard: {
    backgroundColor: c.surface,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.border,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  previewText: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 26,
    color: c.text,
    writingDirection: activeTextDirection(),
  },
  actions: { flexDirection: 'row', gap: 10 },
  actionPressable: { flex: 1 },
  action: {
    height: 50,
    borderRadius: radii.md,
    backgroundColor: c.primaryFaint,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  actionLabel: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    lineHeight: 22,
    color: c.primary,
    writingDirection: activeTextDirection(),
  },
  status: {
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 20,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
}));
