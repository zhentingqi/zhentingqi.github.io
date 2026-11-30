'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { TAB_IDS, goToTab, tabHref, useTab, type TabId } from '@/lib/tabs';
import ThemeToggle from '@/components/ThemeToggle';

// The site's one top bar, pinned above every page. On the home page a tab swaps the view in
// place; from a blog post it links back to that view. Items come from content/config.toml,
// where each href is "#about", "#publications" or "#blogs".
// One underline marks the active tab and slides to the next one when the tab changes.
export default function TabNav({ items }: { items: { title: string; href: string }[] }) {
    const pathname = usePathname() ?? '/';
    const hashTab = useTab();
    const onHome = pathname === '/';
    const active: TabId = onHome ? hashTab : pathname.startsWith('/blogs') ? 'blogs' : 'about';

    const tabs = items
        .map((item) => ({ title: item.title, id: item.href.replace(/^#/, '') as TabId }))
        .filter((item) => (TAB_IDS as readonly string[]).includes(item.id));

    // Where the underline sits: under the label of the active tab, measured from the list.
    const list = useRef<HTMLUListElement>(null);
    const [line, setLine] = useState<{ left: number; width: number } | null>(null);
    // The first placement must not slide in from the corner, so the transition starts after it.
    const [animate, setAnimate] = useState(false);

    useLayoutEffect(() => {
        const ul = list.current;
        if (!ul) return;
        const place = () => {
            const link = ul.querySelector<HTMLElement>('a[aria-current="page"]');
            if (!link) return setLine(null);
            const style = getComputedStyle(link);
            const padLeft = parseFloat(style.paddingLeft);
            const padRight = parseFloat(style.paddingRight);
            const item = link.parentElement as HTMLElement;
            setLine({ left: item.offsetLeft + padLeft, width: link.offsetWidth - padLeft - padRight });
        };
        place();
        // Web fonts and window resizes change the widths of the labels.
        const observer = new ResizeObserver(place);
        observer.observe(ul);
        const frame = requestAnimationFrame(() => setAnimate(true));
        return () => {
            observer.disconnect();
            cancelAnimationFrame(frame);
        };
    }, [active]);

    return (
        <nav aria-label="Main" className="font-sans sticky top-0 z-20 border-b border-line bg-paper/85 backdrop-blur-md">
            <div className="mx-auto flex max-w-[790px] items-center px-4 sm:px-6">
                {/* Spacer balancing the toggle so the tabs stay centered on wider screens */}
                <span className="hidden w-9 shrink-0 sm:block" />
                <ul ref={list} className="relative flex min-w-0 flex-1 justify-center gap-2 sm:gap-4">
                    {tabs.map(({ id, title }) => {
                        const isActive = id === active;
                        return (
                            <li key={id}>
                                <Link
                                    href={tabHref(id)}
                                    scroll={false}
                                    onClick={(event) => {
                                        if (!onHome || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                                        event.preventDefault();
                                        goToTab(id);
                                    }}
                                    aria-current={isActive ? 'page' : undefined}
                                    data-title={title}
                                    className={cn(
                                        'relative block whitespace-nowrap px-2 py-3 text-[0.9rem] transition-colors duration-200 sm:px-3 sm:text-[0.95rem]',
                                        // An invisible bold copy of the label reserves the active width, so tabs never shift.
                                        'after:invisible after:block after:h-0 after:overflow-hidden after:font-medium after:content-[attr(data-title)]',
                                        isActive ? 'font-medium text-ink' : 'text-muted hover:text-ink',
                                    )}
                                >
                                    {title}
                                    {/* Until the sliding underline has been measured, the active tab carries its own. */}
                                    {isActive && !line && <span className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-crimson sm:inset-x-3" />}
                                </Link>
                            </li>
                        );
                    })}
                    {line && (
                        <li
                            aria-hidden="true"
                            className={cn(
                                'pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-full bg-crimson',
                                animate && 'transition-[transform,width] duration-300 ease-[cubic-bezier(0.2,0.7,0.2,1)] motion-reduce:transition-none',
                            )}
                            style={{ width: line.width, transform: `translateX(${line.left}px)` }}
                        />
                    )}
                </ul>
                <ThemeToggle />
            </div>
        </nav>
    );
}
