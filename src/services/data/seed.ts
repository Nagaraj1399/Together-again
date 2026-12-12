import { store } from './store';
import {
  DEFAULT_GROUP_QUESTIONS,
  SEEDED_IMAGE_PATHS,
  type Activity,
  type Answer,
  type Circle,
  type CircleMember,
  type Creation,
  type GuestSession,
  type InvitationToken,
  type Memory,
  type MemoryMedia,
  type Question,
} from './types';
import { generateInviteToken, generateUUID } from '../../utils/crypto';

const GUEST_SESSION_KEY = 'together_again_guest_id';
const SEEDED_FLAG_KEY = 'together_again_seeded_v1';

export async function getOrCreateGuestSession(): Promise<GuestSession> {
  let guestId = localStorage.getItem(GUEST_SESSION_KEY);
  if (guestId) {
    const existing = await store.getGuestSession(guestId);
    if (existing) return existing;
  }
  if (!guestId) {
    guestId = generateUUID();
    localStorage.setItem(GUEST_SESSION_KEY, guestId);
  }
  const session: GuestSession = {
    id: guestId,
    createdAt: new Date().toISOString(),
    activeNickname: 'Guest Friend',
    activeAvatarId: 'forest',
    blockedNicknames: [],
    preferredProvider: 'gemini',
  };
  await store.saveGuestSession(session);
  return session;
}

async function fetchLocalImageAsBlob(url: string): Promise<Blob | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return await res.blob();
  } catch {
    return null;
  }
}

async function storeSeededMedia(id: string, circleId: string, url: string, fileName: string): Promise<string | undefined> {
  const blob = await fetchLocalImageAsBlob(url);
  if (!blob) return undefined;
  const media: MemoryMedia = {
    id,
    circleId,
    kind: 'image',
    mimeType: blob.type || 'image/jpeg',
    fileName,
    blob,
    createdAt: new Date().toISOString(),
  };
  await store.saveMedia(media);
  return id;
}

