export function describeComments(count: number) {
  if (count === 0) return 'No comments yet';
  return count === 1 ? '1 comment' : `${count} comments`;
}

/** How many people an idea would help, from 1 to 5. */
const REACH = ['Just me', 'My team', 'A few teams', 'Most teams', 'Everyone'];
export const describeReach = (reach: number) => REACH[reach - 1];

export function describeVotes(count: number) {
  return `${count} ${count === 1 ? 'vote' : 'votes'}`;
}

/** Said to someone who has just voted, so the total includes them. */
export function describeCrowd(count: number) {
  if (count <= 1) return 'You are the first to want';
  return count === 2
    ? 'You and one other person want'
    : `You and ${count - 1} others want`;
}
