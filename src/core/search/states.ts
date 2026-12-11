/**
 * فهرس الحالات: خريطة مكتوبة بالإيد من حالة الشخص (بالعامية المصرية) إلى
 * الفصل اللي كلامه فعلاً بيجاوب الحالة دي، مع السطر اللي بيبرر الاختيار.
 * كل سطر متأكد منه في النص العربي، والترجمة الإنجليزية هي نفس الآية مش آية
 * تانية من نفس المزمور. لو مفيش ترجمة إنجليزية للسطر، بيتعرض بالعربي مع
 * ملاحظة على الشاشة.
 */

import { normalizeArabic } from './normalize';

export interface StateTarget {
  /** عنوان القسم زي ما هو في الأجبية. */
  section: string;
  /** السطر العربي من القسم اللي بيجاوب الحالة. */
  quote: string;
  /** نفس الآية بالإنجليزي، أو فاضي لو مفيش ترجمة ليها في النص. */
  quoteEn: string;
}

export interface StateEntry {
  id: string;
  label: { ar: string; en: string };
  /** كلمات الشخص بالعامية اللي بتشغّل الحالة. */
  cues: string[];
  /** نفس الكلمات بالإنجليزي، عشان الحالة تتلاقى في وضع الإنجليزي كمان. */
  cuesEn: string[];
  targets: StateTarget[];
}

