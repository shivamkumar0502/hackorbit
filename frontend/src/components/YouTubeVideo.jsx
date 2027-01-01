import { useState } from 'react';
// Loads the YouTube player only after a click, so the page stays fast.
export default function YouTubeVideo({ id, title }) {
  const [open, setOpen] = useState(false);
  return <div className="yt-video">{open ? <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /> : <button onClick={() => setOpen(true)} aria-label={`Play video: ${title}`}><img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" /><span aria-hidden="true">▶</span></button>}</div>;
}
