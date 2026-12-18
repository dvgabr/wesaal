import type { Gender } from '../utils/text';
import { genderize } from '../utils/text';
/**
 * Curated Arabic supplications for someone who has passed away.
 *
 * Tokens resolved by `genderize()` in src/utils/text.ts:
 *   {himHer}  له / لها          {hu}  ه / ها (attached pronoun)
 *   {huwa}    هو / هي           {who} الذي / التي
 *   {was}     كان / كانت        {name} the deceased's display name
 *
 * Sources are only listed where the wording is a known transmitted text;
 * everything else is a common supplication and carries no attribution.
 *
 * One list, no categories: the charity list and the daily adhkar list were
 * removed on request, so the sadaqah log (its own tab now) is the only place
 * giving is recorded, and this screen is supplications only.
 */

export type DuaCategory = 'comprehensive';

/**
 * How the text relates to its source. The UI shows this next to the reference,
 * so a shortened hadith or a reworded one is never presented as a quotation.
 */
export type DuaProvenance = 'verbatim' | 'excerpt' | 'adapted' | 'unsourced';

export interface Dua {
  id: string;
  category: DuaCategory;
  text: string;
  source?: string;
  note?: string;
  /** Defaults to 'unsourced' when omitted. */
  provenance?: DuaProvenance;
}

export interface CategoryMeta {
  key: DuaCategory;
  label: string;
  hint: string;
}

export const CATEGORIES: CategoryMeta[] = [
  { key: 'comprehensive', label: 'أدعية شاملة', hint: 'دعوات جامعة لمن رحل' },
];

export const DUAS: Dua[] = [
  {
    id: 'c1',
    category: 'comprehensive',
    text: 'اللهم اغفر {himHer} وارحم{hu}، وعافِ{hu} واعفُ عن{hu}، وأكرم نُزُلَ{hu}، ووسِّع مُدخَلَ{hu}، واغسل{hu} بالماء والثلج والبَرَد، ونقِّ{hu} من الخطايا كما يُنقَّى الثوبُ الأبيضُ من الدَّنَس، وأبدِل{hu} دارًا خيرًا من دار{hu}، وأهلًا خيرًا من أهل{hu}، وزوجًا خيرًا من زوج{hu}، وأدخِل{hu} الجنة، وأعِذ{hu} من عذاب القبر ومن عذاب النار.',
    source: 'رواه مسلم',
    provenance: 'verbatim',
  },
  {
    id: 'c2',
    category: 'comprehensive',
    text: 'اللهم اغفر لحَيِّنا وميِّتنا، وشاهدنا وغائبنا، وصغيرنا وكبيرنا، وذكرنا وأنثانا.',
    source: 'رواه الترمذي',
    provenance: 'excerpt',
  },
  {
    id: 'c3',
    category: 'comprehensive',
    text: 'اللهم إن{hu} في ذمّتِك وحبلِ جوارِك، فقِ{hu} من فتنة القبر وعذاب النار، وأنت أهلُ الوفاء والحمد، فاغفر {himHer} وارحم{hu}، إنك أنت الغفور الرحيم.',
    source: 'رواه أبو داود',
    provenance: 'adapted',
    note: 'بصيغة الضمير بدل الاسم',
  },
  {
    id: 'c4',
    category: 'comprehensive',
    text: 'اللهم ارفع درجت{hu} في المهديِّين، واخلف{hu} في عقب{hu} في الغابرين، واغفر لنا و{himHer} يا رب العالمين.',
    source: 'رواه مسلم',
    provenance: 'excerpt',
    note: 'مقتطف من الحديث',
  },
  {
    id: 'c5',
    category: 'comprehensive',
    text: 'اللهم لا تحرمنا أجر{hu}، ولا تُضلّنا بعد{hu}.',
    source: 'رواه أبو داود',
    provenance: 'verbatim',
  },
  {
    id: 'c6',
    category: 'comprehensive',
    text: 'اللهم اجعل قبر{hu} روضةً من رياض الجنة، ولا تجعل{hu} حفرةً من حُفَر النار.',
  },
  {
    id: 'c7',
    category: 'comprehensive',
    text: 'اللهم أنزِل على قبر{hu} الضياءَ والنور، والفسحةَ والسرور، واجعل{hu} في بطن الأرض مطمئنًّا آمنًا.',
  },
  {
    id: 'c8',
    category: 'comprehensive',
    text: 'اللهم آنِس وحدت{hu}، وارحم غربت{hu}، وارحم{hu} رحمةً تُغني{hu} عن رحمة من سواك.',
  },
  {
    id: 'c9',
    category: 'comprehensive',
    text: 'اللهم إن {was} مُحسنًا فزِد في إحسان{hu}، وإن {was} مُسيئًا فتجاوز عن سيئات{hu}.',
  },
  {
    id: 'c10',
    category: 'comprehensive',
    text: 'اللهم تقبّل من{hu} صالحَ عملِ{hu}، وتجاوز عن سيّئِه، واجعل عملَ{hu} كلَّه خيرًا.',
  },
  {
    id: 'c11',
    category: 'comprehensive',
    text: 'اللهم اجعل {name} من أهل الجنة بغير حساب ولا سابقة عذاب.',
  },
  {
    id: 'c12',
    category: 'comprehensive',
    text: 'ربنا اغفر لي ولوالديَّ وللمؤمنين يوم يقوم الحساب.',
    source: 'سورة إبراهيم: ٤١',
    provenance: 'verbatim',
  },
];

