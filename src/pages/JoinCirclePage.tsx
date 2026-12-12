import { useEffect, useState } from 'react';
import { ArrowRight, Lock, ShieldAlert, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { store } from '../services/data/store';
import { AVATAR_PRESETS, type Circle, type MemoryMedia } from '../services/data/types';
import { AvatarBadge } from '../components/AvatarBadge';
import { MediaImage } from '../components/MediaImage';
import { generateUUID } from '../utils/crypto';

export function JoinCirclePage({ circleId, token }: { circleId: string; token: string }) {
  const { guestSession, navigate, toast, updateGuestProfile, triggerRefresh } = useApp();
  const [status, setStatus] = useState<'checking' | 'invalid' | 'valid' | 'already-member'>('checking');
  const [circle, setCircle] = useState<Circle | null>(null);
  const [nickname, setNickname] = useState('');
  const [avatarPreset, setAvatarPreset] = useState<string>('forest');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      if (!guestSession) return;
      const foundCircle = await store.getCircle(circleId);
      const tokens = await store.getInviteTokens(circleId);
      const matched = tokens.find((t) => t.token === token && !t.revoked);

      if (!active) return;
      if (!foundCircle || !matched) {
        setStatus('invalid');
        return;
      }

      setCircle(foundCircle);
      const members = await store.getCircleMembers(circleId);
      const already = members.find((m) => m.guestSessionId === guestSession.id);
      if (already) {
        setStatus('already-member');
      } else {
        setStatus('valid');
      }
    })();
    return () => {
      active = false;
    };
  }, [circleId, token, guestSession]);

  useEffect(() => {
    return () => {
      if (avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl);
    };
  }, [avatarPreviewUrl]);

  const handleAvatarFile = (file: File | null) => {
    if (avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl);
    if (!file) {
      setAvatarFile(null);
      setAvatarPreviewUrl(null);
      return;
    }
    setAvatarFile(file);
    setAvatarPreviewUrl(URL.createObjectURL(file));
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestSession || !circle) return;
    const cleanName = nickname.trim();
    if (!cleanName) {
      setError('Please enter a nickname to join this circle.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      let avatarMediaId: string | undefined;
      if (avatarFile) {
        avatarMediaId = generateUUID();
        const media: MemoryMedia = {
          id: avatarMediaId,
          circleId: circle.id,
          kind: 'image',
          mimeType: avatarFile.type || 'image/jpeg',
          fileName: avatarFile.name,
          blob: avatarFile,
          createdAt: new Date().toISOString(),
        };
        await store.saveMedia(media);
      }

      await store.saveCircleMember({
        id: generateUUID(),
        circleId: circle.id,
        guestSessionId: guestSession.id,
        nickname: cleanName,
        avatarPreset,
        avatarMediaId,
        role: 'member',
        joinedAt: new Date().toISOString(),
      });
      await updateGuestProfile(cleanName, avatarPreset);
      triggerRefresh();
      toast(`Welcome to ${circle.name}, ${cleanName}!`, 'success');
      navigate(`/circles/${circle.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to join this circle.');
    } finally {
      setSubmitting(false);
    }
  };

  if (status === 'checking') {
    return (
      <div className="max-w-lg mx-auto px-4 py-24 text-center">
        <div className="w-8 h-8 border-2 border-[#254D3C] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-sm text-[#252525]/70">Validating invitation link...</p>
      </div>
    );
  }

  if (status === 'invalid') {
    return (
      <div className="max-w-lg mx-auto px-4 py-20">
        <div className="bg-[#FAF8F2] border border-[#EDE6DA] rounded-2xl p-8 sm:p-10 text-center shadow-xs">
          <div className="w-12 h-12 rounded-full bg-[#782F40]/10 text-[#782F40] flex items-center justify-center mx-auto mb-5">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="font-display text-3xl text-[#252525] mb-3">Invitation required</h1>
          <p className="text-sm text-[#252525]/75 leading-relaxed mb-6">
            This invitation link is invalid, expired, or has been revoked by the circle owner. Please ask them for a
            fresh link. Because circles are stored locally in each browser, invite links only resolve on the browser
            session that holds the circle data.
          </p>
          <button
            type="button"
            onClick={() => navigate('/circles')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#254D3C] text-[#FAF8F2] text-sm font-medium hover:bg-[#1C3C2E] transition-colors"
          >
            Go to My Circles <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  if (status === 'already-member' && circle) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20">
        <div className="bg-[#FAF8F2] border border-[#EDE6DA] rounded-2xl p-8 sm:p-10 text-center shadow-xs">
          <h1 className="font-display text-3xl text-[#254D3C] mb-3">You’re already in {circle.name}</h1>
          <p className="text-sm text-[#252525]/75 mb-6">
            Your guest session is already a member of this circle.
          </p>
          <button
            type="button"
            onClick={() => navigate(`/circles/${circle.id}`)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#254D3C] text-[#FAF8F2] text-sm font-medium hover:bg-[#1C3C2E] transition-colors"
          >
            Open Circle <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-12 sm:py-16">
      <div className="bg-[#FAF8F2] border border-[#EDE6DA] rounded-2xl overflow-hidden shadow-sm">
        {circle?.coverMediaId && (
          <div className="h-40 w-full overflow-hidden bg-[#EDE6DA]">
            <MediaImage
              mediaId={circle.coverMediaId}
              alt={circle.name}
              className="w-full h-full object-cover"
            />
          </div>
        )}
        <div className="p-6 sm:p-8">
          <p className="text-xs font-medium text-[#782F40] tracking-wide mb-2">
            Private Invitation · {circle?.type}
          </p>
          <h1 className="font-display text-3xl text-[#254D3C]">Join {circle?.name}</h1>
          {circle?.description && (
            <p className="text-sm text-[#252525]/75 mt-2 leading-relaxed">{circle.description}</p>
          )}

          <form onSubmit={handleJoin} className="mt-6 space-y-5">
            <div>
              <label htmlFor="join-nickname" className="block text-sm font-medium text-[#252525] mb-1.5">
                Your nickname
              </label>
              <input
                id="join-nickname"
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="e.g. Divya, Sam, Ragu"
                className="w-full px-4 py-2.5 rounded-lg border border-[#D7CEC0] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#254D3C]/30 focus:border-[#254D3C]"
                maxLength={40}
                required
              />
            </div>

            <div>
              <p className="text-sm font-medium text-[#252525] mb-2">Choose an avatar (optional)</p>
              <div className="flex items-center gap-4 mb-3">
                {avatarPreviewUrl ? (
                  <img
                    src={avatarPreviewUrl}
                    alt="Uploaded avatar preview"
                    className="w-14 h-14 rounded-full object-cover border border-[#D7CEC0]"
                  />
                ) : (
                  <AvatarBadge nickname={nickname || 'You'} preset={avatarPreset} size="xl" />
                )}
                <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#D7CEC0] text-[#252525]/80 hover:bg-[#EDE6DA]/60 cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => handleAvatarFile(e.target.files?.[0] || null)}
                  />
                </label>
                {avatarPreviewUrl && (
                  <button
                    type="button"
                    onClick={() => handleAvatarFile(null)}
                    className="text-xs text-[#782F40] hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {AVATAR_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      handleAvatarFile(null);
                      setAvatarPreset(p.id);
                    }}
                    className={`w-8 h-8 rounded-full border-2 transition-transform ${
                      !avatarFile && avatarPreset === p.id
                        ? 'border-[#252525] scale-110'
                        : 'border-transparent hover:scale-105'
                    }`}
                    style={{ backgroundColor: p.bg }}
                    aria-label={p.label}
                    title={p.label}
                  />
                ))}
              </div>
            </div>

            {error && (
              <p className="text-sm text-[#782F40] font-medium" role="alert">
                {error}
              </p>
            )}

            <div className="rounded-xl bg-[#EDE6DA]/60 p-3.5 flex items-start gap-2.5 text-xs text-[#252525]/75 leading-relaxed">
              <ShieldAlert className="w-4 h-4 text-[#782F40] mt-0.5 shrink-0" />
              <span>
                Nicknames do not verify identity. Your guest session is stored in this browser; clearing browser data or
                switching devices will disconnect you from this circle.
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-lg bg-[#254D3C] text-[#FAF8F2] text-sm font-medium hover:bg-[#1D3E30] disabled:opacity-60 transition-colors"
            >
              {submitting ? 'Joining circle...' : `Join ${circle?.name}`}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
