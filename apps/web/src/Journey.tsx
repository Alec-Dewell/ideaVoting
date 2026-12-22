import type { Idea } from '@idea-voting/shared';
import { STATUS_NAMES, TABS } from './statuses.ts';

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

/** How far an idea has got, from voting to release. */
export function Journey({ idea }: { idea: Idea }) {
  const current = TABS.findIndex((step) => step === idea.status);
  if (current === -1) return <p>{STATUS_NAMES[idea.status]}</p>;
  return (
    <ol className="journey" aria-label="Progress">
      {TABS.map((step, index) => (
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
