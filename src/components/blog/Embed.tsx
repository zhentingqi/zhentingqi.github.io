'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

interface EmbedProps {
    /** The page to show: a self-contained page of the post, kept under public/blogs/<slug>/. */
    src: string;
    /** What the embedded page is, for screen readers. */
    title: string;
    /** Its height, as CSS. */
    height?: string;
    /** Let the page set its own height by posting `{ type: 'transcriptHeight', h }` to its parent. */
    fit?: boolean;
    /** The narrowest the page can be drawn; a narrower screen scrolls it sideways. */
    minWidth?: number;
    /** The caption may be the `caption` prop or the children (for captions with links or math). */
    caption?: ReactNode;
    children?: ReactNode;
    wide?: boolean;
    /** Set to false when the caption already carries its own "Figure N". */
    numbered?: boolean;
}

/**
 * A self-contained interactive page shown inside a post, such as a demo: framed like a figure,
 * with a caption. The page keeps its own look, so it sits on white inside a thin rule.
 */
export default function Embed({ src, title, height = '620px', fit, minWidth, caption, children, wide, numbered = true }: EmbedProps) {
    const frame = useRef<HTMLIFrameElement>(null);
    const [fitted, setFitted] = useState<number>();

    useEffect(() => {
        if (!fit) return;
        const listen = (event: MessageEvent) => {
            if (event.source !== frame.current?.contentWindow) return;
            const data = event.data as { type?: string; h?: number } | null;
            if (data?.type === 'transcriptHeight' && typeof data.h === 'number' && data.h > 0) setFitted(data.h);
        };
        window.addEventListener('message', listen);
        return () => window.removeEventListener('message', listen);
    }, [fit]);

    const text = caption ?? children;
    return (
        <figure className={['fig', 'fig-embed', wide && 'fig-wide', !numbered && 'fig-unnumbered'].filter(Boolean).join(' ')}>
            <div className="fig-embed-frame">
                <iframe ref={frame} src={src} title={title} loading="lazy" style={{ height: fitted ? `${fitted}px` : height, minWidth }} />
            </div>
            {text && <figcaption>{text}</figcaption>}
        </figure>
    );
}
