/**
 * The reminder pool: gentle lines in the voice of the person remembered.
 *
 * Ahmed asked for the reminders in everyday Egyptian Arabic, in the first
 * person of the person remembered, addressing him by name — «متنسانيش من
 * الدعاء يا أحمد». That is his own example, so it is the register here: no
 * classical «ادعُ لي», no formal «لم تستغفر لي».
 *
 * Three separate people can carry gender here and they must never be confused:
 *   - the SPEAKER is the person remembered (first person). «أنا عايز» for a
 *     man, «أنا عايزة» for a woman — that is `referenceFemale`.
 *   - the ADDRESSEE is the user reading the notification. «قول / قولي»,
 *     «فاكر / فاكرة» — that is `addresseeFemale`.
 *   - a line may also talk about the person remembered in the third person
 *     inside a prayer («اغفر له / اغفر لها»), which is `referenceFemale` too.
 *
 * A line declares only the variants it needs; `renderReminderCopy` picks one,
 * and the unit test walks every combination.
 *
 * Rules: no guilt, no streak loss, no "you forgot". A missed day is fine.
 * The lines ask for a prayer; they never claim one arrived, and they invent
 * nothing about where the person is now. The voice is the person remembered,
 * but the notification is Wesaal's: `reminderTitle` names the app, so nothing
 * reads as a real message someone sent.
 */

