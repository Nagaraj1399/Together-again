import { useEffect, useState } from 'react';
import { ArrowRight, Award, BookOpen, Compass, Frame, Sparkles, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { store } from '../services/data/store';
import { SEEDED_IMAGE_PATHS, type Creation } from '../services/data/types';
import { GoldStar } from '../components/Feedback';
import { MediaImage } from '../components/MediaImage';

const HERO_SPARKLES = [
  { left: '12%', top: '8%', delay: '0s', size: 4 },
  { left: '28%', top: '14%', delay: '2.4s', size: 3 },
  { left: '46%', top: '6%', delay: '4.1s', size: 5 },
  { left: '64%', top: '16%', delay: '1.3s', size: 3 },
  { left: '82%', top: '10%', delay: '3.6s', size: 4 },
  { left: '91%', top: '20%', delay: '5.5s', size: 3 },
];

export function HomePage() {
  const { navigate, refreshTick, setEditingCreation } = useApp();
  const [sampleCreations, setSampleCreations] = useState<Creation[]>([]);

  useEffect(() => {
    store.getCreations().then((all) => {
      setSampleCreations(all.slice(0, 3));
    });
  }, [refreshTick]);

  const openCreation = (creation: Creation) => {
    setEditingCreation(creation);
    navigate(`/studio/${creation.type}/${creation.circleId}`);
  };

  return (
    <div className="relative">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-[#EDE6DA]">
        {/* Very subtle winter sparkle */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {HERO_SPARKLES.map((s, idx) => (
            <span
              key={idx}
              className="animate-gentle-drift absolute rounded-full bg-[#C6A76B]"
              style={{
                left: s.left,
                top: s.top,
                width: `${s.size}px`,
                height: `${s.size}px`,
                animationDelay: s.delay,
                opacity: 0,
              }}
            />
          ))}
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left copy column */}
            <div className="lg:col-span-5 flex flex-col justify-center">
              <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-[#782F40] mb-5">
                <GoldStar className="w-3.5 h-3.5" />
                <span>Private circles</span>
                <span aria-hidden="true">·</span>
                <span>Shared stories</span>
                <span aria-hidden="true">·</span>
                <span>Year-round keepsakes</span>
              </div>

              <h1 className="font-display text-balance text-5xl sm:text-6xl font-semibold tracking-tight text-[#254D3C] leading-[1.05]">
                Together, Again
              </h1>

              <p className="font-display italic text-xl sm:text-2xl text-[#782F40] mt-4 text-balance">
                Life gets busy. Memories bring us together.
              </p>

              <p className="text-base text-[#252525]/80 leading-relaxed mt-6 max-w-lg">
                Create private circles, reconnect with your favourite people and turn your shared memories into
                something beautiful.
              </p>

              <div className="flex flex-wrap items-center gap-3 mt-8">
                <button
                  type="button"
                  onClick={() => navigate('/circles/new')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#254D3C] text-[#FAF8F2] text-sm font-medium hover:bg-[#1C3C2E] transition-colors whitespace-nowrap shrink-0"
                >
                  Create Your Circle
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/explore')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-[#254D3C]/30 text-[#254D3C] text-sm font-medium hover:bg-[#EDE6DA]/70 transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Together
                </button>
              </div>
            </div>

            {/* Right visual editorial collage */}
            <div className="lg:col-span-7 grid grid-cols-12 gap-3 sm:gap-4 min-h-[360px] lg:min-h-[470px]">
              <div className="col-span-7 rounded-2xl overflow-hidden shadow-md bg-[#EDE6DA]">
                <MediaImage
                  src={SEEDED_IMAGE_PATHS.heroGathering}
                  alt="Friends laughing over printed Polaroids and coffee around a wooden table"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="col-span-5 flex flex-col gap-3 sm:gap-4">
                <div className="flex-1 rounded-2xl overflow-hidden shadow-md bg-[#EDE6DA]">
                  <MediaImage
                    src={SEEDED_IMAGE_PATHS.dinnerCelebration}
                    alt="Warm courtyard dinner gathering under gentle string lights"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 rounded-2xl overflow-hidden shadow-md bg-[#EDE6DA]">
                  <MediaImage
                    src={SEEDED_IMAGE_PATHS.cafeFilterCoffee}
                    alt="Friends sharing traditional South Indian brass filter coffee"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Clean unboxed proof/summary strip below hero split */}
          <div className="mt-12 pt-8 border-t border-[#EDE6DA] grid grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
            <div>
              <p className="font-display text-2xl text-[#254D3C] tabular-nums">5</p>
              <p className="text-[#252525]/65 mt-0.5">Creative studio keepsake tools</p>
            </div>
            <div>
              <p className="font-display text-2xl text-[#254D3C]">Private Links</p>
              <p className="text-[#252525]/65 mt-0.5">Zero logins, instant guest circles</p>
            </div>
            <div>
              <p className="font-display text-2xl text-[#254D3C]">PNG &amp; PDF</p>
              <p className="text-[#252525]/65 mt-0.5">Downloadable posters &amp; yearbooks</p>
            </div>
            <div>
              <p className="font-display text-2xl text-[#254D3C]">Local First</p>
              <p className="text-[#252525]/65 mt-0.5">Photos stored safely in IndexedDB</p>
            </div>
          </div>
        </div>
      </section>

      {/* THREE FEATURE SECTIONS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Feature 1 */}
          <div className="bg-[#EDE6DA]/55 rounded-2xl p-8 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5">
            <div>
              <div className="w-11 h-11 rounded-xl bg-[#FAF8F2] text-[#254D3C] flex items-center justify-center mb-6 shadow-xs">
                <Users className="w-5 h-5" strokeWidth={1.7} />
              </div>
              <p className="text-xs font-medium text-[#782F40] tracking-wide mb-2">01 · My Circles</p>
              <h2 className="font-display text-2xl text-[#252525] leading-snug">
                Your people. Your memories. Your private space.
              </h2>
              <p className="text-sm text-[#252525]/75 leading-relaxed mt-3">
                Gather family, college friends, or work teams with a single invite link. Collect chronological timelines,
                voice notes, and playful group reflections.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/circles')}
              className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-[#254D3C] hover:gap-3 transition-all self-start"
            >
              Open My Circles <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Feature 2 */}
          <div className="bg-[#254D3C] text-[#FAF8F2] rounded-2xl p-8 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5">
            <div>
              <div className="w-11 h-11 rounded-xl bg-[#FAF8F2]/12 text-[#C6A76B] flex items-center justify-center mb-6">
                <Sparkles className="w-5 h-5" strokeWidth={1.7} />
              </div>
              <p className="text-xs font-medium text-[#C6A76B] tracking-wide mb-2">02 · AI Memory Studio</p>
              <h2 className="font-display text-2xl text-[#FAF8F2] leading-snug">
                Turn your memories into beautiful creations.
              </h2>
              <p className="text-sm text-[#FAF8F2]/80 leading-relaxed mt-3">
                Weave real submitted stories into editorial narratives, 7-page yearbooks, kind awards, celebration
                greetings, and print-ready posters.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/studio')}
              className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-[#C6A76B] hover:gap-3 transition-all self-start"
            >
              Enter the Studio <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Feature 3 */}
          <div className="bg-[#EDE6DA]/55 rounded-2xl p-8 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5">
            <div>
              <div className="w-11 h-11 rounded-xl bg-[#FAF8F2] text-[#782F40] flex items-center justify-center mb-6 shadow-xs">
                <Compass className="w-5 h-5" strokeWidth={1.7} />
              </div>
              <p className="text-xs font-medium text-[#782F40] tracking-wide mb-2">03 · Explore Together</p>
              <h2 className="font-display text-2xl text-[#252525] leading-snug">
                Meet, explore and create new memories.
              </h2>
              <p className="text-sm text-[#252525]/75 leading-relaxed mt-3">
                Discover small public-venue meetups across Madurai, Chennai, and Bengaluru — café mornings, heritage
                walks, food trails, and art afternoons.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/explore')}
              className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-[#254D3C] hover:gap-3 transition-all self-start"
            >
              Browse Activities <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* SAMPLE CREATIONS GALLERY */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-[#EDE6DA]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium text-[#782F40] tracking-wide mb-2">Sample Showcase</p>
            <h2 className="font-display text-3xl sm:text-4xl text-[#254D3C] text-balance">
              Small moments become beautiful memories.
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/creations')}
            className="text-sm font-medium text-[#254D3C] hover:underline inline-flex items-center gap-1.5 self-start sm:self-auto"
          >
            View all creations <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {sampleCreations.map((c) => {
            const imgSrc =
              c.type === 'story'
                ? SEEDED_IMAGE_PATHS.roadtripSunset
                : c.type === 'poster'
                  ? SEEDED_IMAGE_PATHS.cafeFilterCoffee
                  : SEEDED_IMAGE_PATHS.graduationJoy;

            const Icon = c.type === 'story' ? BookOpen : c.type === 'poster' ? Frame : Award;

            return (
              <button
                key={c.id}
                type="button"
                onClick={() => openCreation(c)}
                className="group text-left bg-[#FAF8F2] border border-[#EDE6DA] rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-all"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#EDE6DA]">
                  <MediaImage
                    mediaId={c.selectedMediaIds[0]}
                    src={imgSrc}
                    alt={c.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-6">
                  <div className="flex items-center gap-2 text-xs text-[#252525]/60 mb-2">
                    <Icon className="w-3.5 h-3.5 text-[#782F40]" />
                    <span className="capitalize">{c.type}</span>
                    <span aria-hidden="true">·</span>
                    <span>{c.circleName}</span>
                    {c.isSample && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#782F40] font-medium">Sample</span>
                      </>
                    )}
                  </div>
                  <h3 className="font-display text-xl text-[#252525] group-hover:text-[#254D3C] transition-colors">
                    {c.title}
                  </h3>
                  <p className="text-sm text-[#252525]/70 mt-2">
                    Open in AI Memory Studio to edit, download, or share.
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* QUIET EDITORIAL CTA BAND */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-6">
        <div className="bg-[#EDE6DA]/70 rounded-2xl px-8 py-12 sm:py-16 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl text-[#254D3C] text-balance">
              Start your first circle in under a minute.
            </h2>
            <p className="text-sm sm:text-base text-[#252525]/75 mt-3 leading-relaxed">
              No sign-ups, no feeds, no algorithms. Pick a nickname, copy your private invitation link, and invite the
              people who matter.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/circles/sample-college-memories')}
              className="px-5 py-3 rounded-lg border border-[#254D3C]/30 text-[#254D3C] text-sm font-medium hover:bg-[#FAF8F2] transition-colors whitespace-nowrap"
            >
              Explore Sample Circle
            </button>
            <button
              type="button"
              onClick={() => navigate('/circles/new')}
              className="px-6 py-3 rounded-lg bg-[#782F40] text-[#FAF8F2] text-sm font-medium hover:bg-[#612534] transition-colors whitespace-nowrap"
            >
              Create Your Circle
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
