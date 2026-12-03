import fullRawData from './shatibiyyahFull.json';
import { SHATIBIYYAH_CHAPTERS as CURATED_BASE } from './chapters';
import {
  Chapter,
  ChapterCategory,
  PoemVerse,
  VerseSymbolTag,
} from './types';

interface RawShatibiyyahJson {
  verses: [string, string][];
  sections: { t: string; f: number }[];
}

const rawData = fullRawData as RawShatibiyyahJson;

// Normalize Arabic diacritics for accurate matching and search
export function stripArabicDiacritics(input: string): string {
  return input
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
}

const EXPLICIT_PATTERNS: { pattern: RegExp; symbol: string; represents: string; category: 'صريح' | 'جماعي' }[] = [
  { pattern: /\bنافع/, symbol: 'نافع', represents: 'الإمام نافع المدني (أ)', category: 'صريح' },
  { pattern: /\bقالون/, symbol: 'قالون', represents: 'قالون عن نافع (ب)', category: 'صريح' },
  { pattern: /\bورش/, symbol: 'ورش', represents: 'ورش عن نافع (ج)', category: 'صريح' },
  { pattern: /ابن\s+كثير|المكي/, symbol: 'ابن كثير', represents: 'الإمام ابن كثير المكي (د)', category: 'صريح' },
  { pattern: /\bالبزي|\bبزي/, symbol: 'البزي', represents: 'البزي عن ابن كثير (هـ)', category: 'صريح' },
  { pattern: /\bقنبل/, symbol: 'قنبل', represents: 'قنبل عن ابن كثير (ز)', category: 'صريح' },
  { pattern: /ابو\s+عمرو|البصري/, symbol: 'أبو عمرو', represents: 'الإمام أبو عمرو البصري (ح)', category: 'صريح' },
  { pattern: /\bالدوري|\bدوري/, symbol: 'الدوري', represents: 'الإمام الدوري (ط عن أبي عمرو / ت عن الكسائي)', category: 'صريح' },
  { pattern: /\bالسوسي|\bسوسي/, symbol: 'السوسي', represents: 'السوسي عن أبي عمرو (ي)', category: 'صريح' },
  { pattern: /ابن\s+عامر|الشامي/, symbol: 'ابن عامر', represents: 'الإمام ابن عامر الشامي (ك)', category: 'صريح' },
  { pattern: /\bهشام/, symbol: 'هشام', represents: 'هشام عن ابن عامر (ل)', category: 'صريح' },
  { pattern: /ابن\s+ذكوان/, symbol: 'ابن ذكوان', represents: 'ابن ذكوان عن ابن عامر (م)', category: 'صريح' },
  { pattern: /\bعاصم/, symbol: 'عاصم', represents: 'الإمام عاصم الكوفي (ن)', category: 'صريح' },
  { pattern: /\bشعبه/, symbol: 'شعبة', represents: 'شعبة عن عاصم (ص)', category: 'صريح' },
  { pattern: /\bحفص/, symbol: 'حفص', represents: 'حفص عن عاصم (ع)', category: 'صريح' },
  { pattern: /\bحمزه/, symbol: 'حمزة', represents: 'الإمام حمزة الكوفي (ف)', category: 'صريح' },
  { pattern: /\bخلف/, symbol: 'خلف', represents: 'خلف عن حمزة (ض)', category: 'صريح' },
  { pattern: /\bخلاد/, symbol: 'خلاد', represents: 'خلاد عن حمزة (ق)', category: 'صريح' },
  { pattern: /\bالكسائي|\bكسائي/, symbol: 'الكسائي', represents: 'الإمام الكسائي الكوفي (ر)', category: 'صريح' },
  { pattern: /\bالكوفي|\bكوف/, symbol: 'كوفي', represents: 'الكوفيون الثلاثة: عاصم وحمزة والكسائي (ث)', category: 'جماعي' },
  { pattern: /\bسما\b/, symbol: 'سما', represents: 'نافع + ابن كثير + أبو عمرو البصري', category: 'جماعي' },
  { pattern: /\bعم\b/, symbol: 'عمّ', represents: 'نافع المدني + ابن عامر الشامي', category: 'جماعي' },
  { pattern: /\bحق\b/, symbol: 'حقّ', represents: 'ابن كثير المكي + أبو عمرو البصري', category: 'جماعي' },
  { pattern: /\bنفر\b/, symbol: 'نفر', represents: 'ابن كثير + أبو عمرو + ابن عامر الشامي', category: 'جماعي' },
  { pattern: /\bحرمي/, symbol: 'حرميّ', represents: 'أهل الحرمين: نافع المدني + ابن كثير المكي', category: 'جماعي' },
  { pattern: /\bحصن\b/, symbol: 'حصن', represents: 'نافع المدني + الكوفيون الثلاثة', category: 'جماعي' },
  { pattern: /\bصحبه\b/, symbol: 'صُحبة', represents: 'حمزة + الكسائي + شعبة عن عاصم', category: 'جماعي' },
  { pattern: /\bصحاب\b/, symbol: 'صِحاب', represents: 'حمزة + الكسائي + حفص عن عاصم', category: 'جماعي' },
];

