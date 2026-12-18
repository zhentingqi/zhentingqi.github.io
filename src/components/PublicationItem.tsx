'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, Trophy } from 'lucide-react';
import { Publication } from '@/types/publication';
import { cn, shortVenue, venueKind, venueNotes, type VenueKind } from '@/lib/utils';
import PubFigure from '@/components/PubFigure';

// The venue badge: crimson for a conference or journal, light red for a workshop, dark grey for
// a preprint.
const VENUE_BADGE: Record<VenueKind, string> = {
    conference: 'bg-crimson text-white dark:text-paper',
    workshop: 'bg-crimson/20 text-crimson-deep',
    preprint: 'bg-[#4d4843] text-white dark:bg-[#5e5852]',
};

const MAX_AUTHORS = 15;
// How long the abstract and BibTeX blocks take to open or close.
const REVEAL_MS = 460;
const HEAD_AUTHORS = 8;

function AuthorName({ author }: { author: Publication['authors'][number] }) {
    return (
        <>
            <span className={cn(author.isHighlighted && 'underline decoration-1 underline-offset-[3px]')}>{author.name}</span>
            {author.isCorresponding && <sup className="text-crimson">*</sup>}
        </>
    );
}

// Long author lists show the first few names, plus the site owner if they come later.
function Authors({ pub }: { pub: Publication }) {
    const [expanded, setExpanded] = useState(false);
    const truncated = !expanded && pub.authors.length > MAX_AUTHORS;
    const selfIndex = pub.authors.findIndex((a) => a.isHighlighted);
    const head = truncated ? pub.authors.slice(0, HEAD_AUTHORS) : pub.authors;
    const self = truncated && selfIndex >= HEAD_AUTHORS ? pub.authors[selfIndex] : null;
    const hidden = pub.authors.length - head.length - (self ? 1 : 0);

    return (
        <p className="mt-1.5 text-[0.88rem] leading-relaxed text-muted">
            {head.map((a, i) => (
                <span key={i}>
                    <AuthorName author={a} />
                    {i < head.length - 1 && ', '}
                </span>
            ))}
            {self && (
                <>
                    {', …, '}
                    <AuthorName author={self} />
                </>
            )}
            {truncated && (
                <>
                    {', '}
                    <button
                        type="button"
                        onClick={() => setExpanded(true)}
                        className="text-muted underline decoration-dotted underline-offset-2 hover:text-crimson"
                    >
                        +{hidden} more
                    </button>
                </>
            )}
        </p>
    );
}

function Pill({ children, href, onClick, active }: { children: React.ReactNode; href?: string; onClick?: () => void; active?: boolean }) {
    const className = cn(
        'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-sans text-[0.75rem] font-medium transition-colors',
        active
            ? 'border-crimson bg-crimson-wash text-crimson'
            : 'border-line text-muted hover:border-crimson hover:text-crimson'
    );
    // A page of this site (a blog post) opens in the same tab; anything else in a new one.
    const external = href && !href.startsWith('/');
    return href ? (
        <a href={href} {...(external && { target: '_blank', rel: 'noopener noreferrer' })} className={className}>
            {children}
        </a>
    ) : (
        <button type="button" onClick={onClick} className={className}>
            {children}
        </button>
    );
}

/**
 * A block that opens and closes by growing and shrinking instead of popping in. It is only in
 * the page while it is open or moving, so the closed abstracts add nothing to the HTML.
 */
function Reveal({ show, children }: { show: boolean; children: React.ReactNode }) {
    const [rendered, setRendered] = useState(show);
    const [open, setOpen] = useState(show);
    const box = useRef<HTMLDivElement>(null);

    // Put the block in the page (still closed) when it is asked for; take it out once it has closed.
    useEffect(() => {
        if (show) {
            setRendered(true);
            return;
        }
        setOpen(false);
        const timer = setTimeout(() => setRendered(false), REVEAL_MS);
        return () => clearTimeout(timer);
    }, [show]);

    // A transition only runs from a state the browser has already worked out. Reading the height
    // makes it work out the closed state now, so opening always grows from it. (Waiting a frame
    // instead is a race: sometimes the block was inserted and opened in the same frame and
    // simply appeared.)
    useLayoutEffect(() => {
        if (!rendered || !show) return;
        void box.current?.offsetHeight;
        setOpen(true);
    }, [rendered, show]);

    if (!rendered) return null;
    return (
        <div
            ref={box}
            className={cn(
                'grid transition-[grid-template-rows,opacity] ease-in-out motion-reduce:transition-none',
                open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
            )}
            style={{ transitionDuration: `${REVEAL_MS}ms` }}
        >
            <div className="min-h-0 overflow-hidden">{children}</div>
        </div>
    );
}

// The frame every drawing sits in: the same shape as a post's picture in the Blogs gallery.
const FRAME = 'group/drawing block aspect-[1200/630] overflow-hidden rounded-xl bg-line-soft ring-1 ring-line';

