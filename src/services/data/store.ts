import type {
  Activity,
  ActivityRequest,
  Answer,
  Circle,
  CircleMember,
  Creation,
  GuestSession,
  InvitationToken,
  Memory,
  MemoryMedia,
  Profile,
  Question,
  Report,
} from './types';

export const DB_NAME = 'together_again_db';
export const DB_VERSION = 1;

export type StoreName =
  | 'guest_sessions'
  | 'profiles'
  | 'circles'
  | 'circle_members'
  | 'invitation_tokens'
  | 'memories'
  | 'memory_media'
  | 'questions'
  | 'answers'
  | 'creations'
  | 'activities'
  | 'activity_requests'
  | 'reports';

export const ALL_STORES: StoreName[] = [
  'guest_sessions',
  'profiles',
  'circles',
  'circle_members',
  'invitation_tokens',
  'memories',
  'memory_media',
  'questions',
  'answers',
  'creations',
  'activities',
  'activity_requests',
  'reports',
];

export interface MemoryRepository {
  get<T>(store: StoreName, key: string): Promise<T | undefined>;
  getAll<T>(store: StoreName): Promise<T[]>;
  put<T extends { id: string }>(store: StoreName, value: T): Promise<T>;
  delete(store: StoreName, key: string): Promise<void>;
  clearAll(): Promise<void>;

  // Typed domain helpers
  getGuestSession(id: string): Promise<GuestSession | undefined>;
  saveGuestSession(session: GuestSession): Promise<GuestSession>;
  saveProfile(profile: Profile): Promise<Profile>;
  getCircles(): Promise<Circle[]>;
  getCircle(id: string): Promise<Circle | undefined>;
  saveCircle(circle: Circle): Promise<Circle>;
  deleteCircle(id: string): Promise<void>;
  getCircleMembers(circleId: string): Promise<CircleMember[]>;
  getAllMembers(): Promise<CircleMember[]>;
  saveCircleMember(member: CircleMember): Promise<CircleMember>;
  deleteCircleMember(id: string): Promise<void>;
  getInviteTokens(circleId: string): Promise<InvitationToken[]>;
  saveInviteToken(token: InvitationToken): Promise<InvitationToken>;
  getMemories(circleId: string): Promise<Memory[]>;
  getAllMemories(): Promise<Memory[]>;
  saveMemory(memory: Memory): Promise<Memory>;
  deleteMemory(id: string): Promise<void>;
  saveMedia(media: MemoryMedia): Promise<MemoryMedia>;
  getMedia(id: string): Promise<MemoryMedia | undefined>;
  deleteMedia(id: string): Promise<void>;
  getQuestions(circleId: string): Promise<Question[]>;
  saveQuestion(question: Question): Promise<Question>;
  getAnswers(circleId: string): Promise<Answer[]>;
  saveAnswer(answer: Answer): Promise<Answer>;
  getCreations(): Promise<Creation[]>;
  saveCreation(creation: Creation): Promise<Creation>;
  deleteCreation(id: string): Promise<void>;
  getActivities(): Promise<Activity[]>;
  saveActivity(activity: Activity): Promise<Activity>;
  getActivityRequests(activityId?: string): Promise<ActivityRequest[]>;
  saveActivityRequest(request: ActivityRequest): Promise<ActivityRequest>;
  saveReport(report: Report): Promise<Report>;
  getReports(): Promise<Report[]>;
}

class IndexedDBRepository implements MemoryRepository {
  private dbPromise: Promise<IDBDatabase> | null = null;

