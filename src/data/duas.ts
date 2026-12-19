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
    text: 'اللهم اغفر {himHer} وارحم{hu}، وعافِ{hu} واعفُ عن{hu}، وأكرم نُزُلَ{hu}، ووسّع مُدخَلَ{hu}، واغسل{hu} بالماء والثلج والبَرَد، ونقِّ{hu} من الخطايا كما يُنقّى الثوب الأبيض من الدنس، وأبدل{hu} دارًا خيرًا من دار{hu}، وأهلًا خيرًا من أهل{hu}، وزوجًا خيرًا من زوج{hu}، وأدخل{hu} الجنة، وأعذ{hu} من عذاب القبر وعذاب النار.',
    source: 'رواه مسلم',
    provenance: 'adapted',
  },
  {
    id: 'c2',
    category: 'comprehensive',
    text: 'اللهم اغفر لأمواتنا وأموات المسلمين، وارحمهم رحمة واسعة، وتجاوز عنهم، واجمعنا بهم في جنات النعيم.',
    source: 'مستوحى من دعاء الجنازة المروي في الترمذي',
    provenance: 'adapted',
  },
  {
    id: 'c3',
    category: 'comprehensive',
    text: 'اللهم إن {hu} في ذمتك وجوارك، فاحفظ{hu} من فتنة القبر وعذابه، واغفر {himHer} وارحم{hu}، إنك أنت الغفور الرحيم.',
    source: 'مستوحى من دعاء رواه أبو داود',
    provenance: 'adapted',
  },
  {
    id: 'c4',
    category: 'comprehensive',
    text: 'اللهم ارفع درجت{hu} في المهديين، واخلف{hu} في أهل{hu} بخير، واغفر لنا ول{hu} يا رب العالمين.',
    source: 'مقتطف من دعاء رواه مسلم',
    provenance: 'excerpt',
  },
  {
    id: 'c5',
    category: 'comprehensive',
    text: 'اللهم لا تحرمنا أجر{hu}، ولا تفتنّا بعد{hu}، واغفر لنا ول{hu}.',
    source: 'مستوحى من دعاء رواه أبو داود',
    provenance: 'adapted',
  },
  {
    id: 'c6',
    category: 'comprehensive',
    text: 'اللهم اجعل قبر{hu} روضة من رياض الجنة، وافتح ل{hu} فيه بابًا إلى رحمتك ونعيمك.',
  },
  {
    id: 'c7',
    category: 'comprehensive',
    text: 'اللهم نوّر قبر{hu}، وآنس وحشت{hu}، ووسّع مدخل{hu}، واجعل{hu} في أمانك ورحمتك.',
  },
  {
    id: 'c8',
    category: 'comprehensive',
    text: 'اللهم آنس وحشت{hu}، وارحم غربت{hu}، واجعل رحمتك ونورك رفيقَ{hu} في قبر{hu}.',
  },
  {
    id: 'c9',
    category: 'comprehensive',
    text: 'اللهم إن {was} من عبادك، فإن أحسن فزد في إحسان{hu}، وإن أخطأ فتجاوز عن سيئات{hu} واغفر ل{hu}.',
  },
  {
    id: 'c10',
    category: 'comprehensive',
    text: 'اللهم تقبّل من{hu} صالح عمل{hu}، وتجاوز عن تقصير{hu}، واجعل ما قدّم من خير في ميزان حسنات{hu}.',
  },
  {
    id: 'c11',
    category: 'comprehensive',
    text: 'اللهم اجعل {name} من أهل الجنة، وارزق{hu} الفردوس الأعلى بغير حساب ولا سابقة عذاب.',
  },
  {
    id: 'c12',
    category: 'comprehensive',
    text: 'ربنا اغفر لنا ولوالدينا وللمؤمنين والمؤمنات يوم يقوم الحساب.',
    source: 'سورة إبراهيم: ٤١',
    provenance: 'adapted',
  },
  {
    id: 'c53',
    category: 'comprehensive',
    text: 'اللهم نوّر قبر{hu} بنورك، ووسّع{hu} برحمتك، واجعل{hu} آمنًا مطمئنًا، وارزق{hu} شفاعة نبيك محمد ﷺ.',
  },
  {
    id: 'c54',
    category: 'comprehensive',
    text: 'اللهم إنك عفو تحب العفو فاعفُ عن{hu}، وتقبّل صالح أعمال{hu}، وضاعف ل{hu} الأجر والحسنات.',
  },
  {
    id: 'c55',
    category: 'comprehensive',
    text: 'اللهم اغفر ل{hu} ما أسرّ وما أعلن، وما علمنا من ذنب{hu} وما لم نعلم، وتجاوز عن{hu} برحمتك يا أرحم الراحمين.',
  },
  {
    id: 'c56',
    category: 'comprehensive',
    text: 'اللهم اجعل{hu} من أهل الجنة الذين يدخلونها بسلام آمنين، ولا خوف عليهم ولا هم يحزنون.',
  },
  {
    id: 'c57',
    category: 'comprehensive',
    text: 'اللهم أنزل السكينة والرحمة على {name}، وأكرم{hu} بجنات تجري من تحتها الأنهار.',
  },
  {
    id: 'c58',
    category: 'comprehensive',
    text: 'اللهم اجعل القرآن نورًا ل{hu}، واجعل ما قرأ وتعلّم منه في ميزان حسنات{hu}.',
  },
  {
    id: 'c59',
    category: 'comprehensive',
    text: 'اللهم بارك ل{hu} فيما قدّم من خير، وتجاوز عن زلات{hu}، واكتب{hu} في زمرة عبادك الصالحين.',
  },
  {
    id: 'c60',
    category: 'comprehensive',
    text: 'اللهم اجعل{hu} من أصحاب اليمين، ويسّر حساب{hu}، وأكرم{hu} برضوانك وجنتك.',
  },
  {
    id: 'c61',
    category: 'comprehensive',
    text: 'اللهم أذق{hu} حلاوة عفوك، وأكرم{hu} بسعة رحمتك، واجعل{hu} من أهل نعيمك.',
  },
  {
    id: 'c62',
    category: 'comprehensive',
    text: 'اللهم إن {was} قد صبر على ما ابتليت{hu} به، فاجزِ{hu} خير الجزاء، وارفع درجت{hu} في الجنة.',
  },
  {
    id: 'c63',
    category: 'comprehensive',
    text: 'اللهم ارحم{hu} رحمة واسعة، واغفر ل{hu} مغفرة تمحو بها ذنوب{hu} وترفع بها درجت{hu}.',
  },
  {
    id: 'c64',
    category: 'comprehensive',
    text: 'اللهم اجعل سيرت{hu} الطيبة وأثر{hu} الحسن شاهدين ل{hu} بالخير، واجعل صحيفت{hu} مليئة بالحسنات.',
  },
  {
    id: 'c65',
    category: 'comprehensive',
    text: 'اللهم ثبّت{hu} عند السؤال، وآمن{hu} يوم الفزع الأكبر، واجعل{hu} في رحمتك وأمانك.',
  },
  {
    id: 'c66',
    category: 'comprehensive',
    text: 'اللهم اجعل ما أصاب {name} من ألم وتعب في الدنيا تكفيرًا لذنوب{hu} ورفعة في درجات{hu}.',
  },
  {
    id: 'c67',
    category: 'comprehensive',
    text: 'اللهم ارفع مقام {name} في عليين، وأسكن{hu} الفردوس الأعلى برحمتك يا أرحم الراحمين.',
  },
  {
    id: 'c68',
    category: 'comprehensive',
    text: 'اللهم احشر{hu} مع النبيين والصديقين والشهداء والصالحين، وحسُن أولئك رفيقًا.',
  },
  {
    id: 'c69',
    category: 'comprehensive',
    text: 'اللهم وسّع قبر{hu}، وأنر ظلمت{hu}، واجعل{hu} في راحة وطمأنينة إلى يوم البعث.',
  },
  {
    id: 'c70',
    category: 'comprehensive',
    text: 'اللهم اسقِ{hu} من حوض نبيك محمد ﷺ شربة هنيئة لا يظمأ بعدها أبدًا.',
  },
  {
    id: 'c71',
    category: 'comprehensive',
    text: 'اللهم افتح ل{hu} أبواب رحمتك، وأكرم{hu} بنعيم الجنة، واجمعنا ب{hu} في مستقر رحمتك.',
  },
  {
    id: 'c72',
    category: 'comprehensive',
    text: 'اللهم اجعل ذكر {name} في قلوبنا سببًا في الدعاء ل{hu}، ولا تقطع عن{hu} أجر دعائنا واستغفارنا.',
  },
  {
    id: 'c73',
    category: 'comprehensive',
    text: 'اللهم ارضَ عن{hu}، وأكرم{hu} برضاك وجميل عفوك، واجعل{hu} من أهل الجنة.',
  },
  {
    id: 'c74',
    category: 'comprehensive',
    text: 'اللهم اجعل {name} ممن طابت سيرت{hu} في الدنيا، وحَسُن مقام{hu} في الآخرة.',
  },
  {
    id: 'c75',
    category: 'comprehensive',
    text: 'اللهم إن رحمتك وسعت كل شيء، فارحم {name} واغفر ل{hu}، وتجاوز عن{hu} يا أرحم الراحمين.',
  },
  {
    id: 'c76',
    category: 'comprehensive',
    text: 'اللهم تقبّل دعاءنا ل{name}، واجعله سببًا في مغفرت{hu} ورفع درجت{hu}.',
  },
  {
    id: 'c77',
    category: 'comprehensive',
    text: 'اللهم اربط على قلوب أهل{hu} وأحبّائ{hu}، وارزقهم الصبر والسكينة، واجمعهم ب{hu} في جنات النعيم.',
  },
  {
    id: 'c78',
    category: 'comprehensive',
    text: 'اللهم آمِن {name} يوم القيامة، ويسّر حساب{hu}، وأكرم{hu} بعفوك ورحمتك.',
  },
  {
    id: 'c79',
    category: 'comprehensive',
    text: 'اللهم اسكن{hu} فسيح جناتك، واجعل{hu} من أهل النعيم، وارزق{hu} لذة النظر إلى وجهك الكريم.',
  },
  {
    id: 'c80',
    category: 'comprehensive',
    text: 'اللهم اغفر ل{name} زلات{hu}، واعفُ عن تقصير{hu}، وبدّل سيئات{hu} حسنات بفضلك وكرمك.',
  },
  {
    id: 'c81',
    category: 'comprehensive',
    text: 'اللهم اجعل {name} من أهل الفردوس الأعلى، لا خوف عليهم ولا هم يحزنون.',
  },
  {
    id: 'c82',
    category: 'comprehensive',
    text: 'اللهم بيّض وجه{hu} يوم القيامة، واجعل{hu} من عبادك المقبولين.',
  },
  {
    id: 'c83',
    category: 'comprehensive',
    text: 'اللهم إن {was} من أهل التوحيد، فاغفر ل{hu}، وثبّت{hu} عند السؤال، وأسكن{hu} دار السلام.',
  },
  {
    id: 'c84',
    category: 'comprehensive',
    text: 'اللهم اغفر ل{name}، بعدد ما ذكرك الذاكرون، وعدد ما غفل عن ذكرك الغافلون.',
  },
  {
    id: 'c85',
    category: 'comprehensive',
    text: 'اللهم اجعل قبر{hu} روضة من رياض الجنة، وأفض عليه من رحمتك وعفوك ورضوانك.',
  },
  {
    id: 'c86',
    category: 'comprehensive',
    text: 'اللهم اجعل {name} في حفظك ورحمتك، وأكرم{hu} بعفوك ورضاك.',
  },
  {
    id: 'c87',
    category: 'comprehensive',
    text: 'اللهم استقبل{hu} برحمتك، وأكرم{hu} بفضلك، واجعل مقام{hu} في الجنة خيرًا من الدنيا وما فيها.',
  },
  {
    id: 'c88',
    category: 'comprehensive',
    text: 'اللهم ارزق {name} نعيم الجنة، والأنس بقربك، والرضا برحمتك.',
  },
  {
    id: 'c89',
    category: 'comprehensive',
    text: 'اللهم تقبّل استغفارنا عن {name}، واغفر ل{hu}، وارفع درجت{hu} في المهديين.',
  },
  {
    id: 'c90',
    category: 'comprehensive',
    text: 'اللهم اجعل صدقاتنا عن {name} سببًا في زيادة حسنات{hu}، ورفعة درجت{hu}، وسعة رحمتك علي{hu}.',
  },
  {
    id: 'c91',
    category: 'comprehensive',
    text: 'اللهم لا تدع ل{name} ذنبًا إلا غفرت{hu}، ولا همًا إلا فرّجت{hu}، وارفع درجت{hu} في الجنة.',
  },
  {
    id: 'c92',
    category: 'comprehensive',
    text: 'اللهم ارزق {name} نعيمًا لا ينفد، وراحة لا تزول، ومقامًا كريمًا في جنات النعيم.',
  },
  {
    id: 'c93',
    category: 'comprehensive',
    text: 'اللهم اجمع {name} بأحبّائ{hu} الذين سبقوه إلى رحمتك في جنات النعيم.',
  },
  {
    id: 'c94',
    category: 'comprehensive',
    text: 'اللهم اجزِ {name} عن كل خير قدّم{hu}، وعن كل إحسان أحسن{hu} به، خير الجزاء.',
  },
  {
    id: 'c95',
    category: 'comprehensive',
    text: 'اللهم ارزق {name} مرافقة نبيك محمد ﷺ في الفردوس الأعلى.',
  },
  {
    id: 'c96',
    category: 'comprehensive',
    text: 'اللهم اجعل قبر{hu} واسعًا منيرًا، مملوءًا برحمتك ورضوانك.',
  },
  {
    id: 'c97',
    category: 'comprehensive',
    text: 'اللهم اغفر ل{name} ما مضى من ذنب{hu}، وأكرم{hu} بما أعددت لعبادك الصالحين.',
  },
  {
    id: 'c98',
    category: 'comprehensive',
    text: 'اللهم اجعل روح {name} في عليين، وأكرم{hu} برحمتك ورضوانك.',
  },
  {
    id: 'c99',
    category: 'comprehensive',
    text: 'اللهم إنك أرحم ب{name} منّا، فارحم{hu} رحمة واسعة، وتولَّ{hu} بعفوك وكرمك.',
  },
  {
    id: 'c100',
    category: 'comprehensive',
    text: 'اللهم بارك في أثر {name} الطيب، واكتب ل{hu} أجر كل خير تركه ينتفع به الناس.',
  },
  {
    id: 'c101',
    category: 'comprehensive',
    text: 'اللهم اغفر ل{name} وارحم{hu}، وأسكن{hu} فسيح جناتك، وتقبّل منّا الدعاء.',
  },
  {
    id: 'c102',
    category: 'comprehensive',
    text: 'اللهم ارحم {name} في كل وقت وحين، واجعل مثوا{hu} الجنة، وأكرم{hu} بفضلك ورحمتك.',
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
    // Gender-neutral wording: the prayer follows whoever the memorial is for,
    // so it carries tokens like every other dua instead of fixing «وارحمه».
    text: 'اللهم اغفر لمن أحبّ وأحبّني، وارحم{hu} رحمةً تُغني عن رحمة من سواك، وآنِس وحدت{hu}، واجعل قبر{hu} روضةً من رياض الجنة.',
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