export async function seedInitialDataIfNeeded(guestSession: GuestSession, force = false): Promise<boolean> {
  if (!force && localStorage.getItem(SEEDED_FLAG_KEY) === 'true') {
    const existingCircles = await store.getCircles();
    if (existingCircles.length > 0) return false;
  }

  const now = new Date().toISOString();
  const sampleCircleId = 'sample-college-memories';

  // Save real Blobs from local generated assets into IndexedDB memory_media
  const [coverId, m1Img, m2Img, m3Img, m4Img, m5Img, m6Img] = await Promise.all([
    storeSeededMedia('seed-media-cover', sampleCircleId, SEEDED_IMAGE_PATHS.collegeCover, 'campus-steps.jpg'),
    storeSeededMedia('seed-media-1', sampleCircleId, SEEDED_IMAGE_PATHS.heroGathering, 'cafe-polaroids.jpg'),
    storeSeededMedia('seed-media-2', sampleCircleId, SEEDED_IMAGE_PATHS.roadtripSunset, 'misty-hills.jpg'),
    storeSeededMedia('seed-media-3', sampleCircleId, SEEDED_IMAGE_PATHS.cafeFilterCoffee, 'filter-coffee.jpg'),
    storeSeededMedia('seed-media-4', sampleCircleId, SEEDED_IMAGE_PATHS.dinnerCelebration, 'courtyard-dinner.jpg'),
    storeSeededMedia('seed-media-5', sampleCircleId, SEEDED_IMAGE_PATHS.graduationJoy, 'garden-farewell.jpg'),
    storeSeededMedia('seed-media-6', sampleCircleId, SEEDED_IMAGE_PATHS.collegeCover, 'afternoon-steps.jpg'),
  ]);

  const sampleCircle: Circle = {
    id: sampleCircleId,
    name: 'College Memories',
    type: 'College Friends',
    description:
      'Sample circle preserving late-night study breaks, misty hill drives, and filter coffee mornings from our campus years.',
    ownerSessionId: guestSession.id,
    coverMediaId: coverId,
    isSample: true,
    createdAt: '2022-08-14T10:00:00.000Z',
  };
  await store.saveCircle(sampleCircle);

  const sampleToken: InvitationToken = {
    id: 'seed-invite-college',
    circleId: sampleCircleId,
    token: generateInviteToken(),
    revoked: false,
    createdAt: now,
    createdBySessionId: guestSession.id,
  };
  await store.saveInviteToken(sampleToken);

  const members: CircleMember[] = [
    {
      id: 'seed-member-1',
      circleId: sampleCircleId,
      guestSessionId: guestSession.id,
      nickname: 'Ananya',
      avatarPreset: 'forest',
      role: 'owner',
      isSample: true,
      joinedAt: '2022-08-14T10:00:00.000Z',
    },
    {
      id: 'seed-member-2',
      circleId: sampleCircleId,
      guestSessionId: 'seed-session-karthik',
      nickname: 'Karthik',
      avatarPreset: 'burgundy',
      role: 'member',
      isSample: true,
      joinedAt: '2022-08-15T12:00:00.000Z',
    },
    {
      id: 'seed-member-3',
      circleId: sampleCircleId,
      guestSessionId: 'seed-session-meera',
      nickname: 'Meera',
      avatarPreset: 'gold',
      role: 'member',
      isSample: true,
      joinedAt: '2022-08-16T09:30:00.000Z',
    },
    {
      id: 'seed-member-4',
      circleId: sampleCircleId,
      guestSessionId: 'seed-session-vikram',
      nickname: 'Vikram',
      avatarPreset: 'sage',
      role: 'member',
      isSample: true,
      joinedAt: '2022-08-18T14:20:00.000Z',
    },
  ];
  for (const m of members) await store.saveCircleMember(m);

  const memories: Memory[] = [
    {
      id: 'seed-mem-1',
      circleId: sampleCircleId,
      authorSessionId: guestSession.id,
      authorNickname: 'Ananya',
      title: 'Instant Photos at the Corner Café',
      description: 'Spread every printed photo from the semester across one wooden table.',
      story:
        'After the final seminar ended, none of us wanted to rush home. We squeezed around the sunlit corner table, ordered too many coffees, and laid out a stack of instant prints from the past three years. Every blurry frame started a ten-minute laugh.',
      memoryDate: '2025-02-18',
      mediaIds: m1Img ? [m1Img] : [],
      isSample: true,
      createdAt: '2025-02-18T16:00:00.000Z',
    },
    {
      id: 'seed-mem-2',
      circleId: sampleCircleId,
      authorSessionId: 'seed-session-karthik',
      authorNickname: 'Karthik',
      title: 'Sunset Above the Winding Hills',
      description: 'Missed the early bus, caught the best sky of the entire trip.',
      story:
        'We argued for twenty minutes about whether to turn back before dusk. Vikram insisted the bend around the ridge was only five minutes away. It was twenty-five minutes — and when we got there, the entire valley turned warm gold and nobody complained again.',
      memoryDate: '2024-11-09',
      mediaIds: m2Img ? [m2Img] : [],
      isSample: true,
      createdAt: '2024-11-09T18:30:00.000Z',
    },
    {
      id: 'seed-mem-3',
      circleId: sampleCircleId,
      authorSessionId: 'seed-session-meera',
      authorNickname: 'Meera',
      title: 'Sunday Brass Filter Coffee Ritual',
      description: 'Our quiet weekly truce before exam week began.',
      story:
        'Every Sunday morning before lab records took over our lives, we claimed the arched window table for brass davara coffee and banana cake. Meera always timed the frothiest pour and checked if anyone needed notes.',
      memoryDate: '2024-03-24',
      mediaIds: m3Img ? [m3Img] : [],
      isSample: true,
      createdAt: '2024-03-24T10:15:00.000Z',
    },
    {
      id: 'seed-mem-4',
      circleId: sampleCircleId,
      authorSessionId: 'seed-session-vikram',
      authorNickname: 'Vikram',
      title: 'Courtyard String-Light Reunion Dinner',
      description: 'First time all four cities landed back at the same table.',
      story:
        'It took six calendar polls and two rescheduled trains to pull off one dinner under the courtyard lights. We stayed long after the plates were cleared, trading stories about new apartments, first jobs, and which habits never changed.',
      memoryDate: '2024-12-21',
      mediaIds: m4Img ? [m4Img] : [],
      isSample: true,
      createdAt: '2024-12-21T21:00:00.000Z',
    },
    {
      id: 'seed-mem-5',
      circleId: sampleCircleId,
      authorSessionId: 'seed-session-meera',
      authorNickname: 'Meera',
      title: 'Dried Flowers & Film Cameras',
      description: 'The afternoon we promised to keep our friendship offline too.',
      story:
        'Right before packing our hostel rooms, we spent an hour in the quiet courtyard taking final frames on a borrowed film camera. Those twenty minutes felt calmer and more honest than the entire farewell stage.',
      memoryDate: '2023-05-19',
      mediaIds: m5Img ? [m5Img] : [],
      isSample: true,
      createdAt: '2023-05-19T17:10:00.000Z',
    },
    {
      id: 'seed-mem-6',
      circleId: sampleCircleId,
      authorSessionId: guestSession.id,
      authorNickname: 'Ananya',
      title: 'Where We Always Met on the Steps',
      description: 'First semester afternoons that quietly turned into home.',
      story:
        'Before we even knew each other’s full names, the stone steps outside the east library became our default meeting spot between lectures. Looking back, almost every plan we ever made started right on that second stair.',
      memoryDate: '2022-09-04',
      mediaIds: m6Img ? [m6Img] : [],
      isSample: true,
      createdAt: '2022-09-04T15:00:00.000Z',
    },
  ];
  for (const mem of memories) await store.saveMemory(mem);

  const questions: Question[] = DEFAULT_GROUP_QUESTIONS.map((text, idx) => ({
    id: `seed-q-${idx + 1}`,
    circleId: sampleCircleId,
    text,
    order: idx + 1,
    createdAt: now,
  }));
  for (const q of questions) await store.saveQuestion(q);

  const answers: Answer[] = [
    {
      id: 'seed-ans-1',
      circleId: sampleCircleId,
      questionId: 'seed-q-1',
      authorSessionId: 'seed-session-karthik',
      authorNickname: 'Karthik',
      text: 'Vikram claiming the hilltop viewpoint was "five minutes away" while we hiked for twenty-five minutes in windbreakers.',
      isSample: true,
      createdAt: '2025-02-19T09:00:00.000Z',
    },
    {
      id: 'seed-ans-2',
      circleId: sampleCircleId,
      questionId: 'seed-q-2',
      authorSessionId: 'seed-session-meera',
      authorNickname: 'Meera',
      text: 'The courtyard reunion dinner in December — zero rushing, warm lights, and everyone actually laughing at the same table again.',
      isSample: true,
      createdAt: '2025-02-19T11:30:00.000Z',
    },
    {
      id: 'seed-ans-3',
      circleId: sampleCircleId,
      questionId: 'seed-q-3',
      authorSessionId: guestSession.id,
      authorNickname: 'Ananya',
      text: 'Karthik narrating the story behind every blurry Polaroid at the corner café like it belonged in a museum.',
      isSample: true,
      createdAt: '2025-02-20T08:15:00.000Z',
    },
    {
      id: 'seed-ans-4',
      circleId: sampleCircleId,
      questionId: 'seed-q-4',
      authorSessionId: 'seed-session-vikram',
      authorNickname: 'Vikram',
      text: 'A calm weekend cabin trip where we actually cook together and print a real physical copy of our yearbook.',
      isSample: true,
      createdAt: '2025-02-20T18:45:00.000Z',
    },
    {
      id: 'seed-ans-5',
      circleId: sampleCircleId,
      questionId: 'seed-q-5',
      authorSessionId: 'seed-session-meera',
      authorNickname: 'Meera',
      text: 'That months can pass in different cities and five minutes into filter coffee it still feels effortless.',
      isSample: true,
      createdAt: '2025-02-21T10:00:00.000Z',
    },
  ];
  for (const a of answers) await store.saveAnswer(a);

  const sampleCreations: Creation[] = [
    {
      id: 'seed-creation-story',
      circleId: sampleCircleId,
      circleName: 'College Memories',
      type: 'story',
      title: 'Between Lectures and Long Roads',
      selectedMemoryIds: ['seed-mem-6', 'seed-mem-2', 'seed-mem-1'],
      selectedMediaIds: [m6Img, m2Img, m1Img].filter(Boolean) as string[],
      content: {
        title: 'Between Lectures and Long Roads',
        subtitle: 'Sample Story · Four years of steps, coffee pours, and golden evenings',
        tone: 'Nostalgic',
        sections: [
          {
            heading: 'Where the Second Stair Became Home',
            body: 'Before anyone traded playlists or shared lecture notes, the stone steps outside the east library quietly gathered four strangers into a circle.',
            memoryIds: ['seed-mem-6'],
          },
          {
            heading: 'Five Minutes Away, Really',
            body: 'When the hill road curved past dusk and Vikram swore the ridge was five minutes ahead, the sunset rewarded everyone for staying curious.',
            memoryIds: ['seed-mem-2'],
          },
          {
            heading: 'Printed Proof That We Were There',
            body: 'By the final semester, spreading those instant prints across the corner café table felt less like looking back and more like keeping the door open.',
            memoryIds: ['seed-mem-1'],
          },
        ],
      },
      isDemoMode: true,
      isSample: true,
      sharedToCircle: false,
      createdAt: '2025-02-22T12:00:00.000Z',
      updatedAt: '2025-02-22T12:00:00.000Z',
    },
    {
      id: 'seed-creation-poster',
      circleId: sampleCircleId,
      circleName: 'College Memories',
      type: 'poster',
      title: 'Sunday Filter Coffee Club',
      selectedMemoryIds: ['seed-mem-3', 'seed-mem-1'],
      selectedMediaIds: [m3Img, m1Img].filter(Boolean) as string[],
      content: {
        layout: 'Minimal Editorial',
        title: 'Sunday Filter Coffee Club',
        subtitle: 'College Memories · 2022–2025',
        caption: 'Warm brass tumblers, borrowed notes, and unhurried mornings by the arched window.',
        isCreativeSuggestion: false,
      },
      isDemoMode: true,
      isSample: true,
      sharedToCircle: false,
      createdAt: '2025-02-22T14:00:00.000Z',
      updatedAt: '2025-02-22T14:00:00.000Z',
    },
    {
      id: 'seed-creation-awards',
      circleId: sampleCircleId,
      circleName: 'College Memories',
      type: 'awards',
      title: 'Circle Honours 2025',
      selectedMemoryIds: ['seed-mem-1', 'seed-mem-2', 'seed-mem-3', 'seed-mem-4'],
      selectedMediaIds: [],
      content: {
        awards: [
          {
            title: 'Master of Scenic Detours',
            recipient: 'Vikram',
            reason: 'Turned a "five-minute" walk into the golden-hour ridge view we still talk about.',
            memoryId: 'seed-mem-2',
          },
          {
            title: 'Best Filter Coffee Pour',
            recipient: 'Meera',
            reason: 'Kept our Sunday arched-window ritual alive even through exam weeks.',
            memoryId: 'seed-mem-3',
          },
          {
            title: 'Archive Curator & Narrator',
            recipient: 'Karthik',
            reason: 'Gave every slightly blurry instant photo an unforgettable museum speech.',
            memoryId: 'seed-mem-1',
          },
          {
            title: 'The Quiet Anchor',
            recipient: 'Ananya',
            reason: 'Brought four calendars back to the same courtyard table under the lights.',
            memoryId: 'seed-mem-4',
          },
        ],
      },
      isDemoMode: true,
      isSample: true,
      sharedToCircle: false,
      createdAt: '2025-02-22T15:30:00.000Z',
      updatedAt: '2025-02-22T15:30:00.000Z',
    },
  ];
  for (const c of sampleCreations) await store.saveCreation(c);

  // Seed Explore Together activities in Madurai, Chennai, and Bengaluru
  const activities: Activity[] = [
    {
      id: 'seed-act-madurai-1',
      name: 'Morning Filter Coffee & Sketchwalk',
      description:
        'A relaxed weekend gathering for coffee lovers, casual sketchers, and people looking to explore Madurai’s heritage lanes together.',
      category: 'Cafe Visits',
      venue: 'Coffee House Courtyard, West Masi Street (Public Entrance)',
      city: 'Madurai',
      area: 'Near Meenakshi Temple East Gate',
      date: '2026-12-20',
      time: '08:00 AM',
      organiserSessionId: 'seed-org-1',
      organiserNickname: 'Priya S.',
      maxGroupSize: 8,
      itinerary: [
        '08:00 AM — Gather at the main café courtyard entrance.',
        '08:20 AM — Coffee & quick nickname introductions.',
        '09:00 AM — Easy heritage street walk and casual sketching.',
        '10:00 AM — Group wrap-up at the public plaza.',
      ],
      coverImageKey: SEEDED_IMAGE_PATHS.cafeFilterCoffee,
      isSample: true,
      createdAt: now,
    },
    {
      id: 'seed-act-madurai-2',
      name: 'Evening Jigarthanda & Food Trail',
      description:
        'Sample classic Madurai evening snacks across three well-known public stalls with a small friendly group.',
      category: 'Food Experiences',
      venue: 'East Tower Public Fountain Plaza',
      city: 'Madurai',
      area: 'Town Hall Road',
      date: '2026-12-27',
      time: '05:30 PM',
      organiserSessionId: 'seed-org-2',
      organiserNickname: 'Arjun M.',
      maxGroupSize: 6,
      itinerary: [
        '05:30 PM — Meet by the public plaza benches.',
        '05:45 PM — Stop 1: Classic warm savouries.',
        '06:30 PM — Stop 2: Famous local jigarthanda counter.',
        '07:15 PM — Wrap up before evening rush.',
      ],
      coverImageKey: SEEDED_IMAGE_PATHS.dinnerCelebration,
      isSample: true,
      createdAt: now,
    },
    {
      id: 'seed-act-chennai-1',
      name: 'Breeze & Books at Bessy Beach',
      description:
        'Bring a favourite paperback or journal, catch the morning sea breeze, and swap book recommendations over filter coffee.',
      category: 'Outdoor Activities',
      venue: 'Elliot’s Beach Promenade (Near Karl Schmidt Memorial)',
      city: 'Chennai',
      area: 'Besant Nagar',
      date: '2026-12-21',
      time: '07:00 AM',
      organiserSessionId: 'seed-org-3',
      organiserNickname: 'Kavya R.',
      maxGroupSize: 10,
      itinerary: [
        '07:00 AM — Gather near the memorial promenade steps.',
        '07:20 AM — Quiet 30-minute reading & journaling.',
        '08:00 AM — Casual circle chat & book swaps.',
        '08:45 AM — Optional breakfast at a nearby public café.',
      ],
      coverImageKey: SEEDED_IMAGE_PATHS.collegeCover,
      isSample: true,
      createdAt: now,
    },
    {
      id: 'seed-act-chennai-2',
      name: 'Dakshinachitra Crafts & Photo Walk',
      description:
        'Explore traditional architecture and artisan exhibits with fellow photography enthusiasts on a slow Sunday afternoon.',
      category: 'Art and Culture',
      venue: 'Government Museum Main Gate',
      city: 'Chennai',
      area: 'Egmore',
      date: '2027-01-04',
      time: '10:30 AM',
      organiserSessionId: 'seed-org-4',
      organiserNickname: 'Rohan V.',
      maxGroupSize: 8,
      itinerary: [
        '10:30 AM — Ticket counter meetup at the main entrance.',
        '10:45 AM — Guided stroll through bronze gallery & courtyard.',
        '12:15 PM — Informal photo review over tea nearby.',
      ],
      coverImageKey: SEEDED_IMAGE_PATHS.graduationJoy,
      isSample: true,
      createdAt: now,
    },
    {
      id: 'seed-act-bengaluru-1',
      name: 'Cubbon Park Morning Walk & Cold Brew',
      description:
        'Unplug from screens for a shady walk beneath the bamboo groves, followed by conversation at a nearby Church Street café.',
      category: 'Weekend Plans',
      venue: 'State Central Library Steps (Cubbon Park)',
      city: 'Bengaluru',
      area: 'MG Road / Cubbon Park',
      date: '2026-12-26',
      time: '07:30 AM',
      organiserSessionId: 'seed-org-5',
      organiserNickname: 'Neha K.',
      maxGroupSize: 9,
      itinerary: [
        '07:30 AM — Meet at the red library entrance steps.',
        '07:45 AM — Relaxed 45-minute park loop walk.',
        '08:30 AM — Cold brew & pastries at a public café on Church Street.',
      ],
      coverImageKey: SEEDED_IMAGE_PATHS.roadtripSunset,
      isSample: true,
      createdAt: now,
    },
    {
      id: 'seed-act-bengaluru-2',
      name: 'Indiranagar Indie Art & Vinyl Afternoon',
      description:
        'Discover neighbourhood galleries, browse independent zines, and enjoy relaxed group conversation in a bright public courtyard.',
      category: 'City Exploration',
      venue: '100 Feet Road Bookstore Courtyard',
      city: 'Bengaluru',
      area: 'Indiranagar',
      date: '2027-01-09',
      time: '03:00 PM',
      organiserSessionId: 'seed-org-6',
      organiserNickname: 'Siddharth N.',
      maxGroupSize: 7,
      itinerary: [
        '03:00 PM — Gather at the bookstore courtyard entrance.',
        '03:20 PM — Visit two nearby art and print spaces.',
        '04:45 PM — Coffee wrap-up and group check-out.',
      ],
      coverImageKey: SEEDED_IMAGE_PATHS.heroGathering,
      isSample: true,
      createdAt: now,
    },
  ];
  for (const act of activities) await store.saveActivity(act);

  localStorage.setItem(SEEDED_FLAG_KEY, 'true');
  return true;
}

export async function deleteAllUserData(): Promise<GuestSession> {
  await store.clearAll();
  localStorage.removeItem(SEEDED_FLAG_KEY);
  localStorage.removeItem(GUEST_SESSION_KEY);
  return getOrCreateGuestSession();
}
