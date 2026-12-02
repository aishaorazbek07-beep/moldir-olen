import { describe, expect, it } from 'vitest';
import { base64Bytes, MIN_SIGNATURE_BYTES, validateApplication } from './applications';
import { projectBySlug } from './projects';

const olen = projectBySlug('olen')!;
const auen = projectBySlug('auen')!;

/** base64 нужного размера в байтах. */
const b64 = (bytes: number) => Buffer.alloc(bytes, 7).toString('base64');
const photo = (bytes = 50_000) => `data:image/jpeg;base64,${b64(bytes)}`;
const signature = (bytes = MIN_SIGNATURE_BYTES + 500) => `data:image/png;base64,${b64(bytes)}`;

const valid = (over: Record<string, unknown> = {}) => ({
  region: 'Павлодар облысы',
  fullName: 'Айдана Серікқызы',
  phone: '+7 701 234 56 78',
  bio: 'Павлодарда туып-өстім. Өлең жазуды мектепте бастадым, республикалық байқауларға қатыстым.',
  works: 'Дала төсінде жел ызыңы,\nАқ таң атып келеді.\nӨлеңімнің әр жолы — елімнің үні.',
  links: [],
  photos: [photo(), photo(), photo()],
  signature: signature(),
  agree: true,
  ...over,
});

describe('validateApplication', () => {
  it('принимает полную заявку и нормализует телефон', () => {
    const r = validateApplication(olen, valid());
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.phone).toBe('87012345678');
      expect(r.value.photos).toHaveLength(3);
      expect(r.value.photos[0].mime).toBe('image/jpeg');
    }
  });

  it('регион только из списка 20 өңір', () => {
    expect(validateApplication(olen, valid({ region: 'Москва' })).ok).toBe(false);
    expect(validateApplication(olen, valid({ region: undefined })).ok).toBe(false);
  });

  it('ровно три фото', () => {
    expect(validateApplication(olen, valid({ photos: [photo(), photo()] })).ok).toBe(false);
    expect(validateApplication(olen, valid({ photos: [photo(), photo(), photo(), photo()] })).ok).toBe(false);
  });

  it('не принимает слишком большое фото и не-картинку', () => {
    expect(validateApplication(olen, valid({ photos: [photo(1_300_000), photo(), photo()] })).ok).toBe(false);
    expect(
      validateApplication(olen, valid({ photos: ['data:text/html;base64,AAAA', photo(), photo()] })).ok,
    ).toBe(false);
  });

  it('без подписи или с пустым холстом — отказ', () => {
    expect(validateApplication(olen, valid({ signature: '' })).ok).toBe(false);
    expect(validateApplication(olen, valid({ signature: signature(200) })).ok).toBe(false);
  });

  it('без согласия с договором — отказ', () => {
    expect(validateApplication(olen, valid({ agree: false })).ok).toBe(false);
    expect(validateApplication(olen, valid({ agree: 'true' })).ok).toBe(false);
  });

  it('стихи обязательны для Мөлдір өлең', () => {
    expect(validateApplication(olen, valid({ works: 'қысқа' })).ok).toBe(false);
  });

  it('для Мөлдір әуен нужна хотя бы одна ссылка на песню, а текст необязателен', () => {
    expect(validateApplication(auen, valid({ works: '', links: [] })).ok).toBe(false);
    const r = validateApplication(auen, valid({ works: '', links: ['https://youtu.be/abc'] }));
    expect(r.ok).toBe(true);
  });

  it('ссылки только http(s)', () => {
    const r = validateApplication(auen, valid({ links: ['javascript:alert(1)'] }));
    expect(r.ok).toBe(false);
  });

  it('короткая биография и имя — отказ', () => {
    expect(validateApplication(olen, valid({ bio: 'Ақынмын' })).ok).toBe(false);
    expect(validateApplication(olen, valid({ fullName: 'А' })).ok).toBe(false);
  });

  it('неверный телефон — отказ', () => {
    expect(validateApplication(olen, valid({ phone: '+7 727 123 45 67' })).ok).toBe(false);
  });
});

describe('base64Bytes', () => {
  it('считает байты с учётом паддинга', () => {
    expect(base64Bytes(Buffer.alloc(10).toString('base64'))).toBe(10);
    expect(base64Bytes(Buffer.alloc(11).toString('base64'))).toBe(11);
    expect(base64Bytes(Buffer.alloc(12).toString('base64'))).toBe(12);
  });
});
