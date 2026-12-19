/**
 * The words the app says in each language.
 *
 * One table per language, keyed by the same names, so a screen asks for a key
 * and never for a sentence: the Arabic and the English live side by side and a
 * test fails when one of them is missing a key or carries an empty string.
 *
 * What the user wrote — a memorial's name, a memory, a note — is never
 * translated. Only the app's own words are here.
 */
export type Language = 'ar' | 'en';

const ar = {
  'tab.home': 'الرئيسية',
  'tab.duas': 'الأدعية',
  'tab.memories': 'الذكريات',
  'tab.sadaqah': 'سجل الصدقات',
  'home.greeting': 'أهلاً، {name}',
  'home.inMemory': 'في ذكرى: {name}',
  'home.emptySubtitle': 'لم يبدأ شيء بعد',
  'home.emptyTitle': 'من تحب أن تتذكّره؟',
  'home.emptyBody':
    'أضف اسمًا واحدًا لتبدأ: عدّاد الوقت، والأدعية، وسبحة الاستغفار، والذكريات كلها تُبنى حوله.',
  'home.addMemorial': 'إضافة سجل',
  'home.elapsedCard': 'الوقت منذ الرحيل',
  'home.settings': 'الإعدادات',
  'home.shareMemorial': 'مشاركة الذكرى',
  'home.memorialCard': 'كارت الذكرى',
  'home.hajjCard': 'حج وعمرة',
  'duas.heroTag': 'دعوات تُهدى',
  'duas.title': 'الأدعية',
  'duas.subtitle': 'دعوات جامعة لمن رحل، تُقرأ بهدوء وتُشارك بالخير.',
  'duas.statDuas': 'دعاء',
  'duas.statFavorites': 'مفضلة',
  'duas.statReads': 'قراءة',
  'duas.all': 'كل الأدعية',
  'duas.favorites': 'المفضلة',
  'duas.emptyTitle': 'لا توجد أدعية هنا بعد',
  'duas.emptyFavorites': 'لا شيء في المفضلة بعد',
  'duas.emptyHint': 'جرّب إعادة فتح التطبيق.',
  'duas.emptyFavoritesHint': 'اضغط القلب بجانب أي دعاء ليظهر في مفضلة {name}.',
  'duas.emptyFavoritesHintPlain': 'اضغط القلب بجانب أي دعاء ليظهر في المفضلة.',
  'duas.footer': 'اللهم تقبّل منا ومنكم صالح الأعمال.',
  'duas.copy': 'نسخ',
  'duas.shareAsCard': 'مشاركة كبطاقة',
  'duas.addFavorite': 'إضافة إلى المفضلة',
  'duas.removeFavorite': 'إزالة من المفضلة',
  'duas.readIt': 'قرأته',
  'duas.textCard': 'كارت من نص',

  'settings.language.title': 'اللغة',
  'settings.language.hint':
    'اللغة اللي بيظهر بيها التطبيق. الأسماء والذكريات والملاحظات اللي كتبتها بنفسك بتفضل زي ما هي.',
  'settings.language.arabic': 'العربية',
  'settings.language.english': 'English',
  'switcher.add': 'إضافة',
  'switcher.addRecord': 'إضافة سجل',
  'switcher.seeAll': 'كل الرفاق',
  'elapsed.years': 'سنة',
  'elapsed.months': 'شهر',
  'elapsed.days': 'يوم',
  'elapsed.hours': 'ساعة',
  'elapsed.minutes': 'دقيقة',
  'elapsed.seconds': 'ثانية',
  'elapsed.future': 'التاريخ المختار بعد اليوم.',
  'elapsed.note':
    'مدة واحدة متصلة من تاريخ الوفاة. الساعات والدقائق والثواني من بداية اليوم الجاري.',
  'memories.title': 'الذكريات',
  'memories.modeMemories': 'الذكريات',
  'memories.modeLetters': 'رسائل لم تُرسَل',
  'memories.lockedSubtitle': 'مقفلة على هذا الجهاز',
  'memories.subtitleMemories': 'احفظ ما لا تريد أن تنساه',
  'memories.subtitleLetters': 'ما لم تقله يبقى هنا',
  'memories.countMemoryOne': 'ذكرى محفوظة',
  'memories.countMemoryMany': 'ذكريات محفوظة',
  'memories.countLetterOne': 'رسالة محفوظة',
  'memories.countLetterMany': 'رسائل محفوظة',
  'memories.lockTitle': 'الذكريات والرسائل مقفلة',
  'memories.lockBody':
    'فتحها يحتاج بصمة الجهاز. القفل يحمي الشاشة على هذا الجهاز فقط، ولا يغيّر النسخة الاحتياطية.',
  'memories.lockChecking': 'جارٍ التحقق…',
  'memories.unlock': 'افتح بالبصمة',
  'memories.lockFailed': 'لم يكتمل التحقق. تبقى الذكريات والرسائل مقفلة.',
  'memories.all': 'الكل',
  'memories.favorites': 'المفضلة',
  'memories.oldestFirst': 'الأقدم أولاً',
  'memories.newestFirst': 'الأحدث أولاً',
  'memories.exportA11y': 'صدّر دفتر الذكريات PDF',
  'memories.exporting': 'جارٍ تجهيز الدفتر…',
  'memories.export': 'صدّر دفتر الذكريات PDF',
  'memories.search': 'دوّر في الذكريات',
  'memories.errorTitle': 'تعذّر فتح الذكريات',
  'memories.emptyFavorites': 'لا شيء في المفضلة بعد',
  'memories.emptyTag': 'لا توجد ذكرى بهذا الوسم',
  'memories.emptyMemories': 'لا توجد ذكريات بعد',
  'memories.emptyLetters': 'لا توجد رسائل بعد',
  'memories.emptyFavoritesHint': 'اضغط «الكل» لعرض كل الذكريات من تاني.',
  'memories.emptyMemoriesHint':
    'اكتب موقفاً، أو صفة، أو دعاءً تحب أن يبقى. اضغط زر الإضافة للبدء.',
  'memories.emptyLettersHint':
    'اكتب ما لم تستطع قوله. الرسالة تبقى على جهازك، ولا تُرسَل إلى أحد.',
  'memories.addMemory': 'إضافة ذكرى',
  'memories.addLetter': 'إضافة رسالة',
} as const;

