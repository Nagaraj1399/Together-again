import { useState } from 'react';
import { ImagePlus, Mic, Trash2 } from 'lucide-react';
import { EditorialModal } from './Feedback';
import { store } from '../services/data/store';
import type { Memory, MemoryMedia } from '../services/data/types';
import { generateUUID } from '../utils/crypto';

interface UploadItem {
  id: string;
  file: File;
  progress: number;
  previewUrl: string;
}

export function AddMemoryModal({
  open,
  onClose,
  circleId,
  authorSessionId,
  authorNickname,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  circleId: string;
  authorSessionId: string;
  authorNickname: string;
  onSaved: (memory: Memory) => void;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [story, setStory] = useState('');
  const [memoryDate, setMemoryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [voiceFile, setVoiceFile] = useState<File | null>(null);
  const [voicePreviewUrl, setVoicePreviewUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handlePhotoFiles = (fileList: FileList | null) => {
    if (!fileList) return;
    const incoming = Array.from(fileList).slice(0, 8 - uploads.length);
    const items: UploadItem[] = incoming.map((file) => ({
      id: generateUUID(),
      file,
      progress: 15,
      previewUrl: URL.createObjectURL(file),
    }));
    setUploads((prev) => [...prev, ...items]);

    // Smooth visual progress while preparing Blobs for IndexedDB
    items.forEach((item) => {
      let current = 15;
      const timer = window.setInterval(() => {
        current = Math.min(100, current + 28);
        setUploads((prev) =>
          prev.map((u) => (u.id === item.id ? { ...u, progress: current } : u)),
        );
        if (current >= 100) window.clearInterval(timer);
      }, 120);
    });
  };

  const removeUpload = (id: string) => {
    setUploads((prev) => {
      const target = prev.find((u) => u.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((u) => u.id !== id);
    });
  };

  const handleVoiceChange = (file: File | null) => {
    if (voicePreviewUrl) URL.revokeObjectURL(voicePreviewUrl);
    if (!file) {
      setVoiceFile(null);
      setVoicePreviewUrl(null);
      return;
    }
    setVoiceFile(file);
    setVoicePreviewUrl(URL.createObjectURL(file));
  };

  const resetForm = () => {
    uploads.forEach((u) => URL.revokeObjectURL(u.previewUrl));
    if (voicePreviewUrl) URL.revokeObjectURL(voicePreviewUrl);
    setTitle('');
    setDescription('');
    setStory('');
    setMemoryDate(new Date().toISOString().slice(0, 10));
    setUploads([]);
    setVoiceFile(null);
    setVoicePreviewUrl(null);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please add a short title for this memory.');
      return;
    }
    if (!story.trim() && !description.trim() && uploads.length === 0 && !voiceFile) {
      setError('Please add a photo, story, description, or voice note.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const mediaIds: string[] = [];
      for (const item of uploads) {
        const mediaId = generateUUID();
        const media: MemoryMedia = {
          id: mediaId,
          circleId,
          kind: 'image',
          mimeType: item.file.type || 'image/jpeg',
          fileName: item.file.name,
          blob: item.file,
          createdAt: new Date().toISOString(),
        };
        await store.saveMedia(media);
        mediaIds.push(mediaId);
      }

      let voiceNoteMediaId: string | undefined;
      if (voiceFile) {
        voiceNoteMediaId = generateUUID();
        const audioMedia: MemoryMedia = {
          id: voiceNoteMediaId,
          circleId,
          kind: 'audio',
          mimeType: voiceFile.type || 'audio/mpeg',
          fileName: voiceFile.name,
          blob: voiceFile,
          createdAt: new Date().toISOString(),
        };
        await store.saveMedia(audioMedia);
      }

      const memory: Memory = {
        id: generateUUID(),
        circleId,
        authorSessionId,
        authorNickname,
        title: title.trim(),
        description: description.trim(),
        story: story.trim(),
        memoryDate,
        mediaIds,
        voiceNoteMediaId,
        createdAt: new Date().toISOString(),
      };
      await store.saveMemory(memory);
      resetForm();
      onSaved(memory);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save memory to local storage.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <EditorialModal
      open={open}
      title="Add a Memory"
      subtitle={`Posting as ${authorNickname} · Stored privately as local Blobs in IndexedDB`}
      onClose={() => {
        if (!saving) onClose();
      }}
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="mem-title" className="block text-sm font-medium text-[#252525] mb-1">
              Memory title
            </label>
            <input
              id="mem-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Rainy Day Tea Break"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#D7CEC0] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#254D3C]/30 focus:border-[#254D3C]"
              required
            />
          </div>
          <div>
            <label htmlFor="mem-date" className="block text-sm font-medium text-[#252525] mb-1">
              Date
            </label>
            <input
              id="mem-date"
              type="date"
              value={memoryDate}
              onChange={(e) => setMemoryDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#D7CEC0] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#254D3C]/30 focus:border-[#254D3C]"
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="mem-desc" className="block text-sm font-medium text-[#252525] mb-1">
            Short description
          </label>
          <input
            id="mem-desc"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="One line capturing the mood or moment"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#D7CEC0] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#254D3C]/30 focus:border-[#254D3C]"
          />
        </div>

        <div>
          <label htmlFor="mem-story" className="block text-sm font-medium text-[#252525] mb-1">
            The story
          </label>
          <textarea
            id="mem-story"
            rows={4}
            value={story}
            onChange={(e) => setStory(e.target.value)}
            placeholder="What happened, who was there, and why do you still smile about it?"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#D7CEC0] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#254D3C]/30 focus:border-[#254D3C] resize-y"
          />
        </div>

        {/* Multi-photo upload with progress bars */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-sm font-medium text-[#252525]">Photos (up to 8)</span>
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#254D3C] hover:underline cursor-pointer">
              <ImagePlus className="w-4 h-4" />
              <span>Add photos</span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={(e) => handlePhotoFiles(e.target.files)}
              />
            </label>
          </div>

          {uploads.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {uploads.map((item) => (
                <div key={item.id} className="relative group rounded-xl overflow-hidden bg-[#EDE6DA] aspect-square">
                  <img
                    src={item.previewUrl}
                    alt={item.file.name}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeUpload(item.id)}
                    aria-label={`Remove ${item.file.name}`}
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#252525]/75 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <div className="absolute bottom-0 left-0 right-0 bg-[#252525]/50 p-1">
                    <div className="h-1 bg-white/30 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#C6A76B] transition-all duration-150"
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <label className="flex flex-col items-center justify-center border border-dashed border-[#C6A76B] bg-[#EDE6DA]/30 rounded-xl py-6 px-4 cursor-pointer hover:bg-[#EDE6DA]/55 transition-colors">
              <ImagePlus className="w-5 h-5 text-[#254D3C] mb-1.5" />
              <span className="text-xs text-[#252525]/75">Select one or more photos from your device</span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={(e) => handlePhotoFiles(e.target.files)}
              />
            </label>
          )}
        </div>

        {/* Voice note upload */}
        <div>
          <span className="block text-sm font-medium text-[#252525] mb-1.5">Voice note (optional)</span>
          {voicePreviewUrl ? (
            <div className="flex items-center gap-3 bg-[#EDE6DA]/50 rounded-xl p-3">
              <audio controls src={voicePreviewUrl} className="flex-1 h-8" />
              <button
                type="button"
                onClick={() => handleVoiceChange(null)}
                className="text-xs text-[#782F40] hover:underline shrink-0"
              >
                Remove
              </button>
            </div>
          ) : (
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#D7CEC0] text-xs font-medium text-[#252525]/80 hover:bg-[#EDE6DA]/60 cursor-pointer transition-colors">
              <Mic className="w-4 h-4 text-[#782F40]" />
              <span>Upload audio clip (.mp3, .m4a, .wav, .webm)</span>
              <input
                type="file"
                accept="audio/*"
                className="sr-only"
                onChange={(e) => handleVoiceChange(e.target.files?.[0] || null)}
              />
            </label>
          )}
        </div>

        {error && (
          <p className="text-sm text-[#782F40] font-medium" role="alert">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-sm font-medium text-[#252525]/75 rounded-lg border border-[#D7CEC0] hover:bg-[#EDE6DA]/50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 text-sm font-medium bg-[#254D3C] text-[#FAF8F2] rounded-lg hover:bg-[#1D3E30] disabled:opacity-60 transition-colors"
          >
            {saving ? 'Saving memory...' : 'Save Memory'}
          </button>
        </div>
      </form>
    </EditorialModal>
  );
}
