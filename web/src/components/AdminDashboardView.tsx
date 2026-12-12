import React, {useEffect, useState} from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  FileText,
  Lock,
  LogOut,
  MapPin,
  MessageSquare,
  Send,
  Settings,
  Trash2,
} from 'lucide-react';
import {useApp} from '../context/AppContext';
import type {
  AdminOverview,
  ChatMessage,
  City,
  ConversationSummary,
  WeatherAlert,
  WeatherReport,
  WeatherSourceId,
} from '../types/weather';

type AdminSection = 'chats' | 'alerts' | 'cities' | 'reports' | 'broadcast' | 'settings';

export const AdminDashboardView: React.FC = () => {
  const {
    lang,
    refreshCities,
    refreshSourceConfig,
    refreshWeather,
    cities,
    adminToken: token,
    setAdminSessionToken,
    logoutAdmin,
  } = useApp();
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [needsSetup, setNeedsSetup] = useState<boolean>(false);
  const [statusLoading, setStatusLoading] = useState<boolean>(true);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [section, setSection] = useState<AdminSection>('chats');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [convMessages, setConvMessages] = useState<ChatMessage[]>([]);
  const [replyText, setReplyText] = useState('');

  // Alerts, reports forms
  const [alerts, setAlerts] = useState<WeatherAlert[]>([]);
  const [reports, setReports] = useState<WeatherReport[]>([]);
  const [alertTitleAr, setAlertTitleAr] = useState('');
  const [alertDescAr, setAlertDescAr] = useState('');
  const [alertRegionAr, setAlertRegionAr] = useState('محافظات اليمن');
  const [alertSeverity, setAlertSeverity] = useState<WeatherAlert['severity']>('warning');

  const [repTitleAr, setRepTitleAr] = useState('');
  const [repSummaryAr, setRepSummaryAr] = useState('');

  const [cityNameAr, setCityNameAr] = useState('');
  const [cityNameEn, setCityNameEn] = useState('');
  const [cityLat, setCityLat] = useState('14.6');
  const [cityLon, setCityLon] = useState('49.2');

  const [bcastTitleAr, setBcastTitleAr] = useState('');
  const [bcastBodyAr, setBcastBodyAr] = useState('');
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  const [dsPrimaryProvider, setDsPrimaryProvider] = useState<WeatherSourceId>('open-meteo');
  const [dsEcmwfEnabled, setDsEcmwfEnabled] = useState(true);
  const [dsNoaaGfsEnabled, setDsNoaaGfsEnabled] = useState(true);
  const [dsRainViewerEnabled, setDsRainViewerEnabled] = useState(true);
  const [dsNasaGibsEnabled, setDsNasaGibsEnabled] = useState(true);
  const [dsRefreshIntervalMin, setDsRefreshIntervalMin] = useState(15);
  const [savingSources, setSavingSources] = useState(false);

  const authHeaders = (t: string) => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${t}`,
  });

  const loadAdminData = async (t: string) => {
    const [ovRes, convRes, alRes, repRes] = await Promise.all([
      fetch('/api/admin/overview', {headers: {Authorization: `Bearer ${t}`}}),
      fetch('/api/admin/conversations', {headers: {Authorization: `Bearer ${t}`}}),
      fetch('/api/alerts'),
      fetch('/api/reports'),
    ]);
    if (ovRes.status === 401) {
      setAdminSessionToken(null);
      return;
    }
    if (ovRes.ok) {
      const ov = (await ovRes.json()) as AdminOverview;
      setOverview(ov);
      setDsPrimaryProvider(ov.dataSources.primaryProvider || 'open-meteo');
      setDsEcmwfEnabled(ov.dataSources.ecmwfEnabled);
      setDsNoaaGfsEnabled(ov.dataSources.noaaGfsEnabled);
      setDsRainViewerEnabled(ov.dataSources.rainViewerEnabled);
      setDsNasaGibsEnabled(ov.dataSources.nasaGibsEnabled);
      setDsRefreshIntervalMin(ov.dataSources.refreshIntervalMin || 15);
    }
    if (convRes.ok) {
      const cData = await convRes.json();
      setConversations(cData.conversations || []);
      if (!activeConvId && cData.conversations?.length) {
        setActiveConvId(cData.conversations[0].id);
      }
    }
    if (alRes.ok) setAlerts((await alRes.json()).alerts || []);
    if (repRes.ok) setReports((await repRes.json()).reports || []);
  };

  useEffect(() => {
    if (token) {
      loadAdminData(token);
      setStatusLoading(false);
      return;
    }
    setStatusLoading(true);
    fetch('/api/admin/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.needsSetup === 'boolean') {
          setNeedsSetup(d.needsSetup);
        }
      })
      .catch(() => {})
      .finally(() => setStatusLoading(false));
  }, [token]);

  useEffect(() => {
    if (!token || !activeConvId) return;
    fetch(`/api/admin/conversations/${encodeURIComponent(activeConvId)}/messages`, {
      headers: {Authorization: `Bearer ${token}`},
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.messages) setConvMessages(d.messages);
      });
  }, [token, activeConvId]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    if (needsSetup) {
      if (passcode.trim().length < 6) {
        setLoginError(
          lang === 'ar'
            ? 'يجب أن يتكون رمز الدخول من 6 أحرف على الأقل'
            : 'Passcode must be at least 6 characters',
        );
        return;
      }
      if (passcode !== confirmPasscode) {
        setLoginError(
          lang === 'ar' ? 'كلمتا المرور غير متطابقتين' : 'Passcodes do not match',
        );
        return;
      }
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({passcode: passcode.trim()}),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || 'Setup failed');
        if (res.status === 409) setNeedsSetup(false);
        return;
      }
      setNeedsSetup(false);
      setPasscode('');
      setConfirmPasscode('');
      setAdminSessionToken(data.token);
      return;
    }

    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({passcode: passcode.trim()}),
    });
    const data = await res.json();
    if (!res.ok) {
      setLoginError(
        lang === 'ar' ? 'رمز الدخول الإداري غير صحيح' : data.error || 'Invalid passcode',
      );
      return;
    }
    setPasscode('');
    setAdminSessionToken(data.token);
  };

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !activeConvId || !replyText.trim()) return;
    const res = await fetch(`/api/admin/conversations/${encodeURIComponent(activeConvId)}/reply`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({text: replyText.trim()}),
    });
    if (res.ok) {
      const data = await res.json();
      setConvMessages((prev) => [...prev, data.message]);
      setReplyText('');
      loadAdminData(token);
    }
  };

  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !alertTitleAr.trim() || !alertDescAr.trim()) return;
    const res = await fetch('/api/admin/alerts', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({
        titleAr: alertTitleAr.trim(),
        descriptionAr: alertDescAr.trim(),
        regionAr: alertRegionAr,
        severity: alertSeverity,
      }),
    });
    if (res.ok) {
      setAlertTitleAr('');
      setAlertDescAr('');
      setStatusFeedback(lang === 'ar' ? 'تم نشر التحذير الجوي.' : 'Alert published.');
      loadAdminData(token);
    }
  };

  const handleDeleteAlert = async (id: string) => {
    if (!token) return;
    await fetch(`/api/admin/alerts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: {Authorization: `Bearer ${token}`},
    });
    loadAdminData(token);
  };

  const handleCreateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !repTitleAr.trim() || !repSummaryAr.trim()) return;
    const res = await fetch('/api/admin/reports', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({titleAr: repTitleAr.trim(), summaryAr: repSummaryAr.trim()}),
    });
    if (res.ok) {
      setRepTitleAr('');
      setRepSummaryAr('');
      setStatusFeedback(lang === 'ar' ? 'تم نشر التقرير الجوي.' : 'Report published.');
      loadAdminData(token);
    }
  };

  const handleCreateCity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !cityNameAr.trim() || !cityNameEn.trim()) return;
    const res = await fetch('/api/admin/cities', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({
        nameAr: cityNameAr.trim(),
        nameEn: cityNameEn.trim(),
        lat: Number(cityLat),
        lon: Number(cityLon),
        isHadramout: false,
        isYemen: true,
      }),
    });
    if (res.ok) {
      setCityNameAr('');
      setCityNameEn('');
      await refreshCities();
      setStatusFeedback(lang === 'ar' ? 'تمت إضافة المدينة بنجاح.' : 'City added.');
      loadAdminData(token);
    }
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !bcastTitleAr.trim() || !bcastBodyAr.trim()) return;
    const res = await fetch('/api/admin/broadcast', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({titleAr: bcastTitleAr.trim(), bodyAr: bcastBodyAr.trim()}),
    });
    if (res.ok) {
      setBcastTitleAr('');
      setBcastBodyAr('');
      setStatusFeedback(lang === 'ar' ? 'تم إرسال الإشعار العام لجميع المستخدمين.' : 'Broadcast sent.');
    }
  };

  const handleSaveDataSources = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSavingSources(true);
    setStatusFeedback(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({
          dataSources: {
            primaryProvider: dsPrimaryProvider,
            ecmwfEnabled: dsEcmwfEnabled,
            noaaGfsEnabled: dsNoaaGfsEnabled,
            rainViewerEnabled: dsRainViewerEnabled,
            nasaGibsEnabled: dsNasaGibsEnabled,
            refreshIntervalMin: dsRefreshIntervalMin,
          },
        }),
      });
      if (res.ok) {
        await Promise.all([loadAdminData(token), refreshSourceConfig(), refreshWeather()]);
        setStatusFeedback(
          lang === 'ar'
            ? 'تم حفظ إعدادات مصادر الطقس وتحديث التخزين المؤقت بنجاح.'
            : 'Weather data source settings saved and caches refreshed.',
        );
      }
    } finally {
      setSavingSources(false);
    }
  };

  if (!token) {
    return (
      <div className="max-w-md mx-auto rounded-3xl bg-white/90 dark:bg-slate-900/90 border border-white/60 dark:border-slate-800 p-8 shadow-lg space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-sky-600 text-white flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
              {needsSetup
                ? lang === 'ar'
                  ? 'إعداد رمز دخول المطور'
                  : 'Set Developer Admin Passcode'
                : lang === 'ar'
                  ? 'لوحة تحكم الإدارة والمطور'
                  : 'Developer & Admin Console'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {needsSetup
                ? lang === 'ar'
                  ? 'عيّن رمز دخول خاصاً بك لحماية لوحة التحكم وأدوات الإدارة'
                  : 'Create your private passcode to protect the admin console'
                : lang === 'ar'
                  ? 'منطقة محمية للمطور لإدارة المحادثات والتنبيهات ومصادر الطقس'
                  : 'Protected developer console for chat, alerts & weather sources'}
            </p>
          </div>
        </div>

        <form onSubmit={handleLogin} className="space-y-3">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
            {needsSetup
              ? lang === 'ar'
                ? 'رمز الدخول الجديد (6 أحرف على الأقل)'
                : 'New Admin Passcode (min 6 characters)'
              : lang === 'ar'
                ? 'رمز الدخول الإداري'
                : 'Admin Passcode'}
          </label>
          <input
            type="password"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder={lang === 'ar' ? 'أدخل رمز الدخول...' : 'Enter passcode...'}
            required
            className="w-full min-h-[46px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
          />
          {needsSetup && (
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {lang === 'ar' ? 'تأكيد رمز الدخول' : 'Confirm Passcode'}
              </label>
              <input
                type="password"
                value={confirmPasscode}
                onChange={(e) => setConfirmPasscode(e.target.value)}
                placeholder={lang === 'ar' ? 'أعد إدخال رمز الدخول...' : 'Re-enter passcode...'}
                required
                className="w-full min-h-[46px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
              />
            </div>
          )}
          {loginError && <p className="text-xs font-semibold text-red-600">{loginError}</p>}
          <button
            type="submit"
            disabled={statusLoading}
            className="w-full min-h-[46px] rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-bold"
          >
            {needsSetup
              ? lang === 'ar'
                ? 'حفظ الرمز والدخول'
                : 'Save Passcode & Enter'
              : lang === 'ar'
                ? 'دخول للوحة التحكم'
                : 'Sign In to Console'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
            {lang === 'ar' ? 'جلسة المطور مفعّلة' : 'Developer Session Active'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {lang === 'ar'
              ? 'أدوات الإدارة ومصادر الطقس متاحة لك الآن طوال الجلسة.'
              : 'Admin tools and weather source controls are now visible for this session.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="admin-logout-btn"
            onClick={logoutAdmin}
            className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'تسجيل الخروج' : 'Sign Out'}</span>
          </button>
        </div>
      </div>

      {/* Admin KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <div className="rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">{lang === 'ar' ? 'المستخدمون النشطون' : 'Active Users'}</span>
          <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">{overview?.totalUsers ?? 1}</p>
        </div>
        <div className="rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">{lang === 'ar' ? 'استعلامات الطقس' : 'Weather Queries'}</span>
          <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">{overview?.totalWeatherQueries ?? 0}</p>
        </div>
        <div className="rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">{lang === 'ar' ? 'المحادثات المفتوحة' : 'Conversations'}</span>
          <p className="mt-1 text-2xl font-extrabold text-sky-700 dark:text-sky-400">{overview?.openConversations ?? 0}</p>
        </div>
        <div className="rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">{lang === 'ar' ? 'التحذيرات النشطة' : 'Active Alerts'}</span>
          <p className="mt-1 text-2xl font-extrabold text-amber-600">{overview?.activeAlertsCount ?? 0}</p>
        </div>
      </section>

      {/* Admin Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {[
          {id: 'chats', ar: 'محادثات المستخدمين', en: 'User Chats', icon: MessageSquare},
          {id: 'alerts', ar: 'إدارة التنبيهات', en: 'Alerts', icon: AlertTriangle},
          {id: 'cities', ar: 'إدارة المدن', en: 'Cities', icon: MapPin},
          {id: 'reports', ar: 'التقارير الجوية', en: 'Reports', icon: FileText},
          {id: 'broadcast', ar: 'إشعار عام', en: 'Broadcast', icon: Bell},
          {id: 'settings', ar: 'المصادر والأخطاء', en: 'Sources & Logs', icon: Settings},
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id as AdminSection)}
              className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-2 ${
                section === tab.id
                  ? 'bg-sky-600 text-white'
                  : 'bg-[#0B234A]/90 hover:bg-[#113163] text-sky-100 border border-[#1E4480]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{lang === 'ar' ? tab.ar : tab.en}</span>
            </button>
          );
        })}
      </div>

      {statusFeedback && (
        <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-xs font-bold text-emerald-800 dark:text-emerald-200">
          {statusFeedback}
        </div>
      )}

      {/* Section 1: Live Conversations & Developer Reply */}
      {section === 'chats' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 rounded-3xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-4 space-y-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-2">
              {lang === 'ar' ? 'المحادثات الواردة' : 'Incoming Conversations'}
            </h2>
            {conversations.length === 0 ? (
              <p className="text-xs text-slate-500">{lang === 'ar' ? 'لا توجد رسائل بعد.' : 'No conversations yet.'}</p>
            ) : (
              conversations.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveConvId(c.id)}
                  className={`w-full text-start rounded-2xl p-3 border transition-colors ${
                    activeConvId === c.id
                      ? 'bg-sky-50 dark:bg-sky-950/60 border-sky-300 dark:border-sky-700'
                      : 'border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">{c.userName}</span>
                    {c.unreadCount > 0 && (
                      <span className="px-2 py-0.5 rounded-md bg-sky-600 text-white text-[10px] font-bold">
                        {c.unreadCount}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-1">{c.lastMessage}</p>
                </button>
              ))
            )}
          </div>

          <div className="lg:col-span-8 rounded-3xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-5 flex flex-col min-h-[420px]">
            <div className="flex-1 space-y-3 overflow-y-auto max-h-[340px] mb-4">
              {convMessages.map((m) => (
                <div key={m.id} className={`flex ${m.sender === 'developer' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                      m.sender === 'developer'
                        ? 'bg-sky-700 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                    }`}
                  >
                    {m.attachmentUrl && (
                      <img src={m.attachmentUrl} alt="User attachment" className="max-h-40 rounded-lg mb-2" />
                    )}
                    <p className="whitespace-pre-wrap">{m.text}</p>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={sendReply} className="flex gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={lang === 'ar' ? 'اكتب رد المطور المباشر...' : 'Write developer reply...'}
                className="flex-1 min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold inline-flex items-center gap-2"
              >
                <Send className="w-4 h-4" />
                <span>{lang === 'ar' ? 'إرسال الرد' : 'Send Reply'}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Section 2: Alerts */}
      {section === 'alerts' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleCreateAlert}
            className="lg:col-span-5 rounded-3xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-5 space-y-3"
          >
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {lang === 'ar' ? 'إصدار تحذير جوي جديد' : 'Publish Weather Alert'}
            </h2>
            <input
              type="text"
              value={alertTitleAr}
              onChange={(e) => setAlertTitleAr(e.target.value)}
              placeholder={lang === 'ar' ? 'عنوان التحذير' : 'Alert title'}
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
            <input
              type="text"
              value={alertRegionAr}
              onChange={(e) => setAlertRegionAr(e.target.value)}
              placeholder={lang === 'ar' ? 'المنطقة المستهدفة' : 'Target region'}
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
            <select
              value={alertSeverity}
              onChange={(e) => setAlertSeverity(e.target.value as WeatherAlert['severity'])}
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="advisory">تنبيه إرشادي (Advisory)</option>
              <option value="watch">مراقبة (Watch)</option>
              <option value="warning">تحذير جوي (Warning)</option>
              <option value="emergency">طوارئ قصوى (Emergency)</option>
            </select>
            <textarea
              rows={3}
              value={alertDescAr}
              onChange={(e) => setAlertDescAr(e.target.value)}
              placeholder={lang === 'ar' ? 'تفاصيل التحذير والتعليمات...' : 'Alert details...'}
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
            <button type="submit" className="w-full min-h-[44px] rounded-xl bg-sky-600 text-white text-xs font-bold">
              {lang === 'ar' ? 'نشر التحذير' : 'Publish Alert'}
            </button>
          </form>

          <div className="lg:col-span-7 rounded-3xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {lang === 'ar' ? 'التحذيرات المسجلة' : 'Stored Alerts'}
            </h2>
            {alerts.map((a) => (
              <div key={a.id} className="rounded-2xl border border-slate-100 dark:border-slate-800 p-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{a.titleAr}</p>
                  <p className="text-xs text-slate-500">{a.regionAr}</p>
                </div>
                <button
                  type="button"
                  aria-label={`Delete ${a.titleAr}`}
                  onClick={() => handleDeleteAlert(a.id)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Section 3: Cities */}
      {section === 'cities' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleCreateCity}
            className="lg:col-span-5 rounded-3xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-5 space-y-3"
          >
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {lang === 'ar' ? 'إضافة مدينة أو محطة رصد' : 'Add Managed City'}
            </h2>
            <input
              type="text"
              value={cityNameAr}
              onChange={(e) => setCityNameAr(e.target.value)}
              placeholder={lang === 'ar' ? 'الاسم بالعربية' : 'Arabic name'}
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
            <input
              type="text"
              value={cityNameEn}
              onChange={(e) => setCityNameEn(e.target.value)}
              placeholder={lang === 'ar' ? 'الاسم بالإنجليزية' : 'English name'}
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="0.0001"
                value={cityLat}
                onChange={(e) => setCityLat(e.target.value)}
                placeholder="Latitude"
                className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
              <input
                type="number"
                step="0.0001"
                value={cityLon}
                onChange={(e) => setCityLon(e.target.value)}
                placeholder="Longitude"
                className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <button type="submit" className="w-full min-h-[44px] rounded-xl bg-sky-600 text-white text-xs font-bold">
              {lang === 'ar' ? 'حفظ المدينة' : 'Save City'}
            </button>
          </form>

          <div className="lg:col-span-7 rounded-3xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-5">
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-3">
              {lang === 'ar' ? `المدن المدرجة (${cities.length})` : `Managed Cities (${cities.length})`}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-80 overflow-y-auto">
              {cities.map((c: City) => (
                <div key={c.id} className="rounded-xl border border-slate-100 dark:border-slate-800 p-3 flex items-center justify-between text-xs">
                  <span className="font-bold">{c.nameAr} ({c.nameEn})</span>
                  <span className="font-mono-tabular text-slate-500">{c.lat.toFixed(2)}, {c.lon.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Section 4: Reports */}
      {section === 'reports' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleCreateReport}
            className="lg:col-span-5 rounded-3xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-5 space-y-3"
          >
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {lang === 'ar' ? 'نشر تقرير جوي جديد' : 'Publish Weather Report'}
            </h2>
            <input
              type="text"
              value={repTitleAr}
              onChange={(e) => setRepTitleAr(e.target.value)}
              placeholder={lang === 'ar' ? 'عنوان التقرير' : 'Report title'}
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
            <textarea
              rows={4}
              value={repSummaryAr}
              onChange={(e) => setRepSummaryAr(e.target.value)}
              placeholder={lang === 'ar' ? 'نص النشرة الجوية...' : 'Bulletin text...'}
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
            <button type="submit" className="w-full min-h-[44px] rounded-xl bg-sky-600 text-white text-xs font-bold">
              {lang === 'ar' ? 'نشر التقرير' : 'Publish Report'}
            </button>
          </form>

          <div className="lg:col-span-7 rounded-3xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {lang === 'ar' ? 'التقارير المنشورة' : 'Published Reports'}
            </h2>
            {reports.map((r) => (
              <div key={r.id} className="rounded-2xl border border-slate-100 dark:border-slate-800 p-3">
                <p className="text-sm font-bold">{r.titleAr}</p>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{r.summaryAr}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Section 5: Broadcast Notification */}
      {section === 'broadcast' && (
        <form
          onSubmit={handleBroadcast}
          className="max-w-xl rounded-3xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {lang === 'ar' ? 'إرسال إشعار عام فوري لجميع المستخدمين' : 'Send Global Broadcast Notification'}
          </h2>
          <input
            type="text"
            value={bcastTitleAr}
            onChange={(e) => setBcastTitleAr(e.target.value)}
            placeholder={lang === 'ar' ? 'عنوان الإشعار' : 'Notification title'}
            className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
          <textarea
            rows={3}
            value={bcastBodyAr}
            onChange={(e) => setBcastBodyAr(e.target.value)}
            placeholder={lang === 'ar' ? 'نص الإشعار...' : 'Notification message...'}
            className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
          <button type="submit" className="min-h-[44px] px-6 rounded-xl bg-sky-600 text-white text-xs font-bold">
            {lang === 'ar' ? 'إرسال الإشعار الآن' : 'Broadcast Now'}
          </button>
        </form>
      )}

      {/* Section 6: Data Sources & Error Logs */}
      {section === 'settings' && overview && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form
            onSubmit={handleSaveDataSources}
            className="rounded-3xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-sky-600" />
              <span>{lang === 'ar' ? 'إدارة وحالة مصادر بيانات الطقس' : 'Weather API Data Sources'}</span>
            </h2>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                {lang === 'ar' ? 'المصدر الأساسي الافتراضي (Primary Provider)' : 'Default Primary Provider'}
              </label>
              <select
                data-testid="admin-primary-provider-select"
                value={dsPrimaryProvider}
                onChange={(e) => setDsPrimaryProvider(e.target.value as WeatherSourceId)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
              >
                <option value="open-meteo">Open-Meteo (Best Match)</option>
                <option value="ecmwf">ECMWF IFS 0.25°</option>
                <option value="noaa-gfs">NOAA GFS Global</option>
                <option value="icon">DWD ICON Seamless</option>
                <option value="openweather" disabled={!overview.dataSources.openWeatherConfigured}>
                  OpenWeatherMap {!overview.dataSources.openWeatherConfigured ? '(No Key)' : ''}
                </option>
                <option value="weatherapi" disabled={!overview.dataSources.weatherApiConfigured}>
                  WeatherAPI {!overview.dataSources.weatherApiConfigured ? '(No Key)' : ''}
                </option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <label className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-700 p-3 cursor-pointer">
                <span className="font-bold text-slate-800 dark:text-slate-200">ECMWF IFS</span>
                <input
                  type="checkbox"
                  checked={dsEcmwfEnabled}
                  onChange={(e) => setDsEcmwfEnabled(e.target.checked)}
                  className="w-4 h-4 accent-sky-600"
                />
              </label>
              <label className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-700 p-3 cursor-pointer">
                <span className="font-bold text-slate-800 dark:text-slate-200">NOAA GFS</span>
                <input
                  type="checkbox"
                  checked={dsNoaaGfsEnabled}
                  onChange={(e) => setDsNoaaGfsEnabled(e.target.checked)}
                  className="w-4 h-4 accent-sky-600"
                />
              </label>
              <label className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-700 p-3 cursor-pointer">
                <span className="font-bold text-slate-800 dark:text-slate-200">RainViewer Radar</span>
                <input
                  type="checkbox"
                  checked={dsRainViewerEnabled}
                  onChange={(e) => setDsRainViewerEnabled(e.target.checked)}
                  className="w-4 h-4 accent-sky-600"
                />
              </label>
              <label className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-700 p-3 cursor-pointer">
                <span className="font-bold text-slate-800 dark:text-slate-200">NASA GIBS Satellite</span>
                <input
                  type="checkbox"
                  checked={dsNasaGibsEnabled}
                  onChange={(e) => setDsNasaGibsEnabled(e.target.checked)}
                  className="w-4 h-4 accent-sky-600"
                />
              </label>
            </div>

            <div className="flex items-center justify-between gap-3 text-xs">
              <label className="font-bold text-slate-700 dark:text-slate-300">
                {lang === 'ar' ? 'مدة التحديث المؤقت (دقائق)' : 'Cache Refresh Interval (min)'}
              </label>
              <input
                type="number"
                min={5}
                max={120}
                value={dsRefreshIntervalMin}
                onChange={(e) => setDsRefreshIntervalMin(Math.max(5, Math.min(120, Number(e.target.value) || 15)))}
                className="w-24 min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold tabular-nums"
              />
            </div>

            <button
              type="submit"
              disabled={savingSources}
              data-testid="admin-save-sources-btn"
              className="w-full min-h-[42px] rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-xs font-bold"
            >
              {savingSources
                ? lang === 'ar' ? 'جارٍ الحفظ...' : 'Saving...'
                : lang === 'ar' ? 'حفظ إعدادات المصادر' : 'Save Source Settings'}
            </button>

            <div className="space-y-2 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span>OpenWeatherMap (OPENWEATHER_API_KEY)</span>
                <span className={overview.dataSources.openWeatherConfigured ? 'font-bold text-emerald-600' : 'text-slate-500'}>
                  {overview.dataSources.openWeatherConfigured
                    ? lang === 'ar' ? 'مُفعّل' : 'Configured'
                    : lang === 'ar' ? 'اختياري (غير مضاف)' : 'Optional (Not set)'}
                </span>
              </div>
              <div className="flex justify-between py-1.5">
                <span>WeatherAPI / Windy / Mapbox</span>
                <span className={overview.dataSources.weatherApiConfigured || overview.dataSources.mapboxConfigured || overview.dataSources.windyConfigured ? 'font-bold text-emerald-600' : 'text-slate-500'}>
                  {overview.dataSources.weatherApiConfigured || overview.dataSources.mapboxConfigured || overview.dataSources.windyConfigured
                    ? lang === 'ar' ? 'مُفعّل جزئياً' : 'Configured'
                    : lang === 'ar' ? 'اختياري' : 'Optional'}
                </span>
              </div>
            </div>
          </form>

          <div className="rounded-3xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {lang === 'ar' ? 'سجل الأخطاء والمراقبة التقنية' : 'Technical Error Monitor'}
            </h2>
            {overview.errorLogs.length === 0 ? (
              <p className="text-xs text-slate-500">{lang === 'ar' ? 'لا توجد أخطاء مسجلة.' : 'Zero errors logged.'}</p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto text-xs font-mono-tabular">
                {overview.errorLogs.map((err) => (
                  <div key={err.id} className="rounded-xl bg-slate-50 dark:bg-slate-800 p-2.5">
                    <div className="font-bold text-red-600">{err.endpoint}</div>
                    <div className="text-slate-600 dark:text-slate-300">{err.message}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