export type StringKey = keyof typeof ar;

const en: Record<StringKey, string> = {
  'tab.home': 'Home',
  'tab.duas': 'Duas',
  'tab.memories': 'Memories',
  'tab.sadaqah': 'Giving',
  'home.greeting': 'Welcome, {name}',
  'home.inMemory': 'In memory of: {name}',
  'home.emptySubtitle': 'Nothing here yet',
  'home.emptyTitle': 'Who would you like to remember?',
  'home.emptyBody':
    'Add one name to begin: the counter, the prayers, the tasbih and the memories are all built around it.',
  'home.addMemorial': 'Add a memorial',
  'home.elapsedCard': 'Time since the passing',
  'home.settings': 'Settings',
  'home.shareMemorial': 'Share the memorial',
  'home.memorialCard': 'Memorial card',
  'home.hajjCard': 'Hajj and Umrah',
  'duas.heroTag': 'Prayers to give',
  'duas.title': 'Duas',
  'duas.subtitle': 'Prayers for the ones we lost: read quietly, and shared kindly.',
  'duas.statDuas': 'Duas',
  'duas.statFavorites': 'Saved',
  'duas.statReads': 'Read',
  'duas.all': 'All prayers',
  'duas.favorites': 'Saved',
  'duas.emptyTitle': 'No prayers here yet',
  'duas.emptyFavorites': 'Nothing saved yet',
  'duas.emptyHint': 'Try reopening the app.',
  'duas.emptyFavoritesHint': 'Tap the heart beside any prayer to keep it for {name}.',
  'duas.emptyFavoritesHintPlain': 'Tap the heart beside any prayer to keep it.',
  'duas.footer': 'May Allah accept the good deeds from us and from you.',
  'duas.copy': 'Copy',
  'duas.shareAsCard': 'Share as a card',
  'duas.addFavorite': 'Save',
  'duas.removeFavorite': 'Remove from saved',
  'duas.readIt': 'Read it',
  'duas.textCard': 'Card from text',

  'settings.language.title': 'Language',
  'settings.language.hint':
    'The language the app speaks. Names, memories and notes you wrote stay exactly as you wrote them.',
  'settings.language.arabic': 'العربية',
  'settings.language.english': 'English',
  'switcher.add': 'Add',
  'switcher.addRecord': 'Add a record',
  'switcher.seeAll': 'Everyone',
  'elapsed.years': 'years',
  'elapsed.months': 'months',
  'elapsed.days': 'days',
  'elapsed.hours': 'hours',
  'elapsed.minutes': 'minutes',
  'elapsed.seconds': 'seconds',
  'elapsed.future': 'That date is after today.',
  'elapsed.note':
    'One continuous span from the date of passing. Hours, minutes and seconds count from the start of today.',
  'memories.title': 'Memories',
  'memories.modeMemories': 'Memories',
  'memories.modeLetters': 'Unsent letters',
  'memories.lockedSubtitle': 'Locked on this device',
  'memories.subtitleMemories': "Keep what you don't want to forget",
  'memories.subtitleLetters': "What you didn't say stays here",
  'memories.countMemoryOne': 'memory saved',
  'memories.countMemoryMany': 'memories saved',
  'memories.countLetterOne': 'letter saved',
  'memories.countLetterMany': 'letters saved',
  'memories.lockTitle': 'Memories and letters are locked',
  'memories.lockBody':
    'Opening them needs the device fingerprint. The lock protects this screen on this device only, and leaves the backup unchanged.',
  'memories.lockChecking': 'Checking…',
  'memories.unlock': 'Unlock with fingerprint',
  'memories.lockFailed': "The check didn't finish. Memories and letters stay locked.",
  'memories.all': 'All',
  'memories.favorites': 'Saved',
  'memories.oldestFirst': 'Oldest first',
  'memories.newestFirst': 'Newest first',
  'memories.exportA11y': 'Export the memories book as PDF',
  'memories.exporting': 'Preparing the book…',
  'memories.export': 'Export the memories book PDF',
  'memories.search': 'Search memories',
  'memories.errorTitle': 'Could not open memories',
  'memories.emptyFavorites': 'Nothing saved yet',
  'memories.emptyTag': 'No memory with this tag',
  'memories.emptyMemories': 'No memories yet',
  'memories.emptyLetters': 'No letters yet',
  'memories.emptyFavoritesHint': 'Tap All to see every memory again.',
  'memories.emptyMemoriesHint':
    'Write a moment, a trait, or a prayer you want to keep. Tap add to start.',
  'memories.emptyLettersHint':
    "Write what you couldn't say. The letter stays on your device and is never sent to anyone.",
  'memories.addMemory': 'Add a memory',
  'memories.addLetter': 'Add a letter',
};

