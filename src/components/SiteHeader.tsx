import Image from 'next/image';
import { SiteConfig } from '@/lib/config';
import { GithubIcon, InstagramIcon, LinkedinIcon, MailIcon, ScholarIcon, XIcon } from '@/components/Icons';
import WechatButton from '@/components/WechatButton';

export default function SiteHeader({ config }: { config: SiteConfig }) {
    const { author, social } = config;

    const links = [
        social.email && { label: 'Email', href: `mailto:${social.email}`, Icon: MailIcon },
        social.google_scholar && { label: 'Google Scholar', href: social.google_scholar, Icon: ScholarIcon },
        social.github && { label: 'GitHub', href: social.github, Icon: GithubIcon },
        social.twitter && { label: 'X', href: social.twitter, Icon: XIcon },
        social.linkedin && { label: 'LinkedIn', href: social.linkedin, Icon: LinkedinIcon },
        social.instagram && { label: 'Instagram', href: social.instagram, Icon: InstagramIcon },
    ].filter(Boolean) as { label: string; href: string; Icon: React.ComponentType<{ className?: string }> }[];

    // On a phone the sizes below are chosen so that the name, the two lines under it and one row
    // of icons are together as tall as the portrait (104px with its ring).
    const linkClass =
        'inline-flex h-[26px] w-[26px] items-center justify-center rounded-full border border-line bg-surface text-muted transition-colors hover:border-crimson hover:text-crimson sm:h-9 sm:w-9';
    const iconClass = 'h-3 w-3 sm:h-4 sm:w-4';

    return (
        <header className="flex items-center gap-4 pt-10 pb-7 sm:gap-7 sm:pt-12 sm:pb-8">
            <div className="shrink-0 rounded-full p-1 ring-1 ring-line">
                <Image
                    src={author.avatar}
                    alt={author.name}
                    width={160}
                    height={160}
                    priority
                    className="h-24 w-24 rounded-full object-cover sm:h-36 sm:w-36"
                />
            </div>

            <div className="min-w-0">
                {/* The name is set in Goeist Serif at its one real weight; the other titles use Newsreader. */}
                <h1 className="whitespace-nowrap font-text text-[1.55rem] font-normal leading-tight tracking-tight text-ink sm:text-[2.4rem]">
                    {author.name}
                    {/* The smaller characters are lifted off the baseline so their middle is level with
                        the middle of the capitals, not sitting low beside them. */}
                    {author.name_native && (
                        <span lang="zh" className="relative -top-[0.34em] ml-3 text-[0.55em] tracking-normal text-muted sm:-top-[0.29em] sm:ml-[1.125rem] sm:text-[0.6em]">
                            {author.name_native}
                        </span>
                    )}
                </h1>
                <p className="mt-0.5 whitespace-nowrap text-[0.78rem] leading-normal text-muted sm:mt-1 sm:text-[0.95rem] sm:leading-[1.65]">{author.title}</p>
                <p className="whitespace-nowrap text-[0.78rem] leading-normal text-crimson sm:text-[0.95rem] sm:leading-[1.65]">{author.institution}</p>

                <nav aria-label="Social links" className="mt-2 flex flex-wrap gap-1 sm:mt-4 sm:gap-2">
                    {links.map(({ label, href, Icon }) => (
                        <a
                            key={label}
                            href={href}
                            target={href.startsWith('mailto:') ? undefined : '_blank'}
                            rel="noopener noreferrer"
                            aria-label={label}
                            title={label}
                            className={linkClass}
                        >
                            <Icon className={iconClass} />
                        </a>
                    ))}
                    {social.wechat_qr && <WechatButton src={social.wechat_qr} className={linkClass} iconClassName={iconClass} />}
                </nav>
            </div>
        </header>
    );
}
