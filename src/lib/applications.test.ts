import { describe, expect, it } from 'vitest';
import { ageOn, base64Bytes, MIN_SIGNATURE_BYTES, parseReceipt, validateApplication } from './applications';
import { consentCount, contractFor, fillContract, parseContract } from './contract';
import { contractValues } from './contract-values';
import { projectBySlug } from './projects';

const olen = projectBySlug('olen')!;
const oqushy = projectBySlug('oqushy')!;
const auen = projectBySlug('auen')!;
const TODAY = '2026-12-02';

/** base64 нужного размера в байтах. */
const b64 = (bytes: number) => Buffer.alloc(bytes, 7).toString('base64');
const photo = (bytes = 50_000) => `data:image/jpeg;base64,${b64(bytes)}`;
const signature = (bytes = MIN_SIGNATURE_BYTES + 500) => `data:image/png;base64,${b64(bytes)}`;

const valid = (over: Record<string, unknown> = {}) => ({
  region: 'Павлодар облысы',
  fullName: 'Айдана Серікқызы',
  phone: '+7 701 234 56 78',
  birthYear: '1998',
  email: '',
  social: '',
  bio: 'Павлодарда туып-өстім. Өлең жазуды мектепте бастадым, республикалық байқауларға қатыстым.',
  works: 'Дала төсінде жел ызыңы,\nАқ таң атып келеді.\nӨлеңімнің әр жолы — елімнің үні.',
  links: [],
  photos: [photo(), photo(), photo()],
  signature: signature(),
  agree: true,
  ...over,
});

const validStudent = (over: Record<string, unknown> = {}) => ({
  ...valid({ birthYear: undefined, agree: undefined }),
  fullName: 'Әлихан Серікұлы',
  birthDate: '2012-05-20',
  school: '№ 12 мектеп-гимназия',
  grade: '8 «Ә»',
  parentName: 'Сәуле Нұрланқызы',
  parentSignature: signature(),
  consents: [true, true, false],
  ...over,
});

describe('validateApplication: взрослые', () => {
  it('принимает полную заявку и нормализует телефон', () => {
    const r = validateApplication(olen, valid(), TODAY);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.phone).toBe('87012345678');
      expect(r.value.photos).toHaveLength(3);
      expect(r.value.details).toEqual({ kind: 'adult', birthYear: 1998, email: '', social: '', direction: '' });
    }
  });

  it('год рождения обязателен и правдоподобен', () => {
    expect(validateApplication(olen, valid({ birthYear: '' }), TODAY).ok).toBe(false);
    expect(validateApplication(olen, valid({ birthYear: '1820' }), TODAY).ok).toBe(false);
    expect(validateApplication(olen, valid({ birthYear: '2025' }), TODAY).ok).toBe(false);
  });

  it('почта необязательна, но если есть — настоящая', () => {
    expect(validateApplication(olen, valid({ email: 'a@b.kz' }), TODAY).ok).toBe(true);
    expect(validateApplication(olen, valid({ email: 'не почта' }), TODAY).ok).toBe(false);
  });

  it('регион только из списка 20 өңір', () => {
    expect(validateApplication(olen, valid({ region: 'Москва' }), TODAY).ok).toBe(false);
  });

  it('ровно три фото, не больше и не меньше', () => {
    expect(validateApplication(olen, valid({ photos: [photo(), photo()] }), TODAY).ok).toBe(false);
    expect(validateApplication(olen, valid({ photos: [photo(), photo(), photo(), photo()] }), TODAY).ok).toBe(false);
    expect(validateApplication(olen, valid({ photos: [photo(1_300_000), photo(), photo()] }), TODAY).ok).toBe(false);
    expect(
      validateApplication(olen, valid({ photos: ['data:text/html;base64,AAAA', photo(), photo()] }), TODAY).ok,
    ).toBe(false);
  });

  it('без подписи, с пустым холстом или без согласия — отказ', () => {
    expect(validateApplication(olen, valid({ signature: '' }), TODAY).ok).toBe(false);
    expect(validateApplication(olen, valid({ signature: signature(200) }), TODAY).ok).toBe(false);
    expect(validateApplication(olen, valid({ agree: false }), TODAY).ok).toBe(false);
    expect(validateApplication(olen, valid({ agree: 'true' }), TODAY).ok).toBe(false);
  });

  it('стихи обязательны для Мөлдір өлең, ссылки — для Мөлдір әуен', () => {
    const song = { direction: 'Эстрада', works: '' };
    expect(validateApplication(olen, valid({ works: 'қысқа' }), TODAY).ok).toBe(false);
    expect(validateApplication(auen, valid({ ...song, links: [] }), TODAY).ok).toBe(false);
    expect(validateApplication(auen, valid({ ...song, links: ['https://youtu.be/abc'] }), TODAY).ok).toBe(true);
    expect(validateApplication(auen, valid({ ...song, links: ['javascript:alert(1)'] }), TODAY).ok).toBe(false);
  });

  it('у композиторов творческое направление обязательно, соцсеть не хранится', () => {
    const base = { works: '', links: ['https://youtu.be/abc'], social: 'instagram.com/x' };
    expect(validateApplication(auen, valid({ ...base, direction: '' }), TODAY).ok).toBe(false);
    const r = validateApplication(auen, valid({ ...base, direction: 'Этно' }), TODAY);
    expect(r.ok && r.value.details).toEqual({ kind: 'adult', birthYear: 1998, email: '', social: '', direction: 'Этно' });
  });

  it('короткая биография, имя и неверный телефон — отказ', () => {
    expect(validateApplication(olen, valid({ bio: 'Ақынмын' }), TODAY).ok).toBe(false);
    expect(validateApplication(olen, valid({ fullName: 'А' }), TODAY).ok).toBe(false);
    expect(validateApplication(olen, valid({ phone: '+7 727 123 45 67' }), TODAY).ok).toBe(false);
  });
});

