import { FromProject } from '@/businesses/from-project/FromProject';
import type { Metadata } from 'next';
export const metadata:Metadata={title:'What to automate around your project | Promptbook',description:'Find out what can run in the background of your project.',robots:{index:false,follow:false},referrer:'no-referrer'};
export default function Page(){return <FromProject language="en"/>;}
