import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

export default function Header() {
  return (
    <header className="mast frame" id="top">
      <Link href="/" className="brand">
        <svg width="32" height="24" viewBox="0 0 32 24" fill="currentColor" aria-hidden>
          <path d="M0 9h4v6H0zM6 4h4v16H6zM12 0h4v24h-4zM18 6h4v12h-4zM24 9h4v6h-4z"/>
        </svg>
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
