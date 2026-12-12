import type {
  ActivityCategory,
  ActivityPlanSuggestion,
  AIMetrics,
  AwardsContent,
  CircleSummary,
  GreetingContent,
  GreetingOccasion,
  Memory,
  PosterContent,
  PosterLayout,
  StoryContent,
  StoryTone,
  YearbookContent,
  YearbookTemplate,
} from '../data/types';
import {
  DEFAULT_GEMINI_MODEL,
  DEFAULT_NEBIUS_BASE_URL,
  DEFAULT_NEBIUS_MODEL,
} from './config';

export type AIProviderName = 'gemini' | 'nebius';

export interface AIResult<T> {
  data: T;
  isDemoMode: boolean;
  demoReason?: string;
  provider: AIProviderName;
  model: string;
  metrics?: AIMetrics;
}

export interface AIStatusResponse {
  defaultProvider: AIProviderName;
  providers: {
    gemini: { configured: boolean; model: string };
    nebius: { configured: boolean; model: string; endpoint: string };
  };
}

export interface StoryRequest {
  circleName: string;
  members: string[];
  memories: Array<Pick<Memory, 'id' | 'title' | 'description' | 'story' | 'memoryDate' | 'authorNickname'>>;
  answers: Array<{ question: string; author: string; text: string }>;
  tone: StoryTone;
  instructions?: string;
}

export interface YearbookRequest {
  circleName: string;
  members: string[];
  memories: Array<Pick<Memory, 'id' | 'title' | 'description' | 'story' | 'memoryDate' | 'authorNickname'>>;
  answers: Array<{ question: string; author: string; text: string }>;
  template: YearbookTemplate;
}

export interface AwardsRequest {
  circleName: string;
  members: string[];
  memories: Array<Pick<Memory, 'id' | 'title' | 'description' | 'story' | 'authorNickname'>>;
  answers: Array<{ question: string; author: string; text: string }>;
}

export interface GreetingRequest {
  circleName: string;
  occasion: GreetingOccasion;
  memories: Array<Pick<Memory, 'id' | 'title' | 'description'>>;
  customNote?: string;
}

export interface PosterRequest {
  circleName: string;
  layout: PosterLayout;
  memories: Array<Pick<Memory, 'id' | 'title' | 'description' | 'memoryDate'>>;
  customHint?: string;
}

export interface SummaryRequest {
  circleName: string;
  members: string[];
  memories: Array<Pick<Memory, 'id' | 'title' | 'description' | 'story' | 'memoryDate' | 'authorNickname'>>;
  answers: Array<{ question: string; author: string; text: string }>;
}

export interface ActivityAssistRequest {
  idea: string;
  city: string;
  groupSize: number;
}

export interface AIProvider {
  readonly name: AIProviderName;
  readonly model: string;
  generateStory(req: StoryRequest): Promise<AIResult<StoryContent>>;
  generateYearbook(req: YearbookRequest): Promise<AIResult<YearbookContent>>;
  generateAwards(req: AwardsRequest): Promise<AIResult<AwardsContent>>;
  generateGreeting(req: GreetingRequest): Promise<AIResult<GreetingContent>>;
  generatePosterCopy(req: PosterRequest): Promise<AIResult<PosterContent>>;
  generateSummary(req: SummaryRequest): Promise<AIResult<CircleSummary>>;
  planActivity(req: ActivityAssistRequest): Promise<AIResult<ActivityPlanSuggestion>>;
}

interface ProxyResponse<T> {
  ok: boolean;
  data?: T;
  provider?: AIProviderName;
  model?: string;
  latencyMs?: number;
  tokensPerSec?: number;
  promptTokens?: number;
  completionTokens?: number;
  fallbackFrom?: AIProviderName;
  fallbackReason?: string;
  error?: string;
  code?: string;
}

type ProxyResult<T> =
  | { ok: true; data: T; provider: AIProviderName; model: string; metrics: AIMetrics }
  | { ok: false; error: string; provider: AIProviderName; model: string };

