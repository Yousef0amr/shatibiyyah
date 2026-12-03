import { motion } from 'motion/react';

interface ChapterVisualDiagramProps {
  chapterId: string;
  isPlaying: boolean;
}

export function ChapterVisualDiagram({
  chapterId,
  isPlaying,
}: ChapterVisualDiagramProps) {
  const diagramKey = (() => {
    if (chapterId === 'bab-1' || chapterId === 'khutbah') return 'khutbah';
    if (chapterId === 'bab-2' || chapterId === 'bab-3' || chapterId === 'istiadhah-basmalah')
      return 'istiadhah-basmalah';
    if (chapterId === 'bab-4' || chapterId === 'umm-alquran') return 'umm-alquran';
    if (chapterId === 'bab-5' || chapterId === 'bab-6' || chapterId === 'idgham-kabir')
      return 'idgham-kabir';
    if (chapterId === 'bab-7' || chapterId === 'ha-kinayah') return 'ha-kinayah';
    if (chapterId === 'bab-8' || chapterId === 'madd-qasr') return 'madd-qasr';
    if (
      chapterId === 'bab-9' ||
      chapterId === 'bab-10' ||
      chapterId === 'bab-11' ||
      chapterId === 'bab-12' ||
      chapterId === 'bab-13' ||
      chapterId === 'hamz'
    )
      return 'hamz';
    if (
      chapterId === 'bab-22' ||
      chapterId === 'bab-23' ||
      chapterId === 'bab-24' ||
      chapterId === 'bab-25' ||
      chapterId === 'imalah'
    )
      return 'imalah';
    return 'general';
  })();

  // Tailored animated educational diagrams for the Shatibiyyah chapters
  switch (diagramKey) {
    case 'khutbah':
      return (
        <div className="w-full max-w-2xl mx-auto space-y-5 text-center">
          <div className="text-xs text-[#E7D7B5] font-medium">
            خريطة الشفرة السرية للقراء السبعة
          </div>
          <div className="grid grid-cols-7 gap-2 sm:gap-3" dir="rtl">
            {[
              { code: 'أبج', qari: 'نافع' },
              { code: 'دهز', qari: 'ابن كثير' },
              { code: 'حطي', qari: 'أبو عمرو' },
              { code: 'كلم', qari: 'ابن عامر' },
              { code: 'نصع', qari: 'عاصم' },
              { code: 'فضق', qari: 'حمزة' },
              { code: 'رست', qari: 'الكسائي' },
            ].map((item, idx) => (
              <motion.div
                key={item.code}
                initial={{ opacity: 0.35, y: 8 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  scale: isPlaying ? [1, 1.05, 1] : 1,
                }}
                transition={{
                  delay: idx * 0.12,
                  duration: 0.6,
                  scale: {
                    repeat: isPlaying ? Infinity : 0,
                    repeatDelay: 2.8,
                    delay: idx * 0.45,
                    duration: 0.6,
                  },
                }}
                className="bg-white/10 border border-[#E7D7B5]/35 rounded-lg py-3 px-1.5 backdrop-blur-xs"
              >
                <div className="font-serif text-xl sm:text-2xl font-bold text-[#E7D7B5]">
                  {item.code}
                </div>
                <div className="text-[11px] sm:text-xs text-white/85 mt-1 truncate">
                  {item.qari}
                </div>
              </motion.div>
            ))}
          </div>
          <div className="text-xs sm:text-sm text-white/85 bg-black/30 border border-white/15 rounded-lg py-2.5 px-4 inline-block">
            الحرف الأول للإمام · الثاني للراوي الأول · الثالث للراوي الثاني
          </div>
        </div>
      );

    case 'istiadhah-basmalah':
      return (
        <div className="w-full max-w-2xl mx-auto space-y-5">
          <div className="text-center text-xs text-[#E7D7B5] font-medium">
            الجسور الثلاثة للانتقال بين السورتين
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
            {[
              {
                title: '1. البسملة دائماً',
                readers: 'قالون · ابن كثير · عاصم · الكسائي',
                flow: 'آخر السورة ◄ البسملة ◄ أول التالية',
              },
              {
                title: '2. السكت أو الوصل',
                readers: 'ورش · أبو عمرو · ابن عامر',
                flow: 'وقفة لطيفة بلا نفس أو وصل مباشر',
              },
              {
                title: '3. الوصل فقط',
                readers: 'حمزة الكوفي',
                flow: 'آخر السورة ◄◄ أول التالية مباشرة',
              },
            ].map((bridge, i) => (
              <motion.div
                key={bridge.title}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.25, duration: 0.45 }}
                className="bg-white/10 border border-[#E7D7B5]/30 rounded-xl p-4 space-y-2 backdrop-blur-xs"
              >
                <div className="font-serif text-lg font-bold text-[#E7D7B5]">
                  {bridge.title}
                </div>
                <div className="text-xs text-white font-medium">{bridge.readers}</div>
                <div className="text-[11px] text-white/75 pt-1 border-t border-white/10">
                  {bridge.flow}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      );

    case 'umm-alquran':
      return (
        <div className="w-full max-w-xl mx-auto space-y-5 text-center">
          <div className="text-xs text-[#E7D7B5] font-medium">
            تطبيق حي: صلة ميم الجمع قبل متحرك
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <motion.div
              animate={isPlaying ? { scale: [1, 1.04, 1] } : {}}
              transition={{ duration: 2.2, repeat: Infinity }}
              className="bg-white/10 border border-[#E7D7B5]/40 rounded-xl px-6 py-4"
            >
              <div className="font-serif text-3xl sm:text-4xl font-bold text-[#E7D7B5]">
                عَلَيْهِمُو غَيْرِ
              </div>
              <div className="text-xs text-white/85 mt-2">
                ابن كثير دائماً · قالون بالخُلف · ورش قبل الهمز
              </div>
            </motion.div>
            <div className="bg-black/30 border border-white/15 rounded-xl px-5 py-4">
              <div className="font-serif text-2xl sm:text-3xl font-bold text-white">
                عَلَيْهِمْ غَيْرِ
              </div>
              <div className="text-xs text-white/75 mt-2">الإسكان لبقية القراء</div>
            </div>
          </div>
        </div>
      );

    case 'idgham-kabir':
      return (
        <div className="w-full max-w-xl mx-auto space-y-5 text-center">
          <div className="text-xs text-[#E7D7B5] font-medium">
            كيف يحدث الإدغام الكبير عند السوسي؟
          </div>
          <div className="flex items-center justify-center gap-3 sm:gap-5">
            <motion.div
              animate={isPlaying ? { x: [0, -10, 0] } : {}}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
              className="bg-white/10 border border-white/25 rounded-xl px-5 py-3"
            >
              <div className="font-serif text-3xl font-bold text-white">فِيهِ</div>
              <div className="text-[11px] text-white/75 mt-1">هاء متحركة</div>
            </motion.div>
            <div className="text-[#E7D7B5] font-serif text-2xl">+</div>
            <motion.div
              animate={isPlaying ? { x: [0, 10, 0] } : {}}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
              className="bg-white/10 border border-white/25 rounded-xl px-5 py-3"
            >
              <div className="font-serif text-3xl font-bold text-white">هُدًى</div>
              <div className="text-[11px] text-white/75 mt-1">هاء متحركة</div>
            </motion.div>
            <div className="text-[#E7D7B5] font-serif text-2xl">◄</div>
            <motion.div
              animate={isPlaying ? { scale: [1, 1.07, 1] } : {}}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
              className="bg-[#E7D7B5]/20 border border-[#E7D7B5] rounded-xl px-6 py-3"
            >
              <div className="font-serif text-3xl sm:text-4xl font-bold text-[#E7D7B5]">
                فِيهُّدًى
              </div>
              <div className="text-[11px] text-white mt-1">تسكين ثم دمج مشدّد</div>
            </motion.div>
          </div>
        </div>
      );

    case 'ha-kinayah':
      return (
        <div className="w-full max-w-2xl mx-auto space-y-4 text-center">
          <div className="text-xs text-[#E7D7B5] font-medium">
            معادلة هاء الكناية بين السكون والحركة
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white/10 border border-white/20 rounded-xl p-4 space-y-2">
              <div className="text-xs text-[#E7D7B5]">متحرك + هـ + متحرك</div>
              <div className="font-serif text-2xl font-bold text-white">إِنَّهُۥ كَانَ</div>
              <div className="text-xs text-white/80">صلة بمدّ لجميع القراء السبعة</div>
            </div>
            <motion.div
              animate={isPlaying ? { borderColor: ['rgba(231,215,181,0.35)', 'rgba(231,215,181,0.9)', 'rgba(231,215,181,0.35)'] } : {}}
              transition={{ duration: 2.4, repeat: Infinity }}
              className="bg-white/10 border border-[#E7D7B5]/50 rounded-xl p-4 space-y-2"
            >
              <div className="text-xs text-[#E7D7B5]">ساكن + هـ + متحرك</div>
              <div className="font-serif text-2xl font-bold text-[#E7D7B5]">فِيهِۦ مُهَانًا</div>
              <div className="text-xs text-white/85">
                ابن كثير دائماً · ووافقه حفص هنا فقط
              </div>
            </motion.div>
          </div>
        </div>
      );

    case 'madd-qasr':
      return (
        <div className="w-full max-w-xl mx-auto space-y-4">
          <div className="text-center text-xs text-[#E7D7B5] font-medium">
            الميزان الصوتي لمراتب المدّ المنفصل (بمقدار الحركات)
          </div>
          <div className="space-y-3">
            {[
              { label: 'القصر (2 حركات)', readers: 'ابن كثير والسوسي', width: '34%' },
              { label: 'التوسط (4 حركات)', readers: 'عاصم، ابن عامر، الكسائي', width: '66%' },
              { label: 'الإشباع (6 حركات)', readers: 'ورش وحمزة', width: '100%' },
            ].map((bar, i) => (
              <div key={bar.label} className="space-y-1">
                <div className="flex justify-between text-xs text-white/90">
                  <span className="font-semibold text-[#E7D7B5]">{bar.label}</span>
                  <span>{bar.readers}</span>
                </div>
                <div className="h-3 bg-white/10 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: '0%' }}
                    animate={{ width: bar.width }}
                    transition={{ duration: 1.1, delay: i * 0.25, ease: 'easeOut' }}
                    className="h-full bg-[#E7D7B5] rounded-full"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case 'hamz':
      return (
        <div className="w-full max-w-xl mx-auto space-y-4 text-center">
          <div className="text-xs text-[#E7D7B5] font-medium">
            تخفيف الهمزتين في كلمة: الإدخال والتسهيل
          </div>
          <div className="flex items-center justify-center gap-2 sm:gap-4">
            <div className="bg-white/10 border border-white/25 rounded-lg px-4 py-3 font-serif text-3xl text-white">
              أَ
            </div>
            <motion.div
              animate={isPlaying ? { scaleY: [0.85, 1.1, 0.85], opacity: [0.7, 1, 0.7] } : {}}
              transition={{ duration: 2, repeat: Infinity }}
              className="bg-[#E7D7B5]/25 border border-[#E7D7B5] rounded-lg px-4 py-3"
            >
              <div className="font-serif text-3xl font-bold text-[#E7D7B5]">ا</div>
              <div className="text-[10px] text-white">ألف الإدخال</div>
            </motion.div>
            <div className="bg-white/10 border border-[#E7D7B5]/50 rounded-lg px-4 py-3">
              <div className="font-serif text-3xl text-[#E7D7B5]">أَنْذَرْتَهُمْ</div>
              <div className="text-[10px] text-white/80">تسهيل الهمزة الثانية</div>
            </div>
          </div>
          <div className="text-xs text-white/80">
            أهل سما يسهّلون الثانية · وقالون وأبو عمرو وهشام يُدخلون ألفاً فاصلة
          </div>
        </div>
      );

    case 'imalah':
      return (
        <div className="w-full max-w-2xl mx-auto space-y-4 text-center">
          <div className="text-xs text-[#E7D7B5] font-medium">
            درجات النطق الصوتي للألف في «وَالضُّحَىٰ»
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              { degree: 'الفتح الخالص', readers: 'عاصم، قالون، ابن كثير', tone: 'ألف صريحة' },
              { degree: 'التقليل (بين بين)', readers: 'ورش عن نافع', tone: 'درجة وسطى لطيفة' },
              { degree: 'الإمالة الكبرى', readers: 'حمزة والكسائي', tone: 'ميل واضح نحو الياء' },
            ].map((item, idx) => (
              <motion.div
                key={item.degree}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.22, duration: 0.45 }}
                className="bg-white/10 border border-[#E7D7B5]/35 rounded-xl p-3.5 space-y-1.5"
              >
                <div className="font-serif text-lg font-bold text-[#E7D7B5]">
                  {item.degree}
                </div>
                <div className="text-xs text-white font-medium">{item.readers}</div>
                <div className="text-[11px] text-white/75">{item.tone}</div>
              </motion.div>
            ))}
          </div>
        </div>
      );

    default:
      return (
        <div className="w-full max-w-2xl mx-auto space-y-4 text-center">
          <div className="text-xs text-[#E7D7B5] font-medium">
            منهج الإمام الشاطبي في قراءة أبيات الأصول والفرش
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5" dir="rtl">
            {[
              { step: '1. الكلمة', detail: 'تعيين اللفظ القرآني بدقة' },
              { step: '2. القيد', detail: 'بيان القراءة المقصودة' },
              { step: '3. الرمز', detail: 'تحديد القراء المرموز لهم' },
              { step: '4. الضد', detail: 'الباقون يقرؤون بضد القيد' },
            ].map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 10 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  scale: isPlaying ? [1, 1.04, 1] : 1,
                }}
                transition={{
                  delay: idx * 0.16,
                  duration: 0.45,
                  scale: {
                    repeat: isPlaying ? Infinity : 0,
                    repeatDelay: 2.6,
                    delay: idx * 0.55,
                    duration: 0.65,
                  },
                }}
                className="bg-white/10 border border-[#E7D7B5]/35 rounded-xl p-3 space-y-1.5"
              >
                <div className="font-serif text-base font-bold text-[#E7D7B5]">
                  {item.step}
                </div>
                <div className="text-[11px] text-white/80 leading-relaxed">
                  {item.detail}
                </div>
              </motion.div>
            ))}
          </div>
          <div className="text-xs text-white/80 bg-black/30 border border-white/15 rounded-lg py-2 px-4 inline-block">
            وتأتي الواو الفاصلة بين كل مسألة وأخرى لتيسير الحفظ والاستحضار
          </div>
        </div>
      );
  }
}
