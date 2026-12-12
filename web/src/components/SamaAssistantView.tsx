import React, {useState} from 'react';
import {ArrowLeft, ArrowRight, Bot, Send, Sparkles} from 'lucide-react';
import {useApp} from '../context/AppContext';
import {hapticImpactLight} from '../utils/haptics';

interface AiTurn {
  id: string;
  role: 'user' | 'assistant' | 'error';
  text: string;
  referencedCities?: string[];
}

export const SamaAssistantView: React.FC = () => {
  const {lang, weather, customCoords, setActiveTab} = useApp();

  const [turns, setTurns] = useState<AiTurn[]>([
    {
      id: 'welcome-ai',
      role: 'assistant',
      text:
        lang === 'ar'
          ? 'أهلاً بك! أنا «مساعد اليمن» للطقس والملاحة البحرية في كافة محافظات اليمن والعالم. أعتمد فقط على قراءات الطقس الفعلية والمحدثة. اسألني أي سؤال!'
          : 'Hello! I am Yemen Weather Assistant, grounded exclusively in live meteorological and marine telemetry. Ask me anything about today’s weather!',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const suggestionsAr = [
    'هل ستمطر اليوم في صنعاء أو تعز؟',
    'كيف ستكون الأجواء غداً في عدن والمكلا؟',
    'هل الرياح مناسبة للصيد في السواحل اليمنية؟',
    'هل توجد تحذيرات جوية في محافظات اليمن؟',
    'ما أفضل وقت للخروج اليوم؟',
  ];

  const suggestionsEn = [
    "Will it rain today in Sana'a or Taiz?",
    'How will the weather be tomorrow in Aden and Al-Mukalla?',
    'Are winds safe for fishing along Yemeni coasts?',
    'Are there any weather warnings across Yemen?',
    'What is the best time to go out today?',
  ];

  const suggestions = lang === 'ar' ? suggestionsAr : suggestionsEn;
  const BackIcon = lang === 'ar' ? ArrowRight : ArrowLeft;

  const sendQuestion = async (questionText: string) => {
    const q = questionText.trim();
    if (!q || loading) return;

    hapticImpactLight();
    const userTurn: AiTurn = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: q,
    };
    setTurns((prev) => [...prev, userTurn]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/assistant/ask', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          question: q,
          cityId: weather?.city.id,
          lat: customCoords?.lat,
          lon: customCoords?.lon,
          lang,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTurns((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'error',
            text: data.error || (lang === 'ar' ? 'تعذر الاتصال بمساعد اليمن.' : 'Unable to reach Yemen Weather Assistant.'),
          },
        ]);
        return;
      }

      setTurns((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.answer,
          referencedCities: data.referencedCities,
        },
      ]);
    } catch {
      setTurns((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'error',
          text: lang === 'ar' ? 'تعذر الاتصال بالخادم.' : 'Network error connecting to assistant.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      data-testid="sama-assistant-fullscreen"
      className="fixed inset-0 z-[75] flex flex-col bg-gradient-to-b from-[#040814] via-[#081022] to-[#03060F] text-slate-100 overflow-hidden"
    >
      {/* Subtle Ambient Top Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 inset-x-0 h-64 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.16),transparent_70%)]"
      />

      {/* Full-Screen Dark Header */}
      <header className="relative z-10 w-full border-b border-white/10 bg-[#050B18]/90 backdrop-blur-xl pt-[max(0.75rem,env(safe-area-inset-top,0px))]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              data-testid="assistant-close-btn"
              onClick={() => {
                hapticImpactLight();
                setActiveTab('home');
              }}
              aria-label={lang === 'ar' ? 'العودة للرئيسية' : 'Back to Home'}
              className="min-h-[40px] px-2.5 sm:px-3 rounded-2xl bg-white/8 hover:bg-white/14 border border-white/15 text-slate-100 inline-flex items-center gap-1.5 text-xs font-extrabold transition-colors shrink-0"
            >
              <BackIcon className="w-4 h-4 text-sky-300" />
              <span>{lang === 'ar' ? 'رجوع' : 'Back'}</span>
            </button>

            <div className="hidden sm:flex w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-500/25 to-cyan-500/15 border border-sky-400/35 text-cyan-300 items-center justify-center shrink-0 shadow-[0_0_18px_rgba(56,189,248,0.2)]">
              <Bot className="w-5 h-5" />
            </div>

            <div className="min-w-0">
              <h1 className="text-[15px] sm:text-lg font-extrabold text-white truncate">
                {lang === 'ar' ? 'مساعد اليمن الذكي للطقس' : 'Yemen Smart Weather Assistant'}
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                {lang === 'ar'
                  ? `إجابات مبنية على البيانات المباشرة لـ ${weather?.city.nameAr ?? 'اليمن'}`
                  : `Grounded in live telemetry for ${weather?.city.nameEn ?? 'Yemen'}`}
              </p>
            </div>
          </div>

          <span
            dir="ltr"
            className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 border border-sky-400/30 px-2.5 py-1 text-[11px] font-black tracking-wider text-cyan-300 shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI</span>
          </span>
        </div>
      </header>

      {/* Suggested Prompts */}
      <div className="relative z-10 w-full border-b border-white/10 bg-[#070F20]/85 shrink-0">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => sendQuestion(s)}
              className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/12 border border-white/12 text-xs font-semibold text-sky-200 whitespace-nowrap shrink-0 transition-colors"
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Conversation Feed */}
      <div className="relative z-10 flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5 space-y-4">
          {turns.map((turn) => (
            <div
              key={turn.id}
              className={`flex ${turn.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] md:max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                  turn.role === 'user'
                    ? 'bg-gradient-to-br from-sky-500 to-cyan-600 text-white shadow-[0_6px_18px_rgba(14,165,233,0.28)]'
                    : turn.role === 'error'
                      ? 'bg-red-950/75 text-red-200 border border-red-500/35'
                      : 'bg-[#0E182D] border border-white/10 text-slate-100 shadow-sm'
                }`}
              >
                <p>{turn.text}</p>
                {turn.referencedCities && turn.referencedCities.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-white/10 text-[11px] text-slate-400">
                    {lang === 'ar' ? 'المصدر الحي:' : 'Live telemetry:'} {turn.referencedCities.join(' · ')}
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="rounded-2xl bg-[#0E182D] border border-white/10 px-4 py-3 text-xs font-semibold text-sky-200/80">
                {lang === 'ar' ? 'جارٍ تحليل بيانات الطقس المباشرة...' : 'Analyzing live meteorological telemetry...'}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Dark Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendQuestion(input);
        }}
        className="relative z-10 w-full border-t border-white/10 bg-[#050B18]/95 backdrop-blur-xl pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] shrink-0"
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-3 flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              lang === 'ar' ? 'اسأل مساعد اليمن عن الطقس أو الصيد أو التنبيهات...' : 'Ask Yemen Weather Assistant about weather or marine safety...'
            }
            className="flex-1 min-h-[48px] px-4 rounded-xl border border-white/15 bg-[#0C162B] text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label={lang === 'ar' ? 'إرسال' : 'Send'}
            className="min-h-[48px] px-5 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-500 hover:brightness-110 text-white text-sm font-bold inline-flex items-center gap-2 disabled:opacity-45 transition-all"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">{lang === 'ar' ? 'إرسال' : 'Send'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
