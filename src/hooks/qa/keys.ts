/**
 * Centralized query keys for the Ask Moulana feature.
 * Every hook and mutation imports from here
 *
 * Key shapes:
 *   feed()                       → public answered feed (paginated)
 *   search(q)                    → full-text search results (paginated)
 *   question(id)                 → single question detail
 *   myQuestions()                → the current user's own questions (paginated)
 *   scholarQueue()               → scholar pick-list (paginated)
 */
export const qaKeys = {
  all: ['qa'] as const,

  feed: () => ['qa', 'feed'] as const,
  search: (q: string) => ['qa', 'search', q] as const,
  question: (id: string) => ['qa', 'question', id] as const,
  myQuestions: () => ['qa', 'my-questions'] as const,
  scholarQueue: () => ['qa', 'scholar-queue'] as const,
};
