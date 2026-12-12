import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  fetchAIStatus,
  setDefaultAIProvider,
  type AIProviderName,
  type AIStatusResponse,
} from '../services/ai/provider';
import { DEFAULT_GEMINI_MODEL, DEFAULT_NEBIUS_MODEL } from '../services/ai/config';
import { deleteAllUserData, getOrCreateGuestSession, seedInitialDataIfNeeded } from '../services/data/seed';
import { store } from '../services/data/store';
import type { Creation, GuestSession } from '../services/data/types';
import { ConfirmDialog, ToastStack, type ToastItem } from '../components/Feedback';
import { generateUUID } from '../utils/crypto';

export type RoutePath =
  | { page: 'home' }
  | { page: 'circles'; circleId?: string; openCreate?: boolean }
  | { page: 'join'; circleId: string; token: string }
  | { page: 'studio'; tool?: string; circleId?: string }
  | { page: 'explore' }
  | { page: 'creations' };

function parseHashRoute(hash: string): RoutePath {
  const cleaned = hash.replace(/^#/, '') || '/';
  const parts = cleaned.split('/').filter(Boolean);

  if (parts.length === 0) return { page: 'home' };
  const head = parts[0].toLowerCase();

  if (head === 'join' && parts.length >= 3) {
    return {
      page: 'join',
      circleId: decodeURIComponent(parts[1]),
      token: decodeURIComponent(parts[2]),
    };
  }
  if (head === 'circles') {
    if (parts[1] === 'new') return { page: 'circles', openCreate: true };
    return { page: 'circles', circleId: parts[1] ? decodeURIComponent(parts[1]) : undefined };
  }
  if (head === 'studio') {
    return {
      page: 'studio',
      tool: parts[1],
      circleId: parts[2] ? decodeURIComponent(parts[2]) : undefined,
    };
  }
  if (head === 'explore') return { page: 'explore' };
  if (head === 'creations') return { page: 'creations' };

  return { page: 'home' };
}

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void | Promise<void>;
}

interface AppContextValue {
  ready: boolean;
  guestSession: GuestSession | null;
  route: RoutePath;
  navigate: (hash: string) => void;
  aiStatus: AIStatusResponse | null;
  activeProvider: AIProviderName;
  switchProvider: (provider: AIProviderName) => Promise<void>;
  toast: (message: string, kind?: ToastItem['kind']) => void;
  confirm: (opts: ConfirmOptions) => void;
  updateGuestProfile: (nickname: string, avatarId?: string) => Promise<void>;
  blockNickname: (nickname: string) => Promise<void>;
  resetAllData: () => Promise<void>;
  reloadSampleData: () => Promise<void>;
  refreshTick: number;
  triggerRefresh: () => void;
  editingCreation: Creation | null;
  setEditingCreation: (c: Creation | null) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [guestSession, setGuestSession] = useState<GuestSession | null>(null);
  const [route, setRoute] = useState<RoutePath>(() => parseHashRoute(window.location.hash));
  const [aiStatus, setAiStatus] = useState<AIStatusResponse | null>(null);
  const [activeProvider, setActiveProvider] = useState<AIProviderName>('gemini');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmOptions | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [editingCreation, setEditingCreation] = useState<Creation | null>(null);

  const triggerRefresh = useCallback(() => setRefreshTick((n) => n + 1), []);

  const toast = useCallback((message: string, kind: ToastItem['kind'] = 'info') => {
    const id = generateUUID();
    setToasts((prev) => [...prev, { id, message, kind }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  const navigate = useCallback((hash: string) => {
    const normalized = hash.startsWith('#') ? hash : `#${hash.startsWith('/') ? '' : '/'}${hash}`;
    if (window.location.hash === normalized) {
      setRoute(parseHashRoute(normalized));
    } else {
      window.location.hash = normalized;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHash = () => setRoute(parseHashRoute(window.location.hash));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const session = await getOrCreateGuestSession();
        await seedInitialDataIfNeeded(session, false);
        const status = await fetchAIStatus();
        if (!mounted) return;
        setGuestSession(session);
        const chosen = status.providers.nebius.configured
          ? status.defaultProvider
          : session.preferredProvider || status.defaultProvider || 'gemini';
        setActiveProvider(chosen);
        setDefaultAIProvider(chosen);
        setAiStatus(status);
      } catch (err) {
        console.error('Initialization failed:', err);
      } finally {
        if (mounted) setReady(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const switchProvider = useCallback(
    async (provider: AIProviderName) => {
      setActiveProvider(provider);
      setDefaultAIProvider(provider);
      if (guestSession) {
        const updated = { ...guestSession, preferredProvider: provider };
        await store.saveGuestSession(updated);
        setGuestSession(updated);
      }
      toast(
        provider === 'nebius'
          ? `Switched AI provider to Nebius (${aiStatus?.providers.nebius.model || DEFAULT_NEBIUS_MODEL}).`
          : `Switched AI provider to Gemini (${aiStatus?.providers.gemini.model || DEFAULT_GEMINI_MODEL}).`,
        'info',
      );
    },
    [aiStatus, guestSession, toast],
  );

  const updateGuestProfile = useCallback(
    async (nickname: string, avatarId?: string) => {
      if (!guestSession) return;
      const updated: GuestSession = {
        ...guestSession,
        activeNickname: nickname.trim() || guestSession.activeNickname,
        activeAvatarId: avatarId || guestSession.activeAvatarId,
      };
      await store.saveGuestSession(updated);
      setGuestSession(updated);
    },
    [guestSession],
  );

  const blockNickname = useCallback(
    async (nickname: string) => {
      if (!guestSession) return;
      const clean = nickname.trim();
      if (!clean || guestSession.blockedNicknames.includes(clean)) return;
      const updated: GuestSession = {
        ...guestSession,
        blockedNicknames: [...guestSession.blockedNicknames, clean],
      };
      await store.saveGuestSession(updated);
      setGuestSession(updated);
      triggerRefresh();
    },
    [guestSession, triggerRefresh],
  );

  const resetAllData = useCallback(async () => {
    const fresh = await deleteAllUserData();
    setGuestSession(fresh);
    setEditingCreation(null);
    triggerRefresh();
    toast('All local data and media blobs have been permanently cleared.', 'success');
    navigate('/');
  }, [navigate, toast, triggerRefresh]);

  const reloadSampleData = useCallback(async () => {
    if (!guestSession) return;
    await seedInitialDataIfNeeded(guestSession, true);
    triggerRefresh();
    toast('Sample circle and local activities restored.', 'success');
  }, [guestSession, toast, triggerRefresh]);

  const confirm = useCallback((opts: ConfirmOptions) => {
    setConfirmState(opts);
  }, []);

  return (
    <AppContext.Provider
      value={{
        ready,
        guestSession,
        route,
        navigate,
        aiStatus,
        activeProvider,
        switchProvider,
        toast,
        confirm,
        updateGuestProfile,
        blockNickname,
        resetAllData,
        reloadSampleData,
        refreshTick,
        triggerRefresh,
        editingCreation,
        setEditingCreation,
      }}
    >
      {children}
      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((item) => item.id !== id))}
      />
      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        message={confirmState?.message || ''}
        confirmLabel={confirmState?.confirmLabel}
        destructive={confirmState?.destructive}
        onCancel={() => setConfirmState(null)}
        onConfirm={async () => {
          const action = confirmState?.onConfirm;
          setConfirmState(null);
          if (action) await action();
        }}
      />
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
