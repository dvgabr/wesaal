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
  /** The supplication as written for a man. */
  male: string;
  /** The same supplication as written for a woman, word by word. */
  female: string;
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
    male: 'اللهم اغفر له وارحمه، وعافِه واعفُ عنه، وأكرم نُزُلَه، ووسّع مُدخَلَه، واغسله بالماء والثلج والبَرَد، ونقِّه من الخطايا كما يُنقّى الثوب الأبيض من الدنس، وأبدله دارًا خيرًا من داره، وأهلًا خيرًا من أهله، وزوجًا خيرًا من زوجه، وأدخله الجنة، وأعذه من عذاب القبر وعذاب النار.',
    female: 'اللهم اغفر لها وارحمها، وعافِها واعفُ عنها، وأكرم نُزُلَها، ووسّع مُدخَلَها، واغسلها بالماء والثلج والبَرَد، ونقِّها من الخطايا كما يُنقّى الثوب الأبيض من الدنس، وأبدلها دارًا خيرًا من دارها، وأهلًا خيرًا من أهلها، وزوجًا خيرًا من زوجها، وأدخلها الجنة، وأعذها من عذاب القبر وعذاب النار.',
    source: 'رواه مسلم',
    provenance: 'adapted',
  },
  {
    id: 'c2',
    category: 'comprehensive',
    male: 'اللهم اغفر لأمواتنا وأموات المسلمين، وارحمهم رحمة واسعة، وتجاوز عنهم، واجمعنا بهم في جنات النعيم.',
    female: 'اللهم اغفر لأمواتنا وأموات المسلمين، وارحمهم رحمة واسعة، وتجاوز عنهم، واجمعنا بهم في جنات النعيم.',
    source: 'مستوحى من دعاء الجنازة المروي في الترمذي',
    provenance: 'adapted',
  },
  {
    id: 'c3',
    category: 'comprehensive',
    male: 'اللهم إن ه في ذمتك وجوارك، فاحفظه من فتنة القبر وعذابه، واغفر له وارحمه، إنك أنت الغفور الرحيم.',
    female: 'اللهم إنها في ذمتك وجوارك، فاحفظها من فتنة القبر وعذابه، واغفر لها وارحمها، إنك أنت الغفور الرحيم.',
    source: 'مستوحى من دعاء رواه أبو داود',
    provenance: 'adapted',
  },
  {
    id: 'c4',
    category: 'comprehensive',
    male: 'اللهم ارفع درجته في المهديين، واخلفه في أهله بخير، واغفر لنا وله يا رب العالمين.',
    female: 'اللهم ارفع درجتها في المهديين، واخلفها في أهلها بخير، واغفر لنا ولها يا رب العالمين.',
    source: 'مقتطف من دعاء رواه مسلم',
    provenance: 'excerpt',
  },
  {
    id: 'c5',
    category: 'comprehensive',
    male: 'اللهم لا تحرمنا أجره، ولا تفتنّا بعده، واغفر لنا وله.',
    female: 'اللهم لا تحرمنا أجرها، ولا تفتنّا بعدها، واغفر لنا ولها.',
    source: 'مستوحى من دعاء رواه أبو داود',
    provenance: 'adapted',
  },
  {
    id: 'c6',
    category: 'comprehensive',
    male: 'اللهم اجعل قبره روضة من رياض الجنة، وافتح له فيه بابًا إلى رحمتك ونعيمك.',
    female: 'اللهم اجعل قبرها روضة من رياض الجنة، وافتح لها فيه بابًا إلى رحمتك ونعيمك.',
  },
  {
    id: 'c7',
    category: 'comprehensive',
    male: 'اللهم نوّر قبره، وآنس وحشته، ووسّع مدخله، واجعله في أمانك ورحمتك.',
    female: 'اللهم نوّر قبرها، وآنس وحشتها، ووسّع مدخلها، واجعلها في أمانك ورحمتك.',
  },
  {
    id: 'c8',
    category: 'comprehensive',
    male: 'اللهم آنس وحشته، وارحم غربته، واجعل رحمتك ونورك رفيقَه في قبره.',
    female: 'اللهم آنس وحشتها، وارحم غربتها، واجعل رحمتك ونورك رفيقَها في قبرها.',
  },
  {
    id: 'c9',
    category: 'comprehensive',
    male: 'اللهم إن كان من عبادك، فإن أحسن فزد في إحسانه، وإن أخطأ فتجاوز عن سيئاته واغفر له.',
    female: 'اللهم إنها من عبادك، فإن أحسنت فزد في إحسانها، وإن أخطأت فتجاوز عن سيئاتها واغفر لها.',
  },
  {
    id: 'c10',
    category: 'comprehensive',
    male: 'اللهم تقبّل منه صالح عمله، وتجاوز عن تقصيره، واجعل ما قدّم من خير في ميزان حسناته.',
    female: 'اللهم تقبّل منها صالح عملها، وتجاوز عن تقصيرها، واجعل ما قدّمت من خير في ميزان حسناتها.',
  },
  {
    id: 'c11',
    category: 'comprehensive',
    male: 'اللهم اجعل {name} من أهل الجنة، وارزقه الفردوس الأعلى بغير حساب ولا سابقة عذاب.',
    female: 'اللهم اجعل {name} من أهل الجنة، وارزقها الفردوس الأعلى بغير حساب ولا سابقة عذاب.',
  },
  {
    id: 'c12',
    category: 'comprehensive',
    male: 'ربنا اغفر لنا ولوالدينا وللمؤمنين والمؤمنات يوم يقوم الحساب.',
    female: 'ربنا اغفر لنا ولوالدينا وللمؤمنين والمؤمنات يوم يقوم الحساب.',
    source: 'سورة إبراهيم: ٤١',
    provenance: 'adapted',
  },
  {
    id: 'c53',
    category: 'comprehensive',
    male: 'اللهم نوّر قبره بنورك، ووسّعه برحمتك، واجعله آمنًا مطمئنًا، وارزقه شفاعة نبيك محمد ﷺ.',
    female: 'اللهم نوّر قبرها بنورك، ووسّعها برحمتك، واجعلها آمنة مطمئنة، وارزقها شفاعة نبيك محمد ﷺ.',
  },
  {
    id: 'c54',
    category: 'comprehensive',
    male: 'اللهم إنك عفو تحب العفو فاعفُ عنه، وتقبّل صالح أعماله، وضاعف له الأجر والحسنات.',
    female: 'اللهم إنك عفو تحب العفو فاعفُ عنها، وتقبّل صالح أعمالها، وضاعف لها الأجر والحسنات.',
  },
  {
    id: 'c55',
    category: 'comprehensive',
    male: 'اللهم اغفر له ما أسرّ وما أعلن، وما علمنا من ذنبه وما لم نعلم، وتجاوز عنه برحمتك يا أرحم الراحمين.',
    female: 'اللهم اغفر لها ما أسرّت وما أعلنت، وما علمنا من ذنبها وما لم نعلم، وتجاوز عنها برحمتك يا أرحم الراحمين.',
  },
  {
    id: 'c56',
    category: 'comprehensive',
    male: 'اللهم اجعله من أهل الجنة الذين يدخلونها بسلام آمنين، ولا خوف عليهم ولا هم يحزنون.',
    female: 'اللهم اجعلها من أهل الجنة الذين يدخلونها بسلام آمنين، ولا خوف عليهم ولا هم يحزنون.',
  },
  {
    id: 'c57',
    category: 'comprehensive',
    male: 'اللهم أنزل السكينة والرحمة على {name}، وأكرمه بجنات تجري من تحتها الأنهار.',
    female: 'اللهم أنزل السكينة والرحمة على {name}، وأكرمها بجنات تجري من تحتها الأنهار.',
  },
  {
    id: 'c58',
    category: 'comprehensive',
    male: 'اللهم اجعل القرآن نورًا له، واجعل ما قرأ وتعلّم منه في ميزان حسناته.',
    female: 'اللهم اجعل القرآن نورًا لها، واجعل ما قرأت وتعلّمت منه في ميزان حسناتها.',
  },
  {
    id: 'c59',
    category: 'comprehensive',
    male: 'اللهم بارك له فيما قدّم من خير، وتجاوز عن زلاته، واكتبه في زمرة عبادك الصالحين.',
    female: 'اللهم بارك لها فيما قدّمت من خير، وتجاوز عن زلاتها، واكتبها في زمرة عبادك الصالحين.',
  },
  {
    id: 'c60',
    category: 'comprehensive',
    male: 'اللهم اجعله من أصحاب اليمين، ويسّر حسابه، وأكرمه برضوانك وجنتك.',
    female: 'اللهم اجعلها من أصحاب اليمين، ويسّر حسابها، وأكرمها برضوانك وجنتك.',
  },
  {
    id: 'c61',
    category: 'comprehensive',
    male: 'اللهم أذقه حلاوة عفوك، وأكرمه بسعة رحمتك، واجعله من أهل نعيمك.',
    female: 'اللهم أذقها حلاوة عفوك، وأكرمها بسعة رحمتك، واجعلها من أهل نعيمك.',
  },
  {
    id: 'c62',
    category: 'comprehensive',
    male: 'اللهم إن كان قد صبر على ما ابتليته به، فاجزِه خير الجزاء، وارفع درجته في الجنة.',
    female: 'اللهم إنها قد صبرت على ما ابتليتها به، فاجزِها خير الجزاء، وارفع درجتها في الجنة.',
  },
  {
    id: 'c63',
    category: 'comprehensive',
    male: 'اللهم ارحمه رحمة واسعة، واغفر له مغفرة تمحو بها ذنوبه وترفع بها درجته.',
    female: 'اللهم ارحمها رحمة واسعة، واغفر لها مغفرة تمحو بها ذنوبها وترفع بها درجتها.',
  },
  {
    id: 'c64',
    category: 'comprehensive',
    male: 'اللهم اجعل سيرته الطيبة وأثره الحسن شاهدين له بالخير، واجعل صحيفته مليئة بالحسنات.',
    female: 'اللهم اجعل سيرتها الطيبة وأثرها الحسن شاهدين لها بالخير، واجعل صحيفتها مليئة بالحسنات.',
  },
  {
    id: 'c65',
    category: 'comprehensive',
    male: 'اللهم ثبّته عند السؤال، وآمنه يوم الفزع الأكبر، واجعله في رحمتك وأمانك.',
    female: 'اللهم ثبّتها عند السؤال، وآمنها يوم الفزع الأكبر، واجعلها في رحمتك وأمانك.',
  },
  {
    id: 'c66',
    category: 'comprehensive',
    male: 'اللهم اجعل ما أصاب {name} من ألم وتعب في الدنيا تكفيرًا لذنوبه ورفعة في درجاته.',
    female: 'اللهم اجعل ما أصاب {name} من ألم وتعب في الدنيا تكفيرًا لذنوبها ورفعة في درجاتها.',
  },
  {
    id: 'c67',
    category: 'comprehensive',
    male: 'اللهم ارفع مقام {name} في عليين، وأسكنه الفردوس الأعلى برحمتك يا أرحم الراحمين.',
    female: 'اللهم ارفع مقام {name} في عليين، وأسكنها الفردوس الأعلى برحمتك يا أرحم الراحمين.',
  },
  {
    id: 'c68',
    category: 'comprehensive',
    male: 'اللهم احشره مع النبيين والصديقين والشهداء والصالحين، وحسُن أولئك رفيقًا.',
    female: 'اللهم احشرها مع النبيين والصديقين والشهداء والصالحين، وحسُن أولئك رفيقًا.',
  },
  {
    id: 'c69',
    category: 'comprehensive',
    male: 'اللهم وسّع قبره، وأنر ظلمته، واجعله في راحة وطمأنينة إلى يوم البعث.',
    female: 'اللهم وسّع قبرها، وأنر ظلمتها، واجعلها في راحة وطمأنينة إلى يوم البعث.',
  },
  {
    id: 'c70',
    category: 'comprehensive',
    male: 'اللهم اسقِه من حوض نبيك محمد ﷺ شربة هنيئة لا يظمأ بعدها أبدًا.',
    female: 'اللهم اسقِها من حوض نبيك محمد ﷺ شربة هنيئة لا تظمأ بعدها أبدًا.',
  },
  {
    id: 'c71',
    category: 'comprehensive',
    male: 'اللهم افتح له أبواب رحمتك، وأكرمه بنعيم الجنة، واجمعنا به في مستقر رحمتك.',
    female: 'اللهم افتح لها أبواب رحمتك، وأكرمها بنعيم الجنة، واجمعنا بها في مستقر رحمتك.',
  },
  {
    id: 'c72',
    category: 'comprehensive',
    male: 'اللهم اجعل ذكر {name} في قلوبنا سببًا في الدعاء له، ولا تقطع عنه أجر دعائنا واستغفارنا.',
    female: 'اللهم اجعل ذكر {name} في قلوبنا سببًا في الدعاء لها، ولا تقطع عنها أجر دعائنا واستغفارنا.',
  },
  {
    id: 'c73',
    category: 'comprehensive',
    male: 'اللهم ارضَ عنه، وأكرمه برضاك وجميل عفوك، واجعله من أهل الجنة.',
    female: 'اللهم ارضَ عنها، وأكرمها برضاك وجميل عفوك، واجعلها من أهل الجنة.',
  },
  {
    id: 'c74',
    category: 'comprehensive',
    male: 'اللهم اجعل {name} ممن طابت سيرته في الدنيا، وحَسُن مقامه في الآخرة.',
    female: 'اللهم اجعل {name} ممن طابت سيرتها في الدنيا، وحَسُن مقامها في الآخرة.',
  },
  {
    id: 'c75',
    category: 'comprehensive',
    male: 'اللهم إن رحمتك وسعت كل شيء، فارحم {name} واغفر له، وتجاوز عنه يا أرحم الراحمين.',
    female: 'اللهم إن رحمتك وسعت كل شيء، فارحم {name} واغفر لها، وتجاوز عنها يا أرحم الراحمين.',
  },
  {
    id: 'c76',
    category: 'comprehensive',
    male: 'اللهم تقبّل دعاءنا ل{name}، واجعله سببًا في مغفرته ورفع درجته.',
    female: 'اللهم تقبّل دعاءنا ل{name}، واجعله سببًا في مغفرتها ورفع درجتها.',
  },
  {
    id: 'c77',
    category: 'comprehensive',
    male: 'اللهم اربط على قلوب أهله وأحبّائه، وارزقهم الصبر والسكينة، واجمعهم به في جنات النعيم.',
    female: 'اللهم اربط على قلوب أهلها وأحبّائها، وارزقهم الصبر والسكينة، واجمعهم بها في جنات النعيم.',
  },
  {
    id: 'c78',
    category: 'comprehensive',
    male: 'اللهم آمِن {name} يوم القيامة، ويسّر حسابه، وأكرمه بعفوك ورحمتك.',
    female: 'اللهم آمِن {name} يوم القيامة، ويسّر حسابها، وأكرمها بعفوك ورحمتك.',
  },
  {
    id: 'c79',
    category: 'comprehensive',
    male: 'اللهم اسكنه فسيح جناتك، واجعله من أهل النعيم، وارزقه لذة النظر إلى وجهك الكريم.',
    female: 'اللهم اسكنها فسيح جناتك، واجعلها من أهل النعيم، وارزقها لذة النظر إلى وجهك الكريم.',
  },
  {
    id: 'c80',
    category: 'comprehensive',
    male: 'اللهم اغفر ل{name} زلاته، واعفُ عن تقصيره، وبدّل سيئاته حسنات بفضلك وكرمك.',
    female: 'اللهم اغفر ل{name} زلاتها، واعفُ عن تقصيرها، وبدّل سيئاتها حسنات بفضلك وكرمك.',
  },
  {
    id: 'c81',
    category: 'comprehensive',
    male: 'اللهم اجعل {name} من أهل الفردوس الأعلى، لا خوف عليهم ولا هم يحزنون.',
    female: 'اللهم اجعل {name} من أهل الفردوس الأعلى، لا خوف عليهم ولا هم يحزنون.',
  },
  {
    id: 'c82',
    category: 'comprehensive',
    male: 'اللهم بيّض وجهه يوم القيامة، واجعله من عبادك المقبولين.',
    female: 'اللهم بيّض وجهها يوم القيامة، واجعلها من عبادك المقبولين.',
  },
  {
    id: 'c83',
    category: 'comprehensive',
    male: 'اللهم إن كان من أهل التوحيد، فاغفر له، وثبّته عند السؤال، وأسكنه دار السلام.',
    female: 'اللهم إنها من أهل التوحيد، فاغفر لها، وثبّتها عند السؤال، وأسكنها دار السلام.',
  },
  {
    id: 'c84',
    category: 'comprehensive',
    male: 'اللهم اغفر ل{name}، بعدد ما ذكرك الذاكرون، وعدد ما غفل عن ذكرك الغافلون.',
    female: 'اللهم اغفر ل{name}، بعدد ما ذكرك الذاكرون، وعدد ما غفل عن ذكرك الغافلون.',
  },
  {
    id: 'c85',
    category: 'comprehensive',
    male: 'اللهم اجعل قبره روضة من رياض الجنة، وأفض عليه من رحمتك وعفوك ورضوانك.',
    female: 'اللهم اجعل قبرها روضة من رياض الجنة، وأفض عليها من رحمتك وعفوك ورضوانك.',
  },
  {
    id: 'c86',
    category: 'comprehensive',
    male: 'اللهم اجعل {name} في حفظك ورحمتك، وأكرمه بعفوك ورضاك.',
    female: 'اللهم اجعل {name} في حفظك ورحمتك، وأكرمها بعفوك ورضاك.',
  },
  {
    id: 'c87',
    category: 'comprehensive',
    male: 'اللهم استقبله برحمتك، وأكرمه بفضلك، واجعل مقامه في الجنة خيرًا من الدنيا وما فيها.',
    female: 'اللهم استقبلها برحمتك، وأكرمها بفضلك، واجعل مقامها في الجنة خيرًا من الدنيا وما فيها.',
  },
  {
    id: 'c88',
    category: 'comprehensive',
    male: 'اللهم ارزق {name} نعيم الجنة، والأنس بقربك، والرضا برحمتك.',
    female: 'اللهم ارزق {name} نعيم الجنة، والأنس بقربك، والرضا برحمتك.',
  },
  {
    id: 'c89',
    category: 'comprehensive',
    male: 'اللهم تقبّل استغفارنا عن {name}، واغفر له، وارفع درجته في المهديين.',
    female: 'اللهم تقبّل استغفارنا عن {name}، واغفر لها، وارفع درجتها في المهديين.',
  },
  {
    id: 'c90',
    category: 'comprehensive',
    male: 'اللهم اجعل صدقاتنا عن {name} سببًا في زيادة حسناته، ورفعة درجته، وسعة رحمتك عليه.',
    female: 'اللهم اجعل صدقاتنا عن {name} سببًا في زيادة حسناتها، ورفعة درجتها، وسعة رحمتك عليها.',
  },
  {
    id: 'c91',
    category: 'comprehensive',
    male: 'اللهم لا تدع ل{name} ذنبًا إلا غفرته، ولا همًا إلا فرّجته، وارفع درجته في الجنة.',
    female: 'اللهم لا تدع ل{name} ذنبًا إلا غفرته، ولا همًا إلا فرّجته، وارفع درجتها في الجنة.',
  },
  {
    id: 'c92',
    category: 'comprehensive',
    male: 'اللهم ارزق {name} نعيمًا لا ينفد، وراحة لا تزول، ومقامًا كريمًا في جنات النعيم.',
    female: 'اللهم ارزق {name} نعيمًا لا ينفد، وراحة لا تزول، ومقامًا كريمًا في جنات النعيم.',
  },
  {
    id: 'c93',
    category: 'comprehensive',
    male: 'اللهم اجمع {name} بأحبّائه الذين سبقوه إلى رحمتك في جنات النعيم.',
    female: 'اللهم اجمع {name} بأحبّائها الذين سبقوها إلى رحمتك في جنات النعيم.',
  },
  {
    id: 'c94',
    category: 'comprehensive',
    male: 'اللهم اجزِ {name} عن كل خير قدّمه، وعن كل إحسان أحسنه به، خير الجزاء.',
    female: 'اللهم اجزِ {name} عن كل خير قدّمته، وعن كل إحسان أحسنت به، خير الجزاء.',
  },
  {
    id: 'c95',
    category: 'comprehensive',
    male: 'اللهم ارزق {name} مرافقة نبيك محمد ﷺ في الفردوس الأعلى.',
    female: 'اللهم ارزق {name} مرافقة نبيك محمد ﷺ في الفردوس الأعلى.',
  },
  {
    id: 'c96',
    category: 'comprehensive',
    male: 'اللهم اجعل قبره واسعًا منيرًا، مملوءًا برحمتك ورضوانك.',
    female: 'اللهم اجعل قبرها واسعًا منيرًا، مملوءًا برحمتك ورضوانك.',
  },
  {
    id: 'c97',
    category: 'comprehensive',
    male: 'اللهم اغفر ل{name} ما مضى من ذنبه، وأكرمه بما أعددت لعبادك الصالحين.',
    female: 'اللهم اغفر ل{name} ما مضى من ذنبها، وأكرمها بما أعددت لعبادك الصالحين.',
  },
  {
    id: 'c98',
    category: 'comprehensive',
    male: 'اللهم اجعل روح {name} في عليين، وأكرمه برحمتك ورضوانك.',
    female: 'اللهم اجعل روح {name} في عليين، وأكرمها برحمتك ورضوانك.',
  },
  {
    id: 'c99',
    category: 'comprehensive',
    male: 'اللهم إنك أرحم ب{name} منّا، فارحمه رحمة واسعة، وتولَّه بعفوك وكرمك.',
    female: 'اللهم إنك أرحم ب{name} منّا، فارحمها رحمة واسعة، وتولَّها بعفوك وكرمك.',
  },
  {
    id: 'c100',
    category: 'comprehensive',
    male: 'اللهم بارك في أثر {name} الطيب، واكتب له أجر كل خير تركه ينتفع به الناس.',
    female: 'اللهم بارك في أثر {name} الطيب، واكتب لها أجر كل خير تركته ينتفع به الناس.',
  },
  {
    id: 'c101',
    category: 'comprehensive',
    male: 'اللهم اغفر ل{name} وارحمه، وأسكنه فسيح جناتك، وتقبّل منّا الدعاء.',
    female: 'اللهم اغفر ل{name} وارحمها، وأسكنها فسيح جناتك، وتقبّل منّا الدعاء.',
  },
  {
    id: 'c102',
    category: 'comprehensive',
    male: 'اللهم ارحم {name} في كل وقت وحين، واجعل مثواه الجنة، وأكرمه بفضلك ورحمتك.',
    female: 'اللهم ارحم {name} في كل وقت وحين، واجعل مثواها الجنة، وأكرمها بفضلك ورحمتك.',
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
  male: string;
  female: string;
}