async function callAIProxy<T>(
  task: string,
  payload: unknown,
  provider: AIProviderName,
): Promise<ProxyResult<T>> {
  try {
    const res = await fetch('/api/ai/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task, payload, provider }),
    });
    const json = (await res.json()) as ProxyResponse<T>;
    if (!res.ok || !json.ok || !json.data) {
      return {
        ok: false,
        error: json.error || `AI endpoint returned status ${res.status}.`,
        provider: json.provider || provider,
        model: json.model || (provider === 'nebius' ? DEFAULT_NEBIUS_MODEL : DEFAULT_GEMINI_MODEL),
      };
    }
    const resolvedProvider = json.provider || provider;
    const resolvedModel =
      json.model || (resolvedProvider === 'nebius' ? DEFAULT_NEBIUS_MODEL : DEFAULT_GEMINI_MODEL);
    return {
      ok: true,
      data: json.data,
      provider: resolvedProvider,
      model: resolvedModel,
      metrics: {
        provider: resolvedProvider,
        model: resolvedModel,
        latencyMs: typeof json.latencyMs === 'number' ? json.latencyMs : 0,
        tokensPerSec: json.tokensPerSec,
        promptTokens: json.promptTokens,
        completionTokens: json.completionTokens,
        fallbackFrom: json.fallbackFrom,
        fallbackReason: json.fallbackReason,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to reach AI server endpoint.',
      provider,
      model: provider === 'nebius' ? DEFAULT_NEBIUS_MODEL : DEFAULT_GEMINI_MODEL,
    };
  }
}

// Transparent demo-mode builders grounded ONLY in submitted user data (never inventing facts)
function demoStory(req: StoryRequest): StoryContent {
  const chosen = req.memories;
  const sections =
    chosen.length > 0
      ? chosen.map((m, idx) => ({
          heading: m.title || `Chapter ${idx + 1}`,
          body:
            m.story?.trim() ||
            m.description?.trim() ||
            `Shared by ${m.authorNickname} on ${m.memoryDate}.`,
          memoryIds: [m.id],
        }))
      : [
          {
            heading: 'A Chapter Waiting to Begin',
            body: `Add a few memories and stories to ${req.circleName} to craft a personalised narrative grounded in your shared moments.`,
            memoryIds: [],
          },
        ];

  return {
    title: `${req.circleName}: ${req.tone} Keepsake`,
    subtitle:
      chosen.length > 0
        ? `Sample editorial arrangement of ${chosen.length} shared ${chosen.length === 1 ? 'memory' : 'memories'} (Demo mode — edit freely).`
        : 'Add memories to build your story.',
    tone: req.tone,
    sections,
  };
}

function demoYearbook(req: YearbookRequest): YearbookContent {
  return {
    title: `${req.circleName} Yearbook`,
    subtitle: `Sample edition compiled from ${req.memories.length} submitted memories`,
    template: req.template,
    intro: `This keepsake brings together moments recorded by ${req.members.join(', ')} inside ${req.circleName}. Every line below reflects only the entries shared in your circle.`,
    memberHighlights: req.members.map((nickname) => {
      const authored = req.memories.find((m) => m.authorNickname === nickname);
      return {
        nickname,
        highlight: authored
          ? `Contributed "${authored.title}" (${authored.memoryDate}).`
          : `Part of the ${req.circleName} circle.`,
      };
    }),
    favouriteMemories: req.memories.slice(0, 4).map((m) => ({
      title: m.title,
      note: m.description || m.story.slice(0, 120),
      memoryId: m.id,
    })),
    funnyMoments:
      req.answers
        .filter((a) => a.question.toLowerCase().includes('funny') || a.question.toLowerCase().includes('laugh'))
        .map((a) => `${a.author}: "${a.text}"`)
        .slice(0, 4).length > 0
        ? req.answers
            .filter((a) => a.question.toLowerCase().includes('funny') || a.question.toLowerCase().includes('laugh'))
            .map((a) => `${a.author}: "${a.text}"`)
            .slice(0, 4)
        : ['Answer the group questions on your circle dashboard to populate this page.'],
    specialMessages:
      req.answers.slice(0, 4).map((a) => ({
        from: a.author,
        message: a.text,
      })),
    closingMessage: `Here is to keeping the stories of ${req.circleName} close — and adding new chapters together.`,
  };
}

function demoAwards(req: AwardsRequest): AwardsContent {
  const safeTitles = [
    'Storykeeper of the Circle',
    'Favourite Memory Curator',
    'Circle Spark',
    'Heart of the Gathering',
    'The Careful Archivist',
    'Moment Collector',
  ];
  const recipients = req.members.length > 0 ? req.members : ['Everyone'];
  return {
    awards: recipients.map((nickname, idx) => {
      const mem = req.memories.find((m) => m.authorNickname === nickname) || req.memories[idx % Math.max(1, req.memories.length)];
      return {
        title: safeTitles[idx % safeTitles.length],
        recipient: nickname,
        reason: mem
          ? `Recognised for keeping "${mem.title}" alive in ${req.circleName}. (Sample output — customise freely.)`
          : `For showing up and keeping ${req.circleName} connected. (Sample output — customise freely.)`,
        memoryId: mem?.id,
      };
    }),
  };
}

