import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { remark } from 'remark';
import html from 'remark-html';


const postsDirectory = path.join(process.cwd(), 'content/posts');
const projectsDirectory = path.join(process.cwd(), 'content/projects');

export function getPostSlugs() {
    if (!fs.existsSync(postsDirectory)) return [];
    return fs.readdirSync(postsDirectory);
}

export function getProjectSlugs() {
    if (!fs.existsSync(projectsDirectory)) return [];
    return fs.readdirSync(projectsDirectory);
}

export function getPostBySlug(slug: string, fields: string[] = []) {
    return getItemBySlug(slug, postsDirectory, fields);
}

export function getProjectBySlug(slug: string, fields: string[] = []) {
    return getItemBySlug(slug, projectsDirectory, fields);
}

function getItemBySlug(slug: string, directory: string, fields: string[] = []) {
    const realSlug = decodeURIComponent(slug).replace(/\.md$/, '');
    const fullPath = path.join(directory, `${realSlug}.md`);

    if (!fs.existsSync(fullPath)) {
        throw new Error(`Item not found: ${realSlug} in ${directory}`);
    }

    const fileContents = fs.readFileSync(fullPath, 'utf8');
    const { data, content } = matter(fileContents);

    type Items = {
        [key: string]: string | string[] | number | undefined;
        slug: string; title: string; date: string; description: string;
        content?: string; tags?: string[]; images?: string[]; videos?: string[]; link?: string;
        coverImage?: string; order?: number;
    };

    const items: Items = {
        slug: realSlug, title: data.title || realSlug, description: data.description || '',
        date: data.date instanceof Date ? data.date.toISOString() : data.date || '',
    };

    fields.forEach((field) => {
        if (field === 'slug') {
            items[field] = realSlug;
        }
        if (field === 'content') {
            items[field] = content;
        }

        if (typeof data[field] !== 'undefined') {
            let val = data[field];
            // Decap CMS/Gray-matter parses dates as Date objects
            // We need to serialize them to strings for Next.js consistency
            if (val instanceof Date) {
                val = val.toISOString();
            }
            items[field] = val;
        }
    });

    return items;
}

export function getAllPosts(fields: string[] = []) {
    const slugs = getPostSlugs();
    const posts = slugs
        .filter((slug) => slug.endsWith('.md'))
        .map((slug) => getPostBySlug(slug, fields))
        .sort((post1, post2) => (post1.date > post2.date ? -1 : 1));
    return posts;
}

export function getAllProjects(fields: string[] = []) {
    return getProjectSlugs()
        .filter(slug => slug.endsWith('.md'))
        .map(slug => getProjectBySlug(slug, [...fields, 'order', 'title']))
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.title.localeCompare(b.title, 'zh'));
}

export async function markdownToHtml(markdown: string) {
    const result = await remark().use(html).process(markdown);
    return result.toString();
}