  private open(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;
    this.dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        for (const store of ALL_STORES) {
          if (!db.objectStoreNames.contains(store)) {
            db.createObjectStore(store, { keyPath: 'id' });
          }
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB'));
    });
    return this.dbPromise;
  }

  async get<T>(store: StoreName, key: string): Promise<T | undefined> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readonly');
      const req = tx.objectStore(store).get(key);
      req.onsuccess = () => resolve(req.result as T | undefined);
      req.onerror = () => reject(req.error);
    });
  }

  async getAll<T>(store: StoreName): Promise<T[]> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readonly');
      const req = tx.objectStore(store).getAll();
      req.onsuccess = () => resolve((req.result as T[]) || []);
      req.onerror = () => reject(req.error);
    });
  }

  async put<T extends { id: string }>(store: StoreName, value: T): Promise<T> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readwrite');
      const req = tx.objectStore(store).put(value);
      req.onsuccess = () => resolve(value);
      req.onerror = () => reject(req.error);
    });
  }

  async delete(store: StoreName, key: string): Promise<void> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readwrite');
      const req = tx.objectStore(store).delete(key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async clearAll(): Promise<void> {
    const db = await this.open();
    for (const store of ALL_STORES) {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(store, 'readwrite');
        const req = tx.objectStore(store).clear();
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    }
    revokeAllObjectUrls();
  }

  getGuestSession(id: string) {
    return this.get<GuestSession>('guest_sessions', id);
  }
  saveGuestSession(session: GuestSession) {
    return this.put('guest_sessions', session);
  }
  saveProfile(profile: Profile) {
    return this.put('profiles', profile);
  }
  getCircles() {
    return this.getAll<Circle>('circles');
  }
  getCircle(id: string) {
    return this.get<Circle>('circles', id);
  }
  saveCircle(circle: Circle) {
    return this.put('circles', circle);
  }
  deleteCircle(id: string) {
    return this.delete('circles', id);
  }
  async getCircleMembers(circleId: string) {
    const all = await this.getAll<CircleMember>('circle_members');
    return all.filter((m) => m.circleId === circleId);
  }
  getAllMembers() {
    return this.getAll<CircleMember>('circle_members');
  }
  saveCircleMember(member: CircleMember) {
    return this.put('circle_members', member);
  }
  deleteCircleMember(id: string) {
    return this.delete('circle_members', id);
  }
  async getInviteTokens(circleId: string) {
    const all = await this.getAll<InvitationToken>('invitation_tokens');
    return all.filter((t) => t.circleId === circleId);
  }
  saveInviteToken(token: InvitationToken) {
    return this.put('invitation_tokens', token);
  }
  async getMemories(circleId: string) {
    const all = await this.getAll<Memory>('memories');
    return all
      .filter((m) => m.circleId === circleId)
      .sort((a, b) => b.memoryDate.localeCompare(a.memoryDate) || b.createdAt.localeCompare(a.createdAt));
  }
  getAllMemories() {
    return this.getAll<Memory>('memories');
  }
  saveMemory(memory: Memory) {
    return this.put('memories', memory);
  }
  deleteMemory(id: string) {
    return this.delete('memories', id);
  }
  saveMedia(media: MemoryMedia) {
    return this.put('memory_media', media);
  }
  getMedia(id: string) {
    return this.get<MemoryMedia>('memory_media', id);
  }
  deleteMedia(id: string) {
    revokeObjectUrl(id);
    return this.delete('memory_media', id);
  }
  async getQuestions(circleId: string) {
    const all = await this.getAll<Question>('questions');
    return all.filter((q) => q.circleId === circleId).sort((a, b) => a.order - b.order);
  }
  saveQuestion(question: Question) {
    return this.put('questions', question);
  }
  async getAnswers(circleId: string) {
    const all = await this.getAll<Answer>('answers');
    return all.filter((a) => a.circleId === circleId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  saveAnswer(answer: Answer) {
    return this.put('answers', answer);
  }
  async getCreations() {
    const all = await this.getAll<Creation>('creations');
    return all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }
  saveCreation(creation: Creation) {
    return this.put('creations', creation);
  }
  deleteCreation(id: string) {
    return this.delete('creations', id);
  }
  async getActivities() {
    const all = await this.getAll<Activity>('activities');
    return all.sort((a, b) => a.date.localeCompare(b.date));
  }
  saveActivity(activity: Activity) {
    return this.put('activities', activity);
  }
  async getActivityRequests(activityId?: string) {
    const all = await this.getAll<ActivityRequest>('activity_requests');
    return activityId ? all.filter((r) => r.activityId === activityId) : all;
  }
  saveActivityRequest(request: ActivityRequest) {
    return this.put('activity_requests', request);
  }
  saveReport(report: Report) {
    return this.put('reports', report);
  }
  getReports() {
    return this.getAll<Report>('reports');
  }
}

// Object URL cache for Blob media stored in IndexedDB (never exposes raw public URLs)
const objectUrlCache = new Map<string, string>();

export async function getMediaObjectUrl(mediaId?: string): Promise<string | null> {
  if (!mediaId) return null;
  const cached = objectUrlCache.get(mediaId);
  if (cached) return cached;
  const media = await store.getMedia(mediaId);
  if (!media?.blob) return null;
  const url = URL.createObjectURL(media.blob);
  objectUrlCache.set(mediaId, url);
  return url;
}

export function revokeObjectUrl(mediaId: string): void {
  const existing = objectUrlCache.get(mediaId);
  if (existing) {
    URL.revokeObjectURL(existing);
    objectUrlCache.delete(mediaId);
  }
}

export function revokeAllObjectUrls(): void {
  for (const url of objectUrlCache.values()) {
    URL.revokeObjectURL(url);
  }
  objectUrlCache.clear();
}

export const store: MemoryRepository = new IndexedDBRepository();
