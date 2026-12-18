/**
 * The reminder pool: gentle lines in the voice of the person remembered.
 *
 * Two separate people carry gender here and they must never be confused:
 *   - the ADDRESSEE is the user reading the notification;
 *   - the REFERENCE is the person who passed away, when a line describes them.
 * Arabic marks the addressee in the verb: «لا تنسني… ادعُ لي» for a man,
 * «لا تنسيني… ادعي لي» for a woman, whoever is speaking. The deceased only
 * matters where a line talks about them in the third person («قبره / قبرها»,
 * «وحدته / وحدتها»). A line declares only the variants it needs;
 * `renderReminderCopy` picks one, and the unit test walks every combination.
 *
 * Rules: no guilt, no streak loss, no "you forgot". A missed day is fine.
 */

export interface ReminderCopy {
  id: string;
  /** Default: male addressee, male reference. */
  text: string;
  /** Female addressee, male reference. */
  addresseeFemale?: string;
  /** Male addressee, female reference (the deceased). */
  referenceFemale?: string;
  /** Female addressee, female reference. */
  bothFemale?: string;
  occasion?: 'any' | 'friday' | 'anniversary';
}

export const REMINDER_COPIES: ReminderCopy[] = [
  {
    id: 'r01',
    text: 'لا تنسني يا {userName}.. ادعُ لي اليوم، دعاؤك يصلني.',
    addresseeFemale: 'لا تنسيني يا {userName}.. ادعي لي اليوم، دعاؤك يصلني.',
  },
  { id: 'r02', text: 'هل تصدّقت عني اليوم؟ ولو بكلمة طيبة أو دعوة.', addresseeFemale: 'هل تصدّقتِ عني اليوم؟ ولو بكلمة طيبة أو دعوة.' },
  {
    id: 'r03',
    text: 'مرّ {days} ولم تستغفر لي.. افتح التطبيق وابدأ تسبيحة.',
    addresseeFemale: 'مرّ {days} ولم تستغفري لي.. افتح التطبيق وابدأ تسبيحة.',
  },
  { id: 'r04', text: 'أشتاق لصوتك يا {userName}، ولدعوةٍ صغيرة تقولها لي.' },
  { id: 'r05', text: 'دعوةٌ واحدة منك تُضيء لي المكان.' },
  { id: 'r06', text: 'لو مررت بيومٍ ثقيل، قل لي: «اللهم اغفر لي وارحمني».', addresseeFemale: 'لو مررتِ بيومٍ ثقيل، قولي لي: «اللهم اغفر لي وارحمني».' },
  { id: 'r07', text: 'أنا بخير ما دام هناك من يذكرني بخير.' },
  { id: 'r08', text: 'تسبيحةٌ واحدة باسمي.. تكفيني اليوم.' },
  { id: 'r09', text: 'هل تتذكّر شيئًا جمعنا؟ اكتبه، فالكلمات تبقى.', addresseeFemale: 'هل تتذكّرين شيئًا جمعنا؟ اكتبيه، فالكلمات تبقى.' },
  {
    id: 'r10',
    text: 'دعوةٌ لي اليوم: «اللهم اجعل قبره روضةً من رياض الجنة».',
    referenceFemale: 'دعوةٌ لي اليوم: «اللهم اجعل قبرها روضةً من رياض الجنة».',
  },
  { id: 'r11', text: 'مرّ وقتٌ يا {userName}، وذكراي لا تحتاج موعدًا.' },
  { id: 'r12', text: 'إن مرّ يومٌ بلا دعاء، فلا بأس. عد حين تستطيع.' },
  { id: 'r13', text: 'صدقةٌ صغيرة باسمي اليوم، ولو كوب ماء.' },
  { id: 'r14', text: 'هل قرأت لي شيئًا من كتاب الله؟ ولو آية.' },
  { id: 'r15', text: 'أنا في حاجةٍ إلى دعوةٍ من قلبك، لا إلى دموع.' },
  {
    id: 'r16',
    text: 'تذكّرتني اليوم؟ قل: «اللهم آنِس وحدته».',
    addresseeFemale: 'تذكّرتني اليوم؟ قولي: «اللهم آنِس وحدته».',
    referenceFemale: 'تذكّرتني اليوم؟ قل: «اللهم آنِس وحدتها».',
    bothFemale: 'تذكّرتني اليوم؟ قولي: «اللهم آنِس وحدتها».',
  },
  { id: 'r17', text: 'يومٌ جديد.. ودعوةٌ جديدة باسمي.' },
  { id: 'r18', text: 'ما زلت أفرح حين تذكرني في دعائك.' },
  { id: 'r19', text: 'لو كان بيننا كلام، لقلت: لا تحمل همّ شيء.' },
  { id: 'r20', text: 'استغفر لي مرة، واذكرني في سجودك.' },
  { id: 'r21', text: 'هل هناك ذكرى تحب أن تكتبها قبل أن تنساها؟' },
  { id: 'r22', text: 'أهدِ لي دعوةً في هذا اليوم الهادئ.' },
  { id: 'r23', text: 'اللهم اغفر له وارحمه.. كلمةٌ خفيفة، وأثرها بعيد.', referenceFemale: 'اللهم اغفر لها وارحمها.. كلمةٌ خفيفة، وأثرها بعيد.' },
  { id: 'r24', text: 'لم أنسَ يدك حين كنت تحتاجني، فلا تنسني الآن.' },
  { id: 'r25', text: 'مرّ {days} على آخر دعاء.. وأنا أنتظره.' },
  { id: 'r26', text: 'أهدِ صدقةً عني، ولو بسيطة، واجعلها سرًّا بينك وبيني.' },
  { id: 'r27', text: 'ذكراي لا تحتاج مناسبة.. ولا تحتاج اعتذارًا.' },
  { id: 'r28', text: 'قل معي: «اللهم اجعل عمله في ميزان حسناته».', addresseeFemale: 'قولي معي: «اللهم اجعل عمله في ميزان حسناته».', referenceFemale: 'قل معي: «اللهم اجعل عملها في ميزان حسناتها».', bothFemale: 'قولي معي: «اللهم اجعل عملها في ميزان حسناتها».' },
  { id: 'r29', text: 'لو كان لك عندي أمنية، لطلبت دعوةً صادقة.' },
  { id: 'r30', text: 'افتح التطبيق، واقرأ لي دعوةً واحدة، ثم امضِ.' },
  { id: 'r31', text: 'يوم الجمعة.. ساعةٌ فيها الدعاء مستجاب، اذكرني فيها.', occasion: 'friday' },
  { id: 'r32', text: 'قبل الغروب يوم الجمعة، دعوةٌ لا تُردّ.. اجعلني فيها.', occasion: 'friday' },
  {
    id: 'r33',
    text: 'أتممت عامًا على رحيلي.. ادعُ لي بدعوةٍ تُفرحني.',
    addresseeFemale: 'أتممت عامًا على رحيلي.. ادعي لي بدعوةٍ تُفرحني.',
    occasion: 'anniversary',
  },
  { id: 'r34', text: 'اليوم ذكراي.. وأجمل هديةٍ منك دعوةٌ صادقة.', occasion: 'anniversary' },
];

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
 */
export function pickReminderCopy(
  history: string[],
  occasion: ReminderCopy['occasion'] = 'any',
): ReminderCopy {
  const eligible = REMINDER_COPIES.filter(
    (copy) => occasion === 'any' || copy.occasion === occasion || copy.occasion === 'any',
  );
  const unseen = eligible.filter((copy) => !history.includes(copy.id));
  if (unseen.length > 0) return unseen[0] as ReminderCopy;
  const ranked = [...eligible].sort((a, b) => history.indexOf(b.id) - history.indexOf(a.id));
  return (ranked[0] ?? (REMINDER_COPIES[0] as ReminderCopy)) as ReminderCopy;
}

export function daysPhrase(days: number): string {
  if (days === 1) return 'يوم واحد';
  if (days === 2) return 'يومان';
  if (days <= 10) return `${days} أيام`;
  return `${days} يوماً`;
}
