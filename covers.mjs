import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import matter from 'gray-matter';

await fs.mkdir('public/previews', {recursive:true});
for (const file of await fs.readdir('content/projects')) {
  if (!file.endsWith('.md')) continue;
  const {data:{coverImage: src}} = matter(await fs.readFile('content/projects/' + file, 'utf8'));
  if (!src?.startsWith('/images/') || src.includes('..')) continue;
  const input = path.join('public', src);
  const {pages = 1} = await sharp(input).metadata();
  await sharp(input, {page: Math.floor(pages * .75)})
    .rotate().resize({width:1280, withoutEnlargement:true})
    .webp({quality:85}).toFile('public/previews/' + file.slice(0,-3) + '.webp');
}
