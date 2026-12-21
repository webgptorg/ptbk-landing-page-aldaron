import { APPROACH_COMPARISONS } from '@/businesses/new/approachComparisons';
import { ApproachComparisonPage } from '@/businesses/new/ApproachComparisonPage';
import { notFound, redirect } from 'next/navigation';
import { ComparisonPage } from '@/businesses/new/InformationPages';
import { SHEET_COMPARISONS, RETIRED_COMPARISON_SLUGS, MISSING_DIFFERENCE } from '@/businesses/new/sheetComparisonData';
import { newPageMetadata } from '@/businesses/new/newMetadata';
type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams(){return [...SHEET_COMPARISONS, ...APPROACH_COMPARISONS].map(({slug})=>({slug}));}
export async function generateMetadata({params}:Props){const {slug}=await params;const approach=APPROACH_COMPARISONS.find(item=>item.slug===slug);if(approach)return newPageMetadata(`srovnani/${slug}`,`Promptbook versus ${approach.name.cs}`,approach.difference.cs);const item=SHEET_COMPARISONS.find(item=>item.slug===slug);return item?newPageMetadata(`srovnani/${slug}`,`Promptbook versus ${item.name}`,(item.difference ?? MISSING_DIFFERENCE).cs):{};}
export default async function Page({params}:Props){const {slug}=await params;if(APPROACH_COMPARISONS.some(item=>item.slug===slug))return <ApproachComparisonPage slug={slug}/>;if(RETIRED_COMPARISON_SLUGS.includes(slug))redirect('/cs/srovnani');if(!SHEET_COMPARISONS.some(item=>item.slug===slug))notFound();return <ComparisonPage slug={slug}/>;}
