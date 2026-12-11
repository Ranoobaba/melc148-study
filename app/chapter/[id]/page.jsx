import { notFound } from 'next/navigation';
import ChapterView from '@/components/ChapterView';
import { chapters, chapterById } from '@/lib/bank';

export const dynamicParams = false;

export function generateStaticParams() {
  return chapters.map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  return { title: chapterById[id] ? `${chapterById[id].title} | MELC 148 final drill` : 'MELC 148 final drill' };
}

export default async function ChapterPage({ params }) {
  const { id } = await params;
  if (!chapterById[id]) notFound();
  return <ChapterView id={id} />;
}
