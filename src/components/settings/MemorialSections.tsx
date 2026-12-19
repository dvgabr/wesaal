import { parseISO } from 'date-fns';
import { Check, HeartHandshake, Pencil, Plus, UsersRound } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { RELATIONSHIPS } from '../../data/relationships';
import {
  genderFromRelationship,
  useActiveMemorial,
  useMemorialStore,
} from '../../store/useMemorialStore';
import { colors, fonts, radii, themedStyles, activeTextDirection, activeTextAlign} from '../../theme';
import { formatHijri } from '../../utils/hijri';
import { deletionMessage } from '../../utils/memorialCopy';
import { countMemoriesOf, deleteMemoriesOf } from '../../utils/memorialDeletion';
import type { Gender } from '../../utils/text';
import { AddMemorialModal, type MemorialDraft } from '../AddMemorialModal';
import { DateField } from '../DateField';
import { Dropdown } from '../Dropdown';
import { Field } from '../Field';
import { PressableScale } from '../PressableScale';
import { SegmentedControl } from '../SegmentedControl';
import { SettingsSection } from './SettingsUI';
import { useTranslation } from '../../i18n/useTranslation';

function ActiveMemorialSection() {
  const { t } = useTranslation();
  const memorial = useActiveMemorial();
  const updateMemorial = useMemorialStore((state) => state.updateMemorial);
  const GENDER_SEGMENTS: { key: Gender; label: string }[] = [
    { key: 'male', label: t('profile.male') },
    { key: 'female', label: t('profile.female') },
  ];

  if (!memorial) return null;

  return (
    <SettingsSection
      icon={HeartHandshake}
      title={t('memorials.activeTitle')}
      hint={t('memorials.activeHint')}
    >
      <Field
        label={t('memorials.name')}
        value={memorial.name}
        onChangeText={(name) => updateMemorial(memorial.id, { name })}
        placeholder={t('memorials.name')}
        maxLength={30}
      />
      <Dropdown
        label={t('memorials.relationship')}
        accessibilityLabel={t('memorials.relationship')}
        value={memorial.relationship}
        options={RELATIONSHIPS.map((item) => ({ value: item.label, label: item.label }))}
        onChange={(label) =>
          updateMemorial(memorial.id, {
            relationship: label,
            gender: genderFromRelationship(label, memorial.gender),
          })
        }
      />

      <View style={styles.block}>
        <Text style={styles.blockLabel}>{t('memorials.form')}</Text>
        <SegmentedControl
          segments={GENDER_SEGMENTS}
          value={memorial.gender}
          onChange={(gender) => updateMemorial(memorial.id, { gender })}
          accessibilityLabel={t('memorials.form')}
        />
        <Text style={styles.blockHint}>
          {t('memorials.formHint')}
        </Text>
      </View>

      <DateField
        label={t('memorials.deathDate')}
        value={memorial.dateOfDeath}
        onChange={(dateOfDeath) => updateMemorial(memorial.id, { dateOfDeath })}
        maximumDate={new Date()}
      />
    </SettingsSection>
  );
}

