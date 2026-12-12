import { ChevronLeft, ChevronRight } from 'lucide-react';
import type {
  AwardsContent,
  GreetingContent,
  Memory,
  PosterContent,
  StoryContent,
  YearbookContent,
} from '../services/data/types';
import { GoldStar } from './Feedback';
import { MediaImage } from './MediaImage';

export function StoryPreview({
  story,
  circleName,
  memoriesById,
  editable = false,
  onChange,
}: {
  story: StoryContent;
  circleName: string;
  memoriesById: Map<string, Memory>;
  editable?: boolean;
  onChange?: (next: StoryContent) => void;
}) {
  return (
    <div className="bg-[#FAF8F2] border border-[#EDE6DA] rounded-2xl p-6 sm:p-10 space-y-8 shadow-xs">
      <div className="border-b border-[#C6A76B]/50 pb-6 text-center max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-2 text-xs text-[#782F40] font-medium mb-3">
          <GoldStar className="w-3 h-3" />
          <span>{circleName}</span>
          <span aria-hidden="true">·</span>
          <span>{story.tone} Edition</span>
        </div>
        {editable && onChange ? (
          <input
            type="text"
            value={story.title}
            onChange={(e) => onChange({ ...story, title: e.target.value })}
            aria-label="Story title"
            className="w-full text-center font-display text-3xl sm:text-4xl text-[#254D3C] bg-transparent border-b border-dashed border-[#C6A76B]/70 focus:outline-none focus:border-[#254D3C] pb-1"
          />
        ) : (
          <h2 className="font-display text-3xl sm:text-4xl text-[#254D3C] leading-tight">{story.title}</h2>
        )}
        {editable && onChange ? (
          <input
            type="text"
            value={story.subtitle}
            onChange={(e) => onChange({ ...story, subtitle: e.target.value })}
            aria-label="Story subtitle"
            className="w-full text-center font-display italic text-base text-[#252525]/70 bg-transparent border-b border-dashed border-[#D7CEC0] focus:outline-none mt-3 pb-1"
          />
        ) : (
          <p className="font-display italic text-base sm:text-lg text-[#252525]/70 mt-3">{story.subtitle}</p>
        )}
      </div>

      <div className="space-y-10 max-w-3xl mx-auto">
        {story.sections.map((sec, idx) => {
          const inlinePhotos = sec.memoryIds
            .map((id) => memoriesById.get(id))
            .filter(Boolean)
            .flatMap((m) => m!.mediaIds.map((mediaId) => ({ mediaId, title: m!.title })));

          return (
            <section key={idx} className="space-y-4">
              {editable && onChange ? (
                <input
                  type="text"
                  value={sec.heading}
                  onChange={(e) => {
                    const next = [...story.sections];
                    next[idx] = { ...sec, heading: e.target.value };
                    onChange({ ...story, sections: next });
                  }}
                  aria-label={`Section ${idx + 1} heading`}
                  className="w-full font-display text-2xl text-[#252525] bg-transparent border-b border-dashed border-[#D7CEC0] focus:outline-none pb-1"
                />
              ) : (
                <h3 className="font-display text-2xl text-[#252525]">{sec.heading}</h3>
              )}

              {editable && onChange ? (
                <textarea
                  rows={4}
                  value={sec.body}
                  onChange={(e) => {
                    const next = [...story.sections];
                    next[idx] = { ...sec, body: e.target.value };
                    onChange({ ...story, sections: next });
                  }}
                  aria-label={`Section ${idx + 1} body`}
                  className="w-full text-sm sm:text-base text-[#252525]/85 leading-relaxed bg-white/70 border border-[#EDE6DA] rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-[#254D3C]/20"
                />
              ) : (
                <p className="text-sm sm:text-base text-[#252525]/85 leading-relaxed whitespace-pre-line">
                  {sec.body}
                </p>
              )}

              {inlinePhotos.length > 0 && (
                <div
                  className={`grid gap-3 pt-1 ${
                    inlinePhotos.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                  }`}
                >
                  {inlinePhotos.slice(0, 4).map((p, i) => (
                    <figure key={`${p.mediaId}-${i}`} className="rounded-xl overflow-hidden bg-[#EDE6DA]">
                      <div className={inlinePhotos.length === 1 ? 'aspect-[16/10]' : 'aspect-[4/3]'}>
                        <MediaImage mediaId={p.mediaId} alt={p.title} className="w-full h-full object-cover" />
                      </div>
                      <figcaption className="px-3 py-2 text-xs text-[#252525]/65 bg-[#EDE6DA]/50">
                        {p.title}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>

      <div className="pt-4 border-t border-[#EDE6DA] text-center text-xs text-[#252525]/50 font-display italic">
        Together, Again · Private Keepsake
      </div>
    </div>
  );
}

export function YearbookPreview({
  yearbook,
  circleName,
  page,
  setPage,
  coverMediaId,
}: {
  yearbook: YearbookContent;
  circleName: string;
  page: number;
  setPage: (p: number) => void;
  coverMediaId?: string;
}) {
  const totalPages = 7;
  const theme =
    yearbook.template === 'Forest Editorial'
      ? { coverBg: 'bg-[#254D3C]', coverText: 'text-[#FAF8F2]', accent: 'text-[#C6A76B]' }
      : yearbook.template === 'Burgundy Scrapbook'
        ? { coverBg: 'bg-[#782F40]', coverText: 'text-[#FAF8F2]', accent: 'text-[#C6A76B]' }
        : { coverBg: 'bg-[#EDE6DA]', coverText: 'text-[#254D3C]', accent: 'text-[#782F40]' };

  const pageLabels = [
    'Cover',
    'Introduction',
    'Member Highlights',
    'Favourite Memories',
    'Funny Moments',
    'Special Messages',
    'Closing Page',
  ];

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#C6A76B]/50 shadow-md overflow-hidden min-h-[420px] flex flex-col justify-between transition-all duration-300">
        {page === 0 && (
          <div className={`${theme.coverBg} ${theme.coverText} flex-1 p-8 sm:p-12 flex flex-col items-center justify-center text-center relative`}>
            {coverMediaId && (
              <div className="w-40 h-28 rounded-xl overflow-hidden shadow-lg border-2 border-[#C6A76B]/60 mb-6">
                <MediaImage mediaId={coverMediaId} alt={circleName} className="w-full h-full object-cover" />
              </div>
            )}
            <GoldStar className="w-5 h-5 mb-3" />
            <p className={`text-xs font-medium tracking-wide ${theme.accent} mb-2`}>
              {circleName} · {yearbook.template}
            </p>
            <h2 className="font-display text-4xl sm:text-5xl leading-tight max-w-xl">{yearbook.title}</h2>
            <p className="font-display italic text-base sm:text-lg opacity-80 mt-4 max-w-md">{yearbook.subtitle}</p>
          </div>
        )}

        {page === 1 && (
          <div className="bg-[#FAF8F2] flex-1 p-8 sm:p-12 flex flex-col justify-center">
            <p className="text-xs font-medium text-[#782F40] mb-2">Page 2 · Group Introduction</p>
            <h3 className="font-display text-3xl text-[#254D3C] mb-5">Our Chapter Together</h3>
            <p className="text-base text-[#252525]/85 leading-relaxed max-w-2xl whitespace-pre-line">
              {yearbook.intro}
            </p>
          </div>
        )}

        {page === 2 && (
          <div className="bg-[#FAF8F2] flex-1 p-8 sm:p-12">
            <p className="text-xs font-medium text-[#782F40] mb-2">Page 3 · Member Highlights</p>
            <h3 className="font-display text-3xl text-[#254D3C] mb-6">The People Who Made It</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {yearbook.memberHighlights.map((m, i) => (
                <div key={i} className="bg-[#EDE6DA]/55 rounded-xl p-5">
                  <p className="font-display text-xl text-[#782F40]">{m.nickname}</p>
                  <p className="text-sm text-[#252525]/80 mt-1.5 leading-relaxed">{m.highlight}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {page === 3 && (
          <div className="bg-[#FAF8F2] flex-1 p-8 sm:p-12">
            <p className="text-xs font-medium text-[#782F40] mb-2">Page 4 · Favourite Memories</p>
            <h3 className="font-display text-3xl text-[#254D3C] mb-6">Moments We Keep</h3>
            <div className="space-y-4">
              {yearbook.favouriteMemories.map((fm, i) => (
                <div key={i} className="border-b border-[#EDE6DA] pb-4 last:border-b-0">
                  <h4 className="font-display text-xl text-[#252525]">{fm.title}</h4>
                  <p className="text-sm text-[#252525]/75 mt-1 leading-relaxed">{fm.note}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {page === 4 && (
          <div className="bg-[#FAF8F2] flex-1 p-8 sm:p-12">
            <p className="text-xs font-medium text-[#782F40] mb-2">Page 5 · Funny Moments</p>
            <h3 className="font-display text-3xl text-[#254D3C] mb-6">Still Laughing About</h3>
            <ul className="space-y-3">
              {yearbook.funnyMoments.map((item, i) => (
                <li key={i} className="bg-[#EDE6DA]/45 rounded-xl p-4 text-sm text-[#252525]/85 leading-relaxed">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}

        {page === 5 && (
          <div className="bg-[#FAF8F2] flex-1 p-8 sm:p-12">
            <p className="text-xs font-medium text-[#782F40] mb-2">Page 6 · Special Messages</p>
            <h3 className="font-display text-3xl text-[#254D3C] mb-6">Notes from the Circle</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {yearbook.specialMessages.map((sm, i) => (
                <div key={i} className="border border-[#C6A76B]/50 rounded-xl p-5 bg-white/70">
                  <p className="font-display italic text-base text-[#252525] leading-relaxed">“{sm.message}”</p>
                  <p className="text-xs text-[#782F40] font-medium mt-3">— {sm.from}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {page === 6 && (
          <div className={`${theme.coverBg} ${theme.coverText} flex-1 p-8 sm:p-12 flex flex-col items-center justify-center text-center`}>
            <GoldStar className="w-5 h-5 mb-5" />
            <p className="font-display italic text-2xl sm:text-3xl leading-relaxed max-w-xl">
              {yearbook.closingMessage}
            </p>
            <p className={`text-xs ${theme.accent} mt-8 font-medium tracking-wide`}>
              Together, Again · {circleName}
            </p>
          </div>
        )}
      </div>

      {/* Page flip controls */}
      <div className="flex items-center justify-between gap-4 px-1">
        <button
          type="button"
          onClick={() => setPage(Math.max(0, page - 1))}
          disabled={page === 0}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D7CEC0] text-xs font-medium text-[#252525] hover:bg-[#EDE6DA]/60 disabled:opacity-40 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Previous
        </button>
        <div className="text-center">
          <p className="text-xs font-medium text-[#254D3C]">{pageLabels[page]}</p>
          <p className="text-[11px] text-[#252525]/55 tabular-nums">
            Page {page + 1} of {totalPages}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
          disabled={page === totalPages - 1}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D7CEC0] text-xs font-medium text-[#252525] hover:bg-[#EDE6DA]/60 disabled:opacity-40 transition-colors"
        >
          Next
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export function AwardsPreview({
  awards,
  circleName,
  editable = false,
  onChange,
}: {
  awards: AwardsContent;
  circleName: string;
  editable?: boolean;
  onChange?: (next: AwardsContent) => void;
}) {
  return (
    <div className="bg-[#FAF8F2] p-4 sm:p-6 rounded-2xl border border-[#EDE6DA]">
      <div className="text-center mb-6">
        <p className="text-xs font-medium text-[#782F40] tracking-wide mb-1">{circleName} · Playful Honours</p>
        <h2 className="font-display text-3xl text-[#254D3C]">Circle Awards</h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {awards.awards.map((award, idx) => (
          <div
            key={idx}
            className="bg-[#FAF8F2] border-2 border-[#C6A76B]/70 rounded-xl p-6 text-center flex flex-col justify-between relative shadow-xs"
          >
            <div>
              <div className="flex justify-center mb-3">
                <GoldStar className="w-5 h-5" />
              </div>
              <p className="text-[11px] font-medium tracking-wide text-[#782F40] mb-1">Certificate of Appreciation</p>
              {editable && onChange ? (
                <input
                  type="text"
                  value={award.title}
                  onChange={(e) => {
                    const next = [...awards.awards];
                    next[idx] = { ...award, title: e.target.value };
                    onChange({ awards: next });
                  }}
                  aria-label="Award title"
                  className="w-full text-center font-display text-xl text-[#254D3C] bg-transparent border-b border-dashed border-[#D7CEC0] focus:outline-none pb-0.5"
                />
              ) : (
                <h3 className="font-display text-xl text-[#254D3C]">{award.title}</h3>
              )}
              <p className="text-xs text-[#252525]/55 mt-3 mb-1">Presented to</p>
              {editable && onChange ? (
                <input
                  type="text"
                  value={award.recipient}
                  onChange={(e) => {
                    const next = [...awards.awards];
                    next[idx] = { ...award, recipient: e.target.value };
                    onChange({ awards: next });
                  }}
                  aria-label="Award recipient"
                  className="w-full text-center font-display italic text-2xl text-[#782F40] bg-transparent border-b border-dashed border-[#D7CEC0] focus:outline-none pb-0.5"
                />
              ) : (
                <p className="font-display italic text-2xl text-[#782F40]">{award.recipient}</p>
              )}
              {editable && onChange ? (
                <textarea
                  rows={2}
                  value={award.reason}
                  onChange={(e) => {
                    const next = [...awards.awards];
                    next[idx] = { ...award, reason: e.target.value };
                    onChange({ awards: next });
                  }}
                  aria-label="Award reason"
                  className="w-full text-center text-xs text-[#252525]/80 bg-white/70 border border-[#EDE6DA] rounded-lg p-2 mt-3 focus:outline-none"
                />
              ) : (
                <p className="text-xs text-[#252525]/80 mt-3 leading-relaxed">{award.reason}</p>
              )}
            </div>
            <p className="text-[10px] text-[#252525]/50 mt-5 pt-3 border-t border-[#EDE6DA]">
              Together, Again · {circleName}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function GreetingPreview({
  greeting,
  mediaId,
  circleName,
}: {
  greeting: GreetingContent;
  mediaId?: string;
  circleName: string;
}) {
  const palette =
    greeting.template === 'Forest Pine'
      ? 'bg-[#254D3C] text-[#FAF8F2] border-[#C6A76B]'
      : greeting.template === 'Burgundy Foil'
        ? 'bg-[#782F40] text-[#FAF8F2] border-[#C6A76B]'
        : 'bg-[#FAF8F2] text-[#252525] border-[#C6A76B]';

  const muted = greeting.template === 'Ivory Classic' ? 'text-[#782F40]' : 'text-[#C6A76B]';

  return (
    <div className={`rounded-2xl border-2 ${palette} overflow-hidden shadow-md max-w-xl mx-auto`}>
      {mediaId && (
        <div className="aspect-[16/10] w-full overflow-hidden">
          <MediaImage mediaId={mediaId} alt={greeting.headline} className="w-full h-full object-cover" />
        </div>
      )}
      <div className="p-8 sm:p-10 text-center space-y-4">
        <div className="flex justify-center">
          <GoldStar className="w-5 h-5" />
        </div>
        <p className={`text-xs font-medium tracking-wide ${muted}`}>
          {greeting.occasion} · {circleName}
          {greeting.isCreativeSuggestion ? ' · Creative suggestion' : ''}
        </p>
        <h2 className="font-display text-3xl sm:text-4xl leading-tight">{greeting.headline}</h2>
        <p className="text-sm sm:text-base opacity-90 leading-relaxed max-w-md mx-auto whitespace-pre-line">
          {greeting.body}
        </p>
        <p className={`font-display italic text-lg pt-3 ${muted}`}>{greeting.closingLine}</p>
      </div>
    </div>
  );
}

export function PosterPreview({
  poster,
  mediaIds,
  circleName,
}: {
  poster: PosterContent;
  mediaIds: string[];
  circleName: string;
}) {
  const photos = mediaIds.slice(0, 4);

  if (poster.layout === 'Polaroid') {
    return (
      <div className="bg-[#EDE6DA] p-8 sm:p-10 rounded-2xl max-w-lg mx-auto shadow-md">
        <div className="bg-white p-4 pb-8 rounded-sm shadow-lg space-y-4">
          <div className={`grid gap-2 ${photos.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {photos.length > 0 ? (
              photos.map((id) => (
                <div key={id} className="aspect-square overflow-hidden bg-[#EDE6DA]">
                  <MediaImage mediaId={id} alt={poster.title} className="w-full h-full object-cover" />
                </div>
              ))
            ) : (
              <div className="aspect-square bg-[#EDE6DA] flex items-center justify-center text-xs text-[#252525]/50">
                Select photos to preview
              </div>
            )}
          </div>
          <div className="text-center pt-2">
            <h2 className="font-display text-2xl text-[#252525]">{poster.title}</h2>
            <p className="font-display italic text-sm text-[#782F40] mt-1">{poster.caption}</p>
            <p className="text-[11px] text-[#252525]/50 mt-2">{poster.subtitle}</p>
          </div>
        </div>
      </div>
    );
  }

  if (poster.layout === 'Magazine') {
    return (
      <div className="relative rounded-2xl overflow-hidden bg-[#254D3C] max-w-lg mx-auto aspect-[3/4] shadow-lg flex flex-col justify-between">
        {photos[0] && (
          <MediaImage
            mediaId={photos[0]}
            alt={poster.title}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-[#1A2E25]/65 via-transparent to-[#1A2E25]/90" />
        <div className="relative z-10 p-7 text-center text-[#FAF8F2]">
          <p className="text-xs tracking-[0.22em] text-[#C6A76B] font-medium">TOGETHER, AGAIN</p>
          <p className="text-[11px] opacity-80 mt-1">{circleName} Issue</p>
        </div>
        <div className="relative z-10 p-7 text-[#FAF8F2] space-y-2">
          <p className="text-xs text-[#C6A76B] font-medium">
            {poster.subtitle}
            {poster.isCreativeSuggestion ? ' · Creative suggestion' : ''}
          </p>
          <h2 className="font-display text-4xl leading-none">{poster.title}</h2>
          <p className="text-sm opacity-90 leading-relaxed pt-1">{poster.caption}</p>
        </div>
      </div>
    );
  }

  if (poster.layout === 'Scrapbook') {
    return (
      <div className="bg-[#FAF8F2] border border-[#C6A76B]/60 p-6 sm:p-8 rounded-2xl max-w-lg mx-auto shadow-md space-y-5">
        <div className="flex items-center justify-between text-xs text-[#782F40]">
          <span>{circleName}</span>
          <GoldStar className="w-3.5 h-3.5" />
          <span>{poster.subtitle}</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {photos.map((id, i) => (
            <div
              key={id}
              className={`bg-white p-2 shadow-sm rounded-sm ${i % 2 === 0 ? '-rotate-1' : 'rotate-1'}`}
            >
              <div className="aspect-[4/3] overflow-hidden bg-[#EDE6DA]">
                <MediaImage mediaId={id} alt={poster.title} className="w-full h-full object-cover" />
              </div>
              {poster.customCaptions?.[id] && (
                <p className="text-[11px] text-[#252525]/70 mt-1.5 text-center truncate">
                  {poster.customCaptions[id]}
                </p>
              )}
            </div>
          ))}
        </div>
        <div className="text-center pt-2">
          <h2 className="font-display text-3xl text-[#254D3C]">{poster.title}</h2>
          <p className="text-sm text-[#252525]/75 mt-1.5 leading-relaxed">{poster.caption}</p>
        </div>
      </div>
    );
  }

  if (poster.layout === 'Photo Grid') {
    return (
      <div className="bg-[#254D3C] text-[#FAF8F2] p-6 sm:p-8 rounded-2xl max-w-lg mx-auto shadow-md space-y-5">
        <div className="grid grid-cols-2 gap-2">
          {photos.map((id) => (
            <div key={id} className="aspect-square overflow-hidden rounded-lg bg-[#FAF8F2]/10">
              <MediaImage mediaId={id} alt={poster.title} className="w-full h-full object-cover" />
            </div>
          ))}
        </div>
        <div className="text-center pt-1">
          <p className="text-xs text-[#C6A76B]">{poster.subtitle}</p>
          <h2 className="font-display text-3xl mt-1">{poster.title}</h2>
          <p className="text-sm text-[#FAF8F2]/80 mt-2">{poster.caption}</p>
        </div>
      </div>
    );
  }

  // Minimal Editorial (default)
  return (
    <div className="bg-[#FAF8F2] border border-[#EDE6DA] p-8 sm:p-10 rounded-2xl max-w-lg mx-auto shadow-md text-center space-y-6">
      <div className="space-y-1">
        <p className="text-xs text-[#782F40] tracking-wide">{poster.subtitle}</p>
        <h2 className="font-display text-3xl sm:text-4xl text-[#254D3C] leading-tight">{poster.title}</h2>
      </div>
      <div className={`grid gap-3 ${photos.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {photos.map((id) => (
          <div key={id} className={`${photos.length > 1 ? 'aspect-[4/3]' : 'aspect-[4/3]'} overflow-hidden rounded-sm bg-[#EDE6DA]`}>
            <MediaImage mediaId={id} alt={poster.title} className="w-full h-full object-cover" />
          </div>
        ))}
      </div>
      <p className="font-display italic text-sm sm:text-base text-[#252525]/80 leading-relaxed max-w-sm mx-auto">
        {poster.caption}
      </p>
      <div className="pt-3 border-t border-[#C6A76B]/40 flex items-center justify-center gap-2 text-[11px] text-[#252525]/55">
        <GoldStar className="w-3 h-3" />
        <span>Together, Again · {circleName}</span>
      </div>
    </div>
  );
}
