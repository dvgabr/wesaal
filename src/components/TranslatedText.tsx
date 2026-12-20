import { Text, type TextProps, type TextStyle } from 'react-native';

import { ISOLATE_END, ISOLATE_START } from '../i18n/strings';
import { fonts, themedStyles } from '../theme';

/**
 * A sentence with the values the user wrote set apart from the app's own words.
 *
 * `translate` wraps every value in FSI…PDI, so an Arabic name inside an English
 * sentence keeps its own direction. One <Text> cannot give that run a different
 * font, though, and the app's Latin font draws Arabic letters without joining
 * them: «In memory of فاطمة» came out with the letters apart. Splitting the
 * sentence on the isolate marks and giving the value its own <Text> lets the
 * name keep an Arabic font while the sentence keeps the app's.
 */
type Segment = { value: string; isolated: boolean };

export function splitIsolated(text: string): Segment[] {
  const segments: Segment[] = [];
  let rest = text;
  while (rest.length > 0) {
    const start = rest.indexOf(ISOLATE_START);
    if (start === -1) {
      segments.push({ value: rest, isolated: false });
      break;
    }
    if (start > 0) segments.push({ value: rest.slice(0, start), isolated: false });
    const end = rest.indexOf(ISOLATE_END, start);
    if (end === -1) {
      segments.push({ value: rest.slice(start + 1), isolated: false });
      break;
    }
    segments.push({ value: rest.slice(start + 1, end), isolated: true });
    rest = rest.slice(end + 1);
  }
  return segments;
}

interface TranslatedTextProps extends TextProps {
  text: string;
  /** The font the isolated value is drawn in; Arabic by default. */
  valueStyle?: TextStyle;
}

export function TranslatedText({ text, valueStyle, style, ...rest }: TranslatedTextProps) {
  const segments = splitIsolated(text);
  if (segments.length === 1 && !segments[0]?.isolated) {
    return (
      <Text {...rest} style={style}>
        {text}
      </Text>
    );
  }
  return (
    <Text {...rest} style={style}>
      {segments.map((segment, index) =>
        segment.isolated ? (
          <Text key={`${index}-${segment.value}`} style={[styles.value, valueStyle]}>
            {segment.value}
          </Text>
        ) : (
          segment.value
        ),
      )}
    </Text>
  );
}

const styles = themedStyles(() => ({
  value: {
    fontFamily: fonts.duaNaskh,
  },
}));