function demoGreeting(req: GreetingRequest): GreetingContent {
  const byOccasion: Record<GreetingOccasion, string> = {
    Christmas: `Wishing everyone in ${req.circleName} a calm, warm holiday season filled with unhurried conversations and shared memories.`,
    'New Year': `Here is to another year of staying close, showing up for one another, and turning small catch-ups into lasting memories.`,
    Birthday: `Celebrating another bright chapter together! Thank you for bringing warmth and laughter to ${req.circleName}.`,
    'Friendship Day': `Grateful for the familiar jokes, coffee stops, and quiet loyalty that define ${req.circleName}.`,
    'Family Celebration': `Home is made of the stories we carry together. Sending love and gratitude to every corner of ${req.circleName}.`,
    Custom: req.customNote?.trim() || `Thinking warmly of ${req.circleName} and the moments we have gathered along the way.`,
  };
  return {
    occasion: req.occasion,
    template: req.occasion === 'Christmas' || req.occasion === 'Family Celebration' ? 'Burgundy Foil' : 'Ivory Classic',
    headline: `${req.occasion} Wishes`,
    body: byOccasion[req.occasion],
    closingLine: `With warmth, ${req.circleName}`,
    isCreativeSuggestion: true,
  };
}

function demoPoster(req: PosterRequest): PosterContent {
  const first = req.memories[0];
  return {
    layout: req.layout,
    title: first ? first.title : req.circleName,
    subtitle: `${req.circleName} · ${first?.memoryDate || 'Collected Moments'}`,
    caption:
      first?.description ||
      req.customHint ||
      'Sample caption — configure your Gemini API key for bespoke editorial copy, or edit directly.',
    isCreativeSuggestion: true,
  };
}

function demoSummary(req: SummaryRequest): CircleSummary {
  const dates = req.memories.map((m) => m.memoryDate).sort();
  const range = dates.length > 0 ? `${dates[0].slice(0, 4)}–${dates[dates.length - 1].slice(0, 4)}` : 'recent';
  return {
    headline: `${req.circleName} at a glance`,
    summary: `This circle brings together ${req.members.length} ${req.members.length === 1 ? 'member' : 'members'} and ${req.memories.length} recorded ${req.memories.length === 1 ? 'memory' : 'memories'} spanning ${range}, alongside ${req.answers.length} shared group reflections.`,
    highlights: req.memories.slice(0, 3).map((m) => `${m.title} (${m.memoryDate}) — shared by ${m.authorNickname}`),
    themes: ['Shared Gatherings', 'Everyday Stories', 'Keeping in Touch'],
  };
}

function demoActivity(req: ActivityAssistRequest): ActivityPlanSuggestion {
  const cleanIdea = req.idea.trim() || 'Weekend coffee & city walk';
  const safeCat: ActivityCategory = cleanIdea.toLowerCase().includes('art')
    ? 'Art and Culture'
    : cleanIdea.toLowerCase().includes('food')
      ? 'Food Experiences'
      : cleanIdea.toLowerCase().includes('walk') || cleanIdea.toLowerCase().includes('park')
        ? 'Outdoor Activities'
        : 'Cafe Visits';
  return {
    name: `${cleanIdea.slice(0, 48)}`,
    description: `A relaxed group meetup (${req.groupSize}+ people) in a welcoming public spot in ${req.city}. Sample outline generated in demo mode — customise venue, timing, and details before publishing.`,
    category: safeCat,
    itinerary: [
      `Meet at a well-known public landmark or café entrance in ${req.city} (15 min grace window).`,
      'Quick introductions using nicknames and a light warm-up question.',
      'Enjoy the main activity together at a comfortable pace (60–90 minutes).',
      'Optional group photo and wrap-up in the same public area before heading out.',
    ],
    safetyTip: 'Always meet in busy public venues, keep group size at 3 or more, and share your plan with a trusted friend.',
  };
}

class ProxyBackedAIProvider implements AIProvider {
  constructor(
    public readonly name: AIProviderName,
    public readonly model: string,
  ) {}

  async generateStory(req: StoryRequest): Promise<AIResult<StoryContent>> {
    const res = await callAIProxy<Omit<StoryContent, 'tone'>>('story', req, this.name);
    if (!res.ok) {
      return {
        data: demoStory(req),
        isDemoMode: true,
        demoReason: res.error,
        provider: res.provider,
        model: res.model,
      };
    }
    return {
      data: { ...res.data, tone: req.tone },
      isDemoMode: false,
      provider: res.provider,
      model: res.model,
      metrics: res.metrics,
    };
  }

