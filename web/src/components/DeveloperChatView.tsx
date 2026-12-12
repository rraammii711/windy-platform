import React, {useEffect, useRef, useState} from 'react';
import {Check, CheckCheck, ImagePlus, Send, X} from 'lucide-react';
import {useApp} from '../context/AppContext';
import type {ChatCategory, ChatMessage} from '../types/weather';
import developerAvatarImg from '../assets/images/developer_avatar_1795127102192.webp';

export const DeveloperChatView: React.FC = () => {
  const {lang, clientId, weather, liveChatMessages, setLiveChatMessages, clearUnreadChat} = useApp();

  const [text, setText] = useState('');
  const [category, setCategory] = useState<ChatCategory>('general');
  const [attachment, setAttachment] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    clearUnreadChat();
    const cityName = weather?.city.nameAr ?? 'اليمن';
    fetch(`/api/chat/messages?clientId=${encodeURIComponent(clientId)}&cityName=${encodeURIComponent(cityName)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.messages) {
          setLiveChatMessages(d.messages);
        }
      })
      .finally(() => setLoading(false));
  }, [clientId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({behavior: 'smooth'});
  }, [liveChatMessages]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.8 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachment(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if ((!trimmed && !attachment) || sending) return;

    setSending(true);
    const optimisticId = `temp-${Date.now()}`;
    const optimistic: ChatMessage = {
      id: optimisticId,
      conversationId: clientId,
      sender: 'user',
      text: trimmed || (lang === 'ar' ? 'صورة مرفقة' : 'Attached image'),
      category,
      attachmentUrl: attachment,
      status: 'sent',
      createdAt: new Date().toISOString(),
    };
    setLiveChatMessages((prev) => [...prev, optimistic]);
    setText('');
    const sentAttachment = attachment;
    setAttachment(null);

    try {
      const res = await fetch('/api/chat/messages', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          clientId,
          userName: lang === 'ar' ? `مستخدم (${weather?.city.nameAr ?? 'اليمن'})` : `User (${weather?.city.nameEn ?? 'Yemen'})`,
          cityName: weather?.city.nameAr ?? 'اليمن',
          text: optimistic.text,
          category,
          attachmentUrl: sentAttachment,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const saved: ChatMessage = data.message;
        setLiveChatMessages((prev) => {
          const withoutTemp = prev.filter((m) => m.id !== optimisticId && m.id !== saved.id);
          return [...withoutTemp, saved];
        });
      }
    } finally {
      setSending(false);
    }
  };

  const categories: Array<{id: ChatCategory; ar: string; en: string}> = [
    {id: 'general', ar: 'استفسار عام', en: 'General'},
    {id: 'suggestion', ar: 'اقتراح تطوير', en: 'Suggestion'},
    {id: 'weather_error', ar: 'خطأ في بيانات الطقس', en: 'Weather Data Error'},
    {id: 'bug', ar: 'بلاغ مشكلة تقنية', en: 'Technical Bug'},
  ];

  const renderStatus = (msg: ChatMessage) => {
    if (msg.sender !== 'user') return null;
    if (msg.status === 'read') {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] text-sky-100">
          <CheckCheck className="w-3.5 h-3.5" />
          <span>{lang === 'ar' ? 'تمت القراءة' : 'Read'}</span>
        </span>
      );
    }
    if (msg.status === 'delivered') {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] text-sky-100/90">
          <CheckCheck className="w-3.5 h-3.5 opacity-80" />
          <span>{lang === 'ar' ? 'تم الاستلام' : 'Delivered'}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[10px] text-sky-100/80">
        <Check className="w-3.5 h-3.5" />
        <span>{lang === 'ar' ? 'تم الإرسال' : 'Sent'}</span>
      </span>
    );
  };

  return (
    <div className="app-card rounded-3xl flex flex-col min-h-[620px] max-h-[80vh] overflow-hidden">
      {/* Chat Header */}
      <div className="px-6 py-4 border-b border-slate-100 dark:border-white/10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img
            src={developerAvatarImg}
            alt={lang === 'ar' ? 'مطور طقس اليمن' : 'Yemen Weather Developer'}
            referrerPolicy="no-referrer"
            className="w-11 h-11 rounded-2xl object-cover border border-sky-200 dark:border-sky-300/25"
          />
          <div>
            <h1 className="text-base font-extrabold text-[#0B234A] dark:text-white">
              {lang === 'ar' ? 'تواصل مع المطور — الدعم المباشر' : 'Chat with Developer'}
            </h1>
            <p className="text-xs text-slate-600 dark:text-sky-100/75">
              {lang === 'ar'
                ? 'أرسل اقتراحاتك، بلاغات الطقس، أو الصور وتابع الرد الفوري'
                : 'Send suggestions, weather error reports, or screenshots with real-time replies'}
            </p>
          </div>
        </div>
      </div>

      {/* Category Selector */}
      <div className="px-6 py-2.5 bg-sky-50/70 dark:bg-[#071630]/65 border-b border-slate-100 dark:border-white/10 flex items-center gap-2 overflow-x-auto no-scrollbar">
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCategory(c.id)}
            className={`min-h-[38px] px-3.5 py-1 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all border ${
              category === c.id
                ? 'bg-[#0B234A] dark:bg-sky-500 border-[#0B234A] dark:border-sky-400 text-white shadow-xs'
                : 'bg-white/90 dark:bg-white/8 border-slate-200 dark:border-sky-300/18 text-slate-700 dark:text-sky-100 hover:border-sky-400/50'
            }`}
          >
            {lang === 'ar' ? c.ar : c.en}
          </button>
        ))}
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {loading && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {lang === 'ar' ? 'جارٍ تحميل المحادثة...' : 'Loading conversation...'}
          </p>
        )}

        {liveChatMessages.map((msg) => {
          const isUser = msg.sender === 'user';
          const catObj = categories.find((c) => c.id === msg.category);
          return (
            <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] md:max-w-[70%] rounded-2xl px-4 py-3 text-sm space-y-2 ${
                  isUser
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                }`}
              >
                {isUser && catObj && msg.category !== 'general' && (
                  <p className="text-[11px] font-bold text-sky-100 opacity-90">
                    {lang === 'ar' ? catObj.ar : catObj.en}
                  </p>
                )}

                {msg.attachmentUrl && (
                  <img
                    src={msg.attachmentUrl}
                    alt="Attachment"
                    referrerPolicy="no-referrer"
                    className="max-h-56 rounded-xl object-cover border border-white/20"
                  />
                )}

                <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>

                <div className="flex items-center justify-between gap-2 pt-1 text-[10px] opacity-80 font-mono-tabular">
                  <span>
                    {new Date(msg.createdAt).toLocaleString(lang === 'ar' ? 'ar-YE' : 'en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                  {renderStatus(msg)}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      {/* Attachment Preview */}
      {attachment && (
        <div className="px-5 py-2 bg-sky-50 dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={attachment} alt="Preview" className="w-12 h-12 rounded-lg object-cover" />
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              {lang === 'ar' ? 'صورة جاهزة للإرسال' : 'Image ready to send'}
            </span>
          </div>
          <button
            type="button"
            aria-label={lang === 'ar' ? 'إزالة الصورة' : 'Remove image'}
            onClick={() => setAttachment(null)}
            className="p-2 text-slate-500 hover:text-red-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={handleSend}
        className="p-4 border-t border-slate-100 dark:border-white/10 bg-white/80 dark:bg-[#071630]/85 flex items-center gap-2"
      >
        <label
          aria-label={lang === 'ar' ? 'إرفاق صورة' : 'Attach image'}
          className="app-btn-secondary min-h-[46px] min-w-[46px] px-0 cursor-pointer shrink-0"
        >
          <ImagePlus className="w-5 h-5" />
          <input type="file" accept="image/*" onChange={handleFileChange} className="sr-only" />
        </label>

        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={
            lang === 'ar' ? 'اكتب رسالتك أو بلاغك للمطور...' : 'Write your message or report to the developer...'
          }
          className="flex-1 min-h-[46px] px-4 rounded-xl border border-slate-200 dark:border-sky-300/20 bg-slate-50/95 dark:bg-[#0A1E3D] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
        />

        <button
          type="submit"
          disabled={sending || (!text.trim() && !attachment)}
          aria-label={lang === 'ar' ? 'إرسال الرسالة' : 'Send message'}
          className="app-btn-primary min-h-[46px] px-5 text-sm disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">{lang === 'ar' ? 'إرسال' : 'Send'}</span>
        </button>
      </form>
    </div>
  );
};
