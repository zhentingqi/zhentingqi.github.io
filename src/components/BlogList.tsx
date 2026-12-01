import Image from 'next/image';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { TYPE_LABEL, formatDate, type PostMeta } from '@/lib/blog-shared';

/**
 * One post as a card: its preview picture, then its date, kind, title and description. The
 * picture is the post's card (the one with the title on it that link previews use), or its
 * `thumb` while it has no card. `wide` puts the picture beside the text instead of above it.
 * The whole card is one link.
 */
export function BlogCard({ post, wide = false, className }: { post: PostMeta; wide?: boolean; className?: string }) {
    const picture = post.card ?? post.thumb;
    const titled = Boolean(post.card);
    return (
        <div className={cn('group relative', wide && 'sm:grid sm:grid-cols-[1.3fr_1fr] sm:items-center sm:gap-7', className)}>
            {/* One link covers the whole card: picture, title and description. */}
            <Link href={`/blogs/${post.slug}/`} aria-label={post.title} className="absolute inset-0 z-10 rounded-xl" />
            <div className={cn('relative overflow-hidden rounded-xl bg-surface ring-1 ring-line', titled ? 'aspect-[1200/630]' : 'aspect-[16/9]')}>
                {picture ? (
                    <Image
                        src={picture}
                        alt=""
                        fill
                        sizes="(min-width: 640px) 420px, 100vw"
                        className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
                    />
                ) : (
                    <span className="absolute inset-0 grid place-items-center font-sans text-[0.8rem] uppercase tracking-[0.14em] text-muted">{TYPE_LABEL[post.type]}</span>
                )}
            </div>

            <div className={cn('mt-3.5', wide && 'sm:mt-0')}>
                <p className="font-sans text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-crimson">
                    <time dateTime={post.date}>{formatDate(post.date)}</time>
                    <span className="font-medium text-muted"> · {TYPE_LABEL[post.type]}</span>
                </p>
                <h3
                    className={cn(
                        'mt-1.5 font-serif font-semibold leading-snug text-ink transition-colors group-hover:text-crimson',
                        wide ? 'text-[1.15rem] sm:text-[1.4rem]' : 'text-[1.15rem]',
                    )}
                >
                    {post.title}
                </h3>
                {post.description && <p className={cn('mt-1.5 text-[0.92rem] leading-relaxed text-muted', wide ? 'sm:line-clamp-5' : 'line-clamp-3')}>{post.description}</p>}
            </div>
        </div>
    );
}

/**
 * The Blogs view of the home page: a gallery of posts, two to a row. With an odd number of
 * posts the newest one takes a full row, picture beside text, so the grid never ends on a lone
 * card.
 */
export default function BlogList({ posts }: { posts: PostMeta[] }) {
    const leadFirst = posts.length % 2 === 1;

    return (
        <ul className="grid gap-x-7 gap-y-10 sm:grid-cols-2">
            {posts.map((post, index) => {
                const wide = leadFirst && index === 0;
                return (
                    <li key={post.slug} className={cn(wide && 'sm:col-span-2')}>
                        <BlogCard post={post} wide={wide} />
                    </li>
                );
            })}
        </ul>
    );
}
