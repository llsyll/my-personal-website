'use client';

import Link from 'next/link';
import { ArrowUpRight, LayoutGrid, List } from 'lucide-react';
import { useState } from 'react';

type Project = { title: string; slug: string; coverImage?: string };

export default function Works({ projects }: { projects: Project[] }) {
  const [list, setList] = useState(false);
  return (
    <section id="work">
      <div className="toolbar">
        <h2>Selected Work</h2>
        <span className="counter">({String(projects.length).padStart(2,'0')})</span>
        <div className="views">
          <button aria-label="网格视图" aria-pressed={!list} onClick={() => setList(false)}><LayoutGrid size={20}/></button>
          <button aria-label="列表视图" aria-pressed={list} onClick={() => setList(true)}><List size={23}/></button>
        </div>
      </div>
      <div className={list ? 'works rows' : 'works tiles'}>
        {projects.map(({ slug, title, coverImage }, i) => (
          <Link className="piece" href={'/portfolio/' + slug} key={slug} prefetch={false}>
            <div className="art">
              {coverImage ?
                // eslint-disable-next-line @next/next/no-img-element
                <img className={slug} src={coverImage} alt="" loading={i < 2 ? 'eager' : 'lazy'} decoding="async"/> :
                <span className="wordmark">{title}</span>}
            </div>
            <div className="caption">
              <span className="index">{String(i+1).padStart(2,'0')}</span>
              <h3>{title}</h3>
              <ArrowUpRight strokeWidth={1.6}/>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
