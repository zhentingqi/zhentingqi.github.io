'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { TableOfContents, X } from 'lucide-react';
import { scrollToSection } from '@/components/blog/TocLink';

interface TocItem {
    id: string;
    text: string;
    level: 2 | 3 | 4;
    number?: string;
}

/**
 * From these widths up the open panel and its button fit in the free left margin, so the panel
 * can stay open while reading. A post without margin notes is centered and has a wider margin.
 * Keep in step with the media queries on `.b-toc-backdrop` in blog.css.
 */
const PINNED_CENTERED = '(min-width: 1440px)';
const PINNED_WITH_MARGIN = '(min-width: 1560px)';

/**
 * The table of contents: a button at the left edge with a panel attached to its left. The two
 * slide as one piece, so opening the panel carries the button out with it and the same button
 * closes it. The panel is only as tall as its list, up to the height of the window.
 * The section being read is marked. On narrow screens the panel overlays the page and
 * closes after a jump; on very wide screens it stays open beside the text while the reader
 * jumps between sections. A click anywhere outside the panel closes it at any width.
 */
export default function TocDrawer({ items }: { items: TocItem[] }) {
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(items[0]?.id);
    const button = useRef<HTMLButtonElement>(null);
    const panel = useRef<HTMLElement>(null);

    const close = useCallback((returnFocus = true) => {
        setOpen(false);
        if (returnFocus) button.current?.focus();
    }, []);

    // Track which section is under the top of the viewport.
    useEffect(() => {
        const headings = items.map((item) => document.getElementById(item.id)).filter((el): el is HTMLElement => el !== null);
        if (headings.length === 0) return;

        let frame = 0;
        const update = () => {
            frame = 0;
            let current = headings[0];
            for (const heading of headings) {
                if (heading.getBoundingClientRect().top <= 120) current = heading;
            }
            setActive(current.id);
        };
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(update);
        };
        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', onScroll);
            if (frame) cancelAnimationFrame(frame);
        };
    }, [items]);

    // Escape closes the panel, and so does a click anywhere outside it. Opening it moves focus inside.
    useEffect(() => {
        if (!open) return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') close();
        };
        const onPointerDown = (event: PointerEvent) => {
            const target = event.target as Node | null;
            if (!target || panel.current?.contains(target) || button.current?.contains(target)) return;
            close(false);
        };
        window.addEventListener('keydown', onKey);
        document.addEventListener('pointerdown', onPointerDown);
        // Bring the section being read into view inside the panel, then put focus on it.
        const current =
            panel.current?.querySelector<HTMLElement>('a[aria-current]') ?? panel.current?.querySelector<HTMLElement>('a');
        current?.scrollIntoView({ block: 'center' });
        // The panel only becomes focusable once it is shown, which is a frame after this runs.
        const frame = requestAnimationFrame(() => current?.focus({ preventScroll: true }));
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('keydown', onKey);
            document.removeEventListener('pointerdown', onPointerDown);
        };
    }, [open, close]);

    // Jumping to a section scrolls there smoothly. On narrow screens the panel gets out of the way first.
    const onJump = (event: React.MouseEvent<HTMLAnchorElement>, id: string) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const pinned = button.current?.closest('.b-centered') ? PINNED_CENTERED : PINNED_WITH_MARGIN;
        if (!window.matchMedia(pinned).matches) close(false);
        scrollToSection(event, id);
    };

    return (
        <>
            <div className={`b-toc-backdrop${open ? ' is-open' : ''}`} onClick={() => close(false)} aria-hidden="true" />

            <div className={`b-toc${open ? ' is-open' : ''}`}>
                <nav ref={panel} id="post-toc" className="b-toc-panel" aria-label="Table of contents" inert={!open}>
                    <p className="b-toc-head">Contents</p>
                    <ol>
                        {items.map((item) => (
                            <li key={item.id} className={`lv-${item.level}`}>
                                <a href={`#${item.id}`} aria-current={item.id === active ? 'location' : undefined} onClick={(event) => onJump(event, item.id)}>
                                    <span className="b-toc-num">{item.number}</span>
                                    {item.text}
                                </a>
                            </li>
                        ))}
                    </ol>
                    <a href="#top" className="b-toc-top" onClick={(event) => onJump(event, 'top')}>
                        Back to top
                    </a>
                </nav>

                <button
                    ref={button}
                    type="button"
                    className="b-toc-btn"
                    aria-expanded={open}
                    aria-controls="post-toc"
                    aria-label={open ? 'Close contents' : 'Contents'}
                    onClick={() => setOpen((value) => !value)}
                >
                    {open ? <X size={18} strokeWidth={1.5} aria-hidden="true" /> : <TableOfContents size={18} strokeWidth={1.5} aria-hidden="true" />}
                    {!open && <span>Contents</span>}
                </button>
            </div>
        </>
    );
}
