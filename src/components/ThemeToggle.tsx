'use client';

import { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import { Moon, Sun } from 'lucide-react';

export default function ThemeToggle() {
    const { resolvedTheme, setTheme } = useTheme();
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);

    const isDark = mounted && resolvedTheme === 'dark';

    // The whole page cross-fades from one theme to the other (styled in globals.css). The browser
    // photographs the page, runs the callback, and fades to the result, so the class is put on
    // <html> right there; next-themes then sets the same class and remembers the choice.
    // Where the browser cannot do this, or the reader asked for less motion, the theme just switches.
    const toggle = () => {
        const next = isDark ? 'light' : 'dark';
        const doc = document as Document & { startViewTransition?: (update: () => void) => unknown };
        if (!doc.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setTheme(next);
            return;
        }
        doc.startViewTransition(() => {
            const root = document.documentElement;
            root.classList.remove('light', 'dark');
            root.classList.add(next);
            root.style.colorScheme = next;
            setTheme(next);
        });
    };

    return (
        <button
            type="button"
            onClick={toggle}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-line-soft hover:text-ink"
        >
            {mounted && (isDark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />)}
        </button>
    );
}