export const SHARE_CARDS: ShareCard[] = [
  {
    id: 'mother',
    label: 'لأمي',
    male: 'اللهم اغفر لأمي وارحمها، وعافِها واعفُ عنها، وأكرم نُزُلَها، ووسِّع مُدخَلَها، واجعل قبرها روضةً من رياض الجنة، ولا تجعلها حفرةً من حُفَر النار.',
    female: 'اللهم اغفر لأمي وارحمها، وعافِها واعفُ عنها، وأكرم نُزُلَها، ووسِّع مُدخَلَها، واجعل قبرها روضةً من رياض الجنة، ولا تجعلها حفرةً من حُفَر النار.',
  },
  {
    id: 'father',
    label: 'لأبي',
    male: 'اللهم اغفر لأبي وارحمه، وعافِه واعفُ عنه، وأكرم نُزُلَه، ووسِّع مُدخَلَه، واجعل قبره روضةً من رياض الجنة، ولا تجعله حفرةً من حُفَر النار.',
    female: 'اللهم اغفر لأبي وارحمه، وعافِه واعفُ عنه، وأكرم نُزُلَه، ووسِّع مُدخَلَه، واجعل قبره روضةً من رياض الجنة، ولا تجعله حفرةً من حُفَر النار.',
  },
  {
    id: 'brother',
    label: 'لأخي',
    male: 'اللهم اغفر لأخي وارحمه، وعافِه واعفُ عنه، وأنزِل على قبره الضياءَ والنور، والفسحةَ والسرور، واجعل عمله كلَّه خيرًا.',
    female: 'اللهم اغفر لأخي وارحمه، وعافِه واعفُ عنه، وأنزِل على قبره الضياءَ والنور، والفسحةَ والسرور، واجعل عمله كلَّه خيرًا.',
  },
  {
    id: 'sister',
    label: 'لأختي',
    male: 'اللهم اغفر لأختي وارحمها، وعافِها واعفُ عنها، وأنزِل على قبرها الضياءَ والنور، والفسحةَ والسرور، واجعل عملها كلَّه خيرًا.',
    female: 'اللهم اغفر لأختي وارحمها، وعافِها واعفُ عنها، وأنزِل على قبرها الضياءَ والنور، والفسحةَ والسرور، واجعل عملها كلَّه خيرًا.',
  },
  {
    id: 'all',
    label: 'لمن أحب',
    // Two authored forms: the prayer follows whoever the memorial is for, so
    // the card never renders «وارحمه» for a woman.
    male: 'اللهم اغفر لمن أحبّ وأحبّني، وارحمه رحمةً تُغني عن رحمة من سواك، وآنِس وحدته، واجعل قبره روضةً من رياض الجنة.',
    female: 'اللهم اغفر لمن أحبّ وأحبّني، وارحمها رحمةً تُغني عن رحمة من سواك، وآنِس وحدتها، واجعل قبرها روضةً من رياض الجنة.',
  },
];