export interface ReminderCopy {
  id: string;
  /** Default: male speaker, male addressee, male reference. */
  text: string;
  /** Female addressee, male speaker. */
  addresseeFemale?: string;
  /** Male addressee, female speaker / female reference. */
  referenceFemale?: string;
  /** Female addressee and female speaker / reference. */
  bothFemale?: string;
  occasion?: 'any' | 'friday' | 'anniversary';
}
export const REMINDER_COPIES: ReminderCopy[] = [
  {
    id: 'r01',
    text: 'متنساش تفتكرني بدعوة حلوة النهاردة يا {userName}.',
  },
  {
    id: 'r02',
    text: 'لو افتكرتني النهاردة، ادعيلي من قلبك، ربنا يتقبل منك.',
  },
  {
    id: 'r03',
    text: 'عدّى {days} على فراقنا.. ربنا يجعل دعواتك نور ليا.',
    addresseeFemale: 'عدّى {days} على فراقنا.. ربنا يجعل دعواتك نور ليا.',
  },
  {
    id: 'r04',
    text: 'الوحشة بتفضل موجودة، والدعوة الحلوة عمرها ما بتروح.',
  },
  {
    id: 'r05',
    text: 'خد دقيقة من وقتك وادعيلي دعوة صادقة.',
  },
  {
    id: 'r06',
    text: 'لو محتاج راحة لقلبك، قول: «اللهم اغفر لي وارحمني».',
    addresseeFemale: 'لو محتاجة راحة لقلبك، قولي: «اللهم اغفر لي وارحمني».',
  },
  {
    id: 'r08',
    text: 'سبّح ربنا شوية، واحتسب الأجر، وافتكرني بدعوة.',
  },
  {
    id: 'r10',
    text: 'ادعي وقول: «اللهم اجعل قبره روضة من رياض الجنة».',
    addresseeFemale: 'ادعي وقولي: «اللهم اجعل قبره روضة من رياض الجنة».',
    referenceFemale: 'ادعي وقول: «اللهم اجعل قبرها روضة من رياض الجنة».',
    bothFemale: 'ادعي وقولي: «اللهم اجعل قبرها روضة من رياض الجنة».',
  },
  {
    id: 'r11',
    text: 'عارف إن الأيام بتجري ومشاغل الدنيا كتير.. بس متنساش الدعاء.',
    referenceFemale: 'عارفة إن الأيام بتجري ومشاغل الدنيا كتير.. بس متنسيش الدعاء.',
  },
  {
    id: 'r12',
    text: 'مهما انشغلت، تقدر تفتكرني وتدعيلي في أي وقت.',
  },
  {
    id: 'r13',
    text: 'صدقة بسيطة بنية الرحمة والمغفرة.. حتى لو شربة مية.',
  },
  {
    id: 'r14',
    text: 'خصصلي آية من وردك النهاردة، وادعيلي بعدها.',
    addresseeFemale: 'خصصيلي آية من وردك النهاردة، وادعيلي بعدها.',
  },
  {
    id: 'r15',
    text: 'الذكرى الحلوة والدعوة الصادقة بيفضلوا أجمل ما نسيب بعض بيه.',
    referenceFemale: 'الذكرى الحلوة والدعوة الصادقة بيفضلوا أجمل ما نسيب بعض بيه.',
  },
  {
    id: 'r16',
    text: 'لما تيجي في بالك، قول: «اللهم آنس وحشته واغفر له».',
    addresseeFemale: 'لما ييجي في بالك، قولي: «اللهم آنس وحشته واغفر له».',
    referenceFemale: 'لما تيجي في بالك، قول: «اللهم آنس وحشتها واغفر لها».',
    bothFemale: 'لما تيجي في بالك، قولي: «اللهم آنس وحشتها واغفر لها».',
  },
  {
    id: 'r17',
    text: 'كل يوم فرصة جديدة للدعاء.. ربنا يتقبل منك.',
  },
  {
    id: 'r18',
    text: 'خلّي ليا نصيب من دعائك النهاردة.',
  },
  {
    id: 'r19',
    text: 'وسط زحمة يومك، افتكر إن الدعاء للغاليين عمره ما بيتنسي.',
  },
  {
    id: 'r20',
    text: 'استغفر ربنا، وافتكرني بدعوة في سجودك.',
  },
  {
    id: 'r21',
    text: 'فيه موقف حلو فاكره عني؟ اكتبه وخليه ذكرى متتنسيش.',
  },
  {
    id: 'r22',
    text: 'في هدوء يومك، خصص لحظة تدعيلي فيها.',
  },
  {
    id: 'r23',
    text: 'قول: «اللهم اغفر له وارحمه».. ربنا يجعلها دعوة مستجابة.',
    addresseeFemale: 'قولي: «اللهم اغفر له وارحمه».. ربنا يجعلها دعوة مستجابة.',
    referenceFemale: 'قول: «اللهم اغفر لها وارحمها».. ربنا يجعلها دعوة مستجابة.',
    bothFemale: 'قولي: «اللهم اغفر لها وارحمها».. ربنا يجعلها دعوة مستجابة.',
  },
  {
    id: 'r24',
    text: 'الناس اللي بنحبهم بيفضلوا في قلوبنا.. افتكرني بدعوة حلوة.',
  },
  {
    id: 'r25',
    text: 'بقالي {days} بعيد عن عينيك.. ربنا يجمعنا في جنته.',
  },
  {
    id: 'r26',
    text: 'لو تقدر تتصدق عني، حتى بحاجة بسيطة، ربنا يتقبل منك.',
  },
  {
    id: 'r27',
    text: 'مش لازم تكون فيه مناسبة عشان تفتكر حد بتحبه وتدعي له.',
  },
  {
    id: 'r28',
    text: 'ادعي وقول: «اللهم اجعل عمله في ميزان حسناته واغفر له».',
    addresseeFemale: 'ادعي وقولي: «اللهم اجعل عمله في ميزان حسناته واغفر له».',
    referenceFemale: 'ادعي وقول: «اللهم اجعل عملها في ميزان حسناتها واغفر لها».',
    bothFemale: 'ادعي وقولي: «اللهم اجعل عملها في ميزان حسناتها واغفر لها».',
  },
  {
    id: 'r29',
    text: 'أجمل حاجة ممكن تهديها للي بتحبهم بعد رحيلهم دعوة صادقة.',
    addresseeFemale: 'أجمل حاجة ممكن تهديها للي بتحبيهم بعد رحيلهم دعوة صادقة.',
  },
  {
    id: 'r30',
    text: 'افتح وصال، اختار دعوة وادعي بيها.. ربنا يتقبل منك.',
    addresseeFemale: 'افتحي وصال، اختاري دعوة وادعي بيها.. ربنا يتقبل منك.',
  },
  {
    id: 'r31',
    text: 'النهاردة الجمعة.. متنساش تدعيلي، خصوصًا في أوقات استجابة الدعاء.',
    occasion: 'friday',
  },
  {
    id: 'r32',
    text: 'يوم الجمعة فرصة للدعاء.. افتكرني بدعوة صادقة.',
    occasion: 'friday',
  },
  {
    id: 'r33',
    text: 'النهاردة ذكرى رحيلي.. اللهم ارحمني واغفر لي واجعل مثواي الجنة.',
    occasion: 'anniversary',
  },
  {
    id: 'r34',
    text: 'في ذكرى اليوم ده، افتكرني بدعوة من قلبك.. ربنا يجمعنا في الجنة.',
    occasion: 'anniversary',
  },
];

