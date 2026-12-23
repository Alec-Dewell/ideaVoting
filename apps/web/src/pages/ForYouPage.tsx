import type { Idea } from '@idea-voting/shared';
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type Ref,
} from 'react';
import { Link } from 'react-router';
import { AreaLinks } from '../AreaLinks.tsx';
import { nameAreas } from '../areas.ts';
import { useBoard } from '../board.ts';
import { Crowd } from '../Crowd.tsx';
import { describeCrowd } from '../describe.ts';
import { IdeaCard } from '../IdeaCard.tsx';
import { PageHeading } from '../PageHeading.tsx';
import { useSwipe, type Way } from '../useSwipe.ts';
import { useVote } from '../useVote.ts';

/** How long a card takes to leave. The same time is in index.css. */
const LEAVING_MS = 280;
const cardHasLeft = () =>
  new Promise((resolve) => setTimeout(resolve, LEAVING_MS));

/** Asks about one idea at a time, then shows who else wants it. */
export function ForYouPage() {
  const { boardId, ideas } = useBoard();
  const atWork = ideas.filter(
    ({ hasVoted, status }) =>
      hasVoted && (status === 'in-progress' || status === 'released'),
  );
  return (
    <>
      <PageHeading>Would this help you?</PageHeading>
      <Deck />
      <section className="at-work">
        <h2>Your votes at work</h2>
        {atWork.length === 0 ? (
          <p>
            When an idea you voted for is being built, you will see it here.
          </p>
        ) : (
          <ul className="cards">
            {atWork.map((idea) => (
              <IdeaCard key={idea.id} idea={idea} />
            ))}
          </ul>
        )}
      </section>
      <section className="phone-only">
        <h2>Browse by what it improves</h2>
        <AreaLinks boardId={boardId} ideas={ideas} />
      </section>
    </>
  );
}

