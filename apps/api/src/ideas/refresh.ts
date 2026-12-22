import type { Database } from '../db/database.ts';
import { listBoards, replaceBoardIdeas } from '../db/ideas.ts';
import type { JiraClient } from '../jira/client.ts';
import { mapStatus } from './status.ts';

export interface Refresher {
  /** Copies every board from Jira. Answers false if any board failed. */
  refresh(): Promise<boolean>;
  /** Refreshes now and then on a timer. Returns a function that stops it. */
  start(everyMinutes: number): () => void;
}

export function createRefresher(db: Database, jira: JiraClient): Refresher {
  let running: Promise<boolean> | undefined;

  async function refreshBoard(boardId: string, projectKey: string) {
    try {
      // Nothing is changed until the whole list has arrived.
      const latest = await jira.listSmallChangeIdeas(projectKey);
      replaceBoardIdeas(db, boardId, latest, new Date());
      for (const idea of latest) {
        if (!mapStatus(boardId, idea.statusId)) {
          console.warn(
            `${idea.key} is hidden. Its status ${idea.statusId} is not in the settings for ${boardId}.`,
          );
        }
      }
      return true;
    } catch (error) {
      console.error(
        `Could not refresh ${boardId}. The app is showing the last good copy.`,
        error,
      );
      return false;
    }
  }

  async function refreshAll() {
    const results = await Promise.all(
      listBoards(db).map((board) =>
        refreshBoard(board.id, board.jiraProjectKey),
      ),
    );
    return results.every(Boolean);
  }

  function refresh() {
    // If a refresh is already running, wait for that one.
    running ??= refreshAll().finally(() => {
      running = undefined;
    });
    return running;
  }

  return {
    refresh,
    start(everyMinutes) {
      void refresh();
      const timer = setInterval(() => void refresh(), everyMinutes * 60_000);
      return () => clearInterval(timer);
    },
  };
}
