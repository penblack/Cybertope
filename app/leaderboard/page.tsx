import Link from 'next/link';

export const metadata = { title: 'Leaderboard retired · CyberTope' };

// The public leaderboard is retired. It published scores for any endpoint without
// proof of ownership, and its query exposed submitters' email addresses.
export default function LeaderboardRetired() {
  return (
    <main className="mx-auto max-w-xl px-6 py-32 text-fg">
      <h1 className="text-[32px] font-medium leading-[1.15] tracking-[-0.02em]">The public leaderboard is retired</h1>
      <p className="mt-4 leading-[1.6] text-fg-2">
        CyberTope now tests agents privately, for the teams that run them. Scores are no longer published.
      </p>
      <Link href="/" className="mt-8 inline-block text-lamp-ink transition-colors duration-150 hover:text-lamp">
        Back to the home page
      </Link>
    </main>
  );
}
