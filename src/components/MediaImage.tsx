import { useEffect, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { getMediaObjectUrl } from '../services/data/store';

interface MediaImageProps {
  mediaId?: string;
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function MediaImage({ mediaId, src, alt, className = '', fallbackLabel }: MediaImageProps) {
  const [url, setUrl] = useState<string | null>(src || null);
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    let active = true;
    setErrored(false);

    if (mediaId) {
      getMediaObjectUrl(mediaId).then((objUrl) => {
        if (active) {
          setUrl(objUrl || src || null);
        }
      });
    } else {
      setUrl(src || null);
    }

    return () => {
      active = false;
    };
  }, [mediaId, src]);

  if (!url || errored) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EDE6DA] text-[#254D3C]/70 p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageIcon className="w-6 h-6 mb-2 opacity-60" strokeWidth={1.5} />
        <span className="text-xs font-medium tracking-wide text-[#252525]/60 line-clamp-2">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={className}
    />
  );
}
