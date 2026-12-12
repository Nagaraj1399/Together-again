export type CircleType = 'Family' | 'Friends' | 'College Friends' | 'Work Friends' | 'Custom';

export interface GuestSession {
  id: string; // crypto.randomUUID()
  createdAt: string;
  activeNickname: string;
  activeAvatarId: string;
  blockedNicknames: string[];
  preferredProvider: 'gemini' | 'nebius';
}

export interface Profile {
  id: string;
  guestSessionId: string;
  nickname: string;
  avatarPreset: string; // preset key like 'forest-initials' or custom
  avatarMediaId?: string; // points to memory_media Blob if uploaded
  updatedAt: string;
}

export interface Circle {
  id: string;
  name: string;
  type: CircleType;
  description: string;
  ownerSessionId: string;
  coverMediaId?: string; // Blob stored in memory_media
  isSample?: boolean;
  createdAt: string;
}

export interface CircleMember {
  id: string;
  circleId: string;
  guestSessionId: string;
  nickname: string;
  avatarPreset: string;
  avatarMediaId?: string;
  role: 'owner' | 'member';
  isSample?: boolean;
  joinedAt: string;
}

export interface InvitationToken {
  id: string;
  circleId: string;
  token: string; // 32 hex chars from crypto.getRandomValues
  revoked: boolean;
  createdAt: string;
  createdBySessionId: string;
}

export interface Memory {
  id: string;
  circleId: string;
  authorSessionId: string;
  authorNickname: string;
  title: string;
  description: string;
  story: string;
  memoryDate: string; // YYYY-MM-DD
  mediaIds: string[];
  voiceNoteMediaId?: string;
  sharedCreationId?: string; // When a creation is shared into the circle timeline
  isSample?: boolean;
  createdAt: string;
}

export interface MemoryMedia {
  id: string;
  circleId: string; // 'global' for avatars or activity covers
  kind: 'image' | 'audio';
  mimeType: string;
  fileName: string;
  blob: Blob;
  createdAt: string;
}

export interface Question {
  id: string;
  circleId: string;
  text: string;
  order: number;
  createdAt: string;
}

export interface Answer {
  id: string;
  circleId: string;
  questionId: string;
  authorSessionId: string;
  authorNickname: string;
  text: string;
  isSample?: boolean;
  createdAt: string;
}

export type CreationType = 'story' | 'yearbook' | 'awards' | 'greeting' | 'poster';

export type StoryTone = 'Emotional' | 'Funny' | 'Nostalgic' | 'Heartwarming' | 'Cinematic';
export type YearbookTemplate = 'Classic Ivory' | 'Forest Editorial' | 'Burgundy Scrapbook';
export type PosterLayout = 'Polaroid' | 'Scrapbook' | 'Minimal Editorial' | 'Magazine' | 'Photo Grid';
export type GreetingOccasion =
  | 'Christmas'
  | 'New Year'
  | 'Birthday'
  | 'Friendship Day'
  | 'Family Celebration'
  | 'Custom';

export interface StoryContent {
  title: string;
  subtitle: string;
  tone: StoryTone;
  sections: Array<{
    heading: string;
    body: string;
    memoryIds: string[];
  }>;
}

export interface YearbookContent {
  title: string;
  subtitle: string;
  template: YearbookTemplate;
  intro: string;
  memberHighlights: Array<{ nickname: string; highlight: string }>;
  favouriteMemories: Array<{ title: string; note: string; memoryId?: string }>;
  funnyMoments: string[];
  specialMessages: Array<{ from: string; message: string }>;
  closingMessage: string;
}

export interface AwardsContent {
  awards: Array<{
    title: string;
    recipient: string;
    reason: string;
    memoryId?: string;
  }>;
}

export interface GreetingContent {
  occasion: GreetingOccasion;
  template: 'Ivory Classic' | 'Forest Pine' | 'Burgundy Foil';
  headline: string;
  body: string;
  closingLine: string;
  isCreativeSuggestion?: boolean;
}

