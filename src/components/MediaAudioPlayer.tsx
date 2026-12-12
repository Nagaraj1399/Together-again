import { useEffect, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { getMediaObjectUrl } from '../services/data/store';

interface MediaAudioPlayerProps {
  mediaId: string;
  label?: string;
}

export function MediaAudioPlayer({ mediaId, label = 'Voice Note' }: MediaAudioPlayerProps) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getMediaObjectUrl(mediaId).then((u) => {
      if (active) setUrl(u);
    });
    return () => {
      active = false;
    };
  }, [mediaId]);

  if (!url) return null;

  return (
    <div className="flex items-center gap-3 bg-[#FAF8F2] border border-[#EDE6DA] rounded-xl px-3.5 py-2.5">
      <Volume2 className="w-4 h-4 text-[#782F40] shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-[#252525]/70 mb-1 truncate">{label}</p>
        <audio controls src={url} className="w-full h-8" aria-label={label} />
      </div>
    </div>
  );
}
