import { PAVOL_CONTAINER_CLASS_NAME } from '@/businesses/pavol/layout';
import type { PavolPageContent } from '@/businesses/pavol/pavolContent';
import { PavolPortrait } from '@/components/people/PavolPortrait';
import { Button } from '@/components/ui/button';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { useId, type CSSProperties } from 'react';

const DROP_PATH =
    'M .067 .235 C .218 .067 .507 .014 .715 .117 C .883 .195 .961 .361 .965 .478 C .976 .574 .844 .594 .743 .704 C .639 .817 .569 .94 .357 .972 C .173 .995 .069 .917 .031 .773 C -.018 .573 -.022 .376 .067 .235 Z';

function PavolLinenDropPortrait() {
    const clipId = useId();
    const clipStyle = { '--pavol-drop-mask': 'url("#' + clipId + '")' } as CSSProperties;

    return (
        <figure className="pavol-drop" style={clipStyle}>
            <svg className="absolute" width="0" height="0" aria-hidden="true" focusable="false">
                <defs>
                    <clipPath id={clipId} clipPathUnits="objectBoundingBox">
                        <path d={DROP_PATH} />
                    </clipPath>
                </defs>
            </svg>
            <div className="pavol-drop-cast" aria-hidden="true" />
            <div className="pavol-drop-face">
                <div className="pavol-drop-image">
                    <PavolPortrait
                        priority
                        sizes="(min-width: 896px) 322px, (min-width: 544px) 252px, 55vw"
                        hatSizes="(min-width: 896px) 128px, (min-width: 544px) 100px, 22vw"
                    />
                </div>
            </div>
        </figure>
    );
}

export function PavolHero({
    content,
    onPrimaryAction,
}: {
    readonly content: PavolPageContent['hero'];
    readonly onPrimaryAction?: () => void;
}) {
    const titleId = useId();

    return (
        <section className="pavol-hero" aria-labelledby={titleId} data-pavol-hero-treatment="lined-linen-drop">
            <div className={PAVOL_CONTAINER_CLASS_NAME + ' pavol-hero-layout'}>
                <div className="pavol-hero-intro min-w-0">
                    <h1 id={titleId} className="pavol-hero-name">{content.title}</h1>
                    <p className="pavol-hero-claim">
                        {content.introduction.split('\n').map((line, index) => (
                            <span key={index} className={index === 0 ? 'block' : 'block pavol-hero-claim-accent'}>{line}</span>
                        ))}
                    </p>
                    <p className="pavol-hero-description">{content.description}</p>
                    <div className="pavol-hero-actions">
                        <Button asChild size="lg" className="pavol-primary-button pavol-hero-button h-11 px-4 text-sm">
                            <a href="#contact" onClick={onPrimaryAction}>
                                {content.primaryAction}
                                <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                            </a>
                        </Button>
                        <Button
                            asChild
                            size="lg"
                            variant="outline"
                            className="pavol-hero-button pavol-hero-avatar-button h-auto min-h-11 whitespace-normal px-4 py-2 text-center text-sm"
                        >
                            <a href="/avatar">{content.avatarAction}</a>
                        </Button>
                        <a href="#projects" className="pavol-hero-projects inline-flex min-h-11 items-center gap-2 text-sm font-bold underline underline-offset-4">
                            {content.secondaryAction}
                            <ArrowDown aria-hidden="true" className="h-4 w-4" />
                        </a>
                    </div>
                    <p className="pavol-hero-badge">{content.badges.at(-1)}</p>
                </div>
                <PavolLinenDropPortrait />
            </div>
        </section>
    );
}
