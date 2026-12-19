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
{
    id: 'c53',
    category: 'comprehensive',
    text: 'اللهم اجعل قبر{hu} مضيئاً بنورك، وواسعاً برحمتك، وآمناً من كل سوء، ولا تحرم{hu} شفاعة نبيك محمد ﷺ.',
  },
  {
    id: 'c54',
    category: 'comprehensive',
    text: 'اللهم إنك عفوٌ تحب العفو فاعفُ عن{hu}، وتقبّل من{hu} قليل الخير وكثيره، وضاعف {himHer} الحسنات.',
  },
  {
    id: 'c55',
    category: 'comprehensive',
    text: 'اللهم اغفر {himHer} ما أسرّ وما أعلن، وما علمتَ من ذنب{hu} وما لم نعلم، وأنت علام الغيوب.',
  },
  {
    id: 'c56',
    category: 'comprehensive',
    text: 'اللهم اجعل{hu} من الذين يُقال {himHer}: ادخلوها بسلامٍ آمنين، ولا خوفٌ عليهم ولا هم يحزنون.',
  },
  {
    id: 'c57',
    category: 'comprehensive',
    text: 'اللهم أنزِل السكينة والطمأنينة على روح {name}، وأكرم {himHer} بجنّاتٍ تجري من تحتها الأنهار.',
  },
  {
    id: 'c58',
    category: 'comprehensive',
    text: 'اللهم اجعل القرآن الكريم أنيساً {himHer} في قبر{hu}، وشفيعاً {himHer} يوم الحساب، ونوراً {himHer} على الصراط.',
  },
  {
    id: 'c59',
    category: 'comprehensive',
    text: 'اللهم بارك {himHer} في ما قدّم من خير، وتجاوز عن كل خطأ وزلل، واكتب {hisHerName} في ديوان السعداء.',
  },
  {
    id: 'c60',
    category: 'comprehensive',
    text: 'اللهم اجعل{hu} من أصحاب اليمين الذين يُعطَون كتابهم باليمين، ويُحاسَبون حساباً يسيراً.',
  },
  {
    id: 'c61',
    category: 'comprehensive',
    text: 'اللهم أذِق{hu} بَرد عفوك وحلاوة مغفرتك، واجعل رحمتك تشمل{hu} في كل حين.',
  },
  {
    id: 'c62',
    category: 'comprehensive',
    text: 'اللهم إن {was} من أهل الصبر والرضا، فأجزِ{hu} جزاء الصابرين بغير حساب.',
  },
  {
    id: 'c63',
    category: 'comprehensive',
    text: 'اللهم ارحم{hu} رحمةً تسع السماوات والأرض، واغفر {himHer} مغفرةً لا تبقي ذنباً إلا محته.',
  },
  {
    id: 'c64',
    category: 'comprehensive',
    text: 'اللهم اجعل لسان{hu} شاهداً {himHer} بالخير، واملأ صحائف{hu} بالرضا والنور والقبول.',
  },
  {
    id: 'c65',
    category: 'comprehensive',
    text: 'اللهم ثبّت قدم{hu} يوم تزلّ الأقدام، وأمّن روعت{hu} يوم الفزع الأكبر، واجعل{hu} في جوارك الآمن.',
  },
  {
    id: 'c66',
    category: 'comprehensive',
    text: 'اللهم اجعل كل لحظة ألمٍ مرّ بها {name} في الدنيا كفّارةً {himHer} ورفعةً في درجات{hu}.',
  },
  {
    id: 'c67',
    category: 'comprehensive',
    text: 'اللهم ارفع {name} إلى منزلة الشهداء والصديقين، وأسكن{hu} الفردوس الأعلى برحمتك يا أرحم الراحمين.',
  },
  {
    id: 'c68',
    category: 'comprehensive',
    text: 'اللهم احشر{hu} مع النبيين والصديقين والشهداء والصالحين وحَسُن أولئك رفيقاً.',
  },
  {
    id: 'c69',
    category: 'comprehensive',
    text: 'اللهم اجعل قبر{hu} فسيحاً لا يضيق، ومشرقاً لا يظلم، وبارداً لا يُصيب{hu} فيه حرّ أبداً.',
  },
  {
    id: 'c70',
    category: 'comprehensive',
    text: 'اللهم اسقِ{hu} من حوض نبيك محمد ﷺ شربةً هنيئةً مريئةً لا يظمأ بعدها أبداً.',
  },
  {
    id: 'c71',
    category: 'comprehensive',
    text: 'اللهم افتح {himHer} من خزائن رحمتك، وألبس{hu} من حلل الجنة، واجمعنا ب{hu} في مستقر رحمتك.',
  },
  {
    id: 'c72',
    category: 'comprehensive',
    text: 'اللهم اجعل ذِكر {name} في قلوبنا سبباً في الدعاء {himHer}، ولا تقطع عن{hu} صدقاتنا واستغفارنا.',
  },
  {
    id: 'c73',
    category: 'comprehensive',
    text: 'اللهم ارضَ عن{hu} رضا لا سخط بعده، وأرضِ{hu} في الآخرة بما أعدَدتَ لعبادك الصالحين.',
  },
  {
    id: 'c74',
    category: 'comprehensive',
    text: 'اللهم اجعل {name} ممن طابت سيرت{hu} في الدنيا وطاب مقام{hu} في الآخرة.',
  },
  {
    id: 'c75',
    category: 'comprehensive',
    text: 'اللهم إنك الغنيّ عن عذاب{hu}، فاعفُ عن{hu} وتجاوز، وأنت الرحيم الودود.',
  },
  {
    id: 'c76',
    category: 'comprehensive',
    text: 'اللهم اجعل كل دعوة نرفعها باسم {name} نوراً يصعد إلي{hu} ويزيد في درجات{hu} في الجنة.',
  },
  {
    id: 'c77',
    category: 'comprehensive',
    text: 'اللهم ألهم أهل{hu} ومحبي{hu} الصبر والسلوان، واخلفهم في{hu} خيراً كثيراً.',
  },
  {
    id: 'c78',
    category: 'comprehensive',
    text: 'اللهم إن {was} يخشى يوم الحساب، فأمّن{hu} في ذلك اليوم وأكرم{hu} بعفوك الجميل.',
  },
  {
    id: 'c79',
    category: 'comprehensive',
    text: 'اللهم اجعل{hu} ممن يشربون من أنهار الجنة، ويستظلون تحت ظل عرشك يوم لا ظلّ إلا ظلّك.',
  },
  {
    id: 'c80',
    category: 'comprehensive',
    text: 'اللهم اغفر {himHer} ما كان من هفوة، واعفُ عن كل زلّة، وبدّل سيئات{hu} حسنات بفضلك.',
  },
  {
    id: 'c81',
    category: 'comprehensive',
    text: 'اللهم اجعل {name} من أهل الفردوس الذين لا يُمسّهم نصبٌ ولا تعب ولا حزن أبداً.',
  },
  {
    id: 'c82',
    category: 'comprehensive',
    text: 'اللهم بيّض وجه{hu} يوم تبيضّ وجوه، واجعل{hu} في زمرة المقربين إليك.',
  },
  {
    id: 'c83',
    category: 'comprehensive',
    text: 'اللهم إن {was} من أهل التوحيد، فاختم {himHer} بالخير الدائم، وأسكن{hu} دار السلام.',
  },
  {
    id: 'c84',
    category: 'comprehensive',
    text: 'اللهم اغفر {himHer} عدد ما ذكرك الذاكرون، وعدد ما غفل عن ذكرك الغافلون.',
  },
  {
    id: 'c85',
    category: 'comprehensive',
    text: 'اللهم اجعل نسائم الجنة تهبّ على قبر{hu}، وأمطِر على قبر{hu} من شآبيب رحمتك وعفوك.',
  },
  {
    id: 'c86',
    category: 'comprehensive',
    text: 'اللهم اجعل{hu} في حفظك ورعايتك، وفي كنف رحمتك الواسعة التي وسعت كل شيء.',
  },
  {
    id: 'c87',
    category: 'comprehensive',
    text: 'اللهم استقبل{hu} برضاك، وأنعم علي{hu} بجميل عطائك، واجعل قبر{hu} خيراً من كل دار.',
  },
  {
    id: 'c88',
    category: 'comprehensive',
    text: 'اللهم اجعل{hu} ممن يفرحون بلقائك، ويأنسون بقربك، ويسعدون برؤية وجهك الكريم.',
  },
  {
    id: 'c89',
    category: 'comprehensive',
    text: 'اللهم تقبّل استغفارنا عن {name}، واجعله سبباً في محو ذنوب{hu} ورفع شأن{hu}.',
  },
  {
    id: 'c90',
    category: 'comprehensive',
    text: 'اللهم اجعل صدقاتنا الجارية عن {name} باباً من الخير لا يُغلق، وأجراً لا ينفد.',
  },
  {
    id: 'c91',
    category: 'comprehensive',
    text: 'اللهم لا تدع {himHer} ذنباً إلا غفرت{hu}، ولا عملاً صالحاً إلا تقبلت{hu}، ولا درجةً في الجنة إلا رفعت{hu} إليها.',
  },
  {
    id: 'c92',
    category: 'comprehensive',
    text: 'اللهم اجعل {name} في نعيمٍ مقيم لا يزول، ورضا لا يتحوّل، وسلامٍ دائم أبد الآبدين.',
  },
  {
    id: 'c93',
    category: 'comprehensive',
    text: 'اللهم اجمع بين{hu} وبين أحباب{hu} في جنات النعيم، على سررٍ متقابلين.',
  },
  {
    id: 'c94',
    category: 'comprehensive',
    text: 'اللهم أجزِ {name} عن كل إحسان قدّم{hu} في الدنيا خيراً مضاعفاً، وأوسع {himHer} العطاء.',
  },
  {
    id: 'c95',
    category: 'comprehensive',
    text: 'اللهم إن {was} يحبّك ويحبّ رسولك ﷺ، فارزق{hu} مرافقة نبيك في أعلى جنات الخلد.',
  },
  {
    id: 'c96',
    category: 'comprehensive',
    text: 'اللهم اجعل قبر{hu} خالياً من الضيق والظلمة، مملوءاً بالرحمة والفسحة والنور الدائم.',
  },
  {
    id: 'c97',
    category: 'comprehensive',
    text: 'اللهم اغفر {himHer} كل ما فات، وأكرم{hu} بما هو آت، واجعل{hu} في أعلى المقامات.',
  },
  {
    id: 'c98',
    category: 'comprehensive',
    text: 'اللهم اجعل روح {name} في عليين، تتنعّم برحمتك ورضوانك إلى يوم يُبعثون.',
  },
  {
    id: 'c99',
    category: 'comprehensive',
    text: 'اللهم إنك أرحم ب{name} من أنفسنا، فتولّ{hu} بلطفك ورحمتك وعفوك يا كريم.',
  },
  {
    id: 'c100',
    category: 'comprehensive',
    text: 'اللهم اجعل أثر {name} الطيب مستمراً في الدنيا، واكتب {himHer} أجر كل من ينتفع به.',
  },
  {
    id: 'c101',
    category: 'comprehensive',
    text: 'اللهم اغفر {himHer}، وارحم{hu}، وأسكن{hu} فسيح جناتك، وتقبّل منّا هذا الدعاء يا سميع يا مجيب.',
  },
  {
    id: 'c102',
    category: 'comprehensive',
    text: 'اللهم ارحم {name} كلما أظلم ليل وأشرق نهار، واجعل مثوا{hu} الجنة بغير حساب ولا سابقة عذاب.',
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
