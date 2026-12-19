import { OG_ALT, OG_SIZE, reportImage } from '@/lib/reports/og';

export const alt = OG_ALT;
export const size = OG_SIZE;
export const contentType = 'image/png';

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return reportImage(id);
}
