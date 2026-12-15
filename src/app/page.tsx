import { existsSync } from 'node:fs';
import { getAllProjects } from '@/lib/api';
import Works from '@/components/Works';

export default function Home() {
  const projects = getAllProjects(['title', 'slug', 'coverImage']).map(project => {
    const preview = '/previews/' + project.slug + '.webp';
    return { ...project, coverImage: project.coverImage?.startsWith('/images/') &&
      existsSync('public' + preview) ? preview : project.coverImage };
  });
  return (
    <div className="frame">
      <section className="intro">
        <h1>Xu Ke<svg viewBox="0 0 11 11" aria-hidden>
          <path fill="currentColor" d="M5 0h1v3h1V2h1V1h2v2H9v1H8v1h3v1H8v1h1v1h1v2H8V9H7V8H6v3H5V8H4v1H3v1H1V8h1V7h1V6H0V5h3V4H2V3H1V1h2v1h1v1h1z"/>
        </svg></h1>
        <p>Creative Director &amp; Digital Designer<br/>Based in Beijing, China</p>
      </section>
      <Works projects={projects}/>
    </div>
  );
}