export interface PosterContent {
  layout: PosterLayout;
  title: string;
  subtitle: string;
  caption: string;
  customCaptions?: Record<string, string>;
  isCreativeSuggestion?: boolean;
}

export type CreationContent =
  | StoryContent
  | YearbookContent
  | AwardsContent
  | GreetingContent
  | PosterContent;

export interface AIMetrics {
  provider: 'gemini' | 'nebius';
  model: string;
  latencyMs: number;
  tokensPerSec?: number;
  promptTokens?: number;
  completionTokens?: number;
  fallbackFrom?: 'nebius' | 'gemini';
  fallbackReason?: string;
}

export interface Creation {
  id: string;
  circleId: string;
  circleName: string;
  type: CreationType;
  title: string;
  selectedMemoryIds: string[];
  selectedMediaIds: string[];
  content: CreationContent;
  isDemoMode: boolean;
  metrics?: AIMetrics;
  isSample?: boolean;
  sharedToCircle?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ActivityCategory =
  | 'Cafe Visits'
  | 'City Exploration'
  | 'Weekend Plans'
  | 'Local Events'
  | 'Food Experiences'
  | 'Art and Culture'
  | 'Outdoor Activities';

export interface Activity {
  id: string;
  name: string;
  description: string;
  category: ActivityCategory;
  venue: string; // public venue only
  city: string;
  area: string;
  date: string; // YYYY-MM-DD
  time: string;
  organiserSessionId: string;
  organiserNickname: string;
  maxGroupSize: number; // minimum 3
  itinerary?: string[];
  coverImageKey?: string; // local asset path or mediaId
  cancelled?: boolean;
  isSample?: boolean;
  createdAt: string;
}

export type ActivityRequestStatus = 'pending' | 'approved' | 'confirmed' | 'rejected' | 'cancelled';

export interface ActivityRequest {
  id: string;
  activityId: string;
  requesterSessionId: string;
  requesterNickname: string;
  note: string;
  status: ActivityRequestStatus;
  contactValue?: string;
  verificationCode?: string;
  verifiedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Report {
  id: string;
  targetType: 'activity' | 'member';
  targetId: string;
  reason: string;
  reporterSessionId: string;
  createdAt: string;
}

export interface CircleSummary {
  headline: string;
  summary: string;
  highlights: string[];
  themes: string[];
}

export interface ActivityPlanSuggestion {
  name: string;
  description: string;
  category: ActivityCategory;
  itinerary: string[];
  safetyTip: string;
}

export const DEFAULT_GROUP_QUESTIONS: string[] = [
  'What is your funniest memory with this group?',
  'Which moment would you love to relive?',
  'Who made you laugh the most?',
  'What should we do together next year?',
  'What is one thing you appreciate about this group?',
];

export const AVATAR_PRESETS = [
  { id: 'forest', label: 'Forest Green', bg: '#254D3C', text: '#FAF8F2' },
  { id: 'burgundy', label: 'Burgundy', bg: '#782F40', text: '#FAF8F2' },
  { id: 'gold', label: 'Muted Gold', bg: '#C6A76B', text: '#252525' },
  { id: 'charcoal', label: 'Charcoal', bg: '#252525', text: '#FAF8F2' },
  { id: 'sage', label: 'Warm Sage', bg: '#4E6B5C', text: '#FAF8F2' },
  { id: 'sand', label: 'Linen Sand', bg: '#D6C7B2', text: '#252525' },
] as const;

export const SEEDED_IMAGE_PATHS = {
  heroGathering: '/src/assets/images/hero_gathering_collage_1797056926224.jpg',
  collegeCover: '/src/assets/images/circle_college_cover_1797056925450.jpg',
  roadtripSunset: '/src/assets/images/memory_roadtrip_sunset_1797056925393.jpg',
  cafeFilterCoffee: '/src/assets/images/memory_cafe_filtercoffee_1797056926991.jpg',
  dinnerCelebration: '/src/assets/images/memory_dinner_celebration_1797056927911.jpg',
  graduationJoy: '/src/assets/images/memory_graduation_joy_1797056927243.jpg',
} as const;
