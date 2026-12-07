import type { AlbumSummary, AssignableCategory, PhotoCategory, PhotoItem } from '../types/gallery';

export const PHOTO_CATEGORIES: PhotoCategory[] = [
  'الكل',
  'مناسبات وفعاليات',
  'معالم وعمارة',
  'تصوير جوي',
  'توثيق ومجتمع',
  'طبيعة',
];

export const ASSIGNABLE_CATEGORIES: AssignableCategory[] = [
  'مناسبات وفعاليات',
  'معالم وعمارة',
  'تصوير جوي',
  'توثيق ومجتمع',
  'طبيعة',
];

export const INITIAL_PHOTOS: PhotoItem[] = [
  {
    id: 'arc-01',
    accessionCode: 'ARC-2026-0101',
    title: 'تجلّي القبة الذهبية والمئذنتين في ساعة الشفق الأزرق',
    description:
      'لقطة معمارية واسعة توثّق لحظة التقاء الإضاءة الذهبية الدافئة على القبة والمنارتين مع زرقة السماء العميقة عقب غروب الشمس، حيث تنعكس الأضواء بسلاسة فوق بلاط الصحن الرخامي المصقول في مشهد مهيب يجمع بين الأصالة والسكينة.',
    imageUrl: '/src/assets/images/shrine_golden_dome_twilight_1796380662997.jpg',
    category: 'معالم وعمارة',
    album: 'العمارة الإسلامية والمقدسات',
    date: '١٤ تشرين الثاني ٢٠٢٦',
    isoDate: '2026-11-14',
    location: 'كربلاء المقدسة',
    photographer: 'حسن الكربلائي',
    tags: ['القبة الذهبية', 'عمارة إسلامية', 'الشفق', 'صحن رخامي', 'تراث'],
    views: 14820,
    downloads: 3490,
    featured: true,
    aspectClass: 'aspect-[16/10]',
    exif: {
      camera: 'Canon EOS R5',
      lens: 'RF 24-70mm f/2.8L IS USM',
      aperture: 'f/5.6',
      shutterSpeed: '1/40s',
      iso: 'ISO 400',
      dimensions: '8192 × 5464',
    },
  },
  {
    id: 'arc-02',
    accessionCode: 'ARC-2026-0108',
    title: 'تناظر الصحن والأروقة المضاءة من منظور جوي مرتفع',
    description:
      'توثيق جوي دقيق يبرز الهندسة المتناظرة للبلاط النجمي والنافورة المركزية المحاطة بالأروقة المقوسة المضاءة بدرجات الزمرد والعنبر، ما يكشف عن دقة التخطيط المعماري الإسلامي الكلاسيكي عند الغسق.',
    imageUrl: '/src/assets/images/aerial_courtyard_symmetry_1796380663510.jpg',
    category: 'تصوير جوي',
    album: 'روائع التصوير الجوي',
    date: '٢٩ تشرين الأول ٢٠٢٦',
    isoDate: '2026-10-29',
    location: 'النجف الأشرف',
    photographer: 'مصطفى الجبوري',
    tags: ['تصوير جوي', 'درون', 'هندسة معمارية', 'أروقة', 'إضاءة ليلية'],
    views: 11240,
    downloads: 2815,
    featured: true,
    aspectClass: 'aspect-[16/10]',
    exif: {
      camera: 'DJI Mavic 3 Pro Cine',
      lens: 'Hasselblad 24mm f/2.8',
      aperture: 'f/2.8',
      shutterSpeed: '1/60s',
      iso: 'ISO 320',
      dimensions: '5280 × 2970',
    },
  },
  {
    id: 'arc-03',
    accessionCode: 'ARC-2026-0114',
    title: 'أمسية الملتقى الثقافي السنوي تحت القباب المضاءة بالقناديل',
    description:
      'تغطية توثيقية لجلسة الافتتاح في القاعة التراثية الكبرى خلال الملتقى الثقافي والأدبي السنوي، حيث تتدلى الثريات النحاسية المزخرفة وتضفي إضاءة دافئة على الحضور والباحثين من مختلف المؤسسات العلمية.',
    imageUrl: '/src/assets/images/heritage_gathering_lanterns_1796380664249.jpg',
    category: 'مناسبات وفعاليات',
    album: 'المؤتمرات والملتقيات الثقافية',
    date: '١٨ تشرين الثاني ٢٠٢٦',
    isoDate: '2026-11-18',
    location: 'قاعة التراث الكبرى — كربلاء',
    photographer: 'علي الموسوي',
    tags: ['ملتقى ثقافي', 'فعاليات', 'قناديل نحاسية', 'تغطية رسمية', 'حوار'],
    views: 8930,
    downloads: 1640,
    featured: true,
    aspectClass: 'aspect-[4/3]',
    exif: {
      camera: 'Sony A7R V',
      lens: 'FE 50mm f/1.2 GM',
      aperture: 'f/2.0',
      shutterSpeed: '1/125s',
      iso: 'ISO 1250',
      dimensions: '7008 × 4672',
    },
  },
  {
    id: 'arc-04',
    accessionCode: 'ARC-2026-0121',
    title: 'أنامل الخطاط والحبر الذهبي في خزانة المخطوطات التراثية',
    description:
      'بورتريه توثيقي بأسلوب الضوء الطبيعي يلتقط لحظة تركيز أحد أساتذة الخط العربي أثناء تذهيب مخطوطة بخط الثلث بقلم القصب، مع حزمة ضوء نافذة تبرز تفاصيل الورق المعتّق والمحبرة التراثية.',
    imageUrl: '/src/assets/images/calligrapher_manuscript_documentary_1796380665062.jpg',
    category: 'توثيق ومجتمع',
    album: 'حرفيون وذاكرة التراث',
    date: '٠٦ تشرين الثاني ٢٠٢٦',
    isoDate: '2026-11-06',
    location: 'دار المخطوطات — بغداد التاريخية',
    photographer: 'زينب العبيدي',
    tags: ['خط عربي', 'مخطوطات', 'توثيق', 'حرف تراثية', 'ضوء طبيعي'],
    views: 9650,
    downloads: 2190,
    featured: true,
    aspectClass: 'aspect-[4/3]',
    exif: {
      camera: 'Leica Q3',
      lens: 'Summilux 28mm f/1.7 ASPH',
      aperture: 'f/2.0',
      shutterSpeed: '1/250s',
      iso: 'ISO 640',
      dimensions: '6000 × 4000',
    },
  },
  {
    id: 'arc-05',
    accessionCode: 'ARC-2026-0129',
    title: 'زخارف المقرنصات اللازوردية وانكسار ضوء الصباح',
    description:
      'دراسة معمارية رأسية متجهة نحو أعلى الإيوان التاريخي لتوثيق التدرج الهندسي الدقيق للمقرنصات المزجّجة بالفيروزي واللازوردي والذهب، بينما يقطع شعاع الشمس الصباحي العقود بظلال حادة.',
    imageUrl: '/src/assets/images/muqarnas_vault_architecture_1796380666468.jpg',
    category: 'معالم وعمارة',
    album: 'العمارة الإسلامية والمقدسات',
    date: '٢١ تشرين الأول ٢٠٢٦',
    isoDate: '2026-10-21',
    location: 'الإيوان الشرقي — كربلاء المقدسة',
    photographer: 'كرار الحسيني',
    tags: ['مقرنصات', 'كاشي كربلائي', 'زخرفة', 'إيوان', 'هندسة'],
    views: 10410,
    downloads: 2930,
    featured: false,
    aspectClass: 'aspect-[3/4]',
    exif: {
      camera: 'Fujifilm GFX 100 II',
      lens: 'GF 32-64mm f/4 R LM WR',
      aperture: 'f/8.0',
      shutterSpeed: '1/320s',
      iso: 'ISO 100',
      dimensions: '8736 × 11648',
    },
  },
  {
    id: 'arc-06',
    accessionCode: 'ARC-2026-0136',
    title: 'بساتين النخيل وضباب الفجر على ضفاف نهر الفرات',
    description:
      'مشهد طبيعي هادئ يوثّق شروق الشمس الذهبي فوق مياه نهر الفرات الساكنة، حيث ينسدل ضباب الفجر الخفيف بين صفوف النخيل الباسقة وقارب المشحوف الخشبي التقليدي.',
    imageUrl: '/src/assets/images/euphrates_palm_oasis_sunrise_1796380666283.jpg',
    category: 'طبيعة',
    album: 'طبيعة الرافدين والأهوار',
    date: '٠٢ تشرين الثاني ٢٠٢٦',
    isoDate: '2026-11-02',
    location: 'ضفاف الفرات — بابل',
    photographer: 'نور الهدى صادق',
    tags: ['نهر الفرات', 'نخيل', 'شروق', 'مشحوف', 'طبيعة العراق'],
    views: 12180,
    downloads: 3120,
    featured: false,
    aspectClass: 'aspect-[4/3]',
    exif: {
      camera: 'Nikon Z8',
      lens: 'NIKKOR Z 24-120mm f/4 S',
      aperture: 'f/7.1',
      shutterSpeed: '1/500s',
      iso: 'ISO 125',
      dimensions: '8256 × 5504',
    },
  },
  {
    id: 'arc-07',
    accessionCode: 'ARC-2026-0143',
    title: 'ذاكرة الحبر والضوء — لوحة توثيقية أحادية اللون',
    description:
      'إصدار أرشيفي خاص بالأبيض والأسود يركّز على التباين العالي بين الضوء الطبيعي الساقط من النافذة وملمس الورق العتيق وتجاعيد اليد الحرفية، بأسلوب التصوير الوثائقي الكلاسيكي.',
    imageUrl: '/src/assets/images/calligrapher_manuscript_documentary_1796380665062.jpg',
    category: 'توثيق ومجتمع',
    album: 'حرفيون وذاكرة التراث',
    date: '١٠ تشرين الثاني ٢٠٢٦',
    isoDate: '2026-11-10',
    location: 'مركز ترميم المخطوطات — كربلاء',
    photographer: 'زينب العبيدي',
    tags: ['أبيض وأسود', 'توثيق اجتماعي', 'حرفية', 'أرشيف', 'بورتريه'],
    views: 6420,
    downloads: 1385,
    featured: false,
    aspectClass: 'aspect-[4/3]',
    imageFilterClass: 'grayscale contrast-125 brightness-95',
    objectPositionClass: 'object-right',
    canvasFilter: 'grayscale(100%) contrast(125%) brightness(95%)',
    exif: {
      camera: 'Leica M11 Monochrom',
      lens: 'APO-Summicron-M 50mm f/2',
      aperture: 'f/2.4',
      shutterSpeed: '1/400s',
      iso: 'ISO 800',
      dimensions: '9528 × 6328',
    },
  },
  {
    id: 'arc-08',
    accessionCode: 'ARC-2026-0150',
    title: 'إضاءة ليلة الجمعة في رحاب الصحن الشريف — دراسة مقربة',
    description:
      'توثيق مقرب لحركة الزائرين والأجواء الروحانية المسائية في ليلة الجمعة المباركة، مع إبراز الإضاءة المعمارية المذهّبة للإيوان الرئيسي وتدرجات الألوان الدافئة في أروقة الصحن.',
    imageUrl: '/src/assets/images/shrine_golden_dome_twilight_1796380662997.jpg',
    category: 'مناسبات وفعاليات',
    album: 'المؤتمرات والملتقيات الثقافية',
    date: '٢٧ تشرين الثاني ٢٠٢٦',
    isoDate: '2026-11-27',
    location: 'الصحن الشريف — كربلاء المقدسة',
    photographer: 'حسن الكربلائي',
    tags: ['ليلة الجمعة', 'مناسبات', 'زائرون', 'إضاءة معمارية', 'كربلاء'],
    views: 7850,
    downloads: 1920,
    featured: false,
    aspectClass: 'aspect-[4/3]',
    imageFilterClass: 'contrast-110 saturate-110 brightness-95',
    objectPositionClass: 'object-center',
    canvasFilter: 'contrast(110%) saturate(110%) brightness(95%)',
    exif: {
      camera: 'Canon EOS R5',
      lens: 'RF 70-200mm f/2.8L IS USM',
      aperture: 'f/2.8',
      shutterSpeed: '1/160s',
      iso: 'ISO 1600',
      dimensions: '6720 × 4480',
    },
  },
];

