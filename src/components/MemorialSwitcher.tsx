import { Pencil, Plus } from 'lucide-react-native';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import type { Memorial } from '../store/types';
import {themedStyles, colors, fonts, radii} from '../theme';
import { PressableScale } from './PressableScale';

interface MemorialSwitcherProps {
  memorials: Memorial[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onEdit: (memorial: Memorial) => void;
}

/**
 * One row of the people being remembered. It stays quiet: the active name is
 * filled, the rest are outlined, and adding another is a single tap.
 */
export function MemorialSwitcher({
  memorials,
  activeId,
  onSelect,
  onAdd,
  onEdit,
}: MemorialSwitcherProps) {
  if (memorials.length === 0) return null;
  const active = memorials.find((memorial) => memorial.id === activeId) ?? memorials[0];

  return (
    <View style={styles.wrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {memorials.map((memorial) => {
          const selected = memorial.id === active?.id;
          return (
            <PressableScale
              key={memorial.id}
              onPress={() => onSelect(memorial.id)}
              haptic
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`اختيار ${memorial.name}`}
            >
              <View style={[styles.chip, selected && styles.chipActive]}>
                <Text style={[styles.label, selected && styles.labelActive]} numberOfLines={1}>
                  {memorial.name}
                </Text>
              </View>
            </PressableScale>
          );
        })}

        <PressableScale onPress={onAdd} haptic accessibilityRole="button" accessibilityLabel="إضافة سجل">
          <View style={styles.addChip}>
            <Plus size={14} color={colors.primary} strokeWidth={2.1} />
            <Text style={styles.addLabel}>إضافة</Text>
          </View>
        </PressableScale>
      </ScrollView>

      {active ? (
        <PressableScale
          onPress={() => onEdit(active)}
          accessibilityRole="button"
          accessibilityLabel={`تعديل ${active.name}`}
          scaleTo={0.94}
        >
          <View style={styles.editButton}>
            <Pencil size={13} color={colors.textSecondary} strokeWidth={1.9} />
          </View>
        </PressableScale>
      ) : null}
    </View>
  );
}

const styles = themedStyles((c) => ({
  wrapper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  row: { gap: 8, paddingHorizontal: 2 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radii.pill,
    backgroundColor: c.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.border,
    maxWidth: 160,
  },
  chipActive: { backgroundColor: c.primary, borderColor: c.primary },
  label: {
    textAlign: 'right',
    fontFamily: fonts.medium,
    fontSize: 12.5,
    lineHeight: 20,
    color: c.textSecondary,
    writingDirection: 'rtl',
  },
  labelActive: { fontFamily: fonts.semibold, color: c.white },
  addChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
    backgroundColor: c.primaryFaint,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.primarySoft,
  },
  addLabel: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    lineHeight: 20,
    color: c.primary,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  editButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: c.tile,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
