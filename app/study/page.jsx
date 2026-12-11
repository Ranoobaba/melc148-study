import { Suspense } from 'react';
import StudySession from '@/components/StudySession';

export const metadata = { title: 'Study | MELC 148 final drill' };

export default function StudyPage() {
  return (
    <Suspense fallback={<main className="page narrow" />}>
      <StudySession />
    </Suspense>
  );
}
