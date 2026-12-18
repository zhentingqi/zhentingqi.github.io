'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { WechatIcon } from '@/components/Icons';

const CARD_WIDTH = 184;
const EDGE_MARGIN = 8;

/**
 * WeChat has no profile page to link to, so this button shows a QR code to scan instead.
 * The code appears while the pointer is over the button, and a click or tap keeps it open
 * until the next click elsewhere or Escape (there is no hover on a phone).
 */
export default function WechatButton({ src, className, iconClassName }: { src: string; className: string; iconClassName: string }) {
    const [hovered, setHovered] = useState(false);
    const [pinned, setPinned] = useState(false);
    const root = useRef<HTMLSpanElement>(null);
    const open = hovered || pinned;
    // The code is centered under the button, then pushed back inside the window if it would
    // stick out (on a phone the button can sit close to either edge). It is placed while hidden
    // too: a hidden card still counts toward the page's width, and one hanging past the right
    // edge would let a phone scroll sideways. Until it is measured it lines up with the
    // button's right edge, which never sticks out on the right.
    const [left, setLeft] = useState<number | null>(null);

    useLayoutEffect(() => {
        const place = () => {
            const rect = root.current?.getBoundingClientRect();
            if (!rect) return;
            const centered = rect.left + rect.width / 2 - CARD_WIDTH / 2;
            const max = document.documentElement.clientWidth - CARD_WIDTH - EDGE_MARGIN;
            setLeft(Math.min(Math.max(centered, EDGE_MARGIN), max) - rect.left);
        };
        place();
        window.addEventListener('resize', place);
        return () => window.removeEventListener('resize', place);
    }, [open]); // placed again on opening, in case the page has shifted since

    useEffect(() => {
        if (!open) return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;
            setPinned(false);
            setHovered(false);
        };
        const onPointerDown = (event: PointerEvent) => {
            if (root.current?.contains(event.target as Node)) return;
            setPinned(false);
            setHovered(false);
        };
        window.addEventListener('keydown', onKey);
        document.addEventListener('pointerdown', onPointerDown);
        return () => {
            window.removeEventListener('keydown', onKey);
            document.removeEventListener('pointerdown', onPointerDown);
        };
    }, [open]);

    return (
        <span
            ref={root}
            className="relative inline-flex"
            onPointerEnter={(event) => event.pointerType === 'mouse' && setHovered(true)}
            onPointerLeave={() => setHovered(false)}
        >
            <button
                type="button"
                aria-label="WeChat"
                aria-expanded={open}
                aria-controls="wechat-qr"
                onClick={() => setPinned((value) => !value)}
                className={cn(className, 'cursor-pointer', open && 'border-crimson text-crimson')}
            >
                <WechatIcon className={iconClassName} />
            </button>

            {/* The top padding bridges the gap to the button, so the pointer can move onto the code. */}
            <span
                id="wechat-qr"
                role="dialog"
                aria-label="WeChat QR code"
                className={cn(
                    'absolute top-full z-30 pt-2 transition-[opacity,transform,visibility] duration-150',
                    open ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-1 opacity-0',
                )}
                style={left === null ? { right: 0, width: CARD_WIDTH } : { left, width: CARD_WIDTH }}
            >
                <span className="block rounded-lg border border-line bg-white p-2.5 text-center shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
                    <Image src={src} alt="QR code to add Zhenting Qi on WeChat" width={164} height={164} className="block h-[164px] w-[164px]" />
                    <span className="mt-1.5 block font-sans text-[0.72rem] leading-snug text-[#6a645c]">Scan to add me on WeChat</span>
                </span>
            </span>
        </span>
    );
}
