import { getProjectBySlug, getAllProjects, markdownToHtml } from '@/lib/api';
import Link from 'next/link';
import { Metadata } from 'next';

type Params = {
    params: Promise<{
        slug: string;
    }>;
};

export async function generateMetadata({ params }: Params): Promise<Metadata> {
    const { slug } = await params;
    const project = getProjectBySlug(slug, ['title', 'description']);
    return {
        title: `${project.title} | 作品`,
        description: project.description,
    };
}

export async function generateStaticParams() {
    const projects = getAllProjects(['slug']);
    return projects.map((project) => ({
        slug: project.slug,
    }));
}

export default async function Project({ params }: Params) {
    const { slug } = await params;
    const project = getProjectBySlug(slug, ['title', 'description', 'content', 'link', 'coverImage', 'images', 'videos']);
    const content = await markdownToHtml(project.content || '');

    const projects = getAllProjects(['slug']);
    const current = projects.findIndex(item => item.slug === decodeURIComponent(slug));
    const next = projects[(current + 1) % projects.length];
    const images = [...new Set([project.videos?.length ? undefined : project.coverImage, ...(project.images || [])])]
        .filter((url): url is string => Boolean(url));

    return (
        <article className="frame case">
            <header>
                <h1>{project.title}</h1>
                <p>{project.description}</p>
                {project.link && <a href={project.link}>访问项目 ↗</a>}
            </header>
            {content && <div className="markdown-body" dangerouslySetInnerHTML={{ __html: content }}/>}
            <div className={decodeURIComponent(slug) === 'bank-of-china' ? 'gallery documents' : 'gallery'}>
                {project.videos?.map((src, i) => (
                    <video key={src} className="wide" controls muted playsInline preload="none"
                        aria-label={project.title + ' / ' + (i+1)}
                        poster={src.replace(/\.mp4$/, '.webp')} src={src}/>
                ))}
                {images.map((src, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={src} src={src} alt={project.title + ' / ' + (i+1)}
                        loading={i < 2 ? 'eager' : 'lazy'}
                        className={images.length % 2 && i === 0 ? 'wide' : ''}/>
                ))}
            </div>
            <nav className="project-nav">
                <Link href="/#work">← All work</Link>
                {projects.length > 1 && <Link href={'/portfolio/' + next.slug}>Next / {next.title} →</Link>}
            </nav>
        </article>
    );
}
