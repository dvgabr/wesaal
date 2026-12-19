import { useMemorialStore } from '../store/useMemorialStore';
import { direction, translate, type StringKey } from './strings';

/**
 * The app's words in the language the user chose.
 *
 * The language lives in the saved state next to the theme, so a screen that
 * uses this hook redraws when it changes and nothing has to be restarted to
 * see the words switch.
 */
export function useTranslation() {
  const language = useMemorialStore((state) => state.language);
  return {
    language,
    dir: direction(language),
    t: (key: StringKey, vars?: Record<string, string | number>) => translate(language, key, vars),
  };
}
