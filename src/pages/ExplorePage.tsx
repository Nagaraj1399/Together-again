import { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  Calendar,
  CheckCircle2,
  Clock,
  Flag,
  MapPin,
  Plus,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getAIProvider } from '../services/ai/provider';
import { store } from '../services/data/store';
import {
  SEEDED_IMAGE_PATHS,
  type Activity,
  type ActivityCategory,
  type ActivityRequest,
} from '../services/data/types';
import { DemoModeBanner, EditorialModal } from '../components/Feedback';
import { MediaImage } from '../components/MediaImage';
import { generateDemoCode, generateUUID } from '../utils/crypto';

const CATEGORIES: ActivityCategory[] = [
  'Cafe Visits',
  'City Exploration',
  'Weekend Plans',
  'Local Events',
  'Food Experiences',
  'Art and Culture',
  'Outdoor Activities',
];

const CITIES = ['All Cities', 'Madurai', 'Chennai', 'Bengaluru'];

export function ExplorePage() {
  const { guestSession, activeProvider, toast, confirm, blockNickname, refreshTick, triggerRefresh } = useApp();

  const [activities, setActivities] = useState<Activity[]>([]);
  const [requests, setRequests] = useState<ActivityRequest[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [cityFilter, setCityFilter] = useState('All Cities');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ActivityCategory>('All');
  const [dateFilter, setDateFilter] = useState('');
  const [minPlaces, setMinPlaces] = useState<number>(1);

  // Selected detail modal
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null);
  const [joinNote, setJoinNote] = useState('');
  const [verifyContact, setVerifyContact] = useState('');
  const [verifyCodeInput, setVerifyCodeInput] = useState('');

  // Create activity modal + AI assistant
  const [showCreate, setShowCreate] = useState(false);
  const [ideaInput, setIdeaInput] = useState('');
  const [aiAssisting, setAiAssisting] = useState(false);
  const [aiDemoInfo, setAiDemoInfo] = useState<{ isDemo: boolean; reason?: string; model: string } | null>(null);

  const [actName, setActName] = useState('');
  const [actDesc, setActDesc] = useState('');
  const [actCat, setActCat] = useState<ActivityCategory>('Cafe Visits');
  const [actCity, setActCity] = useState('Madurai');
  const [actArea, setActArea] = useState('');
  const [actVenue, setActVenue] = useState('');
  const [actDate, setActDate] = useState('2027-01-17');
  const [actTime, setActTime] = useState('09:00 AM');
  const [actSize, setActSize] = useState(6);
  const [actOrgNick, setActOrgNick] = useState('');
  const [actItinerary, setActItinerary] = useState<string[]>([]);

  // Report modal
  const [reportTarget, setReportTarget] = useState<Activity | null>(null);
  const [reportReason, setReportReason] = useState('');

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [acts, reqs] = await Promise.all([store.getActivities(), store.getActivityRequests()]);
        setActivities(acts);
        setRequests(reqs);
      } finally {
        setLoading(false);
      }
    })();
  }, [refreshTick]);

  useEffect(() => {
    if (guestSession && !actOrgNick) {
      setActOrgNick(guestSession.activeNickname || 'Host');
    }
  }, [guestSession, actOrgNick]);

  const blockedSet = useMemo(
    () => new Set(guestSession?.blockedNicknames || []),
    [guestSession],
  );

  const getPlacesLeft = (act: Activity) => {
    const taken = requests.filter(
      (r) => r.activityId === act.id && (r.status === 'approved' || r.status === 'confirmed'),
    ).length;
    return Math.max(0, act.maxGroupSize - 1 - taken);
  };

  const filteredActivities = useMemo(() => {
    return activities.filter((a) => {
      if (blockedSet.has(a.organiserNickname)) return false;
      if (cityFilter !== 'All Cities' && a.city !== cityFilter) return false;
      if (categoryFilter !== 'All' && a.category !== categoryFilter) return false;
      if (dateFilter && a.date < dateFilter) return false;
      if (getPlacesLeft(a) < minPlaces && !a.cancelled) return false;
      return true;
    });
  }, [activities, blockedSet, cityFilter, categoryFilter, dateFilter, minPlaces, requests]);

  const myRequestForSelected = useMemo(() => {
    if (!selectedActivity || !guestSession) return undefined;
    return requests.find(
      (r) => r.activityId === selectedActivity.id && r.requesterSessionId === guestSession.id,
    );
  }, [selectedActivity, guestSession, requests]);

  const selectedActivityRequests = useMemo(() => {
    if (!selectedActivity) return [];
    return requests.filter((r) => r.activityId === selectedActivity.id);
  }, [selectedActivity, requests]);

  const handleRequestJoin = async () => {
    if (!selectedActivity || !guestSession) return;
    const req: ActivityRequest = {
      id: generateUUID(),
      activityId: selectedActivity.id,
      requesterSessionId: guestSession.id,
      requesterNickname: guestSession.activeNickname,
      note: joinNote.trim() || 'Looking forward to meeting everyone at the public venue!',
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await store.saveActivityRequest(req);
    setJoinNote('');
    triggerRefresh();
    toast('Join request submitted. Waiting for organiser approval.', 'success');
  };

  // Simulate organiser approval on sample demo activities or real organiser action
  const handleApproveRequest = async (req: ActivityRequest) => {
    const code = generateDemoCode();
    await store.saveActivityRequest({
      ...req,
      status: 'approved',
      verificationCode: code,
      updatedAt: new Date().toISOString(),
    });
    triggerRefresh();
    toast(`Approved! Demo 6-digit verification code generated: ${code}`, 'success');
  };

  const handleRejectRequest = async (req: ActivityRequest) => {
    await store.saveActivityRequest({
      ...req,
      status: 'rejected',
      updatedAt: new Date().toISOString(),
    });
    triggerRefresh();
    toast('Request declined.', 'info');
  };

  const handleConfirmVerification = async (req: ActivityRequest) => {
    if (!verifyContact.trim()) {
      toast('Enter an email or phone number for demo verification.', 'error');
      return;
    }
    if (verifyCodeInput.trim() !== req.verificationCode) {
      toast('Verification code does not match the demo code shown above.', 'error');
      return;
    }
    await store.saveActivityRequest({
      ...req,
      status: 'confirmed',
      contactValue: verifyContact.trim(),
      verifiedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    setVerifyContact('');
    setVerifyCodeInput('');
    triggerRefresh();
    toast('Spot confirmed! See you at the public venue.', 'success');
  };

  const handleAIAssist = async () => {
    if (!ideaInput.trim()) {
      toast('Enter a short activity idea first.', 'error');
      return;
    }
    setAiAssisting(true);
    try {
      const provider = getAIProvider(activeProvider);
      const res = await provider.planActivity({
        idea: ideaInput,
        city: actCity,
        groupSize: Math.max(3, actSize),
      });
      setActName(res.data.name);
      setActDesc(res.data.description);
      if (CATEGORIES.includes(res.data.category)) {
        setActCat(res.data.category);
      }
      setActItinerary(res.data.itinerary || []);
      setAiDemoInfo({ isDemo: res.isDemoMode, reason: res.demoReason, model: res.model });
      toast(
        res.isDemoMode ? 'Activity plan drafted in Demo mode.' : 'AI suggested an activity itinerary!',
        res.isDemoMode ? 'info' : 'success',
      );
    } finally {
      setAiAssisting(false);
    }
  };

  const handleCreateActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestSession) return;
    if (actSize < 3) {
      toast('Minimum group size is 3 to prevent one-to-one stranger meetups.', 'error');
      return;
    }
    if (!actName.trim() || !actVenue.trim() || !actArea.trim()) {
      toast('Please fill in the activity name, area, and public venue.', 'error');
      return;
    }

    const newAct: Activity = {
      id: generateUUID(),
      name: actName.trim(),
      description: actDesc.trim() || 'Friendly public group meetup.',
      category: actCat,
      venue: actVenue.trim(),
      city: actCity,
      area: actArea.trim(),
      date: actDate,
      time: actTime,
      organiserSessionId: guestSession.id,
      organiserNickname: actOrgNick.trim() || guestSession.activeNickname,
      maxGroupSize: Math.max(3, actSize),
      itinerary: actItinerary,
      coverImageKey: SEEDED_IMAGE_PATHS.heroGathering,
      createdAt: new Date().toISOString(),
    };
    await store.saveActivity(newAct);
    setShowCreate(false);
    setActName('');
    setActDesc('');
    setActVenue('');
    setActArea('');
    setIdeaInput('');
    setActItinerary([]);
    setAiDemoInfo(null);
    triggerRefresh();
    toast(`Published "${newAct.name}" in ${newAct.city}!`, 'success');
  };

  const handleCancelActivity = (act: Activity) => {
    confirm({
      title: `Cancel "${act.name}"?`,
      message: 'This marks the activity as cancelled for all participants.',
      confirmLabel: 'Cancel Activity',
      destructive: true,
      onConfirm: async () => {
        await store.saveActivity({ ...act, cancelled: true });
        setSelectedActivity({ ...act, cancelled: true });
        triggerRefresh();
        toast('Activity cancelled.', 'info');
      },
    });
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget || !guestSession || !reportReason.trim()) return;
    await store.saveReport({
      id: generateUUID(),
      targetType: 'activity',
      targetId: reportTarget.id,
      reason: reportReason.trim(),
      reporterSessionId: guestSession.id,
      createdAt: new Date().toISOString(),
    });
    setReportTarget(null);
    setReportReason('');
    toast('Report saved locally for review. Thank you for keeping the community safe.', 'success');
  };

  const isOrganiser = selectedActivity?.organiserSessionId === guestSession?.id;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-medium text-[#782F40] tracking-wide mb-2">Public Group Meetups</p>
          <h1 className="font-display text-4xl text-[#254D3C]">Explore Together</h1>
          <p className="text-sm text-[#252525]/70 mt-2 max-w-xl">
            Meet, explore, and create new memories in Madurai, Chennai, and Bengaluru.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#254D3C] text-[#FAF8F2] text-sm font-medium hover:bg-[#1D3E30] transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Host Activity
        </button>
      </div>

      {/* Safety Notice */}
      <div className="mb-8 rounded-xl bg-[#EDE6DA]/60 border border-[#C6A76B]/40 px-5 py-4 flex items-start gap-3 text-xs text-[#252525]/80 leading-relaxed">
        <ShieldCheck className="w-4 h-4 text-[#254D3C] mt-0.5 shrink-0" />
        <p>
          <strong>Community Safety Guidelines:</strong> Meet at busy public venues only (never home addresses). No live
          location tracking. Nicknames do not verify identity, and group sizes must be at least 3 people to prevent
          one-to-one stranger meetups.
        </p>
      </div>

      {/* Filters Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-8 bg-[#FAF8F2] border border-[#EDE6DA] rounded-2xl p-4">
        <div>
          <label htmlFor="flt-city" className="block text-[11px] font-medium text-[#252525]/60 mb-1">
            Location
          </label>
          <select
            id="flt-city"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm"
          >
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="flt-cat" className="block text-[11px] font-medium text-[#252525]/60 mb-1">
            Category
          </label>
          <select
            id="flt-cat"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'All' | ActivityCategory)}
            className="w-full px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm"
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="flt-date" className="block text-[11px] font-medium text-[#252525]/60 mb-1">
            On or after date
          </label>
          <input
            id="flt-date"
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm"
          />
        </div>

        <div>
          <label htmlFor="flt-size" className="block text-[11px] font-medium text-[#252525]/60 mb-1">
            Minimum places left
          </label>
          <select
            id="flt-size"
            value={minPlaces}
            onChange={(e) => setMinPlaces(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm"
          >
            <option value={1}>1+ spot open</option>
            <option value={3}>3+ spots open</option>
            <option value={5}>5+ spots open</option>
          </select>
        </div>
      </div>

      {/* Activities Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 rounded-2xl bg-[#EDE6DA]/70 animate-pulse" />
          ))}
        </div>
      ) : filteredActivities.length === 0 ? (
        <div className="bg-[#FAF8F2] border border-dashed border-[#C6A76B] rounded-2xl p-12 text-center">
          <h2 className="font-display text-2xl text-[#254D3C]">No matching activities</h2>
          <p className="text-sm text-[#252525]/70 mt-2">
            Try clearing your filters or host a new public-venue meetup.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredActivities.map((act) => {
            const left = getPlacesLeft(act);
            const myReq = requests.find(
              (r) => r.activityId === act.id && r.requesterSessionId === guestSession?.id,
            );
            return (
              <article
                key={act.id}
                className={`bg-[#FAF8F2] border border-[#EDE6DA] rounded-2xl overflow-hidden shadow-xs flex flex-col ${
                  act.cancelled ? 'opacity-65' : ''
                }`}
              >
                <div className="aspect-[16/10] bg-[#EDE6DA] overflow-hidden">
                  <MediaImage
                    src={act.coverImageKey || SEEDED_IMAGE_PATHS.heroGathering}
                    alt={act.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#782F40] font-medium mb-1.5">
                    <span>{act.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{act.city}</span>
                    {act.isSample && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#252525]/55">Sample</span>
                      </>
                    )}
                    {act.cancelled && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold">Cancelled</span>
                      </>
                    )}
                  </div>

                  <h2 className="font-display text-xl text-[#252525] leading-snug">{act.name}</h2>
                  <p className="text-xs text-[#252525]/75 mt-2 line-clamp-2 leading-relaxed">
                    {act.description}
                  </p>

                  <div className="mt-4 space-y-1.5 text-xs text-[#252525]/70">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#254D3C] shrink-0" />
                      <span className="truncate">{act.venue}</span>
                    </div>
                    <div className="flex items-center gap-2 tabular-nums">
                      <Calendar className="w-3.5 h-3.5 text-[#254D3C] shrink-0" />
                      <span>
                        {act.date} · {act.time}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 tabular-nums">
                      <Users className="w-3.5 h-3.5 text-[#254D3C] shrink-0" />
                      <span>
                        Host: {act.organiserNickname} · {left} {left === 1 ? 'place' : 'places'} left
                      </span>
                    </div>
                  </div>

                  <div className="mt-auto pt-5 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedActivity(act)}
                      className="flex-1 py-2.5 px-4 rounded-lg bg-[#254D3C] text-[#FAF8F2] text-xs font-medium hover:bg-[#1D3E30] transition-colors"
                    >
                      {myReq
                        ? myReq.status === 'confirmed'
                          ? 'Confirmed · Details'
                          : myReq.status === 'approved'
                            ? 'Verify Contact'
                            : 'Pending · Details'
                        : act.cancelled
                          ? 'View Details'
                          : 'Request to join'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Activity Detail Modal */}
      <EditorialModal
        open={Boolean(selectedActivity)}
        title={selectedActivity?.name || ''}
        subtitle={
          selectedActivity
            ? `${selectedActivity.category} · ${selectedActivity.city} · ${selectedActivity.area}`
            : ''
        }
        onClose={() => setSelectedActivity(null)}
        maxWidth="max-w-2xl"
      >
        {selectedActivity && (
          <div className="space-y-5 text-sm">
            <p className="text-[#252525]/85 leading-relaxed">{selectedActivity.description}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#EDE6DA]/45 rounded-xl p-4 text-xs">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#254D3C] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#252525]">Public venue</p>
                  <p className="text-[#252525]/75">{selectedActivity.venue}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-[#254D3C] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#252525]">Date &amp; time</p>
                  <p className="text-[#252525]/75 tabular-nums">
                    {selectedActivity.date} at {selectedActivity.time}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Users className="w-4 h-4 text-[#254D3C] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#252525]">Organiser</p>
                  <p className="text-[#252525]/75">{selectedActivity.organiserNickname}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#254D3C] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#252525]">Group size</p>
                  <p className="text-[#252525]/75 tabular-nums">
                    Max {selectedActivity.maxGroupSize} · {getPlacesLeft(selectedActivity)} places left
                  </p>
                </div>
              </div>
            </div>

            {selectedActivity.itinerary && selectedActivity.itinerary.length > 0 && (
              <div>
                <h3 className="font-display text-lg text-[#254D3C] mb-2">Suggested Plan</h3>
                <ul className="space-y-1.5 text-xs text-[#252525]/80 list-disc pl-5">
                  {selectedActivity.itinerary.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Join Flow for Non-Organiser */}
            {!isOrganiser && !selectedActivity.cancelled && (
              <div className="border-t border-[#EDE6DA] pt-5 space-y-3">
                {!myRequestForSelected && (
                  <>
                    <label htmlFor="join-note" className="block text-xs font-medium text-[#252525]">
                      Short intro note for {selectedActivity.organiserNickname}
                    </label>
                    <textarea
                      id="join-note"
                      rows={2}
                      value={joinNote}
                      onChange={(e) => setJoinNote(e.target.value)}
                      placeholder="Say hi and share why you'd love to join!"
                      className="w-full px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm resize-none"
                    />
                    <button
                      type="button"
                      onClick={handleRequestJoin}
                      className="w-full py-2.5 rounded-lg bg-[#254D3C] text-[#FAF8F2] text-sm font-medium hover:bg-[#1D3E30]"
                    >
                      Request to join
                    </button>
                  </>
                )}

                {myRequestForSelected?.status === 'pending' && (
                  <div className="bg-[#EDE6DA]/60 rounded-xl p-4 space-y-3">
                    <p className="text-sm font-semibold text-[#782F40]">Status: Pending organiser approval</p>
                    <p className="text-xs text-[#252525]/75">
                      For this interactive demo, you can simulate the organiser approving your request to test the
                      contact verification step.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleApproveRequest(myRequestForSelected)}
                      className="px-4 py-2 rounded-lg bg-[#782F40] text-[#FAF8F2] text-xs font-medium"
                    >
                      Simulate Organiser Approval (Demo)
                    </button>
                  </div>
                )}

                {myRequestForSelected?.status === 'approved' && (
                  <div className="bg-[#EDE6DA]/70 border border-[#C6A76B] rounded-xl p-4 space-y-3">
                    <p className="text-sm font-semibold text-[#254D3C]">
                      Approved! Complete Contact Verification (Demo verification)
                    </p>
                    <p className="text-xs text-[#252525]/75">
                      Demo 6-digit code:{' '}
                      <strong className="font-mono text-[#782F40] text-sm tracking-widest">
                        {myRequestForSelected.verificationCode}
                      </strong>
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={verifyContact}
                        onChange={(e) => setVerifyContact(e.target.value)}
                        placeholder="Email or phone (demo)"
                        className="px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm"
                      />
                      <input
                        type="text"
                        value={verifyCodeInput}
                        onChange={(e) => setVerifyCodeInput(e.target.value)}
                        placeholder="Enter 6-digit code"
                        maxLength={6}
                        className="px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm font-mono tracking-widest"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleConfirmVerification(myRequestForSelected)}
                      className="px-4 py-2 rounded-lg bg-[#254D3C] text-[#FAF8F2] text-xs font-medium"
                    >
                      Verify &amp; Confirm Seat
                    </button>
                  </div>
                )}

                {myRequestForSelected?.status === 'confirmed' && (
                  <div className="bg-[#254D3C] text-[#FAF8F2] rounded-xl p-4">
                    <p className="font-semibold text-sm flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#C6A76B]" />
                      You’re confirmed for this meetup!
                    </p>
                    <p className="text-xs text-[#FAF8F2]/80 mt-1">
                      Verified (demo) · Meet at {selectedActivity.venue}.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Organiser Controls */}
            {isOrganiser && (
              <div className="border-t border-[#EDE6DA] pt-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg text-[#254D3C]">Manage Requests</h3>
                  {!selectedActivity.cancelled && (
                    <button
                      type="button"
                      onClick={() => handleCancelActivity(selectedActivity)}
                      className="text-xs text-[#782F40] hover:underline font-medium"
                    >
                      Cancel Activity
                    </button>
                  )}
                </div>
                {selectedActivityRequests.length === 0 ? (
                  <p className="text-xs text-[#252525]/60">No join requests yet.</p>
                ) : (
                  <div className="space-y-2">
                    {selectedActivityRequests.map((req) => (
                      <div
                        key={req.id}
                        className="flex items-center justify-between gap-3 bg-[#EDE6DA]/50 rounded-xl p-3 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-[#252525]">{req.requesterNickname}</p>
                          <p className="text-[#252525]/70">{req.note}</p>
                          <p className="text-[#782F40] font-medium capitalize mt-0.5">Status: {req.status}</p>
                        </div>
                        {req.status === 'pending' && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleApproveRequest(req)}
                              className="px-3 py-1.5 rounded-md bg-[#254D3C] text-[#FAF8F2] font-medium"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRejectRequest(req)}
                              className="px-3 py-1.5 rounded-md border border-[#D7CEC0] text-[#782F40] font-medium"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Report & Block footer */}
            {!isOrganiser && (
              <div className="border-t border-[#EDE6DA] pt-4 flex items-center gap-4 text-xs text-[#252525]/60">
                <button
                  type="button"
                  onClick={() => {
                    setReportTarget(selectedActivity);
                    setSelectedActivity(null);
                  }}
                  className="inline-flex items-center gap-1.5 hover:text-[#782F40] transition-colors"
                >
                  <Flag className="w-3.5 h-3.5" />
                  Report activity
                </button>
                <button
                  type="button"
                  onClick={() => {
                    confirm({
                      title: `Block ${selectedActivity.organiserNickname}?`,
                      message: 'Activities posted by this nickname will be hidden on your device.',
                      confirmLabel: 'Block Host',
                      destructive: true,
                      onConfirm: async () => {
                        await blockNickname(selectedActivity.organiserNickname);
                        setSelectedActivity(null);
                        toast(`Blocked ${selectedActivity.organiserNickname}.`, 'info');
                      },
                    });
                  }}
                  className="inline-flex items-center gap-1.5 hover:text-[#782F40] transition-colors"
                >
                  <Ban className="w-3.5 h-3.5" />
                  Block organiser
                </button>
              </div>
            )}
          </div>
        )}
      </EditorialModal>

      {/* Create Activity Modal with AI Planning Assistant */}
      <EditorialModal
        open={showCreate}
        title="Host an Activity"
        subtitle="Public venues only · Minimum group size 3"
        onClose={() => setShowCreate(false)}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleCreateActivity} className="space-y-4">
          {/* AI Activity Planning Assistant */}
          <div className="bg-[#EDE6DA]/60 rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#254D3C]">
              <Sparkles className="w-4 h-4 text-[#782F40]" />
              <span>AI Activity Planning Assistant</span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={ideaInput}
                onChange={(e) => setIdeaInput(e.target.value)}
                placeholder="e.g. Saturday morning heritage photo walk"
                className="flex-1 px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm"
              />
              <button
                type="button"
                onClick={handleAIAssist}
                disabled={aiAssisting}
                className="px-3.5 py-2 rounded-lg bg-[#782F40] text-[#FAF8F2] text-xs font-medium shrink-0 disabled:opacity-60"
              >
                {aiAssisting ? 'Drafting...' : 'Suggest Plan'}
              </button>
            </div>
            {aiDemoInfo?.isDemo && (
              <DemoModeBanner reason={aiDemoInfo.reason} providerLabel={aiDemoInfo.model} />
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="act-name" className="block text-xs font-medium text-[#252525] mb-1">
                Activity name
              </label>
              <input
                id="act-name"
                type="text"
                value={actName}
                onChange={(e) => setActName(e.target.value)}
                placeholder="Sunday Morning Filter Coffee & Books"
                className="w-full px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm"
                required
              />
            </div>

            <div>
              <label htmlFor="act-cat" className="block text-xs font-medium text-[#252525] mb-1">
                Category
              </label>
              <select
                id="act-cat"
                value={actCat}
                onChange={(e) => setActCat(e.target.value as ActivityCategory)}
                className="w-full px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="act-city" className="block text-xs font-medium text-[#252525] mb-1">
                City
              </label>
              <select
                id="act-city"
                value={actCity}
                onChange={(e) => setActCity(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm"
              >
                <option value="Madurai">Madurai</option>
                <option value="Chennai">Chennai</option>
                <option value="Bengaluru">Bengaluru</option>
              </select>
            </div>

            <div>
              <label htmlFor="act-area" className="block text-xs font-medium text-[#252525] mb-1">
                Area / Neighbourhood
              </label>
              <input
                id="act-area"
                type="text"
                value={actArea}
                onChange={(e) => setActArea(e.target.value)}
                placeholder="e.g. Besant Nagar / Indiranagar"
                className="w-full px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm"
                required
              />
            </div>

            <div>
              <label htmlFor="act-org" className="block text-xs font-medium text-[#252525] mb-1">
                Your organiser nickname
              </label>
              <input
                id="act-org"
                type="text"
                value={actOrgNick}
                onChange={(e) => setActOrgNick(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="act-venue" className="block text-xs font-medium text-[#252525] mb-1">
                Public meeting venue (do NOT enter a home address)
              </label>
              <input
                id="act-venue"
                type="text"
                value={actVenue}
                onChange={(e) => setActVenue(e.target.value)}
                placeholder="e.g. Bookstore Courtyard Entrance, Public Plaza"
                className="w-full px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm"
                required
              />
            </div>

            <div>
              <label htmlFor="act-date" className="block text-xs font-medium text-[#252525] mb-1">
                Date
              </label>
              <input
                id="act-date"
                type="date"
                value={actDate}
                onChange={(e) => setActDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="act-time" className="block text-xs font-medium text-[#252525] mb-1">
                  Time
                </label>
                <input
                  id="act-time"
                  type="text"
                  value={actTime}
                  onChange={(e) => setActTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm"
                  required
                />
              </div>
              <div>
                <label htmlFor="act-size" className="block text-xs font-medium text-[#252525] mb-1">
                  Max size (3+)
                </label>
                <input
                  id="act-size"
                  type="number"
                  min={3}
                  max={25}
                  value={actSize}
                  onChange={(e) => setActSize(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm tabular-nums"
                  required
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="act-desc" className="block text-xs font-medium text-[#252525] mb-1">
                Description
              </label>
              <textarea
                id="act-desc"
                rows={3}
                value={actDesc}
                onChange={(e) => setActDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#D7CEC0] bg-white text-sm resize-none"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-lg bg-[#254D3C] text-[#FAF8F2] text-sm font-medium hover:bg-[#1D3E30]"
          >
            Publish Public Activity
          </button>
        </form>
      </EditorialModal>

      {/* Report Modal */}
      <EditorialModal
        open={Boolean(reportTarget)}
        title="Report Activity"
        subtitle={reportTarget?.name}
        onClose={() => setReportTarget(null)}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSubmitReport} className="space-y-4">
          <textarea
            rows={3}
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            placeholder="Describe the safety or policy concern (e.g. private residence, spam, inappropriate conduct)."
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#D7CEC0] bg-white text-sm"
            required
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-[#782F40] text-[#FAF8F2] text-sm font-medium"
          >
            Submit Report
          </button>
        </form>
      </EditorialModal>
    </div>
  );
}
