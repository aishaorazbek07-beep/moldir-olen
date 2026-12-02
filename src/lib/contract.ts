import { tenge } from './format';
import { projectTitle, type Project } from './projects';

/**
 * Черновой текст согласия, пока заказчица не прислала свой договор.
 *
 * Показывается только тогда, когда в админке поле договора пустое. В админке
 * рядом висит предупреждение, что это черновик и его нужно заменить.
 */
export function draftContract(project: Project, price: number): string {
  const works = project.works === 'songs' ? 'әндер' : 'өлеңдер';

  return [
    `«${projectTitle(project)}» жобасына қатысу келісімі`,
    '',
    '1. Өтінімде көрсеткен мәліметтерімнің шын екенін растаймын.',
    `2. Жіберген ${works} — өзімнің шығармаларым.`,
    '3. Фотосуреттерім мен шығармаларымды жоба аясында жариялауға келісемін.',
    `4. Қатысу жарнасы — ${tenge(price)}. Төлем ИП сілтемесі арқылы жасалады.`,
    '5. Жоба ережелерімен таныстым және оларды сақтауға міндеттенемін.',
  ].join('\n');
}

export function contractFor(project: Project, price: number, custom: string): string {
  return custom.trim() ? custom.trim() : draftContract(project, price);
}
