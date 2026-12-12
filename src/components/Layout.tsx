import { useState } from 'react';
import { BookOpen, Compass, FolderHeart, Home, Sparkles, Trash2, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EditorialModal, GoldStar } from './Feedback';

const NAV_ITEMS = [
  { id: 'home', label: 'Home', hash: '#/', icon: Home },
  { id: 'circles', label: 'My Circles', hash: '#/circles', icon: Users },
  { id: 'studio', label: 'AI Memory Studio', hash: '#/studio', icon: Sparkles },
  { id: 'explore', label: 'Explore Together', hash: '#/explore', icon: Compass },
  { id: 'creations', label: 'My Creations', hash: '#/creations', icon: FolderHeart },
] as const;

type FooterDoc = 'about' | 'privacy' | 'terms' | 'contact' | null;

export function AppShell({ children }: { children: React.ReactNode }) {
  const { route, navigate, confirm, resetAllData } = useApp();
  const [footerDoc, setFooterDoc] = useState<FooterDoc>(null);

  const activeKey =
    route.page === 'join' ? 'circles' : route.page;

  const handleDeleteAll = () => {
    confirm({
      title: 'Delete all my local data?',
      message:
        'This permanently erases your guest session, circles, uploaded photos, voice notes, answers, creations, and activity requests from this browser’s IndexedDB storage. This cannot be undone.',
      confirmLabel: 'Delete All Data',
      destructive: true,
      onConfirm: resetAllData,
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F2] text-[#252525]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#FAF8F2]/95 backdrop-blur-md border-b border-[#EDE6DA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="font-display text-xl sm:text-[22px] font-semibold tracking-tight text-[#254D3C] flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#254D3C] focus-visible:outline-offset-4 rounded-sm"
          >
            <GoldStar className="w-4 h-4" />
            <span>Together, Again</span>
          </a>

          {/* Zone 2: 5 concise single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#252525]/70"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeKey === item.id;
              return (
                <a
                  key={item.id}
                  href={item.hash}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(item.hash);
                  }}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#254D3C] rounded-sm ${
                    isActive
                      ? 'text-[#254D3C] font-semibold'
                      : 'hover:text-[#254D3C]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-[2px] h-[2px] bg-[#C6A76B] rounded-full"
                    />
                  )}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => navigate('/circles/new')}
              className="px-4 py-2 text-xs sm:text-sm font-medium bg-[#254D3C] text-[#FAF8F2] rounded-lg hover:bg-[#1D3E30] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#254D3C]"
            >
              Create Circle
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-20 lg:pb-0">{children}</main>

      {/* Clean Editorial Footer */}
      <footer className="border-t border-[#EDE6DA] bg-[#FAF8F2] mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 pb-8 border-b border-[#EDE6DA]">
            <div>
              <div className="font-display text-xl text-[#254D3C] flex items-center gap-2">
                <GoldStar className="w-3.5 h-3.5" />
                <span>Together, Again</span>
              </div>
              <p className="text-sm text-[#252525]/65 mt-2 max-w-md leading-relaxed">
                Reconnect. Discover. Create Memories. Private guest-first circles stored locally in your browser.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-[#252525]/75">
              <button
                type="button"
                onClick={() => setFooterDoc('about')}
                className="hover:text-[#254D3C] transition-colors whitespace-nowrap"
              >
                About
              </button>
              <button
                type="button"
                onClick={() => setFooterDoc('privacy')}
                className="hover:text-[#254D3C] transition-colors whitespace-nowrap"
              >
                Privacy
              </button>
              <button
                type="button"
                onClick={() => setFooterDoc('terms')}
                className="hover:text-[#254D3C] transition-colors whitespace-nowrap"
              >
                Terms
              </button>
              <button
                type="button"
                onClick={() => setFooterDoc('contact')}
                className="hover:text-[#254D3C] transition-colors whitespace-nowrap"
              >
                Contact
              </button>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#252525]/60">
            <p>
              Merry Shipmas 2026 Build · Nicknames are not identity verification; clearing browser data resets your
              guest session.
            </p>
            <button
              type="button"
              onClick={handleDeleteAll}
              className="inline-flex items-center gap-1.5 text-[#782F40] hover:underline font-medium shrink-0 self-start sm:self-auto"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete all my data
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (compact, <10% mobile viewport height) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#FAF8F2]/98 backdrop-blur-md border-t border-[#EDE6DA] h-16 px-1 flex items-center justify-around"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeKey === item.id;
          const shortLabel =
            item.id === 'studio'
              ? 'Studio'
              : item.id === 'explore'
                ? 'Explore'
                : item.id === 'circles'
                  ? 'Circles'
                  : item.id === 'creations'
                    ? 'Creations'
                    : 'Home';
          return (
            <a
              key={item.id}
              href={item.hash}
              onClick={(e) => {
                e.preventDefault();
                navigate(item.hash);
              }}
              className={`flex flex-col items-center justify-center gap-0.5 min-w-[56px] h-12 rounded-lg text-[11px] font-medium transition-colors ${
                isActive ? 'text-[#254D3C]' : 'text-[#252525]/60'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={isActive ? 2.2 : 1.7} />
              <span>{shortLabel}</span>
            </a>
          );
        })}
      </nav>

      {/* Footer Info Modals */}
      <EditorialModal
        open={footerDoc !== null}
        title={
          footerDoc === 'about'
            ? 'About Together, Again'
            : footerDoc === 'privacy'
              ? 'Privacy & Local Storage'
              : footerDoc === 'terms'
                ? 'Community Terms'
                : 'Contact & Feedback'
        }
        onClose={() => setFooterDoc(null)}
        maxWidth="max-w-lg"
      >
        {footerDoc === 'about' && (
          <div className="space-y-4 text-sm text-[#252525]/80 leading-relaxed">
            <p>
              <strong>Together, Again</strong> was created for the Merry Shipmas 2026 AI Hackathon with a simple belief:
              life gets busy, cities change, and our most meaningful memories deserve a calmer, warmer home than a
              scrolling chat feed.
            </p>
            <p>
              Build private invite-only circles, preserve photos, stories, and voice notes directly in your browser, and
              transform them into stories, yearbooks, keepsake posters, greetings, and kind group awards.
            </p>
            <div className="flex items-center gap-2 text-[#254D3C] pt-2 font-medium">
              <BookOpen className="w-4 h-4" />
              <span>Designed as an editorial digital scrapbook for year-round connection.</span>
            </div>
          </div>
        )}
        {footerDoc === 'privacy' && (
          <div className="space-y-4 text-sm text-[#252525]/80 leading-relaxed">
            <p>
              <strong>Guest-first, zero accounts:</strong> You never need an email address, password, or third-party
              sign-in to use Together, Again. Your browser creates a random guest identifier stored in IndexedDB.
            </p>
            <p>
              <strong>Your media stays local:</strong> Uploaded photos and voice notes are stored as local Blobs inside
              your browser’s IndexedDB and rendered using private object URLs — never uploaded to public buckets.
            </p>
            <p>
              <strong>Important continuity notice:</strong> Because data lives in this browser, clearing site storage
              or switching devices will start a fresh guest session. You can permanently erase everything at any time
              using “Delete all my data”.
            </p>
            <p>
              <strong>AI processing:</strong> When you click Generate in the AI Memory Studio, only the text fields you
              select are sent to the configured server-side AI provider (Gemini or Nebius). Raw photos are not sent.
            </p>
          </div>
        )}
        {footerDoc === 'terms' && (
          <div className="space-y-4 text-sm text-[#252525]/80 leading-relaxed">
            <p>
              By creating a circle or joining an Explore Together activity, you agree to keep shared spaces respectful,
              kind, and grounded in consent.
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>Only share photos and voice notes you have permission from your group to keep.</li>
              <li>Nicknames do not verify real-world identity — invite only people you know into private circles.</li>
              <li>Explore Together meetups must use public venues only (minimum group size of 3). Never post home addresses.</li>
              <li>Funny Awards and stories must remain warm, affectionate, and free from insults or sensitive assumptions.</li>
            </ul>
          </div>
        )}
        {footerDoc === 'contact' && (
          <div className="space-y-4 text-sm text-[#252525]/80 leading-relaxed">
            <p>
              Together, Again is an open hackathon product build crafted for families, college friends, and local
              communities reconnecting across busy schedules.
            </p>
            <p className="text-[#252525]/65">
              For demo questions, architecture notes, or model setup details, refer to the bundled{' '}
              <code className="bg-[#EDE6DA] px-1.5 py-0.5 rounded text-xs">README.md</code> documentation included with
              this project.
            </p>
          </div>
        )}
      </EditorialModal>
    </div>
  );
}