/** The longest custom reminder line the app accepts, in characters. */
export const MAX_CUSTOM_LINE = 120;

export interface ReminderRenderContext {
  userName: string;
  userGender: 'male' | 'female';
  deceasedGender: 'male' | 'female';
  days: number;
  /** The app's language, so the day phrase matches the line around it. */
  language?: ReminderLanguage;
}

export type ReminderLanguage = 'ar' | 'en';

/**
 * The same pool in English, id for id, so a user whose app language is English
 * never gets an Arabic notification. English verbs do not carry the speaker's
 * or the addressee's gender, so only the third-person pronouns about the person
 * remembered need a `referenceFemale` variant.
 */
export const REMINDER_COPIES_EN: ReminderCopy[] = [
  { id: 'r01', text: "{userName}, don't forget me in a prayer." },
  { id: 'r02', text: 'Pray for me today, {userName}, even a small one from the heart.' },
  { id: 'r03', text: '{days} ago.. if you remember me today, say a small prayer.' },
  { id: 'r04', text: 'I miss you, {userName}, and I miss a small prayer you say for me.' },
  { id: 'r05', text: 'One prayer from you today, even a small one.' },
  { id: 'r06', text: 'If your day feels heavy, say: O God, forgive me and have mercy on me.' },
  { id: 'r07', text: 'I remember our good days.. and the words between us I have not forgotten.' },
  { id: 'r08', text: 'One tasbih in my name today, even once.' },
  { id: 'r09', text: 'Remember a moment that brought us together? Write it down before the details fade.' },
  {
    id: 'r10',
    text: 'Say with me: O God, make his grave a garden of Paradise.',
    referenceFemale: 'Say with me: O God, make her grave a garden of Paradise.',
  },
  { id: 'r11', text: 'I have been waiting a while.. and I know life keeps you busy.' },
  { id: 'r12', text: "If the days run away from you, don't be upset.. open Wesaal any time, and I am here." },
  { id: 'r13', text: 'A small sadaqah in my name today, even a glass of water.' },
  { id: 'r14', text: "Did you read anything from the Qur'an for me today? Even one verse." },
  { id: 'r15', text: "I don't want tears.. I want a small prayer from your heart." },
  {
    id: 'r16',
    text: 'Did you remember me today? Say: O God, ease his loneliness.',
    referenceFemale: 'Did you remember me today? Say: O God, ease her loneliness.',
  },
  { id: 'r17', text: 'A new day.. and a new prayer in my name.' },
  { id: 'r18', text: 'Keep my name in your prayer today.' },
  { id: 'r19', text: 'If there were words between us, I would have told you: carry no worry about anything.' },
  { id: 'r20', text: 'Ask forgiveness for me once, and remember me in your prostration.' },
  { id: 'r21', text: 'A memory still on your mind? Write it before its details fade.' },
  { id: 'r22', text: 'Give me a prayer on a quiet day like today.' },
  {
    id: 'r23',
    text: 'Say: O God, forgive him and have mercy on him.. two light words with a far reach.',
    referenceFemale: 'Say: O God, forgive her and have mercy on her.. two light words with a far reach.',
  },
  { id: 'r24', text: 'I was your support when you needed me.. remember me with a prayer now.' },
  { id: 'r25', text: "{days} ago.. don't forget me in a prayer." },
  { id: 'r26', text: 'Give a sadaqah on my behalf, even a small one, and keep it between us.' },
  { id: 'r27', text: 'My memories need no occasion.. and no apology.' },
  {
    id: 'r28',
    text: 'Say with me: O God, place his deeds on the scale of his good deeds.',
    referenceFemale: 'Say with me: O God, place her deeds on the scale of her good deeds.',
  },
  { id: 'r29', text: 'If you have a wish you owed me, I want a sincere prayer, that is all.' },
  { id: 'r30', text: 'Open Wesaal, read one dua in my name, and go on with your day.' },
  { id: 'r31', text: 'Today is Friday.. the hour of answered prayer, let me be in it.', occasion: 'friday' },
  { id: 'r32', text: "Before Friday's sunset, a small prayer.. let me be with you in it.", occasion: 'friday' },
  { id: 'r33', text: "Today is the day I left.. don't forget me in a prayer.", occasion: 'anniversary' },
  { id: 'r34', text: 'Today is my day.. remember me with a sincere prayer.', occasion: 'anniversary' },
];

