import type { CurrentUser, Idea } from '@idea-voting/shared';
import { useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { nameAreas } from './areas.ts';
import { describeComments, describeReach } from './describe.ts';
import { Journey } from './Journey.tsx';
import { usePageTitle } from './usePageTitle.ts';
import { VoteCircle } from './VoteCircle.tsx';
import { Voters } from './Voters.tsx';

interface Props {
  idea: Idea | undefined;
  user: CurrentUser;
  onVoted: (idea: Idea) => void;
}

/** One idea, open beside the page, so people keep their place in the list. */
export function IdeaPanel({ idea, user, onVoted }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();
  const { state } = useLocation() as { state: { opened?: boolean } | null };
  const [, setSearch] = useSearchParams();
  usePageTitle(idea?.title ?? 'Idea not found');

  // Closes before the panel is removed, or the focus would be lost.
  useLayoutEffect(() => {
    const element = dialog.current;
    // The browser keeps the keyboard inside, and gives focus back on closing.
    element?.showModal();
    return () => element?.close();
  }, []);

  function close() {
    if (state?.opened) return void navigate(-1);
    // Someone followed a link straight here, so there is nothing to go back to.
    void setSearch(
      (params) => {
        params.delete('idea');
        return params;
      },
      { replace: true },
    );
  }

  return (
    <dialog
      ref={dialog}
      aria-label={idea?.title ?? 'Idea not found'}
      // The Escape key. Closing goes through the address, like the button.
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      // The dark area around the panel belongs to the dialog itself.
      onClick={(event) => event.target === event.currentTarget && close()}
    >
      <div className="panel">
        <div className="panel-top">
          <span>{idea && nameAreas(idea)}</span>
          <button type="button" className="text-button" onClick={close}>
            Close
          </button>
        </div>
        {idea ? (
          <IdeaDetail idea={idea} user={user} onVoted={onVoted} />
        ) : (
          <p role="alert">You cannot see this idea, or it is no longer here.</p>
        )}
      </div>
    </dialog>
  );
}

function IdeaDetail({ idea, user, onVoted }: Props & { idea: Idea }) {
  return (
    <>
      <div>
        <h2>{idea.title}</h2>
        {idea.publicSummary && <p className="lead">{idea.publicSummary}</p>}
      </div>
      <Journey idea={idea} />
      <div className="panel-vote">
        <VoteCircle idea={idea} userId={user.id} onVoted={onVoted} />
        <div>
          {idea.status !== 'open-for-votes' && <p>Voting has closed.</p>}
          {idea.hasVoted && idea.status !== 'open-for-votes' && (
            <p>You voted for this.</p>
          )}
          <p className="quiet">
            PMs and admins can see who voted. Everyone else sees the total.
          </p>
        </div>
      </div>
      <dl>
        {idea.reach !== null && (
          <div>
            <dt>Who it would help</dt>
            <dd>{describeReach(idea.reach)}</dd>
          </div>
        )}
        <div>
          <dt>Comments</dt>
          <dd>{describeComments(idea.commentCount)}</dd>
        </div>
      </dl>
      {user.role !== 'staff' && (
        // A new key loads the names again when the total changes.
        <Voters key={idea.voteCount} userId={user.id} ideaId={idea.id} />
      )}
      <p>
        <a href={idea.jiraUrl} target="_blank" rel="noreferrer">
          See this idea in Jira (opens in a new tab)
        </a>
      </p>
    </>
  );
}