  async generateYearbook(req: YearbookRequest): Promise<AIResult<YearbookContent>> {
    const res = await callAIProxy<Omit<YearbookContent, 'template'>>('yearbook', req, this.name);
    if (!res.ok) {
      return {
        data: demoYearbook(req),
        isDemoMode: true,
        demoReason: res.error,
        provider: res.provider,
        model: res.model,
      };
    }
    return {
      data: { ...res.data, template: req.template },
      isDemoMode: false,
      provider: res.provider,
      model: res.model,
      metrics: res.metrics,
    };
  }

  async generateAwards(req: AwardsRequest): Promise<AIResult<AwardsContent>> {
    const res = await callAIProxy<AwardsContent>('awards', req, this.name);
    if (!res.ok) {
      return {
        data: demoAwards(req),
        isDemoMode: true,
        demoReason: res.error,
        provider: res.provider,
        model: res.model,
      };
    }
    return {
      data: res.data,
      isDemoMode: false,
      provider: res.provider,
      model: res.model,
      metrics: res.metrics,
    };
  }

  async generateGreeting(req: GreetingRequest): Promise<AIResult<GreetingContent>> {
    const res = await callAIProxy<Omit<GreetingContent, 'occasion' | 'template'>>('greeting', req, this.name);
    if (!res.ok) {
      return {
        data: demoGreeting(req),
        isDemoMode: true,
        demoReason: res.error,
        provider: res.provider,
        model: res.model,
      };
    }
    return {
      data: {
        ...res.data,
        occasion: req.occasion,
        template:
          req.occasion === 'Christmas' || req.occasion === 'Family Celebration'
            ? 'Burgundy Foil'
            : 'Ivory Classic',
      },
      isDemoMode: false,
      provider: res.provider,
      model: res.model,
      metrics: res.metrics,
    };
  }

  async generatePosterCopy(req: PosterRequest): Promise<AIResult<PosterContent>> {
    const res = await callAIProxy<Omit<PosterContent, 'layout'>>('poster', req, this.name);
    if (!res.ok) {
      return {
        data: demoPoster(req),
        isDemoMode: true,
        demoReason: res.error,
        provider: res.provider,
        model: res.model,
      };
    }
    return {
      data: { ...res.data, layout: req.layout },
      isDemoMode: false,
      provider: res.provider,
      model: res.model,
      metrics: res.metrics,
    };
  }

  async generateSummary(req: SummaryRequest): Promise<AIResult<CircleSummary>> {
    const res = await callAIProxy<CircleSummary>('summary', req, this.name);
    if (!res.ok) {
      return {
        data: demoSummary(req),
        isDemoMode: true,
        demoReason: res.error,
        provider: res.provider,
        model: res.model,
      };
    }
    return {
      data: res.data,
      isDemoMode: false,
      provider: res.provider,
      model: res.model,
      metrics: res.metrics,
    };
  }

  async planActivity(req: ActivityAssistRequest): Promise<AIResult<ActivityPlanSuggestion>> {
    const res = await callAIProxy<ActivityPlanSuggestion>('activity', req, this.name);
    if (!res.ok) {
      return {
        data: demoActivity(req),
        isDemoMode: true,
        demoReason: res.error,
        provider: res.provider,
        model: res.model,
      };
    }
    return {
      data: res.data,
      isDemoMode: false,
      provider: res.provider,
      model: res.model,
      metrics: res.metrics,
    };
  }
}

export class GeminiProvider extends ProxyBackedAIProvider {
  constructor(model = DEFAULT_GEMINI_MODEL) {
    super('gemini', model);
  }
}

export class NebiusProvider extends ProxyBackedAIProvider {
  constructor(model = DEFAULT_NEBIUS_MODEL) {
    super('nebius', model);
  }
}

export async function fetchAIStatus(): Promise<AIStatusResponse> {
  try {
    const res = await fetch('/api/ai/status');
    if (res.ok) {
      return (await res.json()) as AIStatusResponse;
    }
  } catch {
    // ignore
  }
  return {
    defaultProvider: 'gemini',
    providers: {
      gemini: { configured: false, model: DEFAULT_GEMINI_MODEL },
      nebius: {
        configured: false,
        model: DEFAULT_NEBIUS_MODEL,
        endpoint: DEFAULT_NEBIUS_BASE_URL,
      },
    },
  };
}

let activeProviderInstance: AIProvider = new GeminiProvider();

export function getAIProvider(name?: AIProviderName): AIProvider {
  if (name === 'nebius') return new NebiusProvider();
  if (name === 'gemini') return new GeminiProvider();
  return activeProviderInstance;
}

export function setDefaultAIProvider(name: AIProviderName): void {
  activeProviderInstance = name === 'nebius' ? new NebiusProvider() : new GeminiProvider();
}
