import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Download,
  FileText,
  Frame,
  Gift,
  Save,
  Share2,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getAIProvider, type AIProviderName } from '../services/ai/provider';
import { DEFAULT_GEMINI_MODEL, DEFAULT_NEBIUS_MODEL } from '../services/ai/config';
import { store } from '../services/data/store';
import type {
  Answer,
  AwardsContent,
  Circle,
  CircleMember,
  Creation,
  CreationContent,
  CreationType,
  GreetingContent,
  GreetingOccasion,
  Memory,
  PosterContent,
  PosterLayout,
  Question,
  StoryContent,
  StoryTone,
  YearbookContent,
  YearbookTemplate,
} from '../services/data/types';
import {
  AwardsPreview,
  GreetingPreview,
  PosterPreview,
  StoryPreview,
  YearbookPreview,
} from '../components/CreationRenderers';
import { DemoModeBanner } from '../components/Feedback';
import { MediaImage } from '../components/MediaImage';
import { NebiusModelBadge } from '../components/NebiusModelBadge';
import type { AIMetrics } from '../services/data/types';
import { downloadElementAsPng, downloadStoryAsPdf, downloadYearbookAsPdf } from '../utils/export';
import { generateUUID } from '../utils/crypto';

const TOOLS: Array<{ id: CreationType; title: string; subtitle: string; icon: typeof BookOpen }> = [
  { id: 'story', title: 'Our Story', subtitle: 'Editorial narrative with photos', icon: BookOpen },
  { id: 'yearbook', title: 'Our Yearbook', subtitle: '7-page keepsake flip viewer', icon: FileText },
  { id: 'awards', title: 'Funny Awards', subtitle: 'Kind certificate-style honours', icon: Award },
  { id: 'greeting', title: 'Celebration Greetings', subtitle: 'Cards for every occasion', icon: Gift },
  { id: 'poster', title: 'Memory Poster', subtitle: '5 curated print-ready layouts', icon: Frame },
];

const STORY_TONES: StoryTone[] = ['Emotional', 'Funny', 'Nostalgic', 'Heartwarming', 'Cinematic'];
const YEARBOOK_TEMPLATES: YearbookTemplate[] = ['Classic Ivory', 'Forest Editorial', 'Burgundy Scrapbook'];
const POSTER_LAYOUTS: PosterLayout[] = ['Polaroid', 'Scrapbook', 'Minimal Editorial', 'Magazine', 'Photo Grid'];
const GREETING_OCCASIONS: GreetingOccasion[] = [
  'Christmas',
  'New Year',
  'Birthday',
  'Friendship Day',
  'Family Celebration',
  'Custom',
];

const PROGRESS_STEPS = [
  'Gathering selected circle memories & answers',
  'Composing grounded editorial structure',
  'Applying typography and keepsake layout',
  'Preparing interactive preview',
];