export const STRINGS: Record<Language, Record<StringKey, string>> = { ar, en };

export const LANGUAGES: { key: Language; label: string }[] = [
  { key: 'ar', label: 'العربية' },
  { key: 'en', label: 'English' },
];

/** Every key, for the test that keeps the two tables the same shape. */
export const STRING_KEYS = Object.keys(ar) as StringKey[];

/** RLI and PDI: a value that may be in another script, kept as its own run. */
export const ISOLATE_START = '\u2067';
export const ISOLATE_END = '\u2069';

/**
 * A value from the user (a name, a place) set inside a sentence that may be in
 * the other script. Wrapping it keeps its own direction: an Arabic name inside
 * an English sentence no longer drags the colon or the comma to the wrong side.
 */
export function isolate(value: string | number): string {
  return `${ISOLATE_START}${String(value)}${ISOLATE_END}`;
}

/**
 * One sentence in one language. A `{name}` in the text is filled from `vars`;
 * a placeholder with nothing to fill it stays visible rather than vanishing,
 * so a missing value shows up instead of hiding. Every value is isolated, so
 * the sentence's own punctuation stays where the sentence put it.
 */
export function translate(
  language: Language,
  key: StringKey,
  vars?: Record<string, string | number>,
): string {
  const text = STRINGS[language][key] ?? STRINGS.ar[key] ?? key;
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = vars[name];
    return value === undefined ? whole : isolate(value);
  });
}

/** Arabic reads right to left; English left to right. */
export function direction(language: Language): 'rtl' | 'ltr' {
  return language === 'en' ? 'ltr' : 'rtl';
}
