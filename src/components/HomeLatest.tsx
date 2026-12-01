import { Publication } from '@/types/publication';
import { type PostMeta } from '@/lib/blog-shared';
import { BlogCard } from '@/components/BlogList';
import PublicationItem from '@/components/PublicationItem';

/**
 * The month a paper first appeared, as "2026-10". That is the month in its arXiv number when it
 * has one (2610.22322 came out in October 2026), because the date in the .bib file is the
 * venue's, which can be half a year later. Without an arXiv number it is the .bib date.
 */
function appeared(pub: Publication): string {
    const arxiv = pub.arxivId?.match(/^(\d{2})(\d{2})\./);
    if (arxiv) return `20${arxiv[1]}-${arxiv[2]}`;
    const month = Number(pub.month);
    return `${pub.year}-${String(month >= 1 && month <= 12 ? month : 1).padStart(2, '0')}`;
}

/**
 * The newest thing, under the introduction: either the latest blog post or the latest of the
 * selected publications, whichever appeared more recently. A post and a paper from the same
 * month go to the post, whose date is known to the day.
 */
export default function HomeLatest({ post, publications }: { post?: PostMeta; publications: Publication[] }) {
    const paper = publications.filter((pub) => pub.selected).sort((a, b) => appeared(b).localeCompare(appeared(a)))[0];
    if (!post && !paper) return null;
    const showPost = post && (!paper || post.date.slice(0, 7) >= appeared(paper));

    return (
        <div>
            <p className="mb-3 font-sans text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-muted">Latest post</p>
            {showPost ? <BlogCard post={post} wide /> : <PublicationItem pub={paper} wide />}
        </div>
    );
}
