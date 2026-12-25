import { ART } from './art.js';

const DRAWN = { auto: 'auto', voicenote: 'voice', outfits: 'clothes', homework: 'homework', letters: 'letters', marathon: 'medal', sunday: 'plane', engaged: 'rings', kheer: 'kheer', train: 'train', dhaniya: 'dhaniya', 't-wedding': 'dhol', 't-car': 'flowerpot', 't-glasses': 'glasses', 't-photo': 'camera', 't-video': 'videocall' };
const BY_TOPIC = { arrivals: 'plane', food: 'bowl', wins: 'medal', school: 'homework', memories: 'letters', celebrations: 'rings' };

// A photo only when the family sent one. Otherwise our own drawing, which nobody can mistake for evidence.
export default function Picture({ story, className = '' }) {
  if (story.photo) return <img className={className} src={story.photo.startsWith('data:') ? story.photo : `/photos/${story.photo}`} alt={`Photo sent with: ${story.source}`} />;
  const key = DRAWN[story.id] ?? story.topics?.map(t => BY_TOPIC[t]).find(Boolean) ?? 'quote';
  return <svg className={className} viewBox="0 0 320 240" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Drawing for this story" dangerouslySetInnerHTML={{ __html: ART[key] }} />;
}