export function detectSymbolsInVerse(sadr: string, ajuz: string): VerseSymbolTag[] {
  const clean = stripArabicDiacritics(`${sadr} ${ajuz}`);
  const found: VerseSymbolTag[] = [];
  const seen = new Set<string>();

  for (const item of EXPLICIT_PATTERNS) {
    if (item.pattern.test(clean) && !seen.has(item.symbol)) {
      seen.add(item.symbol);
      found.push({
        symbol: item.symbol,
        represents: item.represents,
        category: item.category,
      });
    }
  }
  return found;
}

const SHATIBIYYAH_TERMS: { pattern: RegExp; term: string; meaning: string }[] = [
  { pattern: /ادغام|ادغم|مدغم/, term: 'الإدغام', meaning: 'إدخال الحرف الأول في الثاني بحيث يصيران حرفاً واحداً مشدداً (وضده الإظهار).' },
  { pattern: /اظهار|اظهر/, term: 'الإظهار', meaning: 'نطق كل حرف من مخرجه واضحاً من غير إدغام (وضده الإدغام).' },
  { pattern: /امال|امله|اضجاع|اضجع/, term: 'الإمالة / الإضجاع', meaning: 'تقريب الفتحة نحو الكسرة والألف نحو الياء (وضده الفتح الخالص).' },
  { pattern: /تقليل|قلل|بين بين/, term: 'التقليل (بين بين)', meaning: 'نطق الألف في درجة وسطى لطيفة بين الفتح الخالص والإمالة الكبرى.' },
  { pattern: /الفتح|افتح|فتح/, term: 'الفتح', meaning: 'قراءة الحرف بالفتح (وضده في الإمالة: الإمالة، وفي الحركات: الكسر أو الضم بحسب السياق).' },
  { pattern: /الضم|ضم|اضمم/, term: 'الضم', meaning: 'تحريك الحرف بالضمة (وضده الفتح أو الكسر بحسب القيد).' },
  { pattern: /الكسر|كسر|اكسر/, term: 'الكسر', meaning: 'تحريك الحرف بالكسرة (وضده الفتح عند الإطلاق في اصطلاح الشاطبي).' },
  { pattern: /الاسكان|اسكن|سكن|ساكن/, term: 'الإسكان', meaning: 'نطق الحرف ساكناً بلا حركة (وضده التحريك بالفتح عند الإطلاق).' },
  { pattern: /التثقيل|ثقل|شدد|تشديد/, term: 'التثقيل (التشديد)', meaning: 'قراءة الحرف مشدداً بالتضعيف (وضده التخفيف).' },
  { pattern: /التخفيف|خفف|خف/, term: 'التخفيف', meaning: 'قراءة الحرف مخففاً بلا تشديد (وضده التثقيل/التشديد).' },
  { pattern: /الرفع|ارفع|رفع/, term: 'الرفع', meaning: 'قراءة الكلمة مرفوعة إعرابياً (وضده النصب عند الإطلاق).' },
  { pattern: /النصب|انصب|نصب/, term: 'النصب', meaning: 'قراءة الكلمة منصوبة إعرابياً (وضده الرفع أو الخفض).' },
  { pattern: /الخفض|اخفض|جر/, term: 'الخفض (الجر)', meaning: 'قراءة الكلمة مجرورة بالكسرة.' },
  { pattern: /المد|مد|اشبع/, term: 'المد', meaning: 'إطالة الصوت بحرف المد (وضده القصر بمقدار حركتين).' },
  { pattern: /القصر|اقصر|قصر/, term: 'القصر', meaning: 'إثبات حرف المد بمقدار حركتين فقط دون زيادة (وضده المد).' },
  { pattern: /التسهيل|سهل/, term: 'التسهيل', meaning: 'النطق بالهمزة بين الهمزة وحرف المد المجانس لحركتها بسلاسة دون تحقيق قاسٍ.' },
  { pattern: /الابدال|ابدل|بدل/, term: 'الإبدال', meaning: 'قلب الهمزة حرف مدّ مجانساً لحركة ما قبلها (ألفاً أو واواً أو ياءً).' },
  { pattern: /الادخال|ادخل/, term: 'الإدخال', meaning: 'إدخال ألف فاصلة بمقدار حركتين بين الهمزتين للتخفيف.' },
  { pattern: /النقل|انقل/, term: 'النقل', meaning: 'نقل حركة الهمزة إلى الحرف الساكن الصحيح قبلها مع حذف الهمزة.' },
  { pattern: /الصلة|صل|وصل/, term: 'الصلة', meaning: 'إشباع حركة ميم الجمع أو هاء الكناية لتتولد منها واو أو ياء مدّية.' },
  { pattern: /السكت|اسكت/, term: 'السكت', meaning: 'قطع الصوت زمناً يسيراً دون تنفّس بنية مواصلة القراءة.' },
  { pattern: /التذكير|ذكر/, term: 'التذكير', meaning: 'قراءة الفعل أو الضمير بصيغة المذكر (وضده التأنيث).' },
  { pattern: /التانيث|انث/, term: 'التأنيث', meaning: 'قراءة الفعل بصيغة المؤنث بالتاء (وضده التذكير).' },
  { pattern: /الغيب|غيب/, term: 'الغيب (الياء)', meaning: 'قراءة الفعل بياء الغائب مثل «يعملون» (وضده الخطاب بالتاء).' },
  { pattern: /الخطاب|خاطب/, term: 'الخطاب (التاء)', meaning: 'قراءة الفعل بتاء المخاطب مثل «تعملون» (وضده الغيب بالياء).' },
  { pattern: /الجمع|اجمع/, term: 'الجمع', meaning: 'قراءة اللفظ بصيغة الجمع (وضده التوحيد/الإفراد).' },
  { pattern: /التوحيد|وحد/, term: 'التوحيد (الإفراد)', meaning: 'قراءة اللفظ بصيغة المفرد (وضده الجمع).' },
  { pattern: /الوقف|قف/, term: 'الوقف', meaning: 'بيان كيفية النطق بالكلمة عند الوقوف عليها اختباراً أو اضطراراً.' },
];

