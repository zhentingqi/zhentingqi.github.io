import Image from 'next/image';
import Link from 'next/link';
import { TYPE_LABEL, getPost } from '@/lib/blog';

/**
 * A pointer from one post to another, set between two paragraphs: `<PostRef slug="EoM" />`.
 * It is a tinted block with the other post's picture, title and standfirst, and the whole
 * block is the link.
 */
export default function PostRef({ slug, label = 'Related post' }: { slug: string; label?: string }) {
    const post = getPost(slug);
    if (!post) return null;
    const picture = post.card ?? post.thumb;

    return (
        <Link href={`/blogs/${post.slug}/`} className="b-ref">
            {picture && (
                <span className="b-ref-picture">
                    <Image src={picture} alt="" fill sizes="200px" />
                </span>
            )}
            <span className="b-ref-text">
                <span className="b-ref-kicker">
                    {label} · {TYPE_LABEL[post.type]}
                </span>
                <span className="b-ref-title">{post.title}</span>
                {post.description && <span className="b-ref-description">{post.description}</span>}
            </span>
        </Link>
    );
}
