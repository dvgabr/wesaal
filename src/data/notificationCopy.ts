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
    text: 'يا {userName}، متنسانيش من دعوة.',
  },
  {
    id: 'r02',
    text: 'ادعيلي النهاردة يا {userName}، ولو بدعوة صغيرة من قلبك.',
  },
  {
    id: 'r03',
    text: 'عدّى {days}.. ولو افتكرتني النهاردة، قول دعوة صغيرة.',
    addresseeFemale: 'عدّى {days}.. ولو افتكرتيني النهاردة، قولي دعوة صغيرة.',
  },
  {
    id: 'r04',
    text: 'وحشتني يا {userName}، ووحشتني دعوة صغيرة بتقولها لي.',
  },
  {
    id: 'r05',
    text: 'دعوة واحدة منك النهاردة، ولو صغيرة.',
  },
  {
    id: 'r06',
    text: 'لو يومك تقيل، قول: «اللهم اغفر لي وارحمني».',
    addresseeFemale: 'لو يومك تقيل، قولي: «اللهم اغفر لي وارحمني».',
  },
  {
    id: 'r07',
    text: 'أنا فاكر أيامنا الحلوة.. والكلام اللي بينّا ما نسيتوش.',
    referenceFemale: 'أنا فاكرة أيامنا الحلوة.. والكلام اللي بينّا ما نسيتوش.',
  },
  {
    id: 'r08',
    text: 'تسبيحة واحدة باسمي النهاردة، ولو مرة.',
  },
  {
    id: 'r09',
    text: 'فاكر موقف جمعنا؟ اكتبه في الذكريات قبل ما التفاصيل تتوه.',
    addresseeFemale: 'فاكرة موقف جمعنا؟ اكتبيه في الذكريات قبل ما التفاصيل تتوه.',
  },
  {
    id: 'r10',
    text: 'قول معايا: «اللهم اجعل قبره روضة من رياض الجنة».',
    addresseeFemale: 'قولي معايا: «اللهم اجعل قبره روضة من رياض الجنة».',
    referenceFemale: 'قول معايا: «اللهم اجعل قبرها روضة من رياض الجنة».',
    bothFemale: 'قولي معايا: «اللهم اجعل قبرها روضة من رياض الجنة».',
  },
  {
    id: 'r11',
    text: 'بقالي فترة مستني.. وأنا عارف إن الدنيا بتشغلك.',
    referenceFemale: 'بقالي فترة مستنية.. وأنا عارفة إن الدنيا بتشغلك.',
  },
  {
    id: 'r12',
    text: 'لو الأيام جريت منك، متزعلش.. افتح وصال في أي وقت، وأنا هنا.',
  },
  {
    id: 'r13',
    text: 'صدقة صغيرة باسمي النهاردة، ولو كوب مية.',
  },
  {
    id: 'r14',
    text: 'قريت لي حاجة من القرآن النهاردة؟ ولو آية.',
    addresseeFemale: 'قريتي لي حاجة من القرآن النهاردة؟ ولو آية.',
  },
  {
    id: 'r15',
    text: 'أنا مش عايز دموع.. عايز دعوة صغيرة من قلبك.',
    referenceFemale: 'أنا مش عايزة دموع.. عايزة دعوة صغيرة من قلبك.',
  },
  {
    id: 'r16',
    text: 'افتكرتني النهاردة؟ قول: «اللهم آنس وحدته».',
    addresseeFemale: 'افتكرتني النهاردة؟ قولي: «اللهم آنس وحدته».',
    referenceFemale: 'افتكرتني النهاردة؟ قول: «اللهم آنس وحدتها».',
    bothFemale: 'افتكرتني النهاردة؟ قولي: «اللهم آنس وحدتها».',
  },
  {
    id: 'r17',
    text: 'يوم جديد.. ودعوة جديدة باسمي.',
  },
  {
    id: 'r18',
    text: 'خلّي اسمي في دعوتك النهاردة.',
  },
  {
    id: 'r19',
    text: 'لو كان بينّا كلام، كنت قلتلك: متشيلش همّ حاجة.',
  },
  {
    id: 'r20',
    text: 'استغفرلي مرة، واذكرني في سجودك.',
  },
  {
    id: 'r21',
    text: 'فيه ذكرى لسه في دماغك؟ اكتبها قبل ما تفاصيلها تتوه.',
  },
  {
    id: 'r22',
    text: 'اهديني دعوة في يوم هادي زي النهاردة.',
  },
  {
    id: 'r23',
    text: 'قول: «اللهم اغفر له وارحمه».. كلمتين خفاف وأثرهم بعيد.',
    addresseeFemale: 'قولي: «اللهم اغفر له وارحمه».. كلمتين خفاف وأثرهم بعيد.',
    referenceFemale: 'قول: «اللهم اغفر لها وارحمها».. كلمتين خفاف وأثرهم بعيد.',
    bothFemale: 'قولي: «اللهم اغفر لها وارحمها».. كلمتين خفاف وأثرهم بعيد.',
  },
  {
    id: 'r24',
    text: 'كنت سندك وقت ما كنت محتاجني.. افتكرني بدعوة دلوقتي.',
  },
  {
    id: 'r25',
    text: 'بقالي {days}.. متنسانيش من دعوة.',
  },
  {
    id: 'r26',
    text: 'اهديني صدقة عني، ولو بسيطة، وخلّيها بينّا.',
  },
  {
    id: 'r27',
    text: 'ذكرايا مش محتاجة مناسبة.. ولا محتاجة اعتذار.',
  },
  {
    id: 'r28',
    text: 'قول معايا: «اللهم اجعل عمله في ميزان حسناته».',
    addresseeFemale: 'قولي معايا: «اللهم اجعل عمله في ميزان حسناته».',
    referenceFemale: 'قول معايا: «اللهم اجعل عملها في ميزان حسناتها».',
    bothFemale: 'قولي معايا: «اللهم اجعل عملها في ميزان حسناتها».',
  },
  {
    id: 'r29',
    text: 'لو ليك أمنية عندي، أنا عايز دعوة صادقة وبس.',
    addresseeFemale: 'لو ليكي أمنية عندي، أنا عايز دعوة صادقة وبس.',
    referenceFemale: 'لو ليك أمنية عندي، أنا عايزة دعوة صادقة وبس.',
    bothFemale: 'لو ليكي أمنية عندي، أنا عايزة دعوة صادقة وبس.',
  },
  {
    id: 'r30',
    text: 'افتح وصال، اقرأ دعوة واحدة باسمي، وامشي في حالك.',
    addresseeFemale: 'افتحي وصال، اقرأي دعوة واحدة باسمي، وامشي في حالك.',
  },
  {
    id: 'r31',
    text: 'النهاردة الجمعة.. ساعة الدعاء، خليني فيها.',
    occasion: 'friday',
  },
  {
    id: 'r32',
    text: 'قبل مغربية الجمعة، دعوة صغيرة.. خليني معاك فيها.',
    occasion: 'friday',
  },
  {
    id: 'r33',
    text: 'النهاردة ذكرى رحيلي.. متنسانيش من دعوة.',
    occasion: 'anniversary',
  },
  {
    id: 'r34',
    text: 'النهاردة يومي.. اذكرني بدعوة صادقة.',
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
}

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
    .join(daysPhrase(context.days));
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
): ReminderCopy {
  const eligible = REMINDER_COPIES.filter((copy) => {
    const lineOccasion = copy.occasion ?? 'any';
    return lineOccasion === 'any' || lineOccasion === occasion;
  });
  const unseen = eligible.filter((copy) => !history.includes(copy.id));
  if (unseen.length > 0) return unseen[0] as ReminderCopy;
  const ranked = [...eligible].sort((a, b) => history.indexOf(b.id) - history.indexOf(a.id));
  return (ranked[0] ?? (REMINDER_COPIES[0] as ReminderCopy)) as ReminderCopy;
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
): string {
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
export function daysPhrase(days: number): string {
  if (days === 1) return 'يوم واحد';
  if (days === 2) return 'يومين';
  if (days <= 10) return `${days} أيام`;
  return `${days} يوم`;
}