export interface RotatingDua {
  male: string;
  female: string;
  source?: string;
  provenance?: DuaProvenance;
}

/** Short supplications for the rotating card on the home screen. */
export const ROTATING_DUAS: RotatingDua[] = [
  { male: 'اللهم اغفر له وارحمه، واجعل قبره نورًا.', female: 'اللهم اغفر لها وارحمها، واجعل قبرها نورًا.' },
  { male: 'اللهم اجعل قبره روضةً من رياض الجنة.', female: 'اللهم اجعل قبرها روضةً من رياض الجنة.' },
  { male: 'اللهم آنِس وحدته، وارحم غربته.', female: 'اللهم آنِس وحدتها، وارحم غربتها.' },
  { male: 'اللهم ارفع درجته في المهديِّين، واغفر لنا وله يا رب العالمين.', female: 'اللهم ارفع درجتها في المهديِّين، واغفر لنا ولها يا رب العالمين.', source: 'رواه مسلم', provenance: 'excerpt' },
  { male: 'اللهم لا تحرمنا أجره، ولا تفتنّا بعده.', female: 'اللهم لا تحرمنا أجرها، ولا تفتنّا بعدها.' },
  { male: 'اللهم اجعل كل ما نقرؤه اليوم عنه أنسًا في قبره.', female: 'اللهم اجعل كل ما نقرؤه اليوم عنها أنسًا في قبرها.' },
  { male: 'اللهم اجعل صدقتنا عنه بردًا وسلامًا على قبره.', female: 'اللهم اجعل صدقتنا عنها بردًا وسلامًا على قبرها.' },
  { male: 'اللهم إن كان مُحسنًا فزِد في إحسانه، وإن كان مُسيئًا فتجاوز عنه.', female: 'اللهم إن كانت مُحسنة فزِد في إحسانها، وإن كانت مُسيئة فتجاوز عنها.' },
  { male: 'اللهم اجعل {name} في ضيافة رحمتِك، واجعل قبره خيرَ منزلٍ نزله.', female: 'اللهم اجعل {name} في ضيافة رحمتِك، واجعل قبرها خيرَ منزلٍ نزلته.' },
  { male: 'ربنا اغفر لي ولوالديَّ وللمؤمنين يوم يقوم الحساب.', female: 'ربنا اغفر لي ولوالديَّ وللمؤمنين يوم يقوم الحساب.', source: 'سورة إبراهيم: ٤١', provenance: 'verbatim' },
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

/** Anything that carries both authored forms of the same prayer. */
export type GenderedDua = { male: string; female: string };

/**
 * The prayer as written for the person it is said for.
 *
 * Every supplication ships as two authored texts, so nothing is re-inflected on
 * the way to the screen: the feminine copy is its own sentence (كانت، أحسنت،
 * قدّمت), not the masculine one with a swapped pronoun. `{name}` is the only
 * token left, and `genderize` still runs so an older saved text that carries
 * tokens can never leak braces.
 */
export function duaFor(dua: GenderedDua, gender: DuaGender, name?: string): string {
  const authored = gender === 'female' ? dua.female : dua.male;
  return genderize(authored, gender, name);
}

export function formatDua(
  text: string,
  gender: DuaGender,
  name?: string,
): string {
  return genderize(text, gender, name);
}

export function duaReference(
  dua: {
    source?: string;
    note?: string;
    provenance?: DuaProvenance;
    male?: string;
    female?: string;
    /** Older callers still pass a single templated text. */
    text?: string;
  },
  gender: 'male' | 'female' = 'male',
): string {
  const provenance = dua.provenance ?? 'unsourced';
  // A transmitted wording is one text; the feminine copy is a faithful
  // re-wording of it, and the reference says so instead of pretending the
  // hadith was narrated twice.
  const twoForms = Boolean(dua.male && dua.female && dua.male !== dua.female);
  const reworded =
    gender === 'female' &&
    (twoForms || Boolean(dua.text && GENDER_TOKENS.test(dua.text)));

  let fidelity = '';
  if (provenance === 'verbatim') fidelity = reworded ? 'بلفظه، والصيغة المؤنثة بصياغة' : 'بلفظه';
  else if (provenance === 'excerpt')
    fidelity = reworded ? 'مقتطف، والصيغة المؤنثة بصياغة' : 'مقتطف';
  else if (provenance === 'adapted') fidelity = 'بصياغة معدّلة';

  const parts = [dua.source, fidelity, dua.note].filter((part) => Boolean(part));
  return parts.join(' · ');
}
