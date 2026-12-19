import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'An LLM cost report | Tokenwise',
  description: 'See how much this team could save on its LLM API bill, and check your own in a minute.',
  // Unlisted: anyone with the link can open it and link previews work, but search engines are asked to skip it.
  robots: { index: false, follow: true },
  openGraph: { title: 'An LLM cost report | Tokenwise', type: 'website', siteName: 'Tokenwise' },
  twitter: { card: 'summary_large_image', title: 'An LLM cost report | Tokenwise' },
};

export default function ReportLayout({ children }: { children: React.ReactNode }) {
  return children;
}