function analyzeVerseLocally(
  sadr: string,
  ajuz: string,
  chapterTitle: string,
  category: ChapterCategory,
  detectedSymbols: VerseSymbolTag[]
): {
  simpleExplanation: string;
  practicalTakeaway: string;
  glossary: { term: string; meaning: string }[];
} {
  const clean = stripArabicDiacritics(`${sadr} ${ajuz}`);
  const glossary: { term: string; meaning: string }[] = [];
  for (const item of SHATIBIYYAH_TERMS) {
    if (item.pattern.test(clean) && glossary.length < 4) {
      glossary.push({ term: item.term, meaning: item.meaning });
    }
  }

  const cueNames = glossary.map((g) => g.term);
  const readerNames = detectedSymbols.map((s) => s.represents).slice(0, 3);

  const scopeLabel =
    category === 'farsh'
      ? `في فرش حروف ${chapterTitle}`
      : category === 'khatimah'
        ? `في ${chapterTitle}`
        : `في ${chapterTitle} من أصول الشاطبية`;

  const cuePart =
    cueNames.length > 0
      ? ` ويضبط فيه الناظم أحكام (${cueNames.join('، ')})`
      : ' ويبيّن فيه الإمام الشاطبي وجوه القراءة الصحيحة للكلمات المذكورة في البيت';

  const readerPart =
    readerNames.length > 0
      ? `، مع الإشارة الصريحة أو الجماعية إلى: ${readerNames.join(' · ')}.`
      : ' وفق منهج الشاطبية في ذكر القيد ثم رموز القراء ثم الواو الفاصلة.';

  const simpleExplanation = `يقرّر هذا البيت مسألة قرائية ${scopeLabel}${cuePart}${readerPart}`;

  const practicalTakeaway =
    detectedSymbols.length > 0
      ? 'طبّق القيد المذكور في البيت للقراء المشار إليهم في جدول الرموز، واقرأ لبقية القراء السبعة بضد القيد عند الإطلاق.'
      : 'تأمّل الكلمة القرآنية المذكورة في البيت مع مراعاة البيت السابق واللاحق، وتذكّر أن ما سكت عنه الناظم يُفهم بضده أو بالقاعدة العامة للباب.';

  return { simpleExplanation, practicalTakeaway, glossary };
}

