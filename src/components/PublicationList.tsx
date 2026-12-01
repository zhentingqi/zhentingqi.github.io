import { Publication } from '@/types/publication';
import PublicationItem from '@/components/PublicationItem';

// Publications grouped by year, each year a gallery of cards two to a row.
// `show="selected"` keeps only the papers marked selected in the .bib file.
export default function PublicationList({ publications, show = 'all' }: { publications: Publication[]; show?: 'all' | 'selected' }) {
    const list = show === 'selected' ? publications.filter((p) => p.selected) : publications;

    const groups = new Map<number, Publication[]>();
    for (const p of list) groups.set(p.year, [...(groups.get(p.year) ?? []), p]);
    const byYear = [...groups.entries()].sort((a, b) => b[0] - a[0]);

    return (
        <div>
            <p className="font-sans text-[0.8rem] text-muted">
                <sup className="text-crimson">*</sup> equal contribution
            </p>

            <div className="mt-6 space-y-10">
                {byYear.map(([year, pubs]) => (
                    <section key={year}>
                        <h3 className="mb-5 font-serif text-[1.25rem] font-medium text-crimson">{year}</h3>
                        <ul className="grid gap-x-7 gap-y-10 sm:grid-cols-2">
                            {pubs.map((pub) => (
                                <li key={pub.id}>
                                    <PublicationItem pub={pub} />
                                </li>
                            ))}
                        </ul>
                    </section>
                ))}
            </div>
        </div>
    );
}
