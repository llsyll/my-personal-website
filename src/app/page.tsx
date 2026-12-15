import PixelWave from '@/components/PixelWave';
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
        <div>
          <h1>Xu Ke</h1>
          <p>Creative Director &amp; Digital Designer<br/>Based in Beijing, China</p>
        </div>
        <PixelWave/>
      </section>
      <Works projects={projects}/>
    </div>
  );
}
