import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Frame,
  Gift,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  Share2,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
  UserMinus,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getAIProvider } from '../services/ai/provider';
import { store } from '../services/data/store';
import {
  DEFAULT_GROUP_QUESTIONS,
  type Answer,
  type Circle,
  type CircleMember,
  type CircleSummary,
  type CircleType,
  type InvitationToken,
  type Memory,
  type MemoryMedia,
  type Question,
} from '../services/data/types';
import { AddMemoryModal } from '../components/AddMemoryModal';
import { AvatarBadge } from '../components/AvatarBadge';
import { DemoModeBanner, EditorialModal } from '../components/Feedback';
import { MediaAudioPlayer } from '../components/MediaAudioPlayer';
import { MediaImage } from '../components/MediaImage';
import { NebiusModelBadge } from '../components/NebiusModelBadge';
import type { AIMetrics } from '../services/data/types';
import { buildInviteUrl, generateInviteToken, generateUUID } from '../utils/crypto';

const CIRCLE_TYPES: CircleType[] = ['Family', 'Friends', 'College Friends', 'Work Friends', 'Custom'];

export function CirclesPage({
  selectedCircleId,
  initialOpenCreate,
}: {
  selectedCircleId?: string;
  initialOpenCreate?: boolean;
}) {
  const { guestSession, navigate, toast, confirm, refreshTick, triggerRefresh, updateGuestProfile, activeProvider, resetAllData, reloadSampleData } = useApp();

  const [circles, setCircles] = useState<Circle[]>([]);
  const [memberships, setMemberships] = useState<CircleMember[]>([]);
  const [loading, setLoading] = useState(true);

  // Create circle state
  const [showCreate, setShowCreate] = useState(Boolean(initialOpenCreate));
  const [createdInfo, setCreatedInfo] = useState<{ circle: Circle; inviteUrl: string } | null>(null);
  const [highlightBanner, setHighlightBanner] = useState(false);
  const bannerRef = useRef<HTMLDivElement | null>(null);
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<CircleType>('College Friends');
  const [newNickname, setNewNickname] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  // Active circle detail state
  const [circle, setCircle] = useState<Circle | null>(null);
  const [members, setMembers] = useState<CircleMember[]>([]);
  const [tokens, setTokens] = useState<InvitationToken[]>([]);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [activeQIndex, setActiveQIndex] = useState(0);
  const [answerText, setAnswerText] = useState('');
  const [postingAnswer, setPostingAnswer] = useState(false);

  // Modals on dashboard
  const [showAddMemory, setShowAddMemory] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  // Memory Summary Generator
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryResult, setSummaryResult] = useState<{
    data: CircleSummary;
    isDemoMode: boolean;
    demoReason?: string;
    model: string;
    metrics?: AIMetrics;
  } | null>(null);

  useEffect(() => {
    setShowCreate(Boolean(initialOpenCreate));
  }, [initialOpenCreate]);

  useEffect(() => {
    return () => {
      if (coverPreview) URL.revokeObjectURL(coverPreview);
    };
  }, [coverPreview]);

  const loadList = useCallback(async () => {
    if (!guestSession) return;
    setLoading(true);
    try {
      const [allCircles, allMembers] = await Promise.all([
        store.getCircles(),
        store.getAllMembers(),
      ]);
      setMemberships(allMembers);
      setCircles(allCircles);
    } finally {
      setLoading(false);
    }
  }, [guestSession]);

  useEffect(() => {
    loadList();
  }, [loadList, refreshTick]);

  const loadCircleDetail = useCallback(async (id: string) => {
    const [c, m, t, mems, qs, ans] = await Promise.all([
      store.getCircle(id),
      store.getCircleMembers(id),
      store.getInviteTokens(id),
      store.getMemories(id),
      store.getQuestions(id),
      store.getAnswers(id),
    ]);
    setCircle(c || null);
    setMembers(m);
    setTokens(t);
    setMemories(mems);
    setQuestions(qs);
    setAnswers(ans);
    setSummaryResult(null);
  }, []);

  useEffect(() => {
    if (selectedCircleId) {
      loadCircleDetail(selectedCircleId);
    } else {
      setCircle(null);
    }
  }, [selectedCircleId, loadCircleDetail, refreshTick]);

  const myMembership = useMemo(
    () => members.find((m) => m.guestSessionId === guestSession?.id),
    [members, guestSession],
  );

  const activeToken = useMemo(
    () => tokens.find((t) => !t.revoked) || null,
    [tokens],
  );

  const inviteUrl = useMemo(() => {
    if (!circle || !activeToken) return '';
    return buildInviteUrl(circle.id, activeToken.token);
  }, [circle, activeToken]);

  // Filter circles user belongs to
  const myCircles = useMemo(() => {
    if (!guestSession) return [];
    const myIds = new Set(
      memberships.filter((m) => m.guestSessionId === guestSession.id).map((m) => m.circleId),
    );
    return circles.filter((c) => myIds.has(c.id));
  }, [circles, memberships, guestSession]);

  const memoriesByYear = useMemo(() => {
    const map = new Map<string, Memory[]>();
    for (const mem of memories) {
      const year = (mem.memoryDate || mem.createdAt).slice(0, 4) || 'Undated';
      if (!map.has(year)) map.set(year, []);
      map.get(year)!.push(mem);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [memories]);

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(true);
      toast('Invitation link copied to clipboard.', 'success');
      window.setTimeout(() => setCopiedId(false), 2000);
    } catch {
      toast('Could not copy automatically — please copy the link manually.', 'error');
    }
  };

  const handleShare = async (title: string, url: string) => {
    if (navigator.share) {
      try {
        await navigator.share({ title: `Join ${title} on Together, Again`, url });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopy(url);
  };

  const handleCreateCircle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestSession) return;
    if (!newName.trim() || !newNickname.trim()) {
      toast('Please enter both a circle name and your nickname.', 'error');
      return;
    }

    setCreating(true);
    try {
      const circleId = generateUUID();
      let coverMediaId: string | undefined;

      if (coverFile) {
        coverMediaId = generateUUID();
        const media: MemoryMedia = {
          id: coverMediaId,
          circleId,
          kind: 'image',
          mimeType: coverFile.type || 'image/jpeg',
          fileName: coverFile.name,
          blob: coverFile,
          createdAt: new Date().toISOString(),
        };
        await store.saveMedia(media);
      }

      const now = new Date().toISOString();
      const newCircle: Circle = {
        id: circleId,
        name: newName.trim(),
        type: newType,
        description: newDesc.trim(),
        ownerSessionId: guestSession.id,
        coverMediaId,
        createdAt: now,
      };
      await store.saveCircle(newCircle);

      await store.saveCircleMember({
        id: generateUUID(),
        circleId,
        guestSessionId: guestSession.id,
        nickname: newNickname.trim(),
        avatarPreset: guestSession.activeAvatarId || 'forest',
        role: 'owner',
        joinedAt: now,
      });

      const tokenStr = generateInviteToken();
      await store.saveInviteToken({
        id: generateUUID(),
        circleId,
        token: tokenStr,
        revoked: false,
        createdAt: now,
        createdBySessionId: guestSession.id,
      });

      for (let i = 0; i < DEFAULT_GROUP_QUESTIONS.length; i++) {
        await store.saveQuestion({
          id: generateUUID(),
          circleId,
          text: DEFAULT_GROUP_QUESTIONS[i],
          order: i + 1,
          createdAt: now,
        });
      }

      await updateGuestProfile(newNickname.trim());
      const url = buildInviteUrl(circleId, tokenStr);
      setCreatedInfo({ circle: newCircle, inviteUrl: url });
      setNewName('');
      setNewNickname('');
      setNewDesc('');
      setCoverFile(null);
      if (coverPreview) URL.revokeObjectURL(coverPreview);
      setCoverPreview(null);
      setShowCreate(false);
      setHighlightBanner(true);
      navigate('/circles');
      window.setTimeout(() => {
        bannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
      window.setTimeout(() => setHighlightBanner(false), 3200);
      triggerRefresh();
      toast(`Circle "${newCircle.name}" created!`, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to create circle.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleRegenerateToken = async () => {
    if (!circle || !guestSession) return;
    for (const t of tokens) {
      if (!t.revoked) {
        await store.saveInviteToken({ ...t, revoked: true });
      }
    }
    const fresh: InvitationToken = {
      id: generateUUID(),
      circleId: circle.id,
      token: generateInviteToken(),
      revoked: false,
      createdAt: new Date().toISOString(),
      createdBySessionId: guestSession.id,
    };
    await store.saveInviteToken(fresh);
    triggerRefresh();
    toast('New invitation link generated. Previous link revoked.', 'success');
  };

  const handleRevokeToken = async () => {
    if (!activeToken) return;
    await store.saveInviteToken({ ...activeToken, revoked: true });
    triggerRefresh();
    toast('Invitation link revoked. Non-members can no longer join.', 'info');
  };

  const handleRemoveMember = (member: CircleMember) => {
    confirm({
      title: `Remove ${member.nickname}?`,
      message: `${member.nickname} will lose access to this circle on this device. Their existing memories remain unless deleted.`,
      confirmLabel: 'Remove Member',
      destructive: true,
      onConfirm: async () => {
        await store.deleteCircleMember(member.id);
        triggerRefresh();
        toast(`Removed ${member.nickname} from the circle.`, 'success');
      },
    });
  };

  const handleLeaveCircle = () => {
    if (!myMembership || !circle) return;
    confirm({
      title: `Leave ${circle.name}?`,
      message: 'You will need a valid invitation link to rejoin this circle later.',
      confirmLabel: 'Leave Circle',
      destructive: true,
      onConfirm: async () => {
        await store.deleteCircleMember(myMembership.id);
        triggerRefresh();
        toast(`You left ${circle.name}.`, 'info');
        navigate('/circles');
      },
    });
  };

  const handleDeleteMemory = (mem: Memory) => {
    confirm({
      title: `Delete "${mem.title}"?`,
      message: 'This removes the memory story, attached photos, and voice note permanently from this circle.',
      confirmLabel: 'Delete Memory',
      destructive: true,
      onConfirm: async () => {
        for (const id of mem.mediaIds) await store.deleteMedia(id);
        if (mem.voiceNoteMediaId) await store.deleteMedia(mem.voiceNoteMediaId);
        await store.deleteMemory(mem.id);
        triggerRefresh();
        toast('Memory deleted.', 'success');
      },
    });
  };

  const handlePostAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!circle || !guestSession || !questions[activeQIndex] || !answerText.trim()) return;
    setPostingAnswer(true);
    try {
      await store.saveAnswer({
        id: generateUUID(),
        circleId: circle.id,
        questionId: questions[activeQIndex].id,
        authorSessionId: guestSession.id,
        authorNickname: myMembership?.nickname || guestSession.activeNickname,
        text: answerText.trim(),
        createdAt: new Date().toISOString(),
      });
      setAnswerText('');
      triggerRefresh();
      toast('Your answer was added to the circle.', 'success');
    } finally {
      setPostingAnswer(false);
    }
  };

  const handleGenerateSummary = async () => {
    if (!circle) return;
    setSummaryLoading(true);
    try {
      const provider = getAIProvider(activeProvider);
      const qMap = new Map(questions.map((q) => [q.id, q.text]));
      const res = await provider.generateSummary({
        circleName: circle.name,
        members: members.map((m) => m.nickname),
        memories: memories.map((m) => ({
          id: m.id,
          title: m.title,
          description: m.description,
          story: m.story,
          memoryDate: m.memoryDate,
          authorNickname: m.authorNickname,
        })),
        answers: answers.map((a) => ({
          question: qMap.get(a.questionId) || '',
          author: a.authorNickname,
          text: a.text,
        })),
      });
      setSummaryResult({
        data: res.data,
        isDemoMode: res.isDemoMode,
        demoReason: res.demoReason,
        model: res.model,
        metrics: res.metrics,
      });
      toast(
        res.isDemoMode
          ? 'Memory summary generated in Demo mode.'
          : res.metrics?.fallbackFrom
            ? `Memory summary generated via Gemini fallback (${res.model}).`
            : `Memory summary generated via ${res.model}!`,
        res.isDemoMode ? 'info' : 'success',
      );
    } finally {
      setSummaryLoading(false);
    }
  };

  // --- CIRCLE DETAIL VIEW ---
  if (selectedCircleId) {
    if (loading && !circle) {
      return (
        <div className="max-w-6xl mx-auto px-4 py-16">
          <div className="h-64 rounded-2xl bg-[#EDE6DA]/70 animate-pulse mb-6" />
          <div className="h-8 w-64 bg-[#EDE6DA]/70 rounded animate-pulse" />
        </div>
      );
    }

    if (!circle || !myMembership) {
      return (
        <div className="max-w-lg mx-auto px-4 py-20 text-center">
          <div className="bg-[#FAF8F2] border border-[#EDE6DA] rounded-2xl p-8 shadow-xs">
            <Lock className="w-8 h-8 text-[#782F40] mx-auto mb-4" />
            <h1 className="font-display text-3xl text-[#252525] mb-3">Invitation required</h1>
            <p className="text-sm text-[#252525]/75 leading-relaxed mb-6">
              Only verified circle members with a valid invitation token can view this circle’s memories.
            </p>
            <button
              type="button"
              onClick={() => navigate('/circles')}
              className="px-5 py-2.5 rounded-lg bg-[#254D3C] text-[#FAF8F2] text-sm font-medium hover:bg-[#1C3C2E]"
            >
              Back to My Circles
            </button>
          </div>
        </div>
      );
    }

    const isOwner = myMembership.role === 'owner';
    const currentQ = questions[activeQIndex];
    const currentQAnswers = currentQ ? answers.filter((a) => a.questionId === currentQ.id) : [];

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <button
          type="button"
          onClick={() => navigate('/circles')}
          className="inline-flex items-center gap-1.5 text-sm text-[#252525]/70 hover:text-[#254D3C] mb-5 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          All Circles
        </button>

        {/* Circle Cover Banner */}
        <div className="relative rounded-2xl overflow-hidden bg-[#254D3C] shadow-sm min-h-[220px] sm:min-h-[280px] flex items-end">
          {circle.coverMediaId && (
            <MediaImage
              mediaId={circle.coverMediaId}
              alt={circle.name}
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#1A2E25]/90 via-[#1A2E25]/45 to-transparent" />
          <div className="relative z-10 w-full p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#C6A76B] font-medium mb-2">
                <span>{circle.type}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {members.length} {members.length === 1 ? 'member' : 'members'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {memories.length} {memories.length === 1 ? 'memory' : 'memories'}
                </span>
                {circle.isSample && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Sample Circle</span>
                  </>
                )}
              </div>
              <h1 className="font-display text-3xl sm:text-4xl text-[#FAF8F2]">{circle.name}</h1>
              {circle.description && (
                <p className="text-sm text-[#FAF8F2]/85 mt-2 max-w-2xl leading-relaxed">
                  {circle.description}
                </p>
              )}
              <div className="flex items-center gap-2 mt-4">
                <div className="flex -space-x-2">
                  {members.slice(0, 6).map((m) => (
                    <AvatarBadge
                      key={m.id}
                      nickname={m.nickname}
                      preset={m.avatarPreset}
                      mediaId={m.avatarMediaId}
                      size="sm"
                    />
                  ))}
                </div>
                <span className="text-xs text-[#FAF8F2]/80 ml-1">
                  {members.map((m) => m.nickname).join(', ')}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowPrivacyModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#FAF8F2]/15 backdrop-blur-sm border border-[#FAF8F2]/30 text-[#FAF8F2] text-sm font-medium hover:bg-[#FAF8F2]/25 transition-colors whitespace-nowrap"
              >
                <Share2 className="w-4 h-4" />
                Invite &amp; Privacy
              </button>
              <button
                type="button"
                onClick={() => setShowAddMemory(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C6A76B] text-[#252525] text-sm font-semibold hover:bg-[#d5b97d] transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Add Memory
              </button>
            </div>
          </div>
        </div>

        {/* AI Creation Shortcuts */}
        <div className="mt-6 flex flex-wrap items-center gap-2.5 pb-6 border-b border-[#EDE6DA]">
          <span className="text-xs font-medium text-[#252525]/60 mr-1">Create in Studio:</span>
          {[
            { tool: 'story', label: 'Our Story', icon: BookOpen },
            { tool: 'yearbook', label: 'Yearbook', icon: BookOpen },
            { tool: 'poster', label: 'Poster', icon: Frame },
            { tool: 'awards', label: 'Awards', icon: Award },
            { tool: 'greeting', label: 'Greeting', icon: Gift },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <button
                key={s.tool}
                type="button"
                onClick={() => navigate(`/studio/${s.tool}/${circle.id}`)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EDE6DA]/70 hover:bg-[#254D3C] hover:text-[#FAF8F2] text-xs font-medium text-[#252525] transition-colors whitespace-nowrap"
              >
                <Icon className="w-3.5 h-3.5" />
                {s.label}
              </button>
            );
          })}
        </div>

        {/* Main 2-column dashboard layout */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 8 cols: Chronological Timeline grouped by Year */}
          <div className="lg:col-span-8 space-y-10">
            {/* Memory Summary Generator */}
            <div className="bg-[#EDE6DA]/50 rounded-2xl p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl text-[#254D3C]">Memory Summary</h2>
                  <p className="text-xs text-[#252525]/65 mt-0.5">
                    Generate a warm editorial overview grounded strictly in this circle’s submitted moments.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleGenerateSummary}
                  disabled={summaryLoading || memories.length === 0}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#254D3C] text-[#FAF8F2] text-xs font-medium hover:bg-[#1D3E30] disabled:opacity-50 transition-colors shrink-0 self-start sm:self-auto"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {summaryLoading ? 'Summarising...' : summaryResult ? 'Regenerate Summary' : 'Generate Summary'}
                </button>
              </div>

              {summaryResult && (
                <div className="mt-5 space-y-3">
                  {summaryResult.isDemoMode && (
                    <DemoModeBanner reason={summaryResult.demoReason} providerLabel={summaryResult.model} />
                  )}
                  <div className="bg-[#FAF8F2] rounded-xl p-5 border border-[#EDE6DA]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-lg text-[#254D3C]">{summaryResult.data.headline}</h3>
                      <NebiusModelBadge metrics={summaryResult.metrics} isDemoMode={summaryResult.isDemoMode} />
                    </div>
                    <p className="text-sm text-[#252525]/80 mt-2 leading-relaxed">{summaryResult.data.summary}</p>
                    {summaryResult.data.highlights.length > 0 && (
                      <ul className="mt-3 space-y-1.5 text-xs text-[#252525]/75 list-disc pl-4">
                        {summaryResult.data.highlights.map((h, i) => (
                          <li key={i}>{h}</li>
                        ))}
                      </ul>
                    )}
                    {summaryResult.data.themes.length > 0 && (
                      <p className="text-xs text-[#782F40] font-medium mt-3">
                        Themes: {summaryResult.data.themes.join(' · ')}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {memories.length === 0 ? (
              <div className="bg-[#FAF8F2] border border-dashed border-[#C6A76B] rounded-2xl p-12 text-center">
                <h3 className="font-display text-2xl text-[#254D3C]">No memories yet</h3>
                <p className="text-sm text-[#252525]/70 mt-2 max-w-md mx-auto">
                  Upload photos, share a short story, or record a voice note to begin your circle’s timeline.
                </p>
                <button
                  type="button"
                  onClick={() => setShowAddMemory(true)}
                  className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#254D3C] text-[#FAF8F2] text-sm font-medium hover:bg-[#1D3E30]"
                >
                  <Plus className="w-4 h-4" />
                  Add First Memory
                </button>
              </div>
            ) : (
              memoriesByYear.map(([year, yearMems]) => (
                <section key={year}>
                  <div className="flex items-center gap-4 mb-5">
                    <h2 className="font-display text-3xl text-[#254D3C] tabular-nums">{year}</h2>
                    <div className="h-px flex-1 bg-[#EDE6DA]" />
                    <span className="text-xs text-[#252525]/55 tabular-nums">
                      {yearMems.length} {yearMems.length === 1 ? 'entry' : 'entries'}
                    </span>
                  </div>

                  <div className="space-y-6">
                    {yearMems.map((mem) => {
                      const canDelete = mem.authorSessionId === guestSession?.id || isOwner;
                      return (
                        <article
                          key={mem.id}
                          className="bg-[#FAF8F2] border border-[#EDE6DA] rounded-2xl overflow-hidden shadow-xs"
                        >
                          {mem.mediaIds.length > 0 && (
                            <div
                              className={`grid gap-1 bg-[#EDE6DA] ${
                                mem.mediaIds.length === 1
                                  ? 'grid-cols-1'
                                  : mem.mediaIds.length === 2
                                    ? 'grid-cols-2'
                                    : 'grid-cols-2 sm:grid-cols-3'
                              }`}
                            >
                              {mem.mediaIds.map((mediaId) => (
                                <div
                                  key={mediaId}
                                  className={mem.mediaIds.length === 1 ? 'max-h-[420px] overflow-hidden' : 'aspect-[4/3] overflow-hidden'}
                                >
                                  <MediaImage
                                    mediaId={mediaId}
                                    alt={mem.title}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                              ))}
                            </div>
                          )}

                          <div className="p-6">
                            <div className="flex items-start justify-between gap-4">
                              <div>
                                <div className="flex flex-wrap items-center gap-2 text-xs text-[#252525]/60 mb-1.5">
                                  <span className="font-medium text-[#254D3C]">{mem.authorNickname}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="inline-flex items-center gap-1 tabular-nums">
                                    <Calendar className="w-3 h-3" />
                                    {mem.memoryDate}
                                  </span>
                                  {mem.sharedCreationId && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="text-[#782F40] font-medium">Shared Creation</span>
                                    </>
                                  )}
                                  {mem.isSample && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="text-[#782F40]">Sample</span>
                                    </>
                                  )}
                                </div>
                                <h3 className="font-display text-2xl text-[#252525] leading-snug">{mem.title}</h3>
                              </div>
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteMemory(mem)}
                                  aria-label={`Delete ${mem.title}`}
                                  className="p-2 rounded-lg text-[#252525]/45 hover:text-[#782F40] hover:bg-[#782F40]/10 transition-colors shrink-0"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>

                            {mem.description && (
                              <p className="font-display italic text-base text-[#782F40] mt-2">
                                {mem.description}
                              </p>
                            )}
                            {mem.story && (
                              <p className="text-sm text-[#252525]/80 leading-relaxed mt-3 whitespace-pre-line">
                                {mem.story}
                              </p>
                            )}

                            {mem.voiceNoteMediaId && (
                              <div className="mt-4">
                                <MediaAudioPlayer mediaId={mem.voiceNoteMediaId} label="Voice Note Memory" />
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              ))
            )}
          </div>

          {/* Right 4 cols: Question of the Day & Members */}
          <aside className="lg:col-span-4 space-y-6">
            {/* Question of the day card */}
            <div className="bg-[#FAF8F2] border border-[#EDE6DA] rounded-2xl p-6 shadow-xs">
              <div className="flex items-center justify-between gap-2 mb-3">
                <p className="text-xs font-medium text-[#782F40]">
                  Question {activeQIndex + 1} of {questions.length || 1}
                </p>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Previous question"
                    onClick={() =>
                      setActiveQIndex((i) => (questions.length ? (i - 1 + questions.length) % questions.length : 0))
                    }
                    className="w-7 h-7 rounded-md hover:bg-[#EDE6DA] flex items-center justify-center text-[#252525]/70"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next question"
                    onClick={() =>
                      setActiveQIndex((i) => (questions.length ? (i + 1) % questions.length : 0))
                    }
                    className="w-7 h-7 rounded-md hover:bg-[#EDE6DA] flex items-center justify-center text-[#252525]/70"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <h3 className="font-display text-xl text-[#254D3C] leading-snug mb-4">
                {currentQ?.text || DEFAULT_GROUP_QUESTIONS[0]}
              </h3>

              <form onSubmit={handlePostAnswer} className="space-y-2.5">
                <textarea
                  rows={2}
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder="Share your answer with the circle..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D7CEC0] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#254D3C]/30 resize-none"
                />
                <button
                  type="submit"
                  disabled={postingAnswer || !answerText.trim()}
                  className="w-full py-2 rounded-lg bg-[#254D3C] text-[#FAF8F2] text-xs font-medium hover:bg-[#1D3E30] disabled:opacity-50 transition-colors"
                >
                  {postingAnswer ? 'Posting...' : 'Post Answer'}
                </button>
              </form>

              <div className="mt-5 pt-4 border-t border-[#EDE6DA] space-y-3">
                {currentQAnswers.length === 0 ? (
                  <p className="text-xs text-[#252525]/55">No answers yet. Be the first to share.</p>
                ) : (
                  currentQAnswers.map((a) => (
                    <div key={a.id} className="text-sm">
                      <p className="text-[#252525]/85 leading-relaxed">{a.text}</p>
                      <p className="text-xs text-[#252525]/55 mt-1">
                        — {a.authorNickname}
                        {a.isSample ? ' · Sample' : ''}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Members List */}
            <div className="bg-[#FAF8F2] border border-[#EDE6DA] rounded-2xl p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-lg text-[#252525]">Members</h3>
                <span className="text-xs text-[#252525]/60 tabular-nums">{members.length}</span>
              </div>
              <div className="space-y-3">
                {members.map((m) => (
                  <div key={m.id} className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <AvatarBadge
                        nickname={m.nickname}
                        preset={m.avatarPreset}
                        mediaId={m.avatarMediaId}
                        size="md"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#252525] truncate">{m.nickname}</p>
                        <p className="text-xs text-[#252525]/55 capitalize">{m.role}</p>
                      </div>
                    </div>
                    {isOwner && m.guestSessionId !== guestSession?.id && (
                      <button
                        type="button"
                        onClick={() => handleRemoveMember(m)}
                        aria-label={`Remove ${m.nickname}`}
                        className="p-1.5 rounded-lg text-[#252525]/45 hover:text-[#782F40] hover:bg-[#782F40]/10 transition-colors"
                      >
                        <UserMinus className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-[#252525]/55 mt-4 leading-relaxed">
                Nicknames are not identity verification. Only share invite links with people you trust.
              </p>
            </div>
          </aside>
        </div>

        {/* Add Memory Modal */}
        <AddMemoryModal
          open={showAddMemory}
          onClose={() => setShowAddMemory(false)}
          circleId={circle.id}
          authorSessionId={guestSession!.id}
          authorNickname={myMembership.nickname}
          onSaved={() => {
            triggerRefresh();
            toast('Memory added to timeline!', 'success');
          }}
        />

        {/* Invite & Privacy Modal */}
        <EditorialModal
          open={showPrivacyModal}
          title="Invite & Privacy"
          subtitle={`Manage access and session settings for ${circle.name}`}
          onClose={() => setShowPrivacyModal(false)}
          maxWidth="max-w-lg"
        >
          <div className="space-y-5 text-sm">
            <div>
              <p className="font-medium text-[#252525] mb-1.5">Invitation Link</p>
              {activeToken ? (
                <>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={inviteUrl}
                      className="flex-1 px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-xs text-[#252525]/80 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => handleCopy(inviteUrl)}
                      className="px-3 py-2 rounded-lg bg-[#254D3C] text-[#FAF8F2] text-xs font-medium inline-flex items-center gap-1.5 shrink-0"
                    >
                      {copiedId ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      Copy
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-2.5">
                    <button
                      type="button"
                      onClick={() => handleShare(circle.name, inviteUrl)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D7CEC0] text-xs font-medium hover:bg-[#EDE6DA]/60"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      Share Link
                    </button>
                    {isOwner && (
                      <>
                        <button
                          type="button"
                          onClick={handleRegenerateToken}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D7CEC0] text-xs font-medium hover:bg-[#EDE6DA]/60"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Regenerate Link
                        </button>
                        <button
                          type="button"
                          onClick={handleRevokeToken}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#782F40] hover:bg-[#782F40]/10"
                        >
                          Revoke Token
                        </button>
                      </>
                    )}
                  </div>
                </>
              ) : (
                <div className="bg-[#EDE6DA]/60 rounded-xl p-4 text-xs text-[#252525]/75 space-y-2">
                  <p>No active invitation link. Non-members cannot join right now.</p>
                  {isOwner && (
                    <button
                      type="button"
                      onClick={handleRegenerateToken}
                      className="px-3.5 py-2 rounded-lg bg-[#254D3C] text-[#FAF8F2] font-medium"
                    >
                      Generate New Link
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="rounded-xl bg-[#EDE6DA]/60 p-4 flex items-start gap-2.5 text-xs text-[#252525]/80 leading-relaxed">
              <ShieldAlert className="w-4 h-4 text-[#782F40] mt-0.5 shrink-0" />
              <div className="space-y-1">
                <p className="font-semibold text-[#252525]">Guest-session notice</p>
                <p>
                  Nicknames are not identity verification. Because data and Blob photos live in this browser’s
                  IndexedDB, clearing browser data or switching devices affects guest-session continuity.
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-[#EDE6DA] flex flex-wrap items-center justify-between gap-3">
              {!isOwner ? (
                <button
                  type="button"
                  onClick={() => {
                    setShowPrivacyModal(false);
                    handleLeaveCircle();
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#782F40] hover:underline"
                >
                  <LogOut className="w-4 h-4" />
                  Leave Circle
                </button>
              ) : (
                <span className="text-xs text-[#252525]/55">You are the circle owner.</span>
              )}
              <button
                type="button"
                onClick={() => {
                  setShowPrivacyModal(false);
                  confirm({
                    title: 'Delete all my data?',
                    message: 'Permanently erase your guest session, circles, media Blobs, and creations from this browser.',
                    confirmLabel: 'Delete All Data',
                    destructive: true,
                    onConfirm: resetAllData,
                  });
                }}
                className="text-xs font-medium text-[#782F40] hover:underline"
              >
                Delete all my data
              </button>
            </div>
          </div>
        </EditorialModal>
      </div>
    );
  }

  // --- CIRCLES INDEX VIEW ---
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
        <div>
          <p className="text-xs font-medium text-[#782F40] tracking-wide mb-2">Private Spaces</p>
          <h1 className="font-display text-4xl text-[#254D3C]">My Circles</h1>
          <p className="text-sm text-[#252525]/70 mt-2 max-w-xl">
            Your people, your memories, your private space. Invite friends with a link — zero accounts required.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setCreatedInfo(null);
            setShowCreate(true);
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#254D3C] text-[#FAF8F2] text-sm font-medium hover:bg-[#1D3E30] transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Create Circle
        </button>
      </div>

      {/* Created Success Banner */}
      {createdInfo && (
        <div
          ref={bannerRef}
          className={`mb-8 rounded-2xl bg-[#254D3C] text-[#FAF8F2] p-6 sm:p-8 shadow-md transition-all duration-500 ${
            highlightBanner ? 'ring-4 ring-[#C6A76B] ring-offset-2 ring-offset-[#FAF8F2]' : ''
          }`}
        >
          <p className="text-xs text-[#C6A76B] font-medium mb-1">Circle Ready</p>
          <h2 className="font-display text-2xl sm:text-3xl">{createdInfo.circle.name} is live</h2>
          <p className="text-sm text-[#FAF8F2]/80 mt-1.5 max-w-2xl">
            Share this private invitation link with your group so they can join with just a nickname.
          </p>
          <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              readOnly
              value={createdInfo.inviteUrl}
              className="flex-1 px-4 py-2.5 rounded-lg bg-[#FAF8F2] text-[#252525] text-xs font-mono"
            />
            <button
              type="button"
              onClick={() => handleCopy(createdInfo.inviteUrl)}
              className="px-4 py-2.5 rounded-lg bg-[#C6A76B] text-[#252525] text-sm font-semibold inline-flex items-center justify-center gap-1.5 shrink-0"
            >
              <Copy className="w-4 h-4" />
              Copy Link
            </button>
            <button
              type="button"
              onClick={() => handleShare(createdInfo.circle.name, createdInfo.inviteUrl)}
              className="px-4 py-2.5 rounded-lg border border-[#FAF8F2]/35 text-[#FAF8F2] text-sm font-medium inline-flex items-center justify-center gap-1.5 shrink-0 hover:bg-[#FAF8F2]/10"
            >
              <Share2 className="w-4 h-4" />
              Share
            </button>
            <button
              type="button"
              onClick={() => navigate(`/circles/${createdInfo.circle.id}`)}
              className="px-4 py-2.5 rounded-lg bg-[#FAF8F2] text-[#254D3C] text-sm font-semibold shrink-0"
            >
              Open Circle
            </button>
          </div>
        </div>
      )}

      {/* Circles Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-72 rounded-2xl bg-[#EDE6DA]/70 animate-pulse" />
          ))}
        </div>
      ) : myCircles.length === 0 ? (
        <div className="bg-[#EDE6DA]/40 border border-dashed border-[#C6A76B] rounded-2xl p-12 text-center">
          <Users className="w-8 h-8 text-[#254D3C] mx-auto mb-3 opacity-80" />
          <h2 className="font-display text-2xl text-[#254D3C]">No circles yet</h2>
          <p className="text-sm text-[#252525]/70 mt-2 max-w-md mx-auto">
            Create your first private circle for family, college friends, or weekend plans — or restore the sample
            circle.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="px-5 py-2.5 rounded-lg bg-[#254D3C] text-[#FAF8F2] text-sm font-medium"
            >
              Create My Circle
            </button>
            <button
              type="button"
              onClick={reloadSampleData}
              className="px-5 py-2.5 rounded-lg border border-[#254D3C]/30 text-[#254D3C] text-sm font-medium hover:bg-[#FAF8F2]"
            >
              Load Sample Circle
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {myCircles.map((c) => {
            const cMembers = memberships.filter((m) => m.circleId === c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => navigate(`/circles/${c.id}`)}
                className="group text-left bg-[#FAF8F2] border border-[#EDE6DA] rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col"
              >
                <div className="aspect-[16/10] w-full bg-[#EDE6DA] overflow-hidden">
                  {c.coverMediaId ? (
                    <MediaImage
                      mediaId={c.coverMediaId}
                      alt={c.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-[#254D3C] text-[#FAF8F2]/90 px-6 text-center">
                      <span className="font-display text-2xl">{c.name}</span>
                    </div>
                  )}
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <div className="flex items-center gap-2 text-xs text-[#252525]/60 mb-1.5">
                    <span>{c.type}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {cMembers.length} {cMembers.length === 1 ? 'member' : 'members'}
                    </span>
                    {c.isSample && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#782F40] font-medium">Sample</span>
                      </>
                    )}
                  </div>
                  <h2 className="font-display text-2xl text-[#252525] group-hover:text-[#254D3C] transition-colors">
                    {c.name}
                  </h2>
                  {c.description && (
                    <p className="text-sm text-[#252525]/70 mt-2 line-clamp-2 leading-relaxed">
                      {c.description}
                    </p>
                  )}
                  <div className="mt-auto pt-5 flex items-center justify-between">
                    <div className="flex -space-x-2">
                      {cMembers.slice(0, 4).map((m) => (
                        <AvatarBadge
                          key={m.id}
                          nickname={m.nickname}
                          preset={m.avatarPreset}
                          mediaId={m.avatarMediaId}
                          size="sm"
                        />
                      ))}
                    </div>
                    <span className="text-xs font-medium text-[#254D3C] group-hover:underline">
                      Open timeline →
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Guest Session Continuity Notice */}
      <div className="mt-12 rounded-xl bg-[#EDE6DA]/50 px-5 py-4 flex items-start gap-3 text-xs text-[#252525]/75 leading-relaxed">
        <ShieldAlert className="w-4 h-4 text-[#782F40] mt-0.5 shrink-0" />
        <p>
          <strong>Privacy &amp; Guest Session Notice:</strong> Together, Again works with zero login screens. Your
          guest session, circles, and uploaded Blob photos are stored in this browser’s IndexedDB. Nicknames are not
          identity verification, and clearing browser data or switching devices affects continuity.
        </p>
      </div>

      {/* Create Circle Modal */}
      <EditorialModal
        open={showCreate}
        title="Create Your Circle"
        subtitle="Gather your people with a private invitation link"
        onClose={() => {
          if (!creating) {
            setShowCreate(false);
            if (initialOpenCreate) navigate('/circles');
          }
        }}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleCreateCircle} className="space-y-4">
          <div>
            <label htmlFor="circle-name" className="block text-sm font-medium text-[#252525] mb-1">
              Circle name
            </label>
            <input
              id="circle-name"
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. College Memories, Family Holidays"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#D7CEC0] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#254D3C]/30"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="circle-type" className="block text-sm font-medium text-[#252525] mb-1">
                Circle type
              </label>
              <select
                id="circle-type"
                value={newType}
                onChange={(e) => setNewType(e.target.value as CircleType)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#D7CEC0] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#254D3C]/30"
              >
                {CIRCLE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="circle-nickname" className="block text-sm font-medium text-[#252525] mb-1">
                Your nickname
              </label>
              <input
                id="circle-nickname"
                type="text"
                value={newNickname}
                onChange={(e) => setNewNickname(e.target.value)}
                placeholder="e.g. Ananya"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#D7CEC0] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#254D3C]/30"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="circle-desc" className="block text-sm font-medium text-[#252525] mb-1">
              Description (optional)
            </label>
            <textarea
              id="circle-desc"
              rows={2}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="A brief note about what this circle celebrates"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#D7CEC0] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#254D3C]/30 resize-none"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-[#252525] mb-1.5">Cover image (optional)</span>
            {coverPreview ? (
              <div className="relative rounded-xl overflow-hidden h-36 bg-[#EDE6DA]">
                <img src={coverPreview} alt="Cover preview" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(coverPreview);
                    setCoverPreview(null);
                    setCoverFile(null);
                  }}
                  className="absolute top-2 right-2 px-2.5 py-1 rounded-md bg-[#252525]/75 text-white text-xs"
                >
                  Remove
                </button>
              </div>
            ) : (
              <label className="flex items-center justify-center gap-2 border border-dashed border-[#C6A76B] rounded-xl py-5 px-4 bg-[#EDE6DA]/30 cursor-pointer hover:bg-[#EDE6DA]/55 transition-colors text-xs text-[#252525]/75">
                <Upload className="w-4 h-4 text-[#254D3C]" />
                <span>Upload cover photo (stored locally in IndexedDB)</span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setCoverFile(f);
                      setCoverPreview(URL.createObjectURL(f));
                    }
                  }}
                />
              </label>
            )}
          </div>

          <button
            type="submit"
            disabled={creating}
            className="w-full py-3 rounded-lg bg-[#254D3C] text-[#FAF8F2] text-sm font-medium hover:bg-[#1D3E30] disabled:opacity-60 transition-colors"
          >
            {creating ? 'Creating circle...' : 'Create My Circle'}
          </button>
        </form>
      </EditorialModal>
    </div>
  );
}