function Deck() {
  const { user, boardId, ideas, onVoted, skipped, setSkipped } = useBoard();
  const { vote, saving, problem } = useVote(user.id);
  const [votedId, setVotedId] = useState<string>();
  const [leaving, setLeaving] = useState<Way>();

  const toVoteOn = ideas.filter(
    (idea) => idea.status === 'open-for-votes' && !idea.hasVoted,
  );
  const left = toVoteOn.filter((idea) => !skipped.includes(idea.id));
  const skippedHere = skipped.filter((id) =>
    toVoteOn.some((idea) => idea.id === id),
  );
  const justVoted = ideas.find((idea) => idea.id === votedId && idea.hasVoted);
  const current = left[0];
  const next = justVoted ? left[0] : left[1];

  // Each new card takes the focus, because the button that was pressed is gone.
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = justVoted ? `voted ${justVoted.id}` : (current?.id ?? 'end');
  const lastShown = useRef(shown);
  useEffect(() => {
    if (lastShown.current === shown) return;
    lastShown.current = shown;
    heading.current?.focus({ preventScroll: true });
  }, [shown]);

  const busy = saving || leaving !== undefined;

  async function want(idea: Idea, swiped: boolean) {
    if (busy) return;
    if (swiped) setLeaving('right');
    const [latest] = await Promise.all([
      vote(idea.id, true),
      swiped && cardHasLeft(),
    ]);
    // If the vote was not saved, the card comes back.
    setLeaving(undefined);
    if (!latest) return;
    onVoted(latest);
    setVotedId(latest.id);
  }

  async function skip(idea: Idea) {
    if (busy) return;
    setLeaving('left');
    await cardHasLeft();
    setLeaving(undefined);
    setSkipped([...skipped, idea.id]);
  }

  async function goToNext() {
    if (busy) return;
    // To the right, because the answer was yes.
    setLeaving('right');
    await cardHasLeft();
    setLeaving(undefined);
    setVotedId(undefined);
  }

  async function undoVote(idea: Idea) {
    if (busy) return;
    const latest = await vote(idea.id, false);
    if (!latest) return;
    onVoted(latest);
    setVotedId(undefined);
  }

  const swipe = useSwipe((way) => {
    if (!current || justVoted) return;
    void (way === 'right' ? want(current, true) : skip(current));
  });
  const leavingClass = leaving ? ` leaving-${leaving}` : '';
  // The card underneath rises as the top one moves away.
  const progress = leaving ? 1 : Math.min(1, Math.abs(swipe.moved) / 300);

  const askAgain = skippedHere.length > 0 && (
    <button
      type="button"
      className="text-button"
      onClick={() =>
        setSkipped(skipped.filter((id) => !skippedHere.includes(id)))
      }
    >
      See the ones you skipped
    </button>
  );
  const end = (ref?: Ref<HTMLHeadingElement>) => (
    <div className="ask">
      <h2 ref={ref} tabIndex={-1}>
        {ideas.some((idea) => idea.status === 'open-for-votes')
          ? 'That is every idea for now'
          : 'Nothing is open for votes right now'}
      </h2>
      <p className="lead">See what is being built and what has gone live.</p>
      <p className="actions">
        <Link to={`/boards/${boardId}/ideas`}>See all ideas</Link>
        {askAgain}
      </p>
    </div>
  );

  return (
    <>
      <p className="lead">
        {current && !justVoted
          ? `Swipe right if you want it, left to skip. ${left.length} left to see.`
          : 'Your votes help decide what gets built.'}
      </p>
      <div
        className={leaving ? 'deck leaving' : 'deck'}
        style={{ '--progress': progress } as CSSProperties}
      >
        {(justVoted ?? current) && (
          <div className={`deck-card under ${tint(ideas, next)}`} inert>
            {next ? <Question idea={next} /> : end()}
          </div>
        )}
        {justVoted ? (
          <div key="voted" className={`deck-card voted${leavingClass}`}>
            <div className="ask">
              <p>{describeCrowd(justVoted.voteCount)}</p>
              <h2 ref={heading} tabIndex={-1}>
                {justVoted.title}
              </h2>
              <p className="actions">
                <button type="button" onClick={() => void goToNext()}>
                  {next ? 'Next idea' : 'Finish'}
                </button>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => void undoVote(justVoted)}
                >
                  Undo vote
                </button>
              </p>
            </div>
            <Crowd count={justVoted.voteCount} mine joining>
              <span className="count">{justVoted.voteCount}</span>
            </Crowd>
          </div>
        ) : current ? (
          <div
            key={current.id}
            className={`deck-card swipeable ${tint(ideas, current)}${leavingClass}${swipe.moved ? ' held' : ''}`}
            style={
              swipe.moved
                ? {
                    transform: `translateX(${swipe.moved}px) rotate(${swipe.moved / 40}deg)`,
                  }
                : undefined
            }
            {...swipe.handlers}
          >
            {swipe.moved > 0 && (
              <Hint way="right" moved={swipe.moved}>
                I want this
              </Hint>
            )}
            {swipe.moved < 0 && (
              <Hint way="left" moved={swipe.moved}>
                Skip
              </Hint>
            )}
            <Question
              idea={current}
              headingRef={heading}
              onWant={() => void want(current, false)}
              onSkip={() => void skip(current)}
            >
              {skippedHere.length > 0 && (
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    const last = skippedHere.at(-1);
                    setSkipped(skipped.filter((id) => id !== last));
                  }}
                >
                  Bring back the last one
                </button>
              )}
            </Question>
          </div>
        ) : (
          <div key="end" className="deck-card">
            {end(heading)}
          </div>
        )}
      </div>
      {problem && <p role="alert">{problem}</p>}
      <p className="quiet">
        PMs and admins can see who voted. Everyone else sees the total.
      </p>
    </>
  );
}

/** Neighbouring cards have different colours, so the one below stands out. */
const tint = (ideas: Idea[], idea: Idea | undefined) =>
  idea && ideas.indexOf(idea) % 2 === 0 ? '' : 'pale';

function Hint(props: { way: Way; moved: number; children: string }) {
  return (
    <span
      className={`hint ${props.way}`}
      style={{ opacity: Math.min(1, Math.abs(props.moved) / 100) }}
      aria-hidden="true"
    >
      {props.children}
    </span>
  );
}

function Question(props: {
  idea: Idea;
  headingRef?: Ref<HTMLHeadingElement>;
  onWant?: () => void;
  onSkip?: () => void;
  children?: ReactNode;
}) {
  const { idea, headingRef, onWant, onSkip, children } = props;
  return (
    <>
      <div className="ask">
        <p>{nameAreas(idea)}</p>
        <h2 ref={headingRef} tabIndex={-1}>
          {idea.title}
        </h2>
        {idea.publicSummary && <p className="lead">{idea.publicSummary}</p>}
        <p className="actions">
          <button type="button" className="text-button" onClick={onSkip}>
            Skip
          </button>
          {children}
        </p>
      </div>
      <button type="button" className="want" onClick={onWant}>
        Yes, I want this
      </button>
    </>
  );
}