export const STATES: StateEntry[] = [
  {
    id: 'weary',
    label: { ar: 'زهقان ومليت', en: 'Worn out' },
    cues: ['زهقان', 'زهقت', 'مليت', 'طفشان', 'مش لاقي معنى', 'مفيش فايدة'],
    cuesEn: ['worn out', 'exhausted', 'fed up', 'tired of it', 'nothing works', 'pointless'],
    targets: [
      { section: 'المزمور المائة والسادس والعشرون', quote: 'إن لم يبنِ الرب البيتَ فباطلًا تعب البناءون', quoteEn: 'Unless the Lord builds the house, those who build it have labored in vain.' },
      { section: 'المزمور المائة والرابع عشر', quote: 'ارجعي يا نفسي إلى موضع راحتكِ', quoteEn: 'Return to your resting place, O my soul, for the Lord has dealt bountifully with you.' },
    ],
  },
  {
    id: 'wronged',
    label: { ar: 'مضايق من حد ظلمني', en: 'Wronged by someone' },
    cues: ['مضايق', 'مظلوم', 'ظلمني', 'جرحني', 'ضايقني'],
    cuesEn: ['wronged', 'unjust', 'treated unfairly', 'hurt me', 'they hurt me', 'against me unfairly'],
    targets: [
      { section: 'المزمور الثاني والأربعون', quote: 'احكم لي يا رب وانتقم لمظلمتي', quoteEn: 'Judge me, O Lord, and avenge my case, against an impure nation: You shall deliver me from the unjust and crafty man.' },
      { section: 'المزمور الثالث', quote: 'كثيرون قاموا علي', quoteEn: 'O Lord, why have they who afflict me multiplied? Many have risen up upon me.' },
    ],
  },
  {
    id: 'afraid',
    label: { ar: 'خايف', en: 'Afraid' },
    cues: ['خايف', 'خوف', 'مرعوب', 'رعب', 'خايفة'],
    cuesEn: ['afraid', 'scared', 'terrified', 'fear', 'frightened'],
    targets: [
      { section: 'المزمور السادس والعشرون', quote: 'الرب نوري وخلاصي ممن أخاف', quoteEn: 'The Lord is my light and my salvation; whom will I fear? The Lord is the defender of my life; of whom will I be afraid?' },
      { section: 'المزمور الخامس والأربعون', quote: 'إلهنا ملجأنا وقوتنا، ومعيننا في شدائدنا التي أصابتنا جدا', quoteEn: 'God is our refuge and our strength; He is our help in the afflictions that have come heavily upon us.' },
    ],
  },
  {
    id: 'anxious',
    label: { ar: 'قلقان', en: 'Anxious' },
    cues: ['قلقان', 'قلق', 'مضطرب', 'متوتر', 'مش مرتاح'],
    cuesEn: ['anxious', 'worried', 'nervous', 'uneasy', 'on edge', 'restless'],
    targets: [
      { section: 'التحليل', quote: 'بغير خوف ولا اضطراب', quoteEn: 'Yes, Lord, grant us in that Hour to be without fear, anxiety or condemnation; and do not judge us according to our many iniquities.' },
      { section: 'من المزمور المائة والثامن عشر (٢١)', quote: 'من أقوالك جزع قلبي', quoteEn: 'Princes persecuted me without a cause, my heart was afraid of Your words.' },
    ],
  },
  {
    id: 'sad',
    label: { ar: 'حزين وزعلان', en: 'Sad' },
    cues: ['حزين', 'زعلان', 'زعل', 'مكتئب', 'مخنوق', 'دموعي'],
    cuesEn: ['sad', 'unhappy', 'depressed', 'heartbroken', 'crying', 'grief', 'miserable'],
    targets: [
      { section: 'المزمور الثاني والأربعون', quote: 'لماذا أنت حزينة يا نفسي', quoteEn: 'Why are you sad, O my soul? and why do you trouble me? Hope in God; for I will give thanks to Him.' },
      { section: 'المزمور المائة والرابع عشر', quote: 'وعيني من الدموع', quoteEn: 'He has delivered my soul from death, my eyes from tears, and my feet from falling.' },
    ],
  },
  {
    id: 'lonely',
    label: { ar: 'حاسس إني وحيد', en: 'Lonely' },
    cues: ['وحيد', 'لوحدي', 'وحدي', 'متروك', 'محدش معايا', 'محدش فاهمني'],
    cuesEn: ['lonely', 'alone', 'by myself', 'abandoned', 'no one with me', 'nobody understands me', 'no one understands'],
    targets: [
      { section: 'المزمور الثاني والعشرون', quote: 'لأنك أنت معي', quoteEn: 'Even if I walk in the midst of the shadow of death, I shall not fear evil things, for You are with me: Your rod and Your staff, these comfort me.' },
      { section: 'المزمور الرابع والعشرون', quote: 'لأني ابن وحيد وفقير', quoteEn: 'Look upon me, and have mercy on me; for I am an only child and poor.' },
    ],
  },
  {
    id: 'tired',
    label: { ar: 'تعبان', en: 'Tired' },
    cues: ['تعبان', 'تعبت', 'مجهد', 'عيا', 'مش قادر أكمل'],
    cuesEn: ['tired', 'exhausted', 'drained', 'worn down', 'burnt out', 'burned out'],
    targets: [
      { section: 'المزمور السادس', quote: 'تعبت في تنهدي', quoteEn: 'I became wearied in my groaning; I shall wash my bed every night; I shall wet my couch with my tears.' },
      { section: 'القطع', quote: 'بعين متحننة يا رب انظر إلى ضعفى', quoteEn: '(1) With a compassionate eye, O Lord, look at my weakness, for shortly my life will end, and in my deeds I shall have no salvation.' },
    ],
  },
  {
    id: 'cant-pray',
    label: { ar: 'مش قادر أصلي', en: 'Cannot pray' },
    cues: ['مش قادر اصلي', 'مش قادر أصلي', 'مش عارف اصلي', 'مش عارف أصلي', 'صعبان عليا اصلي'],
    cuesEn: ['can\'t pray', 'cant pray', 'cannot pray', 'hard to pray', 'don\'t know how to pray', 'dont know how to pray'],
    targets: [
      { section: 'القطع', quote: 'بعين متحننة يا رب انظر إلى ضعفى', quoteEn: '(1) With a compassionate eye, O Lord, look at my weakness, for shortly my life will end, and in my deeds I shall have no salvation.' },
      { section: 'المزمور الخمسون', quote: 'ارحمني يا الله كعظيم رحمتك', quoteEn: 'Have mercy upon me, O God, according to Your great mercy; and according to the multitude of Your compassions blot out my iniquity.' },
    ],
  },
  {
    id: 'cant-sleep',
    label: { ar: 'مش قادر أنام', en: 'Cannot sleep' },
    cues: ['مش قادر انام', 'مش قادر أنام', 'سهران', 'مش نايم', 'الليل طويل'],
    cuesEn: ['can\'t sleep', 'cant sleep', 'cannot sleep', 'insomnia', 'awake all night', 'lying awake'],
    targets: [
      { section: 'المزمور السادس', quote: 'أبل فراشي', quoteEn: 'I became wearied in my groaning; I shall wash my bed every night; I shall wet my couch with my tears.' },
      { section: 'المزمور المائة والثاني والأربعون', quote: 'أنصت إلى طلبتي', quoteEn: 'O Lord, hear my prayer: give ear to my supplication in Your truth; hearken to me in Your justice.' },
    ],
  },
  {
    id: 'guilt',
    label: { ar: 'حاسس بالذنب', en: 'Guilt' },
    cues: ['ذنب', 'ذنبي', 'حاسس بالذنب', 'غلطت', 'خطيت', 'خطية', 'مكسوف'],
    cuesEn: ['guilty', 'guilt', 'i sinned', 'i did wrong', 'ashamed', 'my sin', 'i feel guilty'],
    targets: [
      { section: 'المزمور الخمسون', quote: 'اغسلني كثيرا من إثمي', quoteEn: 'Wash me thoroughly from my iniquity' },
      { section: 'المزمور الخمسون', quote: 'ومن خطيتي طهرني', quoteEn: 'Cleanse me from my sin.' },
    ],
  },
  {
    id: 'repent',
    label: { ar: 'عايز أتوب', en: 'Want to repent' },
    cues: ['اتوب', 'أتوب', 'توبة', 'ارجع لربنا', 'ندمان'],
    cuesEn: ['repent', 'repentance', 'want to repent', 'turn back to God', 'sorry for my sin'],
    targets: [
      { section: 'القطع', quote: 'هوذا أنا عتيد أن أقف أمام الديان العادل', quoteEn: '(1) Behold, I am about to stand before the Just Judge terrified and trembling because of my many sins.' },
      { section: 'المزمور الخمسون', quote: 'ومن خطيتي طهرني', quoteEn: 'Wash me thoroughly from my iniquity, and cleanse me from my sin.' },
    ],
  },
  {
    id: 'meaningless',
    label: { ar: 'مش لاقي معنى', en: 'No meaning' },
    cues: ['مش لاقي معنى', 'مفيش معنى', 'باطل', 'حياتي فاضية', 'مليت من كل حاجة'],
    cuesEn: ['no meaning', 'meaningless', 'empty', 'my life is empty', 'nothing matters'],
    targets: [
      { section: 'المزمور المائة والسادس والعشرون', quote: 'باطلًا تعب البناءون', quoteEn: 'Unless the Lord builds the house, those who build it have labored in vain.' },
      { section: 'المزمور المائة والثلاثون', quote: 'لم أسلك في العظائم', quoteEn: 'O Lord, my heart was not exalted, neither have my eyes been haughtily raised: neither have I walked in great matters, nor in wonders greater than me.' },
    ],
  },
  {
    id: 'rest',
    label: { ar: 'محتاج راحة', en: 'Need rest' },
    cues: ['محتاج راحة', 'محتاج ارتاح', 'محتاج أرتاح', 'مرهق', 'محتاج سكون'],
    cuesEn: ['need rest', 'need a break', 'need to rest', 'let me rest', 'need quiet'],
    targets: [
      { section: 'المزمور الثاني والعشرون', quote: 'إلى ماء الراحة يوردني', quoteEn: 'In a place of green pasture, there He has made me dwell: by the water of rest, He has tended me.' },
      { section: 'المزمور المائة والرابع عشر', quote: 'ارجعي يا نفسي إلى موضع راحتكِ', quoteEn: 'Return to your resting place, O my soul, for the Lord has dealt bountifully with you.' },
    ],
  },
  {
    id: 'strength',
    label: { ar: 'محتاج قوة', en: 'Need strength' },
    cues: ['محتاج قوة', 'ضعيف', 'مش قادر', 'محتاج اتشجع', 'محتاج أتشجع'],
    cuesEn: ['need strength', 'weak', 'can\'t go on', 'cant go on', 'need courage', 'give me strength'],
    targets: [
      { section: 'المزمور الخامس والأربعون', quote: 'إلهنا ملجأنا وقوتنا', quoteEn: 'God is our refuge and our strength; He is our help in the afflictions that have come heavily upon us.' },
      { section: 'المزمور الخامس والعشرون', quote: 'وعلى الرب توكلت فلا أضعف', quoteEn: 'Judge me, O Lord; for I have walked in my innocence: and trusted in the Lord, I shall not be weakened.' },
    ],
  },
  {
    id: 'reassure',
    label: { ar: 'محتاج أطمن', en: 'Need reassurance' },
    cues: ['محتاج اطمن', 'محتاج أطمن', 'خايف من بكرة', 'مش مطمن', 'محتاج طمانينة', 'محتاج سلام', 'محتاج هدوء', 'محتاج سكينه', 'محتاج سكينة', 'عايز سلام'],
    cuesEn: ['reassurance', 'reassure me', 'need peace', 'not at peace', 'worried about tomorrow', 'need calm', 'peace of mind'],
    targets: [
      { section: 'المزمور الثاني والأربعون', quote: 'توكلي على الله', quoteEn: 'Why are you sad, O my soul? and why do you trouble me? Hope in God; for I will give thanks to Him.' },
      { section: 'المزمور المائة والرابع والعشرون', quote: 'المتوكلون على الرب مثل جبل صهيون لا يتزعزع', quoteEn: 'Those who trust in the Lord are as Mount Zion: he who dwells in Jerusalem shall never be moved.' },
    ],
  },
  {
    id: 'thankful',
    label: { ar: 'شاكر وممتن', en: 'Thankful' },
    cues: ['شاكر', 'ممتن', 'الحمد لله', 'ربنا حنين عليا'],
    cuesEn: ['thankful', 'grateful', 'thank god', 'blessed'],
    targets: [
      { section: 'صلاة الشكر', quote: 'نشكرك', quoteEn: 'We thank You for every condition, concerning every condition, and in every condition, for You have covered us, helped us, guarded us, accepted us unto You, spared us, supported us, and brought us to this hour.' },
      { section: 'المزمور المائة والخامس والأربعون', quote: 'أسبح الرب في حياتي', quoteEn: 'I will sing praises to my God as long as I exist.' },
    ],
  },
  {
    id: 'happy',
    label: { ar: 'فرحان', en: 'Happy' },
    cues: ['فرحان', 'مبسوط', 'سعيد', 'فرح'],
    cuesEn: ['happy', 'glad', 'joyful', 'joy'],
    targets: [
      { section: 'المزمور الخامس عشر', quote: 'تملأني فرحا مع وجهك', quoteEn: 'You have made known to me the ways of life; You will fill me with joy with Your face: delight is in Your right hand forever.' },
      { section: 'المزمور التاسع والعشرون', quote: 'في العشاء يحل البكاء، وفى الصباح السرور', quoteEn: 'For anger is in His wrath, but life in His favor: weeping shall be for the evening, but joy shall be in the morning.' },
    ],
  },
  {
    id: 'protect',
    label: { ar: 'محتاج حماية', en: 'Need protection' },
    cues: ['محتاج حماية', 'يحميني', 'محتاج حمايه', 'خايف على نفسي', 'محتاج ستر'],
    cuesEn: ['protection', 'protect me', 'keep me safe', 'afraid for myself', 'cover me'],
    targets: [
      { section: 'المزمور الستون', quote: 'أستظل بستر جناحيك', quoteEn: 'I shall dwell in Your dwelling place forever; I shall be sheltered under the shadow of Your wings.' },
      { section: 'المزمور المائة والعشرون', quote: 'رفعت عيني إلى الجبال', quoteEn: 'I lifted up my eyes to the mountains, from where my help shall come.' },
    ],
  },
  {
    id: 'guide',
    label: { ar: 'محتار ومحتاج إرشاد', en: 'Need guidance' },
    cues: ['محتار', 'محتاج ارشاد', 'محتاج إرشاد', 'مش عارف اقرر', 'مش عارف أقرر', 'محتاج هداية'],
    cuesEn: ['guidance', 'lost', 'confused', 'can\'t decide', 'cant decide', 'need direction'],
    targets: [
      { section: 'المزمور الرابع والعشرون', quote: 'أظهر لي يا رب طرقك، وعلمني سبلك', quoteEn: 'Show me Your ways, O Lord; and teach me Your paths.' },
      { section: 'من المزمور المائة والثامن عشر (٤)', quote: 'علمني حقوقك، وطريق عدلك فهمني', quoteEn: 'Instruct me in Your ordinances, and make known to me the way of Your righteousness.' },
    ],
  },
  {
    id: 'patience',
    label: { ar: 'محتاج صبر', en: 'Need patience' },
    cues: ['محتاج صبر', 'مش قادر استني', 'مش قادر أستنى', 'طويل بالي', 'مستني'],
    cuesEn: ['patience', 'can\'t wait', 'cant wait', 'waiting', 'impatient'],
    targets: [
      { section: 'من المزمور المائة والثامن عشر (١١)', quote: 'كلت عيناي من انتظار', quoteEn: 'My eyes failed in waiting for Your word, saying, “When will You comfort me?”' },
      { section: 'المزمور المائة والثلاثون', quote: 'لم أسلك في العظائم', quoteEn: 'O Lord, my heart was not exalted, neither have my eyes been haughtily raised: neither have I walked in great matters, nor in wonders greater than me.' },
    ],
  },
  {
    id: 'death',
    label: { ar: 'خايف من الموت', en: 'Fear of death' },
    cues: ['خايف من الموت', 'الموت', 'خايف اموت', 'خايف أموت'],
    cuesEn: ['fear of death', 'afraid to die', 'death'],
    targets: [
      { section: 'المزمور الثاني والعشرون', quote: 'إن سلكت في وسط ظلال الموت فلا أخاف شرا', quoteEn: 'Even if I walk in the midst of the shadow of death, I shall not fear evil things, for You are with me: Your rod and Your staff, these comfort me.' },
      { section: 'المزمور المائة والرابع عشر', quote: 'أنقذ نفسي من الموت', quoteEn: 'He has delivered my soul from death, my eyes from tears, and my feet from falling.' },
    ],
  },
  {
    id: 'angry',
    label: { ar: 'غضبان', en: 'Angry' },
    cues: ['غضبان', 'متعصب', 'عصبي', 'زعلان من ربنا', 'غضب'],
    cuesEn: ['angry', 'furious', 'mad', 'angry at god', 'rage'],
    targets: [
      { section: 'المزمور السادس', quote: 'لا تبكتني بغضبك', quoteEn: 'O Lord, do not rebuke me in Your anger, nor chasten me in Your wrath.' },
      { section: 'المزمور الرابع والثمانون', quote: 'رجعتَ عن سخط غضبك', quoteEn: 'You have dissolved all Your wrath: You have turned from the wrath of Your anger.' },
    ],
  },
  {
    id: 'people-against',
    label: { ar: 'الناس ضدي', en: 'People against me' },
    cues: ['الناس ضدي', 'بيحسدوني', 'حاسدني', 'كل الناس ضدي', 'بيتكلموا عليا'],
    cuesEn: ['people against me', 'they envy me', 'everyone is against me', 'they talk about me'],
    targets: [
      { section: 'المزمور الثالث', quote: 'كثيرون قاموا علي', quoteEn: 'O Lord, why have they who afflict me multiplied? Many have risen up upon me.' },
      { section: 'المزمور المائة والثالث والعشرون', quote: 'عندما قام الناس علينا', quoteEn: 'If it had not been that the Lord is among us, let Israel say; if it had not been that the Lord is among us when men rose up against us, then they would have swallowed us up alive, when their wrath was kindled against us.' },
    ],
  },
  {
    id: 'remember',
    label: { ar: 'محتاج أفتكر ربنا', en: 'Need to remember God' },
    cues: ['محتاج افتكر ربنا', 'محتاج أفتكر ربنا', 'بعيد عن ربنا', 'نسيت ربنا', 'حاسس إني بعيد'],
    cuesEn: ['remember god', 'far from god', 'i forgot god', 'distant from god'],
    targets: [
      { section: 'المزمور الرابع والعشرون', quote: 'إليك يا رب رفعت نفسي', quoteEn: 'To You, O Lord, I have lifted up my soul.' },
      { section: 'المزمور التاسع والعشرون', quote: 'اعترفوا لذكر قدسه', quoteEn: 'Sing to the Lord, all you His saints, and confess the remembrance of His holiness.' },
    ],
  },
  {
    id: 'dry',
    label: { ar: 'جاف ومش حاسس بحاجة', en: 'Dry and numb' },
    cues: ['جاف', 'مش حاسس بحاجة', 'قليبى قاسي', 'قلبي قاسي', 'مش حاسس بحاجه'],
    cuesEn: ['dry', 'numb', 'i feel nothing', 'hard heart', 'cold heart'],
    targets: [
      { section: 'القطع', quote: 'أعطني يا رب ينابيع دموع كثيرة', quoteEn: '(1) Give me, O Lord, many fountains of tears, as You gave, in the past, the sinful woman.' },
      { section: 'المزمور الخمسون', quote: 'ارحمني يا الله كعظيم رحمتك', quoteEn: 'Have mercy upon me, O God, according to Your great mercy; and according to the multitude of Your compassions blot out my iniquity.' },
    ],
  },
  {
    id: 'forgive-me',
    label: { ar: 'محتاج ربنا يسامحني', en: 'Need forgiveness' },
    cues: ['يسامحني', 'سامحني', 'مغفرة', 'غفران', 'محتاج اغفر لنفسي', 'محتاج أغفر لنفسي'],
    cuesEn: ['forgive me', 'forgiveness', 'mercy', 'forgive myself'],
    targets: [
      { section: 'الثلاث تقديسات', quote: 'يا رب اغفر لنا خطايانا', quoteEn: 'O Lord, forgive us our sins.' },
      { section: 'المزمور الخمسون', quote: 'ومن خطيتي طهرني', quoteEn: 'Wash me thoroughly from my iniquity, and cleanse me from my sin.' },
    ],
  },
  {
    id: 'praise',
    label: { ar: 'عايز أسبح', en: 'Want to praise' },
    cues: ['اسبح', 'أسبح', 'تسبيح', 'احمد ربنا', 'أحمد ربنا', 'هلليلويا'],
    cuesEn: ['praise', 'want to praise', 'hallelujah', 'glorify'],
    targets: [
      { section: 'المزمور المائة والخامس والأربعون', quote: 'سبحي يا نفسي الرب', quoteEn: 'I will sing praises to my God as long as I exist.' },
      { section: 'المزمور الخامس والتسعون', quote: 'سبحوا الرب تسبيحًا جديدًا', quoteEn: 'Sing to the Lord a new song; sing to the Lord, all the earth.' },
    ],
  },
  {
    id: 'self-blame',
    label: { ar: 'متضايق من نفسي', en: 'Angry at myself' },
    cues: ['متضايق من نفسي', 'مضايق من نفسي', 'زعلان من نفسي', 'حاسس إني فاشل', 'حاسس اني فاشل'],
    cuesEn: ['angry at myself', 'hate myself', 'i am a failure', 'disappointed in myself'],
    targets: [
      { section: 'القطع', quote: 'لكل إثم بحرص ونشاط فعلتُ', quoteEn: '(3) Every iniquity I did with prudence and activity, and every sin I committed with eagerness and diligence, and of all torment and judgement I am worthy.' },
      { section: 'من المزمور المائة والثامن عشر (٢٠)', quote: 'انظر إلى مذلتي', quoteEn: 'Look upon my humiliation, and save me: for I have not forgotten Your law.' },
    ],
  },
  {
    id: 'future',
    label: { ar: 'خايف من المستقبل', en: 'Worried about the future' },
    cues: ['خايف من المستقبل', 'خايف من بكرة', 'مش عارف بكرة فيها ايه', 'مش عارف بكرة فيها إيه'],
    cuesEn: ['worried about the future', 'afraid of the future', 'what will happen tomorrow', 'afraid of tomorrow'],
    targets: [
      { section: 'المزمور المائة والسادس والعشرون', quote: 'وإن لم يحرس الرب المدينة فباطلًا سهر الحراس', quoteEn: 'Unless the Lord builds the house, those who build it have labored in vain.' },
      { section: 'طلبة تصلى آخر كل ساعة', quote: 'سهل حياتنا، وأرشدنا إلى العمل بوصاياك', quoteEn: 'Ease our life and guide us to fulfill Your commandments.' },
    ],
  },
];