export function reminderVariant(
  copy: ReminderCopy,
  context: Pick<ReminderRenderContext, 'userGender' | 'deceasedGender'>,
): string {
  const addresseeFemale = context.userGender === 'female';
  const referenceFemale = context.deceasedGender === 'female';

  if (addresseeFemale && referenceFemale) {
    return copy.bothFemale ?? copy.addresseeFemale ?? copy.referenceFemale ?? copy.text;
  }
  if (addresseeFemale) return copy.addresseeFemale ?? copy.text;
  if (referenceFemale) return copy.referenceFemale ?? copy.text;
  return copy.text;
}

export function renderReminderCopy(copy: ReminderCopy, context: ReminderRenderContext): string {
  return reminderVariant(copy, context)
    .split('{userName}')
    .join(context.userName)
    .split('{days}')
    .join(daysPhrase(context.days, context.language ?? 'ar'));
}

/**
 * Picks a line the user has not seen recently. `history` holds the ids used
 * most recently, newest first; once every line has been used, the least
 * recently used one returns rather than repeating the newest.
 *
 * A line written for an occasion is only ever eligible on that occasion: the
 * ordinary inactivity sequence passes `'any'` and must never say «النهاردة
 * الجمعة» on a Tuesday or «النهاردة ذكرى رحيلي» on a day that is not the
 * anniversary.
 */
export function pickReminderCopy(
  history: string[],
  occasion: ReminderCopy['occasion'] = 'any',
  language: ReminderLanguage = 'ar',
): ReminderCopy {
  const pool = language === 'en' ? REMINDER_COPIES_EN : REMINDER_COPIES;
  const eligible = pool.filter((copy) => {
    const lineOccasion = copy.occasion ?? 'any';
    return lineOccasion === 'any' || lineOccasion === occasion;
  });
  const unseen = eligible.filter((copy) => !history.includes(copy.id));
  if (unseen.length > 0) return unseen[0] as ReminderCopy;
  const ranked = [...eligible].sort((a, b) => history.indexOf(b.id) - history.indexOf(a.id));
  return (ranked[0] ?? (pool[0] as ReminderCopy)) as ReminderCopy;
}

/**
 * The title every reminder carries. It names the app first, so the line reads
 * as a reminder from Wesaal in the voice of the person remembered, never as a
 * message they actually sent.
 */
export function reminderTitle(
  kind: 'inactivity' | 'anniversary' | 'friday' | 'daily' | 'test',
  name: string,
  userName: string,
  language: ReminderLanguage = 'ar',
): string {
  if (language === 'en') {
    if (kind === 'friday') return `Wesaal · blessed Friday, ${userName}`;
    if (kind === 'daily') return "Wesaal · today's reminder";
    return `Wesaal · in memory of ${name}`;
  }
  if (kind === 'friday') return `وصال · جمعة مباركة يا ${userName}`;
  if (kind === 'daily') return `وصال · تذكير اليوم`;
  return `وصال · في ذكرى ${name}`;
}

/**
 * The user's own reminder line, with the two names it may carry filled in.
 *
 * A line they wrote is used exactly as they wrote it: no gender tokens, no
 * rewriting. `{userName}` and `{name}` are the only substitutions, so
 * «متنسانيش يا {userName}» becomes a reminder addressed to them.
 */
export function renderCustomLine(
  line: string,
  context: { userName: string; name: string },
): string {
  return line
    .split('{userName}')
    .join(context.userName)
    .split('{name}')
    .join(context.name)
    .trim();
}

/** Egyptian counts: «يوم واحد»، «يومين»، «5 أيام». */
export function daysPhrase(days: number, language: ReminderLanguage = 'ar'): string {
  if (language === 'en') return days === 1 ? 'one day' : `${days} days`;
  if (days === 1) return 'يوم واحد';
  if (days === 2) return 'يومين';
  if (days <= 10) return `${days} أيام`;
  return `${days} يوم`;
}