describe('validateApplication: оқушылар', () => {
  it('принимает заявку школьника и считает возраст', () => {
    const r = validateApplication(oqushy, validStudent(), TODAY);
    expect(r.ok).toBe(true);
    if (r.ok && r.value.details.kind === 'student') {
      expect(r.value.details.age).toBe(14);
      expect(r.value.details.consents).toEqual([true, true, false]);
      expect(r.value.parentSignature).not.toBe('');
    }
  });

  it('без подписи родителя — отказ', () => {
    expect(validateApplication(oqushy, validStudent({ parentSignature: '' }), TODAY).ok).toBe(false);
  });

  it('согласие на участие и на данные обязательны, на фото — нет (п. 8.3)', () => {
    expect(validateApplication(oqushy, validStudent({ consents: [true, false, true] }), TODAY).ok).toBe(false);
    expect(validateApplication(oqushy, validStudent({ consents: [false, true, true] }), TODAY).ok).toBe(false);
    expect(validateApplication(oqushy, validStudent({ consents: [true, true, false] }), TODAY).ok).toBe(true);
  });

  it('возраст школьника 5–19, школа, класс и родитель обязательны', () => {
    expect(validateApplication(oqushy, validStudent({ birthDate: '1990-01-01' }), TODAY).ok).toBe(false);
    expect(validateApplication(oqushy, validStudent({ birthDate: 'вчера' }), TODAY).ok).toBe(false);
    expect(validateApplication(oqushy, validStudent({ school: '' }), TODAY).ok).toBe(false);
    expect(validateApplication(oqushy, validStudent({ grade: '' }), TODAY).ok).toBe(false);
    expect(validateApplication(oqushy, validStudent({ parentName: '' }), TODAY).ok).toBe(false);
  });
});

describe('parseReceipt', () => {
  it('принимает скриншот и PDF-чек', () => {
    expect(parseReceipt(`data:image/jpeg;base64,${b64(80_000)}`)).toMatchObject({ mime: 'image/jpeg' });
    expect(parseReceipt(`data:application/pdf;base64,${b64(120_000)}`)).toMatchObject({ mime: 'application/pdf' });
  });

  it('без чека, с чужим типом файла или слишком большим — отказ', () => {
    expect('error' in parseReceipt(undefined)).toBe(true);
    expect('error' in parseReceipt('')).toBe(true);
    expect('error' in parseReceipt(`data:text/html;base64,${b64(1000)}`)).toBe(true);
    expect('error' in parseReceipt(`data:image/jpeg;base64,${b64(1_600_000)}`)).toBe(true);
    expect('error' in parseReceipt(`data:application/pdf;base64,${b64(2_600_000)}`)).toBe(true);
    expect('error' in parseReceipt(`data:image/png;base64,${b64(50)}`)).toBe(true);
  });
});

