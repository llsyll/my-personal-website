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
        <PixelWave/>
        <h1>I’m Xu Ke, a creative director and digital designer based in Beijing, China.</h1>
      </section>
      <Works projects={projects}/>
    </div>
  );
}
