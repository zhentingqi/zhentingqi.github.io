import type { Metadata } from 'next';
import Link from 'next/link';
import { JetBrains_Mono } from 'next/font/google';
import 'katex/dist/katex.min.css';
import './blog.css';
import { getBlogConfig } from '@/lib/blog';

// Newsreader (titles), Goeist Serif (text) and Instrument Sans (small UI text) are loaded by the
// root layout for the whole site; only the code face is specific to posts.
const jetbrains = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', display: 'swap' });

export function generateMetadata(): Metadata {
    const blog = getBlogConfig();
    return {
        metadataBase: new URL(blog.url),
        description: blog.description,
        alternates: {
            types: { 'application/rss+xml': [{ url: '/blogs/rss.xml', title: `${blog.author} · ${blog.title}` }] },
        },
    };
}

// Blog posts sit under the site's top bar (rendered by the root layout) and use the
// reading typography from docs/blog-design.md. The list of posts is the Blogs view of the home page.
export default function BlogLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    const blog = getBlogConfig();
    const year = new Date().getFullYear();

    return (
        <div className={`blog ${jetbrains.variable}`}>
            <div className="b-container">
                <main>{children}</main>
                <footer className="b-footer">
                    <span>
                        © {year} {blog.author}
                    </span>
                    <Link href="/#blogs">All posts</Link>
                    <Link href="/blogs/tags/">Tags</Link>
                    <a href="/blogs/rss.xml">RSS</a>
                </footer>
            </div>
        </div>
    );
}
