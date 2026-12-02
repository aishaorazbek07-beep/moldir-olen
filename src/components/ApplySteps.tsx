import { Icon } from './icons';
import { Reveal } from './Reveal';

/**
 * Шаги заявки. Нумерация здесь по делу: это настоящая последовательность —
 * ровно в таком порядке человек проходит форму.
 */
export function ApplySteps({ steps }: { steps: Array<{ title: string; text: string; icon: string }> }) {
  return (
    <ol className="apply-steps">
      {steps.map((step, i) => (
        <li key={step.title}>
          <Reveal className="apply-step">
            <span className="as-mark">
              <Icon name={step.icon} />
              <i>{i + 1}</i>
            </span>
            <span className="as-text">
              <b>{step.title}</b>
              <span>{step.text}</span>
            </span>
          </Reveal>
        </li>
      ))}
    </ol>
  );
}

export const STEP_ICONS = ['region', 'bio', 'photos', 'poems', 'contract', 'payment'];
