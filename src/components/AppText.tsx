import { Text, type TextProps } from 'react-native';

import { typography } from '../theme';

export type TextVariant = 'title' | 'subtitle' | 'label' | 'body' | 'caption' | 'dua';

const VARIANTS: Record<TextVariant, keyof typeof typography> = {
  title: 'screenTitle',
  subtitle: 'screenSubtitle',
  label: 'sectionLabel',
  body: 'body',
  caption: 'caption',
  dua: 'dua',
};

export function AppText({ variant = 'body', style, ...rest }: TextProps & { variant?: TextVariant }) {
  return <Text {...rest} style={[typography[VARIANTS[variant]], style]} />;
}
