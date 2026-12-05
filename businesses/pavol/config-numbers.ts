import type { SupportedHomepageLanguage } from '@/lib/homepage-language';
import type { LucideIcon } from 'lucide-react';
import { Bot, BriefcaseBusiness, FolderKanban } from 'lucide-react';

export type PavolNumber = {
    icon: LucideIcon;
    value: string;
    label: string;
};

export const PAVOL_EXPERIENCE_YEARS = { development: 16, appliedAi: 4 } as const;

export const pavolNumbers: Record<SupportedHomepageLanguage, PavolNumber[]> = {
    cs: [
        {
            icon: BriefcaseBusiness,
            value: String(PAVOL_EXPERIENCE_YEARS.development) + '+',
            label: 'let vývoje',
        },
        {
            icon: Bot,
            value: String(PAVOL_EXPERIENCE_YEARS.appliedAi) + '+',
            label: 'roky s AI v praxi',
        },
        {
            icon: FolderKanban,
            value: '10+',
            label: 'projektů od prototypu ke spuštění',
        },
    ],
    en: [
        {
            icon: BriefcaseBusiness,
            value: String(PAVOL_EXPERIENCE_YEARS.development) + '+',
            label: 'years building software',
        },
        {
            icon: Bot,
            value: String(PAVOL_EXPERIENCE_YEARS.appliedAi) + '+',
            label: 'years applying AI',
        },
        {
            icon: FolderKanban,
            value: '10+',
            label: 'projects from prototype to launch',
        },
    ],
};
