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
 */

export type DuaCategory = 'comprehensive' | 'charity' | 'daily';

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
  { key: 'charity', label: 'صدقة جارية', hint: 'أعمال يبقى أجرها' },
  { key: 'daily', label: 'أذكار يومية', hint: 'وردٌ خفيف كل يوم' },
];

export const DUAS: Dua[] = [
  // ── أدعية شاملة ────────────────────────────────────────────────────────────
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

  // ── صدقة جارية ─────────────────────────────────────────────────────────────
  {
    id: 's1',
    category: 'charity',
    text: 'اللهم اجعل هذه الصدقة في ميزان حسنات{hu}، ونورًا في قبر{hu}، وشفيعًا {himHer} يوم القيامة.',
  },
  {
    id: 's2',
    category: 'charity',
    text: 'اللهم اجعل ما نتصدّق به عن{hu} صدقةً جاريةً لا تنقطع، وعلمًا يُنتفع به، وولدًا صالحًا يدعو {himHer}.',
  },
  {
    id: 's3',
    category: 'charity',
    text: 'اللهم اجعل كل قطرة ماءٍ نُسقيها عن{hu} بردًا وسلامًا على قبر{hu}، ورفعةً في درجت{hu}.',
  },
  {
    id: 's4',
    category: 'charity',
    text: 'اللهم إنّا تصدّقنا عن {name}، فاكتب لنا و{himHer} الأجر، وضاعِف ل{hu} الثواب.',
  },
  {
    id: 's5',
    category: 'charity',
    text: 'اللهم اجعل كل حرفٍ نقرؤه عن{hu} أنسًا في وحدت{hu}، وطمأنينةً في قبر{hu}.',
  },
  {
    id: 's6',
    category: 'charity',
    text: 'اللهم اجعل ما نبنيه ونزرعه وننفع به الناس عن{hu} صدقةً مقبولة، لا تُردّ ولا تضيع.',
  },
  {
    id: 's7',
    category: 'charity',
    text: 'اللهم اجعل مساهمتنا عن{hu} في كفالة يتيمٍ أو إطعام جائعٍ سببًا في سعة رحمت{hu} يوم الفزع الأكبر.',
  },
  {
    id: 's8',
    category: 'charity',
    text: 'اللهم اجعل صدقتنا اليوم عن{hu} دعوةً مستجابة، وذنبًا مغفورًا، وعملًا متقبَّلًا.',
  },

  // ── أذكار يومية ────────────────────────────────────────────────────────────
  {
    id: 'd1',
    category: 'daily',
    text: 'أستغفر الله العظيم وأتوب إليه.',
    note: 'تُقال مئة مرة في اليوم',
  },
  {
    id: 'd2',
    category: 'daily',
    text: 'سبحان الله وبحمده، سبحان الله العظيم.',
    note: 'كلمتان خفيفتان على اللسان',
  },
  {
    id: 'd3',
    category: 'daily',
    text: 'اللهم صلِّ وسلِّم على نبينا محمد.',
    note: 'أكثِر منها يوم الجمعة وليلتها',
  },
  {
    id: 'd4',
    category: 'daily',
    text: 'لا حول ولا قوة إلا بالله.',
    note: 'كنزٌ من كنوز الجنة',
  },
  {
    id: 'd5',
    category: 'daily',
    text: 'سبحان الله، والحمد لله، ولا إله إلا الله، والله أكبر.',
    note: 'تُقال في كل حين',
  },
  {
    id: 'd6',
    category: 'daily',
    text: 'اللهم إني أسألك علمًا نافعًا، ورزقًا طيبًا، وعملًا متقبَّلًا.',
  },
  {
    id: 'd7',
    category: 'daily',
    text: 'أعوذ بكلمات الله التامّات من شرِّ ما خلق.',
    note: 'حين تمسي وحين تصبح',
  },
  {
    id: 'd8',
    category: 'daily',
    text: 'اللهم عافني في بدني، اللهم عافني في سمعي، اللهم عافني في بصري.',
  },
  {
    id: 'd9',
    category: 'daily',
    text: 'اللهم إنك عفوٌّ كريم تحب العفو فاعفُ عني.',
    note: 'دعاء ليلة القدر',
  },
  {
    id: 'd10',
    category: 'daily',
    text: 'حسبي الله ونعم الوكيل.',
    note: 'عند الضيق',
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