// Map curated verse details by verse number so all our handcrafted explanations remain intact
const curatedVerseByNumber = new Map<number, PoemVerse>();
for (const ch of CURATED_BASE) {
  for (const v of ch.verses) {
    curatedVerseByNumber.set(v.number, { ...v, hasDetailedExplanation: true });
  }
}

// Map curated chapters by their starting verse number so they attach seamlessly to the real 78 sections
const curatedChapterByStartVerse = new Map<number, (typeof CURATED_BASE)[number]>([
  [1, CURATED_BASE[0]], // مقدمة الناظم
  [95, CURATED_BASE[1]], // باب الاستعاذة
  [100, CURATED_BASE[1]], // باب البسملة (shares curated richness cleanly below)
  [108, CURATED_BASE[2]], // سورة أم القرآن
  [116, CURATED_BASE[3]], // باب الإدغام الكبير
  [158, CURATED_BASE[4]], // باب هاء الكناية
  [168, CURATED_BASE[5]], // باب المد والقصر
  [183, CURATED_BASE[6]], // باب الهمزتين من كلمة
  [291, CURATED_BASE[7]], // باب الفتح والإمالة
]);

function getCategoryForStartVerse(startVerse: number): ChapterCategory {
  if (startVerse < 445) return 'usul';
  if (startVerse < 1121) return 'farsh';
  return 'khatimah';
}

