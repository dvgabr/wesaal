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
    text: 'لو جيت في بالك النهاردة يا {userName}، ادعيلي.. يمكن دعوة منك تكون أجمل هدية توصلني.',
  },
  {
    id: 'r02',
    text: 'وسط كل مشاغل يومك، افتكرني بدعوة صغيرة.. ربنا يفرّح قلبك زي ما كنت بتفرّح قلبي.',
  },
  {
    id: 'r03',
    text: 'عدّى {days} على فراقنا.. ولسه دعواتك ليا هي أجمل حاجة ممكن تهديهالي.',
  },
  {
    id: 'r04',
    text: 'يمكن مبقيناش نتقابل زي زمان، بس لسه تقدر تفتكرني وتدعيلِي من قلبك.',
    addresseeFemale: 'يمكن مبقيناش نتقابل زي زمان، بس لسه تقدري تفتكريني وتدعيلي من قلبك.',
  },
  {
    id: 'r05',
    text: 'خد من وقتك لحظة، وقول لربنا يرحمني.. أنا محتاج دعواتك.',
    addresseeFemale: 'خدي من وقتك لحظة، وقولي لربنا يرحمني.. أنا محتاج دعواتك.',
    referenceFemale: 'خد من وقتك لحظة، وقول لربنا يرحمني.. أنا محتاجة دعواتك.',
    bothFemale: 'خدي من وقتك لحظة، وقولي لربنا يرحمني.. أنا محتاجة دعواتك.',
  },
  {
    id: 'r06',
    text: 'لو افتكرتني في يوم، متكتفيش بالذكرى.. ادعيلي، ربنا يرحمني ويغفرلي.',
    addresseeFemale: 'لو افتكرتيني في يوم، متكتفيش بالذكرى.. ادعيلي، ربنا يرحمني ويغفرلي.',
  },
  {
    id: 'r07',
    text: 'كان نفسي أفضل جنبك وقت أطول.. دلوقتي كل اللي بطلبه منك دعوة حلوة.',
  },
  {
    id: 'r08',
    text: 'وأنت بتستغفر ربنا النهاردة، خلي ليا نصيب من استغفارك.',
    addresseeFemale: 'وإنتِ بتستغفري ربنا النهاردة، خليلي نصيب من استغفارك.',
  },
  {
    id: 'r09',
    text: 'لو سمعت اسمي أو شفت حاجة تفكرك بيا، ابتسم وادعيلي.. ربنا يرحمني.',
    addresseeFemale: 'لو سمعتي اسمي أو شفتي حاجة تفكرك بيا، ابتسمي وادعيلي.. ربنا يرحمني.',
  },
  {
    id: 'r10',
    text: 'قول من قلبك: اللهم اجعل قبره روضة من رياض الجنة.',
    addresseeFemale: 'قولي من قلبك: اللهم اجعل قبره روضة من رياض الجنة.',
    referenceFemale: 'قول من قلبك: اللهم اجعل قبرها روضة من رياض الجنة.',
    bothFemale: 'قولي من قلبك: اللهم اجعل قبرها روضة من رياض الجنة.',
  },
  {
    id: 'r11',
    text: 'عارف إن الدنيا بتشغلك، بس لو جيت في بالك وسط يومك، متنساش تدعيلي.',
    referenceFemale: 'عارفة إن الدنيا بتشغلك، بس لو جيت في بالك وسط يومك، متنساش تدعيلي.',
    addresseeFemale: 'عارف إن الدنيا بتشغلك، بس لو جيت في بالك وسط يومك، متنسيش تدعيلي.',
    bothFemale: 'عارفة إن الدنيا بتشغلك، بس لو جيت في بالك وسط يومك، متنسيش تدعيلي.',
  },
  {
    id: 'r12',
    text: 'مش لازم تستنى مناسبة عشان تفتكرني.. دعوة منك في أي وقت هتفرحني.',
    addresseeFemale: 'مش لازم تستني مناسبة عشان تفتكريني.. دعوة منك في أي وقت هتفرحني.',
  },
  {
    id: 'r13',
    text: 'لو تقدر تعمل صدقة على روحي، اعملها.. حتى لو حاجة بسيطة، ربنا يتقبلها منك.',
    addresseeFemale: 'لو تقدري تعملي صدقة على روحي، اعمليها.. حتى لو حاجة بسيطة، ربنا يتقبلها منك.',
  },
  {
    id: 'r14',
    text: 'وأنت بتقرأ قرآن النهاردة، افتكرني وادعيلي بالمغفرة والرحمة.',
    addresseeFemale: 'وإنتِ بتقرأي قرآن النهاردة، افتكريني وادعيلي بالمغفرة والرحمة.',
  },
  {
    id: 'r15',
    text: 'بينّا ذكريات كتير حلوة.. كل ما تفتكر واحدة منها، ادعيلي ربنا يرحمني.',
    addresseeFemale: 'بينّا ذكريات كتير حلوة.. كل ما تفتكري واحدة منها، ادعيلي ربنا يرحمني.',
  },
  {
    id: 'r16',
    text: 'لما أجي في بالك، قول: اللهم آنس وحشته، واغفر له، وارحمه.',
    addresseeFemale: 'لما أجي في بالك، قولي: اللهم آنس وحشته، واغفر له، وارحمه.',
    referenceFemale: 'لما أجي في بالك، قول: اللهم آنس وحشتها، واغفر لها، وارحمها.',
    bothFemale: 'لما أجي في بالك، قولي: اللهم آنس وحشتها، واغفر لها، وارحمها.',
  },
  {
    id: 'r17',
    text: 'كل يوم بيعدّي، لسه محتاج منك دعوة.. ربنا يجزيك عني كل خير.',
  },
  {
    id: 'r18',
    text: 'لو ليك دعوة حلوة النهاردة، خلّي ليا نصيب منها.',
  },
  {
    id: 'r19',
    text: 'وسط زحمة يومك، افتكر إنك تقدر تهديني دعوة من غير ما تتكلف أي حاجة.',
    addresseeFemale: 'وسط زحمة يومك، افتكري إنك تقدري تهديني دعوة من غير ما تتكلفي أي حاجة.',
  },
  {
    id: 'r20',
    text: 'في سجودك النهاردة، افتكرني بدعوة.. وقول لربنا يغفرلي ويرحمني.',
    addresseeFemale: 'في سجودك النهاردة، افتكريني بدعوة.. وقولي لربنا يغفرلي ويرحمني.',
  },
  {
    id: 'r21',
    text: 'لو لسه فاكر موقف حلو بينّا، افتكره وادعيلي.. الذكريات الحلوة بتفضل عايشة.',
    addresseeFemale: 'لو لسه فاكرة موقف حلو بينّا، افتكريه وادعيلي.. الذكريات الحلوة بتفضل عايشة.',
  },
  {
    id: 'r22',
    text: 'في لحظة هدوء وسط يومك، ارفع إيدك وادعيلي بالرحمة.',
    addresseeFemale: 'في لحظة هدوء وسط يومك، ارفعي إيدك وادعيلي بالرحمة.',
  },
  {
    id: 'r23',
    text: 'قول: اللهم اغفر له وارحمه، واعفُ عنه، وأكرم نزله.',
    addresseeFemale: 'قولي: اللهم اغفر له وارحمه، واعفُ عنه، وأكرم نزله.',
    referenceFemale: 'قول: اللهم اغفر لها وارحمها، واعفُ عنها، وأكرم نزلها.',
    bothFemale: 'قولي: اللهم اغفر لها وارحمها، واعفُ عنها، وأكرم نزلها.',
  },
  {
    id: 'r24',
    text: 'يمكن غبت عن عينيك، لكن أتمنى أفضل في قلبك.. افتكرني بدعوة.',
    addresseeFemale: 'يمكن غبت عن عينيكي، لكن أتمنى أفضل في قلبك.. افتكريني بدعوة.',
  },
  {
    id: 'r25',
    text: 'بقالي {days} بعيد عنك.. ربنا يرحمني ويجمعنا تاني في جنته.',
    referenceFemale: 'بقالي {days} بعيدة عنك.. ربنا يرحمني ويجمعنا تاني في جنته.',
  },
  {
    id: 'r26',
    text: 'لو تقدر تتصدق عني النهاردة، حتى بشربة مية، متترددش.. ربنا يتقبل منك.',
    addresseeFemale: 'لو تقدري تتصدقي عني النهاردة، حتى بشربة مية، متتردديش.. ربنا يتقبل منك.',
  },
  {
    id: 'r27',
    text: 'الدنيا بتاخدنا في مشاغلها، بس دعوة للغاليين اللي رحلوا عمرها ما تكون كتير.',
  },
  {
    id: 'r28',
    text: 'قول: اللهم اغفر له ما تقدم من ذنبه، واجعل ما قدّمه من خير في ميزان حسناته.',
    addresseeFemale: 'قولي: اللهم اغفر له ما تقدم من ذنبه، واجعل ما قدّمه من خير في ميزان حسناته.',
    referenceFemale: 'قول: اللهم اغفر لها ما تقدم من ذنبها، واجعل ما قدّمته من خير في ميزان حسناتها.',
    bothFemale: 'قولي: اللهم اغفر لها ما تقدم من ذنبها، واجعل ما قدّمته من خير في ميزان حسناتها.',
  },
  {
    id: 'r29',
    text: 'أجمل هدية ممكن تقدمها لحد بتحبه بعد رحيله، دعوة صادقة من قلبك.',
    addresseeFemale: 'أجمل هدية ممكن تقدميها لحد بتحبيه بعد رحيله، دعوة صادقة من قلبك.',
  },
  {
    id: 'r30',
    text: 'افتح وصال، واختارلي دعوة من قلبك.. ربنا يتقبل منك ويرحمني.',
    addresseeFemale: 'افتحي وصال، واختاريلي دعوة من قلبك.. ربنا يتقبل منك ويرحمني.',
  },
  {
    id: 'r31',
    text: 'النهاردة الجمعة، متنساش تدعيلي في ساعة الإجابة.. ربنا يرحمني ويغفرلي.',
    addresseeFemale: 'النهاردة الجمعة، متنسيش تدعيلي في ساعة الإجابة.. ربنا يرحمني ويغفرلي.',
    occasion: 'friday',
  },
  {
    id: 'r32',
    text: 'جمعة جديدة من غيري.. افتكرني فيها بدعوة، وربنا يجمعنا في الجنة.',
    addresseeFemale: 'جمعة جديدة من غيري.. افتكريني فيها بدعوة، وربنا يجمعنا في الجنة.',
    occasion: 'friday',
  },
  {
    id: 'r33',
    text: 'النهاردة ذكرى رحيلي.. افتكرني بدعوة، وقول: اللهم اغفر له وارحمه.',
    addresseeFemale: 'النهاردة ذكرى رحيلي.. افتكريني بدعوة، وقولي: اللهم اغفر له وارحمه.',
    referenceFemale: 'النهاردة ذكرى رحيلي.. افتكرني بدعوة، وقول: اللهم اغفر لها وارحمها.',
    bothFemale: 'النهاردة ذكرى رحيلي.. افتكريني بدعوة، وقولي: اللهم اغفر لها وارحمها.',
    occasion: 'anniversary',
  },
  {
    id: 'r34',
    text: 'في اليوم ده من السنة، افكرني بالخير وادعيلي.. ربنا يجمعنا تاني في جنته.',
    addresseeFemale: 'في اليوم ده من السنة، افتكريني بالخير وادعيلي.. ربنا يجمعنا تاني في جنته.',
    occasion: 'anniversary',
  },
  {
    id: 'r35',
    text: 'وحشتك؟ ادعيلي.. يمكن دعوة منك تكون أجمل صلة بينّا بعد الفراق.',
  },
  {
    id: 'r36',
    text: 'لو افتكرت ضحكتي في يوم، افتكرني بدعوة حلوة كمان.',
    addresseeFemale: 'لو افتكرتي ضحكتي في يوم، افتكريني بدعوة حلوة كمان.',
  },
  {
    id: 'r37',
    text: 'أنا مش موجود جنبك زي زمان، بس لسه تقدر تبرّني بدعائك وصدقتك.',
    addresseeFemale: 'أنا مش موجود جنبك زي زمان، بس لسه تقدري تبرّيني بدعائك وصدقتك.',
    referenceFemale: 'أنا مش موجودة جنبك زي زمان، بس لسه تقدر تبرّني بدعائك وصدقتك.',
    bothFemale: 'أنا مش موجودة جنبك زي زمان، بس لسه تقدري تبرّيني بدعائك وصدقتك.',
  },
  {
    id: 'r38',
    text: 'قبل ما تنام النهاردة، افتكرني بدعوة.. ربنا يرحمني وينوّر قبري.',
    addresseeFemale: 'قبل ما تنامي النهاردة، افتكريني بدعوة.. ربنا يرحمني وينوّر قبري.',
  },
  {
    id: 'r39',
    text: 'صباح جديد عليك.. ابدأ يومك بدعوة للي غابوا عنك، وليا دعوة وسطهم.',
    addresseeFemale: 'صباح جديد عليكي.. ابدئي يومك بدعوة للي غابوا عنك، وليا دعوة وسطهم.',
  },
  {
    id: 'r40',
    text: 'لو كان بينّا يوم حلو، افتكره النهاردة وادعيلي.. ربنا يجمعنا على خير.',
    addresseeFemale: 'لو كان بينّا يوم حلو، افتكريه النهاردة وادعيلي.. ربنا يجمعنا على خير.',
  },
  {
    id: 'r41',
    text: 'يمكن مبقاش ليا صوت تسمعه، لكن لسه ليك دعوة تقدر تدعيهالي.',
    addresseeFemale: 'يمكن مبقاش ليا صوت تسمعيه، لكن لسه ليكي دعوة تقدري تدعيهالي.',
  },
  {
    id: 'r42',
    text: 'لو عملت خير النهاردة، انوي ثوابه ليا.. ربنا يتقبل منك ويغفرلي.',
    addresseeFemale: 'لو عملتي خير النهاردة، انوي ثوابه ليا.. ربنا يتقبل منك ويغفرلي.',
  },
  {
    id: 'r43',
    text: 'افتكرني بالخير، وسامحني لو زعلتك في يوم.. وادعيلي ربنا يرحمني.',
    addresseeFemale: 'افتكريني بالخير، وسامحيني لو زعلتك في يوم.. وادعيلي ربنا يرحمني.',
  },
  {
    id: 'r44',
    text: 'يا بختي بدعوة منك طالعة من القلب.. ربنا يتقبلها منك.',
  },
  {
    id: 'r45',
    text: 'كل اللي بطلبه منك النهاردة، إنك تفتكرني بين دعواتك.',
    addresseeFemale: 'كل اللي بطلبه منك النهاردة، إنك تفتكريني بين دعواتك.',
  },
  {
    id: 'r46',
    text: 'لو سمعت اسمي في يوم، قول: ربنا يرحمه ويغفرله.',
    addresseeFemale: 'لو سمعتي اسمي في يوم، قولي: ربنا يرحمه ويغفرله.',
    referenceFemale: 'لو سمعت اسمي في يوم، قول: ربنا يرحمها ويغفرلها.',
    bothFemale: 'لو سمعتي اسمي في يوم، قولي: ربنا يرحمها ويغفرلها.',
  },
  {
    id: 'r47',
    text: 'عدّى {days} على فراقنا.. ربنا يجعل كل دعوة منك رحمة ليا.',
  },
  {
    id: 'r48',
    text: 'في آخر يومك، قبل ما تغمض عينيك، متنساش تدعيلي.',
    addresseeFemale: 'في آخر يومك، قبل ما تغمضي عينيكي، متنسيش تدعيلي.',
  },
  {
    id: 'r49',
    text: 'قول: اللهم اجعل قبره نورًا، ووحشته أُنسًا، وارزقه الفردوس الأعلى.',
    addresseeFemale: 'قولي: اللهم اجعل قبره نورًا، ووحشته أُنسًا، وارزقه الفردوس الأعلى.',
    referenceFemale: 'قول: اللهم اجعل قبرها نورًا، ووحشتها أُنسًا، وارزقها الفردوس الأعلى.',
    bothFemale: 'قولي: اللهم اجعل قبرها نورًا، ووحشتها أُنسًا، وارزقها الفردوس الأعلى.',
  },
  {
    id: 'r50',
    text: 'مهما عدّى على فراقنا، أتمنى أفضل في دعواتك.. ربنا يرحمني ويجمعنا في الجنة.',
    addresseeFemale: 'مهما عدّى على فراقنا، أتمنى أفضل في دعواتك.. ربنا يرحمني ويجمعنا في الجنة.',
  },
  {
    id: 'r51',
    text: 'في يوم الجمعة، افتكرني بدعوة: اللهم اغفر له وارحمه، واجعل الجنة داره.',
    addresseeFemale: 'في يوم الجمعة، افتكريني بدعوة: اللهم اغفر له وارحمه، واجعل الجنة داره.',
    referenceFemale: 'في يوم الجمعة، افتكرني بدعوة: اللهم اغفر لها وارحمها، واجعل الجنة دارها.',
    bothFemale: 'في يوم الجمعة، افتكريني بدعوة: اللهم اغفر لها وارحمها، واجعل الجنة دارها.',
    occasion: 'friday',
  },
  {
    id: 'r52',
    text: 'النهاردة يوم مختلف.. في ذكرى رحيلي، ادعيلي من قلبك، وافتكر كل خير كان بينّا.',
    addresseeFemale: 'النهاردة يوم مختلف.. في ذكرى رحيلي، ادعيلي من قلبك، وافتكري كل خير كان بينّا.',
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
