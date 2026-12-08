import PavolQuiz from '@/businesses/pavol/quiz/PavolQuiz';
import { PAVOL_QUIZ_HEADER, PAVOL_QUIZ_PATH } from '@/businesses/pavol/quiz/quizPaths';
import '@/businesses/pavol/quiz/quiz.css';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';

const description = 'Poznáš, které příspěvky napsal Pavol Hejný a které vytvořila AI?';

export const metadata: Metadata = {
    title: { absolute: 'Pavol nebo AI?' },
    description,
    alternates: { canonical: 'https://www.pavolhejny.cz' + PAVOL_QUIZ_PATH },
    openGraph: { title: 'Pavol nebo AI?', description, type: 'website', locale: 'cs_CZ' },
};

export default async function PavolQuizPage() {
    if ((await headers()).get(PAVOL_QUIZ_HEADER) !== '1') notFound();
    return <div className="pavol-nebo-ai"><PavolQuiz /></div>;
}