/** بيدوّر على أول حالة كلماتها موجودة في اللي كتبه الشخص. */
export function matchStatesForQuery(query: string): StateEntry[] {
  return matchStates(normalizeArabic(query));
}

function matchStates(normalizedQuery: string): StateEntry[] {
  if (normalizedQuery.trim().length < 3) return [];
  const padded = ` ${normalizedQuery} `;
  // Same words typed in English, compared as whole words so "sin" does not
  // fire on "since" and "guilt" still needs "guilty" listed beside it.
  const lower = ` ${normalizedQuery
    .toLowerCase()
    .replace(/[^a-z0-9'\u0600-\u06ff ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()} `;
  return STATES.filter((entry) => {
    if (lower.includes(` ${entry.label.en.toLowerCase()} `)) return true;
    if (entry.cuesEn.some((cue) => lower.includes(` ${cue} `))) return true;
    return entry.cues.some((cue) => {
      const normalized = normalizeArabic(cue);
      if (!normalized) return false;
      return padded.includes(` ${normalized} `) || normalizedQuery.includes(normalized);
    });
  }).slice(0, 2);
}

/** هل اللي كتبه هو نفسه اسم الحالة؟ عشان ما نكررش نفس الكلمة مرتين. */
export function isExactStateName(query: string, entry: StateEntry): boolean {
  return normalizeArabic(query).trim() === normalizeArabic(entry.label.ar).trim();
}

/** السطر اللي بيتعرض، باللغة المطلوبة. بيرجع '' لو مفيش ترجمة. */
export function stateLine(target: StateTarget, language: 'ar' | 'en'): string {
  return language === 'ar' ? target.quote : target.quoteEn;
}