function buildSectionSummaryText(title: string, category: ChapterCategory, startVerse: number, endVerse: number): {
  shortHook: string;
  storyTitle: string;
  storyIntro: string;
  scenes: { sceneTitle: string; narration: string; lessonCue: string }[];
  simplifiedSummary: string;
  keyPrinciples: string[];
} {
  const cleanTitle = stripArabicDiacritics(title);
  const count = endVerse - startVerse + 1;

  if (category === 'usul') {
    return {
      shortHook: `باب أصيل من أصول الشاطبية يضم ${count} بيتاً (الأبيات ${startVerse}–${endVerse}) يضبط قواعد الأداء المطّردة في القرآن الكريم.`,
      storyTitle: `حكاية ${title}`,
      storyIntro: `يقدّم الإمام الشاطبي في ${title} قاعدة صوتية وأدائية متكاملة تسري على مواضع متعددة في كتاب الله، وقد صاغها في ${count} بيتاً موزونة بدقة لتسهل على الطالب استحضار مذاهب القراء السبعة.`,
      scenes: [
        {
          sceneTitle: '1. موضع الباب في خريطة الأصول',
          narration: `يندرج ${title} ضمن أبواب الأصول في النصف الأول من منظومة حرز الأماني (من البيت ${startVerse} إلى البيت ${endVerse})، وهو يعالج قاعدة متكررة لا تقتصر على سورة واحدة بل تنطبق حيثما وُجد سببها في التلاوة.`,
          lessonCue: 'قواعد الأصول هي المفتاح الذهبي: إذا أتقنت الباب هنا استغنيت عن تكراره في مئات الآيات.',
        },
        {
          sceneTitle: '2. منهج الشاطبي في ترتيب الأبيات',
          narration: `يسير الشاطبي في هذا الباب على عادته البديعة: يذكر الأصل العام أولاً، ثم يبيّن مَن خالفه من الأئمة السبعة بالرموز الحرفية (أبج دهز...) أو الكلمية (سما، عمّ، نفر...)، ويختم كل مسألة بالواو الفاصلة.`,
          lessonCue: 'اضغط على أي بيت في تبويب «توضيح الأبيات» لقراءة شرحه التفصيلي وفك رموزه مع التشكيل الكامل.',
        },
      ],
      simplifiedSummary: `يتناول ${title} أحكام القراء السبعة في هذه المسألة الأصولية خلال ${count} بيتاً، ويمكنك استعراض جميع أبياته المشكولة وتوليد الشرح التفصيلي لكل بيت أو للباب كاملاً بضغطة زر.`,
      keyPrinciples: [
        `عدد أبيات هذا الباب ${count} بيتاً متتابعة (من البيت ${startVerse} إلى ${endVerse}).`,
        'كل ما يُذكر فيه من قواعد يطّرد في القرآن كله ما لم يُقيّد باستثناء.',
        'يمكنك الاستماع إلى إنشاد أي بيت بالصوت العربي الفصيح وقراءة شرحه الميسّر.',
      ],
    };
  }

  if (category === 'khatimah') {
    const isTakbir = cleanTitle.includes('التكبير');
    const isMakharij = cleanTitle.includes('مخارج');
    return {
      shortHook: isTakbir
        ? 'باب سنّة التكبير عند ختم القرآن من سورة الضحى إلى الناس على مذهب البزي عن ابن كثير.'
        : isMakharij
          ? 'خاتمة علمية جامعة لمخارج الحروف السبعة عشر وصفاتها التي لا غنى لكل قارئ عن إتقانها.'
          : 'مسك الختام في منظومة حرز الأماني: حمد الله وتاريخ إتمام النظم والدعاء لقارئ القصيدة وحافظها.',
      storyTitle: isTakbir
        ? 'حكاية التكبير عند ختم القرآن'
        : isMakharij
          ? 'خريطة مخارج الحروف وصفاتها'
          : 'مسك الختام: تمام 1173 بيتاً من حرز الأماني',
      storyIntro: isTakbir
        ? 'حين يقترب القارئ من ختم كتاب الله في قصار السور بدءاً من سورة الضحى، روى أهل مكة عن ابن كثير سنّة التكبير (الله أكبر) فرحاً بتمام الوحي وتوقيراً للقرآن.'
        : isMakharij
          ? 'قبل أن يودّع الإمام الشاطبي تلاميذه في آخر القصيدة، أهداهم خلاصة علم التجويد والأصوات: مخارج الحروف العربية وصفاتها المميزة، لتكون القراءة متقنة سنداً وأداءً.'
          : 'بعد رحلة عظيمة امتدت 1173 بيتاً من النظم المتقن، يختم الإمام الشاطبي قصيدته بحمد الله والصلاة على نبيه ﷺ وآله وصحبه، ويسأل الله أن ينفع بها كل طالب علم إلى يوم الدين.',
      scenes: [
        {
          sceneTitle: '1. روح هذا الباب ومقصده',
          narration: `يمتد ${title} من البيت ${startVerse} إلى البيت ${endVerse} (${count} بيتاً)، ويمثل التتويج العملي والروحي لرحلة تعلم القراءات السبع.`,
          lessonCue: 'استمع إلى أبيات الختام بإلقاء هادئ وتأمل أدب الإمام الشاطبي في ختام منظومته.',
        },
        {
          sceneTitle: '2. التطبيق العلمي للأبيات',
          narration: `تضم أبيات هذا الباب توجيهات واضحة وسهلة الحفظ؛ يمكنك تصفح كل بيت على حدة وطلب شرحه التفصيلي أو قصة الباب الموسّعة مباشرةً.`,
          lessonCue: 'أكمل قراءة الأبيات جميعها ثم اضغط «تحديد الفصل كمكتمل» لتوثيق ختمك للمنظومة.',
        },
      ],
      simplifiedSummary: `يضم ${title} الأبيات ${startVerse}–${endVerse} كاملةً ومشكولة، مع إمكانية الاستماع لكل بيت وطلب الشرح التفصيلي المفصّل.`,
      keyPrinciples: [
        `يمتد الباب من البيت ${startVerse} إلى البيت ${endVerse} (${count} بيتاً).`,
        'يتكامل مع أبواب الأصول والفرش ليكتمل حفظ وفهم متن الشاطبية كاملاً.',
      ],
    };
  }

  // Farsh al-Huruf (Surah chapter)
  return {
    shortHook: `فرش حروف ${title} (${count} بيتاً، الأبيات ${startVerse}–${endVerse}): جميع الكلمات القرآنية التي اختلف فيها القراء السبعة داخل السورة.`,
    storyTitle: `رحلة القراءات في ${title}`,
    storyIntro: `بعد أن أتقن الطالب قواعد الأصول العامة، ينتقل مع الإمام الشاطبي إلى «فرش الحروف» في ${title}؛ حيث يتوقف عند الكلمات الخاصة بهذه السورة التي تعددت فيها أوجه القراءة الصحيحة بما يثري المعنى والتدبر.`,
    scenes: [
      {
        sceneTitle: `1. كيف تقرأ فرش ${title} بسهولة؟`,
        narration: `رتّب الإمام الشاطبي أبيات ${title} (من البيت ${startVerse} إلى البيت ${endVerse}) بحسب ترتيب الآيات في المصحف الشريف، فيذكر الكلمة القرآنية ثم رموز من يقرؤها بوجه خاص، وما سكت عنه فيُفهم بضده أو بالقاعدة العامة.`,
        lessonCue: 'افتح مصحفك على هذه السورة وأنت تتصفح الأبيات لتلاحظ كل كلمة قرآنية في موضعها المباشر.',
      },
      {
        sceneTitle: '2. استخراج الرموز والشرح التفصيلي',
        narration: `تحتوي هذه السورة على ${count} بيتاً كاملاً بالتشكيل الدقيق؛ يمكنك الضغط على أي بيت لعرض شرحه الميسّر فوراً، أو الضغط على «توليد القصة والشرح التفصيلي لهذا الباب» للحصول على قصة تعليمية كاملة خاصة بفرش هذه السورة.`,
        lessonCue: 'تذكّر الواو الفاصلة: كل واو بعد رمز قارئ تعلن الانتقال إلى كلمة قرآنية جديدة في السورة.',
      },
    ],
    simplifiedSummary: `يجمع هذا الباب جميع أبيات فرش الحروف في ${title} (${count} بيتاً، من ${startVerse} إلى ${endVerse}) بالتشكيل الكامل مع الشرح التفاعلي لكل بيت.`,
    keyPrinciples: [
      `الأبيات مرتّبة وفق تسلسل آيات ${title} في المصحف.`,
      'الأحكام الأصولية العامة (كالمد والإمالة وصلة الميم) لا يعيدها الشاطبي هنا اكتفاءً بأبواب الأصول.',
      'اضغط على أي بيت في تبويب «توضيح الأبيات» لقراءة شرحه التفصيلي ومثاله القرآني.',
    ],
  };
}

