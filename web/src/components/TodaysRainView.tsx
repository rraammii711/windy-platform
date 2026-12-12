import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {useApp} from '../context/AppContext';
import type {RainPost} from '../types/weather';
import {hapticImpactLight, hapticImpactMedium} from '../utils/haptics';
import {TodaysRainFeedScreen} from './TodaysRainFeedScreen';
import {TodaysRainPublishScreen} from './TodaysRainPublishScreen';

type RainScreenMode = 'feed' | 'publish';

const MAX_MEDIA_BYTES = 30 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/ogg',
]);

function inferContentType(file: File): string {
  if (file.type && ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
    return file.type.toLowerCase();
  }
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const map: Record<string, string> = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    gif: 'image/gif',
    mp4: 'video/mp4',
    webm: 'video/webm',
    mov: 'video/quicktime',
    ogv: 'video/ogg',
  };
  return map[ext] || file.type || '';
}

export const TodaysRainView: React.FC = () => {
  const {
    lang,
    cities,
    weather,
    clientId,
    rainPosts,
    setRainPosts,
    refreshRainPosts,
  } = useApp();

  const [screen, setScreen] = useState<RainScreenMode>('feed');

  const defaultCityName = useMemo(() => {
    if (weather?.city) {
      return lang === 'ar' ? weather.city.nameAr : weather.city.nameEn;
    }
    return lang === 'ar' ? 'اليمن' : 'Yemen';
  }, [weather, lang]);

  const [authorName, setAuthorName] = useState<string>(
    () => localStorage.getItem('sama_rain_author') || '',
  );
  const [cityName, setCityName] = useState<string>(defaultCityName);
  const [caption, setCaption] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewMediaType, setPreviewMediaType] = useState<'image' | 'video' | null>(null);

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [publishedBannerMsg, setPublishedBannerMsg] = useState<string | null>(null);
  const [highlightedPostId, setHighlightedPostId] = useState<string | null>(null);

  const [likedIds, setLikedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('sama_rain_liked');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    setCityName((prev) => (prev ? prev : defaultCityName));
  }, [defaultCityName]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const switchScreen = useCallback((next: RainScreenMode) => {
    setScreen(next);
    setErrorMsg(null);
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  const applySelectedFile = useCallback(
    (file: File | undefined) => {
      setErrorMsg(null);
      if (!file) return;

      const contentType = inferContentType(file);
      if (!ALLOWED_MIME_TYPES.has(contentType)) {
        setErrorMsg(
          lang === 'ar'
            ? 'صيغة الملف غير مدعومة. يرجى اختيار صورة (JPG/PNG/WebP) أو فيديو (MP4/WebM/MOV).'
            : 'Unsupported file format. Please choose an image (JPG/PNG/WebP) or video (MP4/WebM/MOV).',
        );
        return;
      }

      if (file.size > MAX_MEDIA_BYTES) {
        setErrorMsg(
          lang === 'ar'
            ? 'حجم الملف يتجاوز 30 ميجابايت. يرجى اختيار صورة أو فيديو أصغر حجماً.'
            : 'File exceeds the 30 MB limit. Please select a smaller photo or video.',
        );
        return;
      }

      if (previewUrl) URL.revokeObjectURL(previewUrl);
      const objUrl = URL.createObjectURL(file);
      setSelectedFile(file);
      setPreviewUrl(objUrl);
      setPreviewMediaType(contentType.startsWith('video/') ? 'video' : 'image');
    },
    [lang, previewUrl],
  );

  const clearSelectedFile = useCallback(() => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setPreviewMediaType(null);
  }, [previewUrl]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!selectedFile) {
      setErrorMsg(
        lang === 'ar'
          ? 'اختر صورة أو مقطع فيديو للأمطار أولاً قبل النشر.'
          : 'Please choose a rainfall photo or video before publishing.',
      );
      return;
    }

    const contentType = inferContentType(selectedFile);
    if (!ALLOWED_MIME_TYPES.has(contentType)) {
      setErrorMsg(lang === 'ar' ? 'صيغة الملف غير مدعومة.' : 'Unsupported media format.');
      return;
    }

    setSubmitting(true);
    try {
      const uploadRes = await fetch('/api/rain-posts/media', {
        method: 'POST',
        headers: {
          'Content-Type': contentType,
        },
        body: selectedFile,
      });

      const uploadData = await uploadRes.json().catch(() => ({}));
      if (!uploadRes.ok || !uploadData.mediaUrl) {
        throw new Error(
          uploadData.error ||
            (lang === 'ar' ? 'تعذر رفع الملف إلى الخادم.' : 'Failed to upload media file.'),
        );
      }

      const trimmedAuthor = authorName.trim();
      if (trimmedAuthor) {
        localStorage.setItem('sama_rain_author', trimmedAuthor);
      }

      const postRes = await fetch('/api/rain-posts', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          clientId,
          authorName:
            trimmedAuthor || (lang === 'ar' ? 'راصد طقس اليمن' : 'Yemen Weather Observer'),
          cityName: cityName.trim() || defaultCityName,
          caption: caption.trim(),
          mediaType: uploadData.mediaType,
          mediaUrl: uploadData.mediaUrl,
        }),
      });

      const postData = await postRes.json().catch(() => ({}));
      if (!postRes.ok || !postData.post) {
        throw new Error(
          postData.error || (lang === 'ar' ? 'تعذر نشر المشاركة.' : 'Failed to publish post.'),
        );
      }

      const created = postData.post as RainPost;
      setRainPosts((prev) => (prev.some((p) => p.id === created.id) ? prev : [created, ...prev]));
      setCaption('');
      clearSelectedFile();
      setHighlightedPostId(created.id);
      setPublishedBannerMsg(
        lang === 'ar'
          ? 'تم نشر مشاركتك في «أمطار اليوم» بنجاح ويراها الجميع الآن!'
          : 'Your rainfall post is now live for everyone to see!',
      );
      setScreen('feed');
      window.scrollTo({top: 0, behavior: 'smooth'});
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : lang === 'ar'
            ? 'حدث خطأ أثناء النشر.'
            : 'Error publishing post.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleLike = async (postId: string) => {
    hapticImpactLight();
    try {
      const res = await fetch(`/api/rain-posts/${encodeURIComponent(postId)}/like`, {
        method: 'POST',
      });
      if (!res.ok) return;
      const data = await res.json();
      setRainPosts((prev) =>
        prev.map((p) => (p.id === postId ? {...p, likesCount: data.likesCount} : p)),
      );
      setLikedIds((prev) => {
        if (prev.includes(postId)) return prev;
        const next = [...prev, postId];
        localStorage.setItem('sama_rain_liked', JSON.stringify(next));
        return next;
      });
    } catch {
      // ignore transient network errors
    }
  };

  const handleDelete = async (postId: string) => {
    hapticImpactMedium();
    try {
      const res = await fetch(
        `/api/rain-posts/${encodeURIComponent(postId)}?clientId=${encodeURIComponent(clientId)}`,
        {method: 'DELETE'},
      );
      if (res.ok) {
        setRainPosts((prev) => prev.filter((p) => p.id !== postId));
      }
    } catch {
      // ignore transient network errors
    }
  };

  const handleManualRefresh = async () => {
    setRefreshing(true);
    await refreshRainPosts();
    setRefreshing(false);
  };

  const quickCitySuggestions = useMemo(() => {
    const priorityIds = ['sanaa', 'aden', 'taiz', 'ibb', 'al-hudaydah', 'mukalla', 'dhamar', 'marib'];
    const prioritized = priorityIds
      .map((id) => cities.find((c) => c.id === id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
    if (prioritized.length >= 6) return prioritized;
    return cities.filter((c) => c.isYemen).slice(0, 8);
  }, [cities]);

  return (
    <div key={screen} className="animate-view-enter">
      {screen === 'feed' ? (
        <TodaysRainFeedScreen
          lang={lang}
          weather={weather}
          clientId={clientId}
          rainPosts={rainPosts}
          likedIds={likedIds}
          refreshing={refreshing}
          publishedBannerMsg={publishedBannerMsg}
          highlightedPostId={highlightedPostId}
          onDismissPublishedBanner={() => setPublishedBannerMsg(null)}
          onOpenPublishScreen={() => switchScreen('publish')}
          onRefresh={handleManualRefresh}
          onLike={handleLike}
          onDelete={handleDelete}
        />
      ) : (
        <TodaysRainPublishScreen
          lang={lang}
          cities={cities}
          quickCitySuggestions={quickCitySuggestions}
          authorName={authorName}
          setAuthorName={setAuthorName}
          cityName={cityName}
          setCityName={setCityName}
          caption={caption}
          setCaption={setCaption}
          selectedFile={selectedFile}
          previewUrl={previewUrl}
          previewMediaType={previewMediaType}
          onFileSelected={applySelectedFile}
          onClearFile={clearSelectedFile}
          onSubmit={handlePublish}
          onBackToFeed={() => switchScreen('feed')}
          submitting={submitting}
          errorMsg={errorMsg}
        />
      )}
    </div>
  );
};