export function StudioPage({
  initialTool,
  initialCircleId,
}: {
  initialTool?: string;
  initialCircleId?: string;
}) {
  const {
    guestSession,
    activeProvider,
    switchProvider,
    aiStatus,
    toast,
    triggerRefresh,
    refreshTick,
    editingCreation,
    setEditingCreation,
    navigate,
  } = useApp();

  const [circles, setCircles] = useState<Circle[]>([]);
  const [selectedCircleId, setSelectedCircleId] = useState<string>('');
  const [members, setMembers] = useState<CircleMember[]>([]);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);

  const validTool = TOOLS.some((t) => t.id === initialTool) ? (initialTool as CreationType) : 'story';
  const [activeTool, setActiveTool] = useState<CreationType>(validTool);

  // Inputs per tool
  const [selectedMemoryIds, setSelectedMemoryIds] = useState<string[]>([]);
  const [selectedMediaIds, setSelectedMediaIds] = useState<string[]>([]);
  const [storyTone, setStoryTone] = useState<StoryTone>('Nostalgic');
  const [storyInstructions, setStoryInstructions] = useState('');
  const [yearbookTemplate, setYearbookTemplate] = useState<YearbookTemplate>('Forest Editorial');
  const [yearbookPage, setYearbookPage] = useState(0);
  const [greetingOccasion, setGreetingOccasion] = useState<GreetingOccasion>('Christmas');
  const [greetingNote, setGreetingNote] = useState('');
  const [greetingTemplate, setGreetingTemplate] = useState<'Ivory Classic' | 'Forest Pine' | 'Burgundy Foil'>('Burgundy Foil');
  const [posterLayout, setPosterLayout] = useState<PosterLayout>('Minimal Editorial');
  const [posterHint, setPosterHint] = useState('');

  // Generated state
  const [generating, setGenerating] = useState(false);
  const [progressIdx, setProgressIdx] = useState(0);
  const [resultContent, setResultContent] = useState<CreationContent | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [demoReason, setDemoReason] = useState<string | undefined>();
  const [usedModel, setUsedModel] = useState(DEFAULT_GEMINI_MODEL);
  const [resultMetrics, setResultMetrics] = useState<AIMetrics | undefined>();
  const [providerErrors, setProviderErrors] = useState<Partial<Record<AIProviderName, string>>>({});
  const [savedCreationId, setSavedCreationId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const previewRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (TOOLS.some((t) => t.id === initialTool)) {
      setActiveTool(initialTool as CreationType);
    }
  }, [initialTool]);

  useEffect(() => {
    if (!guestSession) return;
    (async () => {
      const [allCircles, allMembers] = await Promise.all([store.getCircles(), store.getAllMembers()]);
      const myCircleIds = new Set(
        allMembers.filter((m) => m.guestSessionId === guestSession.id).map((m) => m.circleId),
      );
      const mine = allCircles.filter((c) => myCircleIds.has(c.id));
      setCircles(mine);
      if (editingCreation && mine.some((c) => c.id === editingCreation.circleId)) {
        setSelectedCircleId(editingCreation.circleId);
      } else if (initialCircleId && mine.some((c) => c.id === initialCircleId)) {
        setSelectedCircleId(initialCircleId);
      } else if (!selectedCircleId && mine.length > 0) {
        setSelectedCircleId(mine[0].id);
      }
    })();
  }, [guestSession, initialCircleId, refreshTick, editingCreation]);

  useEffect(() => {
    if (!selectedCircleId) return;
    (async () => {
      const [m, mems, qs, ans] = await Promise.all([
        store.getCircleMembers(selectedCircleId),
        store.getMemories(selectedCircleId),
        store.getQuestions(selectedCircleId),
        store.getAnswers(selectedCircleId),
      ]);
      setMembers(m);
      setMemories(mems);
      setQuestions(qs);
      setAnswers(ans);
      if (!editingCreation) {
        setSelectedMemoryIds(mems.slice(0, 6).map((x) => x.id));
        const allMedia = mems.flatMap((x) => x.mediaIds);
        setSelectedMediaIds(allMedia.slice(0, 4));
      }
    })();
  }, [selectedCircleId, refreshTick, editingCreation]);

  // Load creation when re-editing from My Creations or Home
  useEffect(() => {
    if (!editingCreation) return;
    setActiveTool(editingCreation.type);
    setSelectedCircleId(editingCreation.circleId);
    setSelectedMemoryIds(editingCreation.selectedMemoryIds);
    setSelectedMediaIds(editingCreation.selectedMediaIds);
    setResultContent(editingCreation.content);
    setIsDemoMode(editingCreation.isDemoMode);
    setResultMetrics(editingCreation.metrics);
    setSavedCreationId(editingCreation.id);
    if (editingCreation.type === 'yearbook') {
      setYearbookTemplate((editingCreation.content as YearbookContent).template);
      setYearbookPage(0);
    } else if (editingCreation.type === 'poster') {
      setPosterLayout((editingCreation.content as PosterContent).layout);
    } else if (editingCreation.type === 'greeting') {
      const g = editingCreation.content as GreetingContent;
      setGreetingOccasion(g.occasion);
      setGreetingTemplate(g.template);
    } else if (editingCreation.type === 'story') {
      setStoryTone((editingCreation.content as StoryContent).tone);
    }
    setEditingCreation(null);
  }, [editingCreation, setEditingCreation]);

  const activeCircle = useMemo(
    () => circles.find((c) => c.id === selectedCircleId) || null,
    [circles, selectedCircleId],
  );

  const memoriesById = useMemo(() => new Map(memories.map((m) => [m.id, m])), [memories]);
  const allAvailableMediaIds = useMemo(() => memories.flatMap((m) => m.mediaIds), [memories]);

  const toggleMemory = (id: string) => {
    setSelectedMemoryIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const toggleMedia = (id: string) => {
    setSelectedMediaIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= 4 ? prev : [...prev, id],
    );
  };

  const handleGenerate = async () => {
    if (!activeCircle) {
      toast('Please select a circle first.', 'error');
      return;
    }

    setGenerating(true);
    setProgressIdx(0);
    setSavedCreationId(null);

    const timer = window.setInterval(() => {
      setProgressIdx((p) => (p < PROGRESS_STEPS.length - 1 ? p + 1 : p));
    }, 650);

    try {
      const provider = getAIProvider(activeProvider);
      const qMap = new Map(questions.map((q) => [q.id, q.text]));
      const chosenMems = memories.filter((m) => selectedMemoryIds.includes(m.id));
      const formattedAnswers = answers.map((a) => ({
        question: qMap.get(a.questionId) || '',
        author: a.authorNickname,
        text: a.text,
      }));

      let latestDemo = false;
      let latestReason: string | undefined;
      let latestModel = activeProvider === 'nebius' ? DEFAULT_NEBIUS_MODEL : DEFAULT_GEMINI_MODEL;
      let latestMetrics: AIMetrics | undefined;

      if (activeTool === 'story') {
        const res = await provider.generateStory({
          circleName: activeCircle.name,
          members: members.map((m) => m.nickname),
          memories: chosenMems.map((m) => ({
            id: m.id,
            title: m.title,
            description: m.description,
            story: m.story,
            memoryDate: m.memoryDate,
            authorNickname: m.authorNickname,
          })),
          answers: formattedAnswers,
          tone: storyTone,
          instructions: storyInstructions,
        });
        setResultContent(res.data);
        latestDemo = res.isDemoMode;
        latestReason = res.demoReason;
        latestModel = res.model;
        latestMetrics = res.metrics;
      } else if (activeTool === 'yearbook') {
        const res = await provider.generateYearbook({
          circleName: activeCircle.name,
          members: members.map((m) => m.nickname),
          memories: chosenMems.map((m) => ({
            id: m.id,
            title: m.title,
            description: m.description,
            story: m.story,
            memoryDate: m.memoryDate,
            authorNickname: m.authorNickname,
          })),
          answers: formattedAnswers,
          template: yearbookTemplate,
        });
        setResultContent(res.data);
        setYearbookPage(0);
        latestDemo = res.isDemoMode;
        latestReason = res.demoReason;
        latestModel = res.model;
        latestMetrics = res.metrics;
      } else if (activeTool === 'awards') {
        const res = await provider.generateAwards({
          circleName: activeCircle.name,
          members: members.map((m) => m.nickname),
          memories: chosenMems.map((m) => ({
            id: m.id,
            title: m.title,
            description: m.description,
            story: m.story,
            authorNickname: m.authorNickname,
          })),
          answers: formattedAnswers,
        });
        setResultContent(res.data);
        latestDemo = res.isDemoMode;
        latestReason = res.demoReason;
        latestModel = res.model;
        latestMetrics = res.metrics;
      } else if (activeTool === 'greeting') {
        const res = await provider.generateGreeting({
          circleName: activeCircle.name,
          occasion: greetingOccasion,
          memories: chosenMems.map((m) => ({ id: m.id, title: m.title, description: m.description })),
          customNote: greetingNote,
        });
        setResultContent({ ...res.data, template: greetingTemplate });
        latestDemo = res.isDemoMode;
        latestReason = res.demoReason;
        latestModel = res.model;
        latestMetrics = res.metrics;
      } else if (activeTool === 'poster') {
        const res = await provider.generatePosterCopy({
          circleName: activeCircle.name,
          layout: posterLayout,
          memories: chosenMems.map((m) => ({
            id: m.id,
            title: m.title,
            description: m.description,
            memoryDate: m.memoryDate,
          })),
          customHint: posterHint,
        });
        setResultContent(res.data);
        latestDemo = res.isDemoMode;
        latestReason = res.demoReason;
        latestModel = res.model;
        latestMetrics = res.metrics;
      }

      setIsDemoMode(latestDemo);
      setDemoReason(latestReason);
      setUsedModel(latestModel);
      setResultMetrics(latestDemo ? undefined : latestMetrics);

      if (latestDemo) {
        setProviderErrors((prev) => ({ ...prev, [activeProvider]: latestReason || 'Unavailable' }));
        toast('Live generation failed — showing Demo mode sample output.', 'error');
      } else {
        setProviderErrors((prev) => {
          const next = { ...prev };
          delete next[activeProvider];
          return next;
        });
        if (latestMetrics?.fallbackFrom) {
          toast(`Nebius unavailable — generated via Gemini fallback (${latestModel}).`, 'info');
        } else {
          toast(`Generated with ${latestModel}!`, 'success');
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Generation failed.';
      setProviderErrors((prev) => ({ ...prev, [activeProvider]: msg }));
      toast(msg, 'error');
    } finally {
      window.clearInterval(timer);
      setGenerating(false);
    }
  };

  const getCreationTitle = (): string => {
    if (!resultContent) return `${activeCircle?.name || 'Circle'} ${activeTool}`;
    if (activeTool === 'story') return (resultContent as StoryContent).title;
    if (activeTool === 'yearbook') return (resultContent as YearbookContent).title;
    if (activeTool === 'awards') return `${activeCircle?.name || 'Circle'} Awards`;
    if (activeTool === 'greeting') return (resultContent as GreetingContent).headline;
    return (resultContent as PosterContent).title;
  };

  const handleSave = async (): Promise<Creation | null> => {
    if (!activeCircle || !resultContent) return null;
    const now = new Date().toISOString();
    const id = savedCreationId || generateUUID();
    const creation: Creation = {
      id,
      circleId: activeCircle.id,
      circleName: activeCircle.name,
      type: activeTool,
      title: getCreationTitle(),
      selectedMemoryIds,
      selectedMediaIds,
      content: resultContent,
      isDemoMode,
      metrics: isDemoMode ? undefined : resultMetrics,
      createdAt: now,
      updatedAt: now,
    };
    await store.saveCreation(creation);
    setSavedCreationId(id);
    triggerRefresh();
    toast('Saved to My Creations.', 'success');
    return creation;
  };

  const handleShareToCircle = async () => {
    if (!activeCircle || !guestSession || !resultContent) return;
    const saved = (await handleSave())!;
    const myMember = members.find((m) => m.guestSessionId === guestSession.id);
    const memory: Memory = {
      id: generateUUID(),
      circleId: activeCircle.id,
      authorSessionId: guestSession.id,
      authorNickname: myMember?.nickname || guestSession.activeNickname,
      title: saved.title,
      description: `Shared a ${activeTool} creation from AI Memory Studio`,
      story:
        activeTool === 'story'
          ? (resultContent as StoryContent).subtitle
          : activeTool === 'greeting'
            ? (resultContent as GreetingContent).body
            : activeTool === 'poster'
              ? (resultContent as PosterContent).caption
              : `Created inside AI Memory Studio for ${activeCircle.name}.`,
      memoryDate: new Date().toISOString().slice(0, 10),
      mediaIds: selectedMediaIds.slice(0, 2),
      sharedCreationId: saved.id,
      createdAt: new Date().toISOString(),
    };
    await store.saveMemory(memory);
    await store.saveCreation({ ...saved, sharedToCircle: true });
    triggerRefresh();
    toast(`Shared "${saved.title}" into ${activeCircle.name}'s timeline!`, 'success');
  };

  const handleDownloadPng = async () => {
    if (!previewRef.current) return;
    setExporting(true);
    try {
      await downloadElementAsPng(previewRef.current, `${getCreationTitle()}.png`);
      toast('Downloaded PNG image.', 'success');
    } catch {
      toast('Could not export PNG. Try refreshing and downloading again.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!activeCircle || !resultContent) return;
    setExporting(true);
    try {
      if (activeTool === 'story') {
        await downloadStoryAsPdf(resultContent as StoryContent, activeCircle.name);
        toast('Downloaded Story PDF.', 'success');
      } else if (activeTool === 'yearbook') {
        await downloadYearbookAsPdf(resultContent as YearbookContent, activeCircle.name);
        toast('Downloaded Yearbook PDF.', 'success');
      }
    } catch {
      toast('Could not export PDF.', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      {/* Studio Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#EDE6DA]">
        <div>
          <p className="text-xs font-medium text-[#782F40] tracking-wide mb-2">Creative Workspace</p>
          <h1 className="font-display text-4xl text-[#254D3C]">AI Memory Studio</h1>
          <p className="text-sm text-[#252525]/70 mt-2 max-w-xl">
            Turn your circle’s submitted photos, stories, and answers into keepsakes grounded strictly in real moments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label htmlFor="studio-circle" className="block text-[11px] font-medium text-[#252525]/60 mb-1">
              Active Circle
            </label>
            <select
              id="studio-circle"
              value={selectedCircleId}
              onChange={(e) => {
                setSelectedCircleId(e.target.value);
                setResultContent(null);
                setSavedCreationId(null);
              }}
              className="px-3.5 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm min-w-[200px] focus:outline-none focus:ring-2 focus:ring-[#254D3C]/30"
            >
              {circles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.isSample ? '(Sample)' : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="studio-provider" className="block text-[11px] font-medium text-[#252525]/60 mb-1">
              AI Provider
            </label>
            <select
              id="studio-provider"
              value={activeProvider}
              onChange={(e) => switchProvider(e.target.value as AIProviderName)}
              className="px-3.5 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#254D3C]/30"
            >
              <option value="nebius">
                Nebius · {aiStatus?.providers.nebius.model || DEFAULT_NEBIUS_MODEL}{' '}
                {providerErrors.nebius
                  ? '(Error)'
                  : aiStatus?.providers.nebius.configured
                    ? '(Ready)'
                    : '(No key)'}
              </option>
              <option value="gemini">
                Gemini · {aiStatus?.providers.gemini.model || DEFAULT_GEMINI_MODEL}{' '}
                {providerErrors.gemini
                  ? '(Error)'
                  : aiStatus?.providers.gemini.configured
                    ? '(Ready)'
                    : '(No key)'}
              </option>
            </select>
          </div>
        </div>
      </div>

      {/* 5 Tool Selector Cards */}
      <div className="mt-7 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          const active = activeTool === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => {
                setActiveTool(tool.id);
                setResultContent(null);
                setSavedCreationId(null);
              }}
              className={`text-left rounded-xl p-4 border transition-all ${
                active
                  ? 'bg-[#254D3C] text-[#FAF8F2] border-[#254D3C] shadow-sm'
                  : 'bg-[#FAF8F2] text-[#252525] border-[#EDE6DA] hover:border-[#C6A76B]'
              }`}
            >
              <Icon
                className={`w-5 h-5 mb-2.5 ${active ? 'text-[#C6A76B]' : 'text-[#782F40]'}`}
                strokeWidth={1.7}
              />
              <p className="font-display text-base leading-snug">{tool.title}</p>
              <p className={`text-[11px] mt-0.5 ${active ? 'text-[#FAF8F2]/75' : 'text-[#252525]/60'}`}>
                {tool.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {circles.length === 0 ? (
        <div className="mt-10 bg-[#EDE6DA]/40 border border-dashed border-[#C6A76B] rounded-2xl p-12 text-center">
          <h2 className="font-display text-2xl text-[#254D3C]">Create a circle first</h2>
          <p className="text-sm text-[#252525]/70 mt-2">
            AI Memory Studio crafts keepsakes from your circle’s real memories and answers.
          </p>
          <button
            type="button"
            onClick={() => navigate('/circles/new')}
            className="mt-5 px-5 py-2.5 rounded-lg bg-[#254D3C] text-[#FAF8F2] text-sm font-medium"
          >
            Create Your Circle
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Controls Column */}
          <div className="lg:col-span-4 space-y-5 bg-[#EDE6DA]/45 rounded-2xl p-6">
            <div>
              <h2 className="font-display text-xl text-[#254D3C]">
                {TOOLS.find((t) => t.id === activeTool)?.title} Settings
              </h2>
              <p className="text-xs text-[#252525]/65 mt-1">
                Only submitted memories are included. Creative lines are clearly marked.
              </p>
            </div>

            {activeTool === 'story' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#252525] mb-1.5">Narrative tone</label>
                  <div className="flex flex-wrap gap-1.5">
                    {STORY_TONES.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setStoryTone(t)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          storyTone === t
                            ? 'bg-[#254D3C] text-[#FAF8F2]'
                            : 'bg-[#FAF8F2] text-[#252525]/80 hover:bg-[#EDE6DA]'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label htmlFor="story-inst" className="block text-xs font-medium text-[#252525] mb-1">
                    Optional instructions
                  </label>
                  <textarea
                    id="story-inst"
                    rows={2}
                    value={storyInstructions}
                    onChange={(e) => setStoryInstructions(e.target.value)}
                    placeholder="e.g. Open with our campus steps and end warmly."
                    className="w-full px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#254D3C]/20 resize-none"
                  />
                </div>
              </>
            )}

            {activeTool === 'yearbook' && (
              <div>
                <label className="block text-xs font-medium text-[#252525] mb-1.5">Yearbook template</label>
                <div className="space-y-2">
                  {YEARBOOK_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl}
                      type="button"
                      onClick={() => {
                        setYearbookTemplate(tpl);
                        if (resultContent && activeTool === 'yearbook') {
                          setResultContent({ ...(resultContent as YearbookContent), template: tpl });
                        }
                      }}
                      className={`w-full text-left px-3.5 py-2.5 rounded-lg text-xs font-medium border transition-colors ${
                        yearbookTemplate === tpl
                          ? 'bg-[#254D3C] text-[#FAF8F2] border-[#254D3C]'
                          : 'bg-[#FAF8F2] text-[#252525] border-[#D7CEC0]'
                      }`}
                    >
                      {tpl}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeTool === 'greeting' && (
              <>
                <div>
                  <label htmlFor="greet-occ" className="block text-xs font-medium text-[#252525] mb-1">
                    Occasion
                  </label>
                  <select
                    id="greet-occ"
                    value={greetingOccasion}
                    onChange={(e) => setGreetingOccasion(e.target.value as GreetingOccasion)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm"
                  >
                    {GREETING_OCCASIONS.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#252525] mb-1.5">Card template</label>
                  <div className="flex flex-wrap gap-1.5">
                    {(['Ivory Classic', 'Forest Pine', 'Burgundy Foil'] as const).map((tpl) => (
                      <button
                        key={tpl}
                        type="button"
                        onClick={() => {
                          setGreetingTemplate(tpl);
                          if (resultContent && activeTool === 'greeting') {
                            setResultContent({ ...(resultContent as GreetingContent), template: tpl });
                          }
                        }}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                          greetingTemplate === tpl
                            ? 'bg-[#782F40] text-[#FAF8F2]'
                            : 'bg-[#FAF8F2] text-[#252525]/80'
                        }`}
                      >
                        {tpl}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label htmlFor="greet-note" className="block text-xs font-medium text-[#252525] mb-1">
                    Custom note (optional)
                  </label>
                  <textarea
                    id="greet-note"
                    rows={2}
                    value={greetingNote}
                    onChange={(e) => setGreetingNote(e.target.value)}
                    placeholder="Add a personal line or wish"
                    className="w-full px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm resize-none"
                  />
                </div>
              </>
            )}

            {activeTool === 'poster' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#252525] mb-1.5">Poster layout</label>
                  <div className="flex flex-wrap gap-1.5">
                    {POSTER_LAYOUTS.map((layout) => (
                      <button
                        key={layout}
                        type="button"
                        onClick={() => {
                          setPosterLayout(layout);
                          if (resultContent && activeTool === 'poster') {
                            setResultContent({ ...(resultContent as PosterContent), layout });
                          }
                        }}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                          posterLayout === layout
                            ? 'bg-[#254D3C] text-[#FAF8F2]'
                            : 'bg-[#FAF8F2] text-[#252525]/80'
                        }`}
                      >
                        {layout}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label htmlFor="poster-hint" className="block text-xs font-medium text-[#252525] mb-1">
                    Mood or caption hint
                  </label>
                  <input
                    id="poster-hint"
                    type="text"
                    value={posterHint}
                    onChange={(e) => setPosterHint(e.target.value)}
                    placeholder="e.g. Golden afternoon coffee & laughter"
                    className="w-full px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm"
                  />
                </div>
              </>
            )}

            {/* Select Memories */}
            <div>
              <span className="block text-xs font-medium text-[#252525] mb-1.5">
                Include memories ({selectedMemoryIds.length}/{memories.length})
              </span>
              <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                {memories.map((m) => (
                  <label
                    key={m.id}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#FAF8F2] text-xs cursor-pointer hover:bg-white transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={selectedMemoryIds.includes(m.id)}
                      onChange={() => toggleMemory(m.id)}
                      className="accent-[#254D3C]"
                    />
                    <span className="flex-1 truncate font-medium text-[#252525]">{m.title}</span>
                    <span className="text-[11px] text-[#252525]/50 tabular-nums shrink-0">
                      {m.memoryDate.slice(0, 4)}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Select Photos for Poster / Greeting */}
            {(activeTool === 'poster' || activeTool === 'greeting') && allAvailableMediaIds.length > 0 && (
              <div>
                <span className="block text-xs font-medium text-[#252525] mb-1.5">
                  Select photos ({selectedMediaIds.length}/4)
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {allAvailableMediaIds.map((id) => {
                    const checked = selectedMediaIds.includes(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggleMedia(id)}
                        className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                          checked ? 'border-[#254D3C] ring-2 ring-[#C6A76B]' : 'border-transparent opacity-65 hover:opacity-100'
                        }`}
                      >
                        <MediaImage mediaId={id} alt="Memory photo" className="w-full h-full object-cover" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleGenerate}
              disabled={generating}
              className="w-full py-3 rounded-lg bg-[#782F40] text-[#FAF8F2] text-sm font-medium hover:bg-[#612534] disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              {generating
                ? 'Creating keepsake...'
                : `Generate ${TOOLS.find((t) => t.id === activeTool)?.title}`}
            </button>
          </div>

          {/* Right Live Preview & Editor Column */}
          <div className="lg:col-span-8 space-y-5">
            {generating && (
              <div className="bg-[#FAF8F2] border border-[#EDE6DA] rounded-2xl p-10 text-center space-y-5">
                <div className="w-10 h-10 border-2 border-[#254D3C] border-t-[#C6A76B] rounded-full animate-spin mx-auto" />
                <div>
                  <p className="font-display text-2xl text-[#254D3C]">Crafting your keepsake</p>
                  <p className="text-sm text-[#782F40] mt-1">{PROGRESS_STEPS[progressIdx]}</p>
                </div>
                <div className="max-w-xs mx-auto flex gap-1.5">
                  {PROGRESS_STEPS.map((_, idx) => (
                    <div
                      key={idx}
                      className={`h-1 flex-1 rounded-full transition-colors ${
                        idx <= progressIdx ? 'bg-[#254D3C]' : 'bg-[#EDE6DA]'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}

            {!generating && !resultContent && (
              <div className="bg-[#FAF8F2] border border-dashed border-[#C6A76B] rounded-2xl p-12 text-center">
                <Sparkles className="w-7 h-7 text-[#C6A76B] mx-auto mb-3" />
                <h3 className="font-display text-2xl text-[#254D3C]">Ready to create</h3>
                <p className="text-sm text-[#252525]/70 mt-2 max-w-md mx-auto leading-relaxed">
                  Choose your memories, style preferences, and click Generate to build an editable editorial draft.
                </p>
              </div>
            )}

            {!generating && resultContent && activeCircle && (
              <>
                {isDemoMode && <DemoModeBanner reason={demoReason} providerLabel={usedModel} />}

                {/* Export & Save Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FAF8F2] border border-[#EDE6DA] rounded-xl px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#252525]/65">
                    {isDemoMode ? (
                      <span>Sample output (editable)</span>
                    ) : (
                      <>
                        <NebiusModelBadge metrics={resultMetrics} isDemoMode={isDemoMode} />
                        {resultMetrics?.fallbackFrom && (
                          <span className="text-[11px] text-[#782F40]">
                            Fallback from {resultMetrics.fallbackFrom}
                          </span>
                        )}
                      </>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSave}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EDE6DA] text-[#252525] text-xs font-medium hover:bg-[#ded5c5] transition-colors"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {savedCreationId ? 'Update Saved' : 'Save Creation'}
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadPng}
                      disabled={exporting}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D7CEC0] text-[#252525] text-xs font-medium hover:bg-[#EDE6DA]/60 disabled:opacity-50"
                    >
                      <Download className="w-3.5 h-3.5" />
                      PNG
                    </button>
                    {(activeTool === 'story' || activeTool === 'yearbook') && (
                      <button
                        type="button"
                        onClick={handleDownloadPdf}
                        disabled={exporting}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D7CEC0] text-[#252525] text-xs font-medium hover:bg-[#EDE6DA]/60 disabled:opacity-50"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        PDF
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleShareToCircle}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#254D3C] text-[#FAF8F2] text-xs font-medium hover:bg-[#1D3E30] transition-colors"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      Share with circle
                    </button>
                  </div>
                </div>

                {/* Inline edit fields for Greeting & Poster */}
                {activeTool === 'greeting' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#EDE6DA]/40 rounded-xl p-4">
                    <input
                      type="text"
                      value={(resultContent as GreetingContent).headline}
                      onChange={(e) =>
                        setResultContent({ ...(resultContent as GreetingContent), headline: e.target.value })
                      }
                      aria-label="Greeting headline"
                      className="px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm"
                    />
                    <input
                      type="text"
                      value={(resultContent as GreetingContent).closingLine}
                      onChange={(e) =>
                        setResultContent({ ...(resultContent as GreetingContent), closingLine: e.target.value })
                      }
                      aria-label="Greeting closing line"
                      className="px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm"
                    />
                    <textarea
                      rows={2}
                      value={(resultContent as GreetingContent).body}
                      onChange={(e) =>
                        setResultContent({ ...(resultContent as GreetingContent), body: e.target.value })
                      }
                      aria-label="Greeting body"
                      className="sm:col-span-2 px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm"
                    />
                  </div>
                )}

                {activeTool === 'poster' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#EDE6DA]/40 rounded-xl p-4">
                    <input
                      type="text"
                      value={(resultContent as PosterContent).title}
                      onChange={(e) =>
                        setResultContent({ ...(resultContent as PosterContent), title: e.target.value })
                      }
                      aria-label="Poster title"
                      className="px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm"
                    />
                    <input
                      type="text"
                      value={(resultContent as PosterContent).subtitle}
                      onChange={(e) =>
                        setResultContent({ ...(resultContent as PosterContent), subtitle: e.target.value })
                      }
                      aria-label="Poster subtitle"
                      className="px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm"
                    />
                    <input
                      type="text"
                      value={(resultContent as PosterContent).caption}
                      onChange={(e) =>
                        setResultContent({ ...(resultContent as PosterContent), caption: e.target.value })
                      }
                      aria-label="Poster caption"
                      className="sm:col-span-2 px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm"
                    />
                  </div>
                )}

                {/* Downloadable Render Target */}
                <div ref={previewRef}>
                  {activeTool === 'story' && (
                    <StoryPreview
                      story={resultContent as StoryContent}
                      circleName={activeCircle.name}
                      memoriesById={memoriesById}
                      editable
                      onChange={(next) => setResultContent(next)}
                    />
                  )}
                  {activeTool === 'yearbook' && (
                    <YearbookPreview
                      yearbook={resultContent as YearbookContent}
                      circleName={activeCircle.name}
                      page={yearbookPage}
                      setPage={setYearbookPage}
                      coverMediaId={activeCircle.coverMediaId}
                    />
                  )}
                  {activeTool === 'awards' && (
                    <AwardsPreview
                      awards={resultContent as AwardsContent}
                      circleName={activeCircle.name}
                      editable
                      onChange={(next) => setResultContent(next)}
                    />
                  )}
                  {activeTool === 'greeting' && (
                    <GreetingPreview
                      greeting={resultContent as GreetingContent}
                      mediaId={selectedMediaIds[0]}
                      circleName={activeCircle.name}
                    />
                  )}
                  {activeTool === 'poster' && (
                    <PosterPreview
                      poster={resultContent as PosterContent}
                      mediaIds={selectedMediaIds}
                      circleName={activeCircle.name}
                    />
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