/**
 * Cards anyone can share, not tied to a stored memorial: the same prayer for
 * a mother, a father, a brother or a sister, already in the right gender, so
 * a card can be sent to whoever needs it.
 */
export interface ShareCard {
  id: string;
  label: string;
  text: string;
}

export const SHARE_CARDS: ShareCard[] = [
  {
    id: 'mother',
    label: 'لأمي',
    text: 'اللهم اغفر لأمي وارحمها، وعافِها واعفُ عنها، وأكرم نُزُلَها، ووسِّع مُدخَلَها، واجعل قبرها روضةً من رياض الجنة، ولا تجعلها حفرةً من حُفَر النار.',
  },
  {
    id: 'father',
    label: 'لأبي',
    text: 'اللهم اغفر لأبي وارحمه، وعافِه واعفُ عنه، وأكرم نُزُلَه، ووسِّع مُدخَلَه، واجعل قبره روضةً من رياض الجنة، ولا تجعله حفرةً من حُفَر النار.',
  },
  {
    id: 'brother',
    label: 'لأخي',
    text: 'اللهم اغفر لأخي وارحمه، وعافِه واعفُ عنه، وأنزِل على قبره الضياءَ والنور، والفسحةَ والسرور، واجعل عمله كلَّه خيرًا.',
  },
  {
    id: 'sister',
    label: 'لأختي',
    text: 'اللهم اغفر لأختي وارحمها، وعافِها واعفُ عنها، وأنزِل على قبرها الضياءَ والنور، والفسحةَ والسرور، واجعل عملها كلَّه خيرًا.',
  },
  {
    id: 'all',
    label: 'لمن أحب',
    text: 'اللهم اغفر لمن أحبّ وأحبّني، وارحمه رحمةً تُغني عن رحمة من سواك، وآنِس وحدته، واجعل قبره روضةً من رياض الجنة.',
  },
];

export interface RotatingDua {
  text: string;
  source?: string;
  provenance?: DuaProvenance;
}

/** Short supplications for the rotating card on the home screen. */
export const ROTATING_DUAS: RotatingDua[] = [
  { text: 'اللهم اغفر {himHer} وارحم{hu}، واجعل قبر{hu} نورًا.' },
  { text: 'اللهم اجعل قبر{hu} روضةً من رياض الجنة.' },
  { text: 'اللهم آنِس وحدت{hu}، وارحم غربت{hu}.' },
  { text: 'اللهم ارفع درجت{hu} في المهديِّين، واغفر لنا و{himHer} يا رب العالمين.', source: 'رواه مسلم', provenance: 'excerpt' },
  { text: 'اللهم لا تحرمنا أجر{hu}، ولا تفتنّا بعد{hu}.' },
  { text: 'اللهم اجعل كل ما نقرؤه اليوم عن{hu} أنسًا في قبر{hu}.' },
  { text: 'اللهم اجعل صدقتنا عن{hu} بردًا وسلامًا على قبر{hu}.' },
  { text: 'اللهم إن {was} مُحسنًا فزِد في إحسان{hu}، وإن {was} مُسيئًا فتجاوز عن{hu}.' },
  { text: 'اللهم اجعل {name} في ضيافة رحمتِك، واجعل قبر{hu} خيرَ منزلٍ نزل{hu}.' },
  { text: 'ربنا اغفر لي ولوالديَّ وللمؤمنين يوم يقوم الحساب.', source: 'سورة إبراهيم: ٤١', provenance: 'verbatim' },
];

export const TASBIH_DHIKR = 'أستغفر الله العظيم وأتوب إليه';

/** Short form for the tasbih circle, where space is tight. */
export const TASBIH_SHORT = 'أستغفر الله';

const GENDER_TOKENS = /\{(hu|himHer|huwa|who|was|hisHerName)\}/;

/**
 * A hadith transmitted with masculine pronouns stops being «بلفظه» the moment
 * the app renders it for a woman, so that render is labelled as a pronoun
 * adaptation instead. «مقتطف» lines carry the same honesty, and prayers with
 * no attribution show no reference at all.
 */
/**
 * The name the integration contract uses for rendering a dua for a person.
 *
 * It is a thin, typed adapter over `genderize`, which owns the token table: the
 * formatting rules live in exactly one place, and this keeps the contract's
 * named API working for anything that imports it.
 */
export type DuaGender = Gender;

export function formatDua(
  text: string,
  gender: DuaGender,
  name?: string,
): string {
  return genderize(text, gender, name);
}

export function duaReference(
  dua: { source?: string; note?: string; provenance?: DuaProvenance; text?: string },
  gender: 'male' | 'female' = 'male',
): string {
  const provenance = dua.provenance ?? 'unsourced';
  const pronounsAdjusted =
    gender === 'female' && Boolean(dua.text && GENDER_TOKENS.test(dua.text));

  let fidelity = '';
  if (provenance === 'verbatim') fidelity = pronounsAdjusted ? 'بتعديل الضمائر' : 'بلفظه';
  else if (provenance === 'excerpt')
    fidelity = pronounsAdjusted ? 'مقتطف بتعديل الضمائر' : 'مقتطف';
  else if (provenance === 'adapted') fidelity = 'بصياغة معدّلة';

  const parts = [dua.source, fidelity, dua.note].filter((part) => Boolean(part));
  return parts.join(' · ');
}