describe('ageOn', () => {
  it('день рождения ещё не наступил — на год меньше', () => {
    expect(ageOn('2012-12-03', TODAY)).toBe(13);
    expect(ageOn('2012-12-02', TODAY)).toBe(14);
    expect(ageOn('2012-13-01', TODAY)).toBeNull();
  });
});

describe('договоры заказчицы', () => {
  it('у каждого проекта свой текст', () => {
    expect(contractFor(olen, 50_000, '')).toContain('«МӨЛДІР ӨЛЕҢ» ҰЛТТЫҚ ЖОБАСЫНА');
    expect(contractFor(oqushy, 25_000, '')).toContain('«МӨЛДІР ӨЛЕҢ. ОҚУШЫЛАР»');
    expect(contractFor(auen, 50_000, '')).toContain('«МӨЛДІР ӘУЕН» САЗГЕРЛЕР ЖОБАСЫНА');
    expect(contractFor(olen, 50_000, 'Свой текст')).toBe('Свой текст');
  });

  it('в договоре Мөлдір әуен заполняется творческое направление', () => {
    const text = fillContract(
      contractFor(auen, 50_000, ''),
      contractValues(
        { fullName: 'Ерлан Сәбитұлы', phone: '87012345678', region: 'Алматы қаласы', birthYear: 1990, direction: 'Этно' },
        { signed: true, parentSigned: false, consents: [] },
        TODAY,
      ),
    );
    expect(text).toContain('Шығармашылық бағыты: Этно');
    expect(text).toContain('Туған жылы: 1990');
    expect(text).toContain('Қолы: электрондық қолтаңба қойылды');
    expect(text).not.toContain('____');
  });

  it('у школьников три галочки родителя', () => {
    expect(consentCount(contractFor(oqushy, 25_000, ''))).toBe(3);
    expect(consentCount(contractFor(olen, 50_000, ''))).toBe(0);
  });

  it('«Аты-жөні» в блоке родителя — это родитель, в блоке ученика — ученик', () => {
    const keys = parseContract(contractFor(oqushy, 25_000, ''))
      .filter((l) => l.kind === 'field')
      .map((l) => `${l.label}=${l.key}`);
    expect(keys).toContain('Оқушының аты-жөні=fullName');
    expect(keys.filter((k) => k.startsWith('Аты-жөні='))).toEqual(['Аты-жөні=fullName', 'Аты-жөні=parentName']);
    expect(keys.filter((k) => k.startsWith('Қолы='))).toEqual(['Қолы=signed', 'Қолы=parentSigned']);
  });

  it('заполненный договор хранит данные, подписи и галочки', () => {
    const text = fillContract(
      contractFor(oqushy, 25_000, ''),
      contractValues(
        {
          fullName: 'Әлихан Серікұлы',
          phone: '87012345678',
          region: 'Павлодар облысы',
          birthDate: '2012-05-20',
          age: 14,
          school: '№ 12',
          grade: '8',
          parentName: 'Сәуле Нұрланқызы',
        },
        { signed: true, parentSigned: true, consents: [true, true, false] },
        TODAY,
      ),
    );
    expect(text).toContain('Оқушының аты-жөні: Әлихан Серікұлы');
    expect(text).toContain('Туған күні: 20.05.2012');
    expect(text).toContain('Ата-анасының аты-жөні: Сәуле Нұрланқызы');
    expect(text).toContain('Байланыс телефоны: +7 701 234 56 78');
    expect(text).toContain('Күні: 02.12.2026');
    expect(text).toContain('☑ Баламның жобаға қатысуына');
    expect(text).toContain('☐ Баламның фото және бейнематериалдарын');
    expect(text).not.toContain('____');
  });
});

describe('base64Bytes', () => {
  it('считает байты с учётом паддинга', () => {
    expect(base64Bytes(Buffer.alloc(10).toString('base64'))).toBe(10);
    expect(base64Bytes(Buffer.alloc(11).toString('base64'))).toBe(11);
    expect(base64Bytes(Buffer.alloc(12).toString('base64'))).toBe(12);
  });
});
