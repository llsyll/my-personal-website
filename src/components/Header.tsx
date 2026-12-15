import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

export default function Header() {
  return (
    <header className="mast frame" id="top">
      <Link href="/" className="brand">
        PIXEL WAVE
      </Link>
      <nav>
        <Link href="/#work">Work</Link>
        <Link href="/about">About</Link>
        <a href="mailto:llsyll@gmail.com">Contact <ArrowUpRight size={16}/></a>
      </nav>
    </header>
  );
}
