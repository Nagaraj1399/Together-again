import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Download,
  Edit3,
  Eye,
  FileText,
  Frame,
  Gift,
  Share2,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { store } from '../services/data/store';
import {
  SEEDED_IMAGE_PATHS,
  type AwardsContent,
  type Circle,
  type Creation,
  type CreationType,
  type GreetingContent,
  type Memory,
  type PosterContent,
  type StoryContent,
  type YearbookContent,
} from '../services/data/types';
import {
  AwardsPreview,
  GreetingPreview,
  PosterPreview,
  StoryPreview,
  YearbookPreview,
} from '../components/CreationRenderers';
import { EditorialModal } from '../components/Feedback';
import { MediaImage } from '../components/MediaImage';
import { NebiusModelBadge } from '../components/NebiusModelBadge';
import { downloadElementAsPng, downloadStoryAsPdf, downloadYearbookAsPdf } from '../utils/export';

const TYPE_FILTERS: Array<{ id: 'all' | CreationType; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'story', label: 'Stories' },
  { id: 'yearbook', label: 'Yearbooks' },
  { id: 'awards', label: 'Awards' },
  { id: 'greeting', label: 'Greetings' },
  { id: 'poster', label: 'Posters' },
];

export function CreationsPage() {
  const { navigate, toast, confirm, refreshTick, triggerRefresh, setEditingCreation } = useApp();
  const [creations, setCreations] = useState<Creation[]>([]);
  const [circles, setCircles] = useState<Circle[]>([]);
  const [allMemories, setAllMemories] = useState<Memory[]>([]);
  const [circleFilter, setCircleFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | CreationType>('all');
  const [previewItem, setPreviewItem] = useState<Creation | null>(null);
  const [ybPage, setYbPage] = useState(0);
  const previewRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    (async () => {
      const [c, cir, mems] = await Promise.all([
        store.getCreations(),
        store.getCircles(),
        store.getAllMemories(),
      ]);
      setCreations(c);
      setCircles(cir);
      setAllMemories(mems);
    })();
  }, [refreshTick]);

  const filtered = useMemo(() => {
    return creations.filter((item) => {
      if (circleFilter !== 'all' && item.circleId !== circleFilter) return false;
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      return true;
    });
  }, [creations, circleFilter, typeFilter]);

  const memoriesById = useMemo(
    () => new Map(allMemories.map((m) => [m.id, m])),
    [allMemories],
  );

  const handleDelete = (item: Creation) => {
    confirm({
      title: `Delete "${item.title}"?`,
      message: 'This removes the saved creation from your gallery permanently.',
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: async () => {
        await store.deleteCreation(item.id);
        if (previewItem?.id === item.id) setPreviewItem(null);
        triggerRefresh();
        toast('Creation deleted.', 'success');
      },
    });
  };

  const handleReEdit = (item: Creation) => {
    setEditingCreation(item);
    navigate(`/studio/${item.type}/${item.circleId}`);
  };

  const handleShare = async (item: Creation) => {
    const shareText = `${item.title} — created with Together, Again`;
    if (navigator.share) {
      try {
        await navigator.share({ title: item.title, text: shareText });
        return;
      } catch {
        // fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareText);
      toast('Creation title copied to share.', 'success');
    } catch {
      toast('Open the creation in Studio to share directly with your circle.', 'info');
    }
  };

  const handleDownload = async (item: Creation) => {
    if (item.type === 'story') {
      await downloadStoryAsPdf(item.content as StoryContent, item.circleName);
      toast('Story PDF downloaded.', 'success');
      return;
    }
    if (item.type === 'yearbook') {
      await downloadYearbookAsPdf(item.content as YearbookContent, item.circleName);
      toast('Yearbook PDF downloaded.', 'success');
      return;
    }
    if (previewRef.current && previewItem?.id === item.id) {
      await downloadElementAsPng(previewRef.current, `${item.title}.png`);
      toast('PNG downloaded.', 'success');
    } else {
      setPreviewItem(item);
      toast('Preview opened — click Download PNG inside the preview modal.', 'info');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-medium text-[#782F40] tracking-wide mb-2">Keepsake Archive</p>
          <h1 className="font-display text-4xl text-[#254D3C]">My Creations</h1>
          <p className="text-sm text-[#252525]/70 mt-2">
            Every story, yearbook, award certificate, greeting card, and poster you’ve crafted.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/studio')}
          className="px-5 py-2.5 rounded-lg bg-[#254D3C] text-[#FAF8F2] text-sm font-medium hover:bg-[#1D3E30] transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          New Creation
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EDE6DA]/70 rounded-lg self-start">
          {TYPE_FILTERS.map((tf) => (
            <button
              key={tf.id}
              type="button"
              onClick={() => setTypeFilter(tf.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                typeFilter === tf.id
                  ? 'bg-[#FAF8F2] text-[#254D3C] shadow-xs'
                  : 'text-[#252525]/70 hover:text-[#252525]'
              }`}
            >
              {tf.label}
            </button>
          ))}
        </div>

        <select
          aria-label="Filter by circle"
          value={circleFilter}
          onChange={(e) => setCircleFilter(e.target.value)}
          className="px-3.5 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm self-start sm:self-auto"
        >
          <option value="all">All Circles</option>
          {circles.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[#FAF8F2] border border-dashed border-[#C6A76B] rounded-2xl p-12 text-center">
          <h2 className="font-display text-2xl text-[#254D3C]">No creations match this view</h2>
          <p className="text-sm text-[#252525]/70 mt-2">
            Open the AI Memory Studio to turn your circle’s moments into keepsakes.
          </p>
          <button
            type="button"
            onClick={() => navigate('/studio')}
            className="mt-5 px-5 py-2.5 rounded-lg bg-[#254D3C] text-[#FAF8F2] text-sm font-medium"
          >
            Open AI Memory Studio
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => {
            const Icon =
              item.type === 'story'
                ? BookOpen
                : item.type === 'yearbook'
                  ? FileText
                  : item.type === 'awards'
                    ? Award
                    : item.type === 'greeting'
                      ? Gift
                      : Frame;

            const fallbackSrc =
              item.type === 'story'
                ? SEEDED_IMAGE_PATHS.roadtripSunset
                : item.type === 'poster'
                  ? SEEDED_IMAGE_PATHS.cafeFilterCoffee
                  : item.type === 'awards'
                    ? SEEDED_IMAGE_PATHS.graduationJoy
                    : SEEDED_IMAGE_PATHS.dinnerCelebration;

            return (
              <article
                key={item.id}
                className="bg-[#FAF8F2] border border-[#EDE6DA] rounded-2xl overflow-hidden shadow-xs flex flex-col"
              >
                <div className="aspect-[16/10] bg-[#EDE6DA] overflow-hidden">
                  <MediaImage
                    mediaId={item.selectedMediaIds[0]}
                    src={fallbackSrc}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#252525]/60 mb-1.5">
                    <Icon className="w-3.5 h-3.5 text-[#782F40]" />
                    <span className="capitalize">{item.type}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.circleName}</span>
                    {item.isSample && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#782F40] font-medium">Sample</span>
                      </>
                    )}
                    {item.isDemoMode && !item.isSample && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#782F40]">Demo</span>
                      </>
                    )}
                  </div>

                  <h2 className="font-display text-xl text-[#252525] leading-snug mb-2">{item.title}</h2>
                  {!item.isDemoMode && item.metrics && (
                    <div className="mb-3">
                      <NebiusModelBadge metrics={item.metrics} isDemoMode={item.isDemoMode} />
                    </div>
                  )}

                  <div className="mt-auto pt-3 border-t border-[#EDE6DA] flex flex-wrap items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setYbPage(0);
                        setPreviewItem(item);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#EDE6DA]/70 hover:bg-[#EDE6DA] text-[#252525] font-medium"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReEdit(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#D7CEC0] hover:bg-[#EDE6DA]/50 text-[#252525]"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Re-edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownload(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#D7CEC0] hover:bg-[#EDE6DA]/50 text-[#252525]"
                      aria-label={`Download ${item.title}`}
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShare(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#D7CEC0] hover:bg-[#EDE6DA]/50 text-[#252525]"
                      aria-label={`Share ${item.title}`}
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="ml-auto inline-flex items-center gap-1 p-1.5 rounded-md text-[#782F40] hover:bg-[#782F40]/10"
                      aria-label={`Delete ${item.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Full Preview Modal */}
      <EditorialModal
        open={Boolean(previewItem)}
        title={previewItem?.title || ''}
        subtitle={previewItem ? `${previewItem.circleName} · ${previewItem.type}` : ''}
        onClose={() => setPreviewItem(null)}
        maxWidth="max-w-4xl"
      >
        {previewItem && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <NebiusModelBadge metrics={previewItem.metrics} isDemoMode={previewItem.isDemoMode} />
              </div>
              <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleReEdit(previewItem)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EDE6DA] text-xs font-medium text-[#252525]"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Re-edit in Studio
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (previewRef.current) {
                    await downloadElementAsPng(previewRef.current, `${previewItem.title}.png`);
                    toast('Downloaded PNG.', 'success');
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#254D3C] text-[#FAF8F2] text-xs font-medium"
              >
                <Download className="w-3.5 h-3.5" />
                Download PNG
              </button>
              {(previewItem.type === 'story' || previewItem.type === 'yearbook') && (
                <button
                  type="button"
                  onClick={() => handleDownload(previewItem)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#254D3C]/30 text-[#254D3C] text-xs font-medium"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Download PDF
                </button>
              )}
              </div>
            </div>

            <div ref={previewRef}>
              {previewItem.type === 'story' && (
                <StoryPreview
                  story={previewItem.content as StoryContent}
                  circleName={previewItem.circleName}
                  memoriesById={memoriesById}
                />
              )}
              {previewItem.type === 'yearbook' && (
                <YearbookPreview
                  yearbook={previewItem.content as YearbookContent}
                  circleName={previewItem.circleName}
                  page={ybPage}
                  setPage={setYbPage}
                />
              )}
              {previewItem.type === 'awards' && (
                <AwardsPreview
                  awards={previewItem.content as AwardsContent}
                  circleName={previewItem.circleName}
                />
              )}
              {previewItem.type === 'greeting' && (
                <GreetingPreview
                  greeting={previewItem.content as GreetingContent}
                  mediaId={previewItem.selectedMediaIds[0]}
                  circleName={previewItem.circleName}
                />
              )}
              {previewItem.type === 'poster' && (
                <PosterPreview
                  poster={previewItem.content as PosterContent}
                  mediaIds={previewItem.selectedMediaIds}
                  circleName={previewItem.circleName}
                />
              )}
            </div>
          </div>
        )}
      </EditorialModal>
    </div>
  );
}
