import { FromProject } from '@/businesses/from-project/FromProject';
import type { Metadata } from 'next';
export const metadata:Metadata={title:'Co automatizovat kolem vašeho projektu | Promptbook',description:'Zjistěte, jaké agendy kolem svého projektu můžete automatizovat.',robots:{index:false,follow:false},referrer:'no-referrer'};
export default function Page(){return <FromProject language="cs"/>;}
