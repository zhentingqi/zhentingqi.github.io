'use client';

import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Wraps everything under the top bar. When a link takes the reader to another page of the site
 * (a post from the Blogs gallery, or back), the new page fades in instead of snapping into
 * place. Nothing animates on the first load, and switching tabs on the home page is handled
 * separately (the path does not change there).
 */
export default function RouteFade({ children }: { children: ReactNode }) {
    const pathname = usePathname();
    const box = useRef<HTMLDivElement>(null);
    const first = useRef(true);

    useLayoutEffect(() => {
        if (first.current) {
            first.current = false;
            return;
        }
        const element = box.current;
        if (!element) return;
        // Restart the animation: drop the class, let the browser notice, put it back.
        element.classList.remove('route-in');
        void element.offsetWidth;
        element.classList.add('route-in');
    }, [pathname]);

    return <div ref={box}>{children}</div>;
}
