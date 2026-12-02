/**
 * Три проекта «Мөлдір әлем».
 *
 * Состав заявки у всех одинаковый (так просила заказчица): регион, биография,
 * три фото, произведения, договор с подписью, оплата. Различаются название,
 * аудитория, что именно присылают — стихи или песни — и взнос.
 */
export type ProjectSlug = 'olen' | 'oqushy' | 'auen';

export interface Project {
  slug: ProjectSlug;
  /** Адрес страницы проекта; заявка — `${path}/otinim`. */
  path: string;
  name: string;
  /** Уточнение после названия: «оқушылар». */
  suffix: string;
  /** Для кого: подпись под названием. */
  audience: string;
  /** Что присылают. */
  works: 'poems' | 'songs';
  worksTitle: string;
  defaultPrice: number;
  /** Цветовой акцент проекта в оформлении. */
  tone: 'gold' | 'aqua' | 'violet';
  lead: string;
  about: string[];
}

export const PROJECTS: Project[] = [
  {
    slug: 'olen',
    path: '/moldir-olen',
    name: 'Мөлдір өлең',
    suffix: '',
    audience: 'Ақындарға',
    works: 'poems',
    worksTitle: 'Өлеңдер',
    defaultPrice: 50_000,
    tone: 'gold',
    lead: 'Ұлттық поэзиялық жоба. Өз өңіріңіздің атынан сахнаға шығып, өлеңіңізді бүкіл елге оқыңыз.',
    about: [
      'Мөлдір өлең — қазақ поэзиясын сахнаға шығаратын ұлттық жоба. Әр кеш — екі өңірдің ақындары арасындағы дуэль, жеңімпазды халық дауысы шешеді.',
      'Жобаға еліміздің 20 өңірінен ақындар қатысады. Өтінім тапсырып, өз өңіріңіздің намысын қорғаңыз.',
    ],
  },
  {
    slug: 'oqushy',
    path: '/oqushylar',
    name: 'Мөлдір өлең',
    suffix: 'оқушылар',
    audience: 'Мектеп оқушыларына',
    works: 'poems',
    worksTitle: 'Өлеңдер',
    defaultPrice: 25_000,
    tone: 'aqua',
    lead: 'Жас ақындарға арналған поэзиялық жоба. Алғашқы өлеңдер үлкен сахнаға осы жерден шығады.',
    about: [
      'Мөлдір өлең · оқушылар — өлең жазатын мектеп оқушыларына арналған бөлім. Жас ақындар өз шығармаларын ұлттық жобада көрсетуге мүмкіндік алады.',
      'Өтінімді еліміздің 20 өңірінен қабылдаймыз.',
    ],
  },
  {
    slug: 'auen',
    path: '/moldir-auen',
    name: 'Мөлдір әуен',
    suffix: '',
    audience: 'Сазгерлерге',
    works: 'songs',
    worksTitle: 'Әндер',
    defaultPrice: 50_000,
    tone: 'violet',
    lead: 'Сазгерлерге арналған жоба. Өз әндеріңізді елге таныстырып, әуеніңізді кең сахнаға шығарыңыз.',
    about: [
      'Мөлдір әуен — ән жазатын сазгерлерге арналған бөлім. Поэзия мен әуен қатар жүреді: жақсы өлеңге лайық ән керек.',
      'Өтінімді еліміздің 20 өңірінен қабылдаймыз.',
    ],
  },
];

export function projectBySlug(slug: string): Project | null {
  return PROJECTS.find((p) => p.slug === slug) ?? null;
}

export function projectTitle(project: Project): string {
  return project.suffix ? `${project.name} · ${project.suffix}` : project.name;
}

/** Что нужно подготовить — по порядку шагов заявки. */
export function requirements(project: Project): Array<{ title: string; text: string }> {
  return [
    { title: 'Қатысатын өңір', text: '20 өңірдің бірін таңдайсыз.' },
    { title: 'Қысқаша өмірбаян', text: 'Өзіңіз туралы бірнеше сөйлем.' },
    { title: 'Фотосуреттер', text: 'Өзіңіздің үш фотосуретіңіз.' },
    {
      title: project.worksTitle,
      text:
        project.works === 'songs'
          ? 'Әндеріңіздің сілтемелері: YouTube, Google Drive не Instagram.'
          : 'Өлеңдеріңізді сайтқа тікелей жазасыз.',
    },
    { title: 'Келісім шарт', text: 'Шартпен танысып, экранда қол қоясыз.' },
    { title: 'Төлем', text: 'Қатысу жарнасын ИП сілтемесі арқылы төлейсіз.' },
  ];
}
