import { useEffect } from 'react';
// Sets the browser title and search description for a page, and restores them on leave.
export default function usePageTitle(title, description) {
  useEffect(() => {
    if (!title) return;
    const meta = document.querySelector('meta[name="description"]'), before = [document.title, meta?.content];
    document.title = `${title} | HackOrbit`;
    if (description && meta) meta.content = description.replace(/\s+/g, ' ').trim().slice(0, 155);
    return () => { document.title = before[0]; if (meta) meta.content = before[1]; };
  }, [title, description]);
}