function MemorialListSection() {
  const { t, language } = useTranslation();
  const memorials = useMemorialStore((state) => state.memorials);
  const addMemorial = useMemorialStore((state) => state.addMemorial);
  const updateMemorial = useMemorialStore((state) => state.updateMemorial);
  const deleteMemorial = useMemorialStore((state) => state.deleteMemorial);
  const setActiveMemorial = useMemorialStore((state) => state.setActiveMemorial);
  const memorial = useActiveMemorial();

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [editingMemorial, setEditingMemorial] = useState<string | null>(null);

  const editingMemorialRecord = memorials.find((item) => item.id === editingMemorial) ?? null;

  const closeSwitcher = () => {
    setSwitcherOpen(false);
    setEditingMemorial(null);
  };

  const handleSaveMemorial = (draft: MemorialDraft) => {
    const name = draft.name.trim();
    if (!name || !draft.dateOfDeath) return;
    if (editingMemorialRecord) {
      updateMemorial(editingMemorialRecord.id, {
        name,
        relationship: draft.relationship,
        gender: draft.gender,
        dateOfDeath: draft.dateOfDeath,
      });
    } else {
      const id = addMemorial({
        name,
        relationship: draft.relationship,
        gender: draft.gender,
        dateOfDeath: draft.dateOfDeath,
      });
      setActiveMemorial(id);
    }
    closeSwitcher();
  };

  const handleDeleteMemorial = async (id: string) => {
    const target = memorials.find((item) => item.id === id);
    if (!target) return;
    const snapshot = useMemorialStore.getState();
    // The memories live in the database now, so the count is a query, not a
    // filter over the store.
    const memories = await countMemoriesOf(id);
    const question = deletionMessage(target.name, {
      memories,
      letters: snapshot.letters.filter((item) => item.memorialId === id).length,
      sadaqah: snapshot.sadaqah.filter((item) => item.memorialId === id).length,
      tasbih: snapshot.tasbihByMemorial[id]?.overall ?? 0,
    }, language);
    const remove = async () => {
      await deleteMemoriesOf(id);
      deleteMemorial(id);
      closeSwitcher();
    };
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(question)) void remove();
      return;
    }
    Alert.alert(t('memorials.deleteTitle'), question, [
      { text: t('memorials.cancel'), style: 'cancel' },
      { text: t('memorials.delete'), style: 'destructive', onPress: () => void remove() },
    ]);
  };

  return (
    <SettingsSection
      icon={UsersRound}
      title={t('memorials.mine')}
      hint={t('memorials.mineHint')}
      status={`${memorials.length}`}
    >
      {memorials.map((item) => {
        const active = item.id === memorial?.id;
        const hijri = item.dateOfDeath ? formatHijri(parseISO(item.dateOfDeath), language) : '';
        const letter = item.name.trim().charAt(0) || '•';
        return (
          <View key={item.id} style={[styles.memorialRow, active && styles.memorialRowActive]}>
            <Pressable
              style={styles.memorialMain}
              onPress={() => setActiveMemorial(item.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={t('memorials.activateA11y', { name: item.name })}
            >
              <View style={[styles.memorialAvatar, active && styles.memorialAvatarActive]}>
                <Text style={[styles.memorialAvatarText, active && styles.memorialAvatarTextActive]}>
                  {letter}
                </Text>
              </View>
              <View style={styles.memorialText}>
                <Text style={styles.memorialName} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.memorialMeta} numberOfLines={1}>
                  {item.relationship}
                  {hijri ? ` · ${hijri} ${language === 'en' ? 'AH' : 'هـ'}` : ''}
                </Text>
              </View>
              {active ? (
                <View style={styles.activePill}>
                  <Check size={12} color={colors.white} strokeWidth={2.6} />
                  <Text style={styles.activeLabel}>{t('memorials.current')}</Text>
                </View>
              ) : null}
            </Pressable>
            <Pressable
              style={styles.memorialEdit}
              onPress={() => {
                setEditingMemorial(item.id);
                setSwitcherOpen(true);
              }}
              accessibilityRole="button"
              accessibilityLabel={t('memorials.editA11y', { name: item.name })}
            >
              <Pencil size={14} color={colors.textSecondary} strokeWidth={1.9} />
            </Pressable>
          </View>
        );
      })}

      <PressableScale
        onPress={() => {
          setEditingMemorial(null);
          setSwitcherOpen(true);
        }}
        haptic
        accessibilityRole="button"
        accessibilityLabel={t('memorials.addA11y')}
      >
        <View style={styles.addRow}>
          <Plus size={15} color={colors.primary} strokeWidth={2.1} />
          <Text style={styles.addLabel}>{t('memorials.add')}</Text>
        </View>
      </PressableScale>

      <AddMemorialModal
        visible={switcherOpen}
        memorial={editingMemorialRecord}
        onClose={closeSwitcher}
        onSave={handleSaveMemorial}
        onDelete={handleDeleteMemorial}
        canDelete={memorials.length > 1}
      />
    </SettingsSection>
  );
}

export function MemorialSections() {
  return (
    <>
      <ActiveMemorialSection />
      <MemorialListSection />
    </>
  );
}

const styles = themedStyles((c) => ({
  block: { gap: 8 },
  blockLabel: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  blockHint: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    writingDirection: activeTextDirection(),
  },
  memorialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 16,
    backgroundColor: c.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.border,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  memorialRowActive: { borderColor: c.primarySoft, backgroundColor: c.primaryFaint },
  memorialMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  memorialAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: c.tile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memorialAvatarActive: { backgroundColor: c.primary },
  memorialAvatarText: {
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: 15,
    lineHeight: 22,
    color: c.textSecondary,
    writingDirection: activeTextDirection(),
  },
  memorialAvatarTextActive: { color: c.white },
  memorialText: { flex: 1, gap: 1 },
  memorialName: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.semibold,
    fontSize: 14,
    lineHeight: 22,
    color: c.text,
    writingDirection: activeTextDirection(),
  },
  memorialMeta: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: c.textMuted,
    writingDirection: activeTextDirection(),
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: c.primary,
    borderRadius: radii.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  activeLabel: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.semibold,
    fontSize: 10,
    lineHeight: 16,
    color: c.white,
    writingDirection: activeTextDirection(),
  },
  memorialEdit: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: c.tile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: c.primarySoft,
    backgroundColor: c.primaryFaint,
  },
  addLabel: {
    textAlign: activeTextAlign(),
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
    color: c.primary,
    writingDirection: activeTextDirection(),
  },
}));
