import useResource from '../hooks/useResource';
import { ResourceState } from './LearningFrame';
import Editorial from './Editorial';
import YouTubeVideo from './YouTubeVideo';
const names = { hinglish: 'Hinglish', hindi: 'Hindi', english: 'English' };
export default function ProblemVideo({ problem, openHints }) {
  const resource = useResource(`/problem-videos/${problem._id}`), video = resource.data;
  return <section><h2>Video solution</h2><ResourceState resource={resource} />{video && <><YouTubeVideo id={video.youtubeId} title={problem.title} /><p>Explained in {names[video.language]}.</p></>}{problem.secureUrl && <Editorial secureUrl={problem.secureUrl} thumbnailUrl={problem.thumbnailUrl} duration={problem.duration} />}{!resource.loading && !resource.error && !video && !problem.secureUrl && <><p>There is no video for this problem yet. Hints are available in English and Hinglish.</p><button className="hub-button secondary" onClick={openHints}>Open hints</button></>}</section>;
}