export function buildAlbums(photos: PhotoItem[]): AlbumSummary[] {
  const map = new Map<string, PhotoItem[]>();
  for (const photo of photos) {
    const existing = map.get(photo.album);
    if (existing) {
      existing.push(photo);
    } else {
      map.set(photo.album, [photo]);
    }
  }

  return Array.from(map.entries()).map(([name, albumPhotos]) => {
    const sorted = [...albumPhotos].sort((a, b) => b.isoDate.localeCompare(a.isoDate));
    const coverPhoto = sorted[0];
    return {
      name,
      coverPhoto,
      photos: sorted,
      primaryCategory: coverPhoto.category,
      latestDate: coverPhoto.date,
      location: coverPhoto.location,
      totalViews: sorted.reduce((acc, item) => acc + item.views, 0),
      totalDownloads: sorted.reduce((acc, item) => acc + item.downloads, 0),
    };
  });
}

export function formatArabicNumber(num: number): string {
  return new Intl.NumberFormat('en-US').format(num);
}

export function formatArabicDateFromIso(iso: string): string {
  const months = [
    'كانون الثاني',
    'شباط',
    'آذار',
    'نيسان',
    'أيار',
    'حزيران',
    'تموز',
    'آب',
    'أيلول',
    'تشرين الأول',
    'تشرين الثاني',
    'كانون الأول',
  ];
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const toArabicDigits = (val: number) =>
    String(val).replace(/\d/g, (digit) => '٠١٢٣٤٥٦٧٨٩'[Number(digit)]);
  const dayStr = d < 10 ? `٠${toArabicDigits(d)}` : toArabicDigits(d);
  return `${dayStr} ${months[m - 1] ?? ''} ${toArabicDigits(y)}`;
}