// Build complete 78-chapter catalog covering ALL 1,173 verses with zero gaps
function buildFullShatibiyyahCatalog(): Chapter[] {
  // Filter out duplicate-start heading markers like [445] باب فرش الحروف (followed immediately by [445] سورة البقرة)
  const validSections = rawData.sections.filter((sec, idx, arr) => {
    const next = arr[idx + 1];
    return !(next && next.f === sec.f);
  });

  const chapters: Chapter[] = [];

  validSections.forEach((sec, idx) => {
    const startVerse = sec.f;
    const nextSec = validSections[idx + 1];
    const endVerse = nextSec ? nextSec.f - 1 : rawData.verses.length;
    const category = getCategoryForStartVerse(startVerse);
    const chapterNum = idx + 1;

    // Build all authentic vocalized verses for this chapter
    const verses: PoemVerse[] = [];
    for (let vNum = startVerse; vNum <= endVerse; vNum++) {
      const pair = rawData.verses[vNum - 1];
      if (!pair) continue;
      const [sadr, ajuz] = pair;
      const curated = curatedVerseByNumber.get(vNum);
      if (curated) {
        verses.push({
          ...curated,
          // Keep authentic fully vocalized text from the verified master JSON
          sadr,
          ajuz,
          hasDetailedExplanation: true,
        });
      } else {
        const detectedSymbols = detectSymbolsInVerse(sadr, ajuz);
        const localAnalysis = analyzeVerseLocally(
          sadr,
          ajuz,
          sec.t,
          category,
          detectedSymbols
        );
        verses.push({
          number: vNum,
          sadr,
          ajuz,
          simpleExplanation: localAnalysis.simpleExplanation,
          practicalTakeaway: localAnalysis.practicalTakeaway,
          glossary: localAnalysis.glossary,
          symbolsInVerse: detectedSymbols,
          hasDetailedExplanation: false,
        });
      }
    }

    const curatedBase = curatedChapterByStartVerse.get(startVerse);
    const isDistinctCurated =
      curatedBase &&
      !(startVerse === 100); // Give باب البسملة its own clean title while keeping curated details

    const fallbackText = buildSectionSummaryText(sec.t, category, startVerse, endVerse);
    const estMinutes = Math.max(2, Math.min(18, Math.ceil(verses.length / 6)));

    if (isDistinctCurated && curatedBase) {
      chapters.push({
        id: `bab-${chapterNum}`,
        number: chapterNum,
        category,
        title: curatedBase.title,
        classicalBab: sec.t,
        startVerse,
        endVerse,
        verseRange: `الأبيات ${startVerse} – ${endVerse}`,
        readingTime: `${estMinutes} دقائق`,
        shortHook: curatedBase.shortHook,
        image: curatedBase.image,
        imageCaption: curatedBase.imageCaption,
        storyTitle: curatedBase.storyTitle,
        storyIntro: curatedBase.storyIntro,
        storyScenes: curatedBase.storyScenes,
        simplifiedSummary: curatedBase.simplifiedSummary,
        keyPrinciples: curatedBase.keyPrinciples,
        comparisons: curatedBase.comparisons,
        verses,
        quiz: curatedBase.quiz,
        hasCuratedStory: true,
      });
    } else if (startVerse === 100 && curatedBase) {
      // Dedicated rich chapter for باب البسملة (100-107)
      chapters.push({
        id: `bab-${chapterNum}`,
        number: chapterNum,
        category,
        title: 'باب البسملة والجسور الثلاثة بين السور',
        classicalBab: sec.t,
        startVerse,
        endVerse,
        verseRange: `الأبيات ${startVerse} – ${endVerse}`,
        readingTime: '4 دقائق',
        shortHook: 'كيف ينتقل القراء السبعة من آخر سورة إلى أول سورة تليها: البسملة، السكت، والوصل، وحكاية الأربع الزهر.',
        image: curatedBase.image,
        imageCaption: curatedBase.imageCaption,
        storyTitle: 'الجسور الثلاثة بين السورتين وحكاية الأربع الزهر',
        storyIntro: 'عندما تختم سورة وتنتقل إلى السورة التي تليها في المصحف، كيف تعبر هذا الجسر؟ جمع الشاطبي مذاهب القراء السبعة في ثمانية أبيات بديعة.',
        storyScenes: curatedBase.storyScenes.slice(1),
        simplifiedSummary: curatedBase.simplifiedSummary,
        keyPrinciples: curatedBase.keyPrinciples,
        comparisons: curatedBase.comparisons,
        verses,
        quiz: curatedBase.quiz,
        hasCuratedStory: true,
      });
    } else {
      chapters.push({
        id: `bab-${chapterNum}`,
        number: chapterNum,
        category,
        title: sec.t,
        classicalBab: sec.t,
        startVerse,
        endVerse,
        verseRange: `الأبيات ${startVerse} – ${endVerse}`,
        readingTime: `${estMinutes} دقائق`,
        shortHook: fallbackText.shortHook,
        storyTitle: fallbackText.storyTitle,
        storyIntro: fallbackText.storyIntro,
        storyScenes: fallbackText.scenes,
        simplifiedSummary: fallbackText.simplifiedSummary,
        keyPrinciples: fallbackText.keyPrinciples,
        comparisons: [],
        verses,
        quiz: [],
        hasCuratedStory: false,
      });
    }
  });

  return chapters;
}

export const ALL_SHATIBIYYAH_CHAPTERS: Chapter[] = buildFullShatibiyyahCatalog();
export const TOTAL_SHATIBIYYAH_VERSES: number = rawData.verses.length;
