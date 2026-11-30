'use client';

import { useRef, type CSSProperties } from 'react';
import { X } from 'lucide-react';

interface ZoomImageProps {
    src: string;
    alt: string;
    width?: number;
    height?: number;
    style?: CSSProperties;
}

const OPEN_MS = 320;
const CLOSE_MS = 260;
const EASE = 'cubic-bezier(0.2, 0.7, 0.2, 1)';

/**
 * An image that opens enlarged in a dialog when clicked. The dialog fills the screen, shows the
 * image as large as fits, and closes on a click anywhere, on the close button, or with Escape.
 * The picture grows out of its place in the text and shrinks back into it, while the dark
 * ground fades in and out, so nothing pops.
 */
export default function ZoomImage({ src, alt, width, height, style }: ZoomImageProps) {
    const dialog = useRef<HTMLDialogElement>(null);
    const small = useRef<HTMLImageElement>(null);
    const large = useRef<HTMLImageElement>(null);
    const closing = useRef(false);

    const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /** The transform that puts the enlarged picture exactly over the one in the text. */
    const overSmall = () => {
        const from = small.current?.getBoundingClientRect();
        const to = large.current?.getBoundingClientRect();
        if (!from || !to || !to.width || !to.height) return null;
        const scale = from.width / to.width;
        const x = from.left + from.width / 2 - (to.left + to.width / 2);
        const y = from.top + from.height / 2 - (to.top + to.height / 2);
        return `translate(${x}px, ${y}px) scale(${scale})`;
    };

    const open = () => {
        const box = dialog.current;
        if (!box || box.open) return;
        closing.current = false;
        box.showModal();
        document.documentElement.classList.add('is-lightbox-open');
        if (reducedMotion()) return;

        const start = overSmall();
        const timing = { duration: OPEN_MS, easing: EASE };
        if (start) large.current?.animate([{ transform: start }, { transform: 'none' }], timing);
        box.animate([{ opacity: 0 }, { opacity: 1 }], { ...timing, pseudoElement: '::backdrop' });
        box.querySelector('.fig-lightbox-close')?.animate([{ opacity: 0 }, { opacity: 1 }], timing);
    };

    const close = () => {
        const box = dialog.current;
        if (!box || !box.open || closing.current) return;
        const end = reducedMotion() ? null : overSmall();
        if (!end || !large.current) {
            box.close();
            return;
        }
        closing.current = true;
        // `forwards` holds the last frame until the dialog is really closed, so nothing flashes back.
        const timing = { duration: CLOSE_MS, easing: EASE, fill: 'forwards' as const };
        const shrink = large.current.animate([{ transform: 'none' }, { transform: end }], timing);
        const fade = box.animate([{ opacity: 1 }, { opacity: 0 }], { ...timing, pseudoElement: '::backdrop' });
        const button = box.querySelector('.fig-lightbox-close')?.animate([{ opacity: 1 }, { opacity: 0 }], timing);
        const finish = () => {
            box.close();
            shrink.cancel();
            fade.cancel();
            button?.cancel();
            closing.current = false;
        };
        shrink.finished.then(finish, finish);
    };

    return (
        <>
            <button type="button" className="fig-zoom" onClick={open} aria-label={alt ? `Enlarge image: ${alt}` : 'Enlarge image'}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img ref={small} src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async" style={style} />
            </button>
            <dialog
                ref={dialog}
                className="fig-lightbox"
                aria-label={alt || 'Enlarged image'}
                onClick={close}
                // Escape asks to close: shrink the picture back first instead of vanishing.
                onCancel={(event) => {
                    event.preventDefault();
                    close();
                }}
                onClose={() => document.documentElement.classList.remove('is-lightbox-open')}
            >
                {/* The size is given so the picture has its final box at once, before it is decoded. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img ref={large} src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async" />
                <button type="button" className="fig-lightbox-close" aria-label="Close">
                    <X size={20} strokeWidth={1.75} />
                </button>
            </dialog>
        </>
    );
}
