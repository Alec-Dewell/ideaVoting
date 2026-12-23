import type { Idea } from '@idea-voting/shared';
import { STATUS_NAMES, STEPS } from './statuses.ts';

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

/** How far an idea has got, from voting to release, or why it stopped. */
export function Journey({ idea }: { idea: Idea }) {
  const current = STEPS.findIndex((step) => step === idea.status);
  if (current === -1) {
    return (
      <section className="stopped">
        <h3>{STATUS_NAMES[idea.status]}</h3>
        <p>{idea.reason ?? 'No reason given yet'}</p>
      </section>
    );
  }
  return (
    <ol className="journey" aria-label="Progress">
      {STEPS.map((step, index) => (
        <li
          key={step}
          className={index <= current ? 'reached' : undefined}
          aria-current={index === current ? 'step' : undefined}
        >
          {STATUS_NAMES[step]}
          {step === 'released' && idea.releasedAt && (
            <span>{formatDate(idea.releasedAt)}</span>
          )}
        </li>
      ))}
    </ol>
  );
}
