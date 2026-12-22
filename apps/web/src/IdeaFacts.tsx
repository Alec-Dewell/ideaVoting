import type { Idea } from '@idea-voting/shared';
import { STATUS_NAMES } from './statuses.ts';

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? '' : 's'}`;

/** The status and totals shown on both the list and the idea page. */
export function IdeaFacts({ idea }: { idea: Idea }) {
  return (
    <ul className="facts">
      <li className="status">{STATUS_NAMES[idea.status]}</li>
      <li>{plural(idea.voteCount, 'vote')}</li>
      <li>{plural(idea.commentCount, 'comment')}</li>
    </ul>
  );
}