/**
 * One paper as a gallery card: its drawing, then the venue, title, authors and links.
 * `wide` puts the drawing beside the text instead of above it, for a card that has a row to itself.
 */
export default function PublicationItem({ pub, wide = false }: { pub: Publication; wide?: boolean }) {
    const [panel, setPanel] = useState<'abstract' | 'bibtex' | null>(null);
    const [copied, setCopied] = useState(false);
    const toggle = (p: 'abstract' | 'bibtex') => setPanel(panel === p ? null : p);
    // The track is a plain grey label; an oral, a spotlight or an award is outlined, with a small trophy.
    const { honors, track } = venueNotes(pub);
    const abstract = pub.abstract || pub.description;
    const drawing = (
        <PubFigure
            id={pub.id}
            className="block h-full w-full transition-transform duration-500 ease-out group-hover/drawing:scale-[1.03] motion-reduce:transition-none"
        />
    );

    const copyBibtex = async () => {
        if (!pub.bibtex) return;
        await navigator.clipboard.writeText(pub.bibtex);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    };

    return (
        <article>
            <div className={cn(wide && 'sm:grid sm:grid-cols-[1.3fr_1fr] sm:items-center sm:gap-7')}>
                {pub.url ? (
                    <a href={pub.url} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true" className={FRAME}>
                        {drawing}
                    </a>
                ) : (
                    <div className={FRAME}>{drawing}</div>
                )}

                {/* The venue badge is as far below the drawing as the title is below the badge. */}
                <div className={cn('mt-5', wide && 'sm:mt-0')}>
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className={cn('rounded px-1.5 py-px font-sans text-[0.66rem] font-semibold tracking-wide', VENUE_BADGE[venueKind(pub)])}>
                            {shortVenue(pub)}
                        </span>
                        {track && <span className="rounded bg-line-soft px-1.5 py-px font-sans text-[0.66rem] font-medium text-muted">{track}</span>}
                        {honors.map((honor) => (
                            <span
                                key={honor}
                                className="inline-flex items-center gap-1 rounded border border-crimson/45 px-[5px] font-sans text-[0.66rem] font-medium text-crimson"
                            >
                                <Trophy className="h-[11px] w-[11px]" strokeWidth={2} aria-hidden="true" />
                                {honor}
                            </span>
                        ))}
                    </div>

                    {/* The gap above the title is wider than the one below it on purpose: the badge is a box
                        with a hard edge, while the authors' line brings its own space above the letters.
                        With this margin the two gaps look the same. */}
                    <h3 className={cn('mt-4 font-serif text-[1.15rem] font-semibold leading-snug text-ink', wide && 'sm:mt-[1.15rem] sm:text-[1.4rem]')}>
                        {pub.url ? (
                            <a href={pub.url} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-crimson">
                                {pub.title}
                            </a>
                        ) : (
                            pub.title
                        )}
                    </h3>

                    <Authors pub={pub} />

                    <div className="mt-3 flex flex-wrap gap-1.5">
                        {abstract && (
                            <Pill onClick={() => toggle('abstract')} active={panel === 'abstract'}>
                                Abstract
                            </Pill>
                        )}
                        {pub.url && <Pill href={pub.url}>{pub.arxivId ? 'arXiv' : 'Paper'}</Pill>}
                        {pub.pdfUrl && <Pill href={pub.pdfUrl}>PDF</Pill>}
                        {pub.code && <Pill href={pub.code}>Code</Pill>}
                        {pub.bibtex && (
                            <Pill onClick={() => toggle('bibtex')} active={panel === 'bibtex'}>
                                BibTeX
                            </Pill>
                        )}
                        {pub.blog && <Pill href={pub.blog}>Blog</Pill>}
                    </div>
                </div>
            </div>

            {abstract && (
                <Reveal show={panel === 'abstract'}>
                    <p className="mt-3 rounded-lg border-l-2 border-crimson bg-surface px-4 py-3 text-[0.9rem] leading-relaxed text-ink-soft">
                        {abstract}
                    </p>
                </Reveal>
            )}
            {pub.bibtex && (
                <Reveal show={panel === 'bibtex'}>
                    <div className="relative mt-3">
                        <pre className="overflow-x-auto rounded-lg border border-line bg-surface px-4 py-3 text-[0.75rem] leading-relaxed text-ink-soft">
                            {pub.bibtex}
                        </pre>
                        <button
                            type="button"
                            onClick={copyBibtex}
                            className="absolute right-2 top-2 rounded-md border border-line bg-paper px-2 py-0.5 font-sans text-[0.72rem] text-muted hover:text-crimson"
                        >
                            {copied ? <Check className="inline h-3.5 w-3.5" /> : 'Copy'}
                        </button>
                    </div>
                </Reveal>
            )}
        </article>
    );
}
