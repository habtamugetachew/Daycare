import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/useLanguage';
import { useSettings } from '../../context/SettingsContext';

/* ── tiny helpers ── */
const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return '🌤️ Good Morning';
  if (h < 17) return '☀️ Good Afternoon';
  return '🌙 Good Evening';
};

const StatusPill = ({ status }) => {
  const map = {
    present: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400',
    absent:  'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400',
    late:    'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400',
    sick:    'bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-400',
    permission: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-400',
    'authorized-absence': 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-400',
    excused: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-400',
    'on-leave': 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-400',
    paid:    'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400',
    pending: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400',
    overdue: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400',
    confirmed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400',
  };
  const cls = map[status] || 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300';
  return (
    <span className={`inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${cls}`}>
      {status?.replace('-', ' ')}
    </span>
  );
};

const AdminDashboard = () => {
  const { user } = useAuth();
  const { t } = useLanguage();

  const [stats, setStats]                   = useState(null);
  const [payments, setPayments]             = useState({ stats: { totalPaid: 0, totalPending: 0, totalOverdue: 0 }, data: [] });
  const [appointments, setAppointments]     = useState([]);
  const [childAttendance, setChildAttendance] = useState({ records: [], absentChildren: [], summary: {} });
  const [nannyAttendance, setNannyAttendance] = useState([]);
  const [announcements, setAnnouncements]   = useState([]);
  const [loading, setLoading]               = useState(true);

  const fetchData = async () => {
    try {
      const [statsRes, paymentsRes, apptsRes, childAttRes, nannyAttRes, announcementsRes] = await Promise.all([
        api.get('/staff/admin-stats').catch(() => ({ data: { data: {} } })),
        api.get('/payments/summary').catch(() => ({ data: { stats: {}, data: [] } })),
        api.get('/appointments/upcoming').catch(() => ({ data: { data: [] } })),
        api.get('/attendance/today').catch(() => ({ data: { data: { records: [], absentChildren: [], summary: {} } } })),
        api.get('/teacher-attendance').catch(() => ({ data: { data: [] } })),
        api.get('/messages/announcements').catch(() => ({ data: { data: [] } }))
      ]);
      setStats(statsRes.data?.data || {});
      const pData = paymentsRes.data || {};
      setPayments({ stats: pData.stats || { totalPaid: 0, totalPending: 0, totalOverdue: 0 }, data: Array.isArray(pData.data) ? pData.data : [] });
      setAppointments(apptsRes.data?.data || []);
      setChildAttendance(childAttRes.data?.data || { records: [], absentChildren: [], summary: {} });
      const nData = nannyAttRes.data?.data;
      setNannyAttendance(Array.isArray(nData) ? nData : []);
      setAnnouncements((announcementsRes.data?.data || []).slice(0, 5));
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  /* ── derived attendance ── */
  const childRecords = childAttendance?.records || [];
  const childSummary = {
    present: childAttendance?.summary?.present ?? childRecords.filter(r => r.status === 'present').length,
    absent:  (childAttendance?.absentChildren?.length || 0) + childRecords.filter(r => r.status === 'absent').length,
    late:    childAttendance?.summary?.late ?? childRecords.filter(r => r.status === 'late').length,
    permission: childAttendance?.summary?.permission ?? childRecords.filter(r => ['permission','authorized-absence','excused'].includes(r.status)).length,
    sick:    childAttendance?.summary?.sick ?? childRecords.filter(r => r.status === 'sick').length,
  };
  const totalEnrolled  = stats?.totalChildren || 1;
  const childRate      = Math.round(((childSummary.present + childSummary.late) / totalEnrolled) * 100);
  const nannySummary   = { present: 0, late: 0, absent: 0, onLeave: 0 };
  nannyAttendance.forEach(n => {
    if (n.status === 'present') nannySummary.present++;
    else if (n.status === 'late') nannySummary.late++;
    else if (n.status === 'on-leave') nannySummary.onLeave++;
    else nannySummary.absent++;
  });
  const totalNannies   = nannyAttendance.length;
  const nannyRate      = totalNannies > 0 ? Math.round(((nannySummary.present + nannySummary.late) / totalNannies) * 100) : 0;

  const previewChildren = useMemo(() => {
    const list = [];
    childRecords.forEach(r => r.child && list.push({ id: r.child._id, name: `${r.child.firstName||''} ${r.child.lastName||''}`.trim(), status: r.status }));
    (childAttendance?.absentChildren || []).forEach(c => list.push({ id: c._id, name: `${c.firstName||''} ${c.lastName||''}`.trim(), status: 'absent' }));
    return list.slice(0, 6);
  }, [childAttendance]);

  const previewNannies = useMemo(() => (nannyAttendance || []).slice(0, 6), [nannyAttendance]);

  const statCards = stats ? [
    { label: t('totalChildren'),        value: stats.totalChildren,   icon: 'bx-child',       path: '/dashboard/admin/children' },
    { label: t('activeParents'),        value: stats.totalParents,    icon: 'bx-group',       path: '/dashboard/admin/parents' },
    { label: t('childcareProviders'),   value: stats.totalTeachers,   icon: 'bxs-graduation', path: '/dashboard/admin/staff' },
    { label: t('supportStaff'),         value: stats.totalStaff,      icon: 'bx-id-card',     path: '/dashboard/admin/staff' },
    { label: t('classrooms'),           value: stats.totalClassrooms, icon: 'bx-buildings',   path: '/dashboard/admin/classrooms' },
    { label: t('monthlyRevenue'),       value: `ETB ${(payments?.stats?.totalPaid||0).toLocaleString()}`, icon: 'bx-wallet', path: '/dashboard/admin/payments' },
  ] : [];

  if (loading) return (
    <div className="flex items-center justify-center h-64 gap-3">
      <div className="w-10 h-10 rounded-full border-4 border-teal-500/30 border-t-teal-500 animate-spin" />
      <span className="text-sm text-slate-400 animate-pulse">Loading dashboard…</span>
    </div>
  );

  return (
    <div className="space-y-7 pb-8">

      {/* ══ HERO BANNER ════════════════════════════════════════════════════════ */}
      <div className="hero-gradient relative overflow-hidden rounded-2xl p-6 sm:p-8 shadow-2xl">
        <div className="pointer-events-none absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/5 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-12 -left-12 w-48 h-48 rounded-full bg-white/5 blur-3xl" />

        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-teal-300 text-xs font-semibold uppercase tracking-widest mb-1">Admin Portal</p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
              {greeting()}, {user?.fullName?.split(' ')[0]}!
            </h1>
            <p className="text-slate-300 text-sm mt-1.5">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
            <p className="text-teal-200/70 text-xs mt-1">{t('happeningToday', "Here's what's happening at Daycare today.")}</p>
          </div>
          <div className="flex flex-wrap gap-2 sm:flex-col sm:items-end">
            <Link to="/dashboard/admin/add-staff"
              className="btn-primary flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition shadow-lg">
              <i className="bx bx-plus text-base" /> Add Staff
            </Link>
          </div>
        </div>
      </div>

      {/* ══ STAT CARDS ═════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4">
        {statCards.map(card => (
          <Link key={card.label} to={card.path}
            className="group relative overflow-hidden rounded-2xl bg-white dark:bg-[#111c2d] border border-slate-200 dark:border-slate-800 p-4 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200">
            <div className="accent-bar absolute top-0 left-0 right-0 h-1 rounded-t-2xl" />
            <div className="accent-badge w-9 h-9 rounded-xl flex items-center justify-center mt-1 shadow-lg">
              <i className={`bx ${card.icon} text-white text-lg`} />
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-slate-800 dark:text-white mt-3">{card.value ?? '—'}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">{card.label}</p>
          </Link>
        ))}
      </div>

      {/* ══ ATTENDANCE ══════════════════════════════════════════════════════════ */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="att-icon w-10 h-10 rounded-xl flex items-center justify-center">
              <i className="bx bx-calendar-check text-white text-xl" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800 dark:text-white">{t('todaysAttendance', "Today's Attendance")}</h2>
              <p className="text-xs text-slate-500">View Only · Attendance Portal</p>
            </div>
          </div>
          <Link to="/dashboard/admin/attendance"
            className="btn-primary flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition shadow-lg">
            Attendance Center <i className="bx bx-right-arrow-alt text-base" />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

          {/* Children card */}
          <div className="bg-white dark:bg-[#111c2d] rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm hover:shadow-md transition">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between"
              style={{ background: 'var(--primary-soft)' }}>
              <div className="flex items-center gap-3">
                <div className="att-icon w-10 h-10 rounded-xl flex items-center justify-center shadow-lg">
                  <i className="bx bx-face text-white text-xl" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-white">Children's Attendance</h3>
                  <p className="text-xs text-slate-500">{childSummary.present}/{totalEnrolled} present · <span className="text-indigo-500 font-semibold">{childRate}%</span></p>
                </div>
              </div>
              <Link to="/dashboard/admin/attendance" className="text-xs font-bold text-indigo-500 hover:text-indigo-600 flex items-center gap-1">
                Full Roster <i className="bx bx-chevron-right" />
              </Link>
            </div>
            {/* progress bar */}
            <div className="px-5 pt-3">
              <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className="accent-progress h-full rounded-full transition-all duration-700"
                  style={{ width: `${childRate}%` }} />
              </div>
            </div>
            <div className="grid grid-cols-5 gap-2 px-5 py-3">
              {[
                { label: 'Present', value: childSummary.present,    color: 'bg-emerald-500', text: 'text-emerald-600 dark:text-emerald-400' },
                { label: 'Absent',  value: childSummary.absent,     color: 'bg-rose-500',    text: 'text-rose-600 dark:text-rose-400' },
                { label: 'Late',    value: childSummary.late,       color: 'bg-amber-500',   text: 'text-amber-600 dark:text-amber-400' },
                { label: 'Perm',    value: childSummary.permission, color: 'bg-sky-500',     text: 'text-sky-600 dark:text-sky-400' },
                { label: 'Sick',    value: childSummary.sick,       color: 'bg-purple-500',  text: 'text-purple-600 dark:text-purple-400' },
              ].map(s => (
                <div key={s.label} className="flex flex-col items-center gap-1 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                  <span className={`text-lg font-extrabold ${s.text}`}>{s.value}</span>
                  <span className="text-[9px] text-slate-400 font-semibold uppercase tracking-wide">{s.label}</span>
                </div>
              ))}
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {previewChildren.length === 0
                ? <p className="text-xs text-slate-400 text-center py-4">No attendance records today.</p>
                : previewChildren.map(c => (
                    <div key={c.id} className="flex items-center justify-between px-5 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <div className="action-icon w-7 h-7 rounded-full flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0">
                          {c.name?.[0]?.toUpperCase() || '?'}
                        </div>
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate">{c.name}</span>
                      </div>
                      <StatusPill status={c.status} />
                    </div>
                  ))
              }
            </div>
          </div>

          {/* Nanny card */}
          <div className="bg-white dark:bg-[#111c2d] rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm hover:shadow-md transition">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between"
              style={{ background: 'var(--primary-soft)' }}>
              <div className="flex items-center gap-3">
                <div className="att-icon w-10 h-10 rounded-xl flex items-center justify-center shadow-lg">
                  <i className="bx bxs-graduation text-white text-xl" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-white">Nannies & Providers</h3>
                  <p className="text-xs text-slate-500">{nannySummary.present}/{totalNannies} present · <span className="text-teal-500 font-semibold">{nannyRate}%</span></p>
                </div>
              </div>
              <Link to="/dashboard/admin/teacher-attendance" className="text-xs font-bold text-teal-500 hover:text-teal-400 flex items-center gap-1">
                Full Roster <i className="bx bx-chevron-right" />
              </Link>
            </div>
            <div className="px-5 pt-3">
              <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className="accent-progress h-full rounded-full transition-all duration-700"
                  style={{ width: `${nannyRate}%` }} />
              </div>
            </div>
            <div className="grid grid-cols-4 gap-2 px-5 py-3">
              {[
                { label: 'Present', value: nannySummary.present, color: 'text-emerald-600 dark:text-emerald-400' },
                { label: 'Late',    value: nannySummary.late,    color: 'text-amber-600 dark:text-amber-400'   },
                { label: 'Absent',  value: nannySummary.absent,  color: 'text-rose-600 dark:text-rose-400'     },
                { label: 'Leave',   value: nannySummary.onLeave, color: 'text-indigo-600 dark:text-indigo-400' },
              ].map(s => (
                <div key={s.label} className="flex flex-col items-center gap-1 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                  <span className={`text-lg font-extrabold ${s.color}`}>{s.value}</span>
                  <span className="text-[9px] text-slate-400 font-semibold uppercase tracking-wide">{s.label}</span>
                </div>
              ))}
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {previewNannies.length === 0
                ? <p className="text-xs text-slate-400 text-center py-4">No nanny records today.</p>
                : previewNannies.map(n => (
                    <div key={n.id} className="flex items-center justify-between px-5 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-teal-400 to-cyan-400 flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0">
                          {n.fullName?.[0]?.toUpperCase() || '?'}
                        </div>
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate">{n.fullName}</span>
                      </div>
                      <StatusPill status={n.status} />
                    </div>
                  ))
              }
            </div>
          </div>
        </div>
      </section>

      {/* ══ BOTTOM ROW ══════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* Payment Summary */}
        <div className="bg-white dark:bg-[#111c2d] rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="att-icon w-9 h-9 rounded-xl flex items-center justify-center shadow-lg">
                <i className="bx bx-wallet text-white text-lg" />
              </div>
              <h3 className="font-bold text-slate-800 dark:text-white">{t('paymentOverview', 'Payment Overview')}</h3>
            </div>
            <Link to="/dashboard/admin/payments" className="text-xs font-semibold text-teal-500 hover:underline">{t('viewAll','View All')}</Link>
          </div>
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Collected', amount: payments?.stats?.totalPaid||0,     color: 'from-emerald-500 to-green-500',   bg: 'bg-emerald-50 dark:bg-emerald-500/10' },
                { label: 'Pending',   amount: payments?.stats?.totalPending||0,  color: 'from-amber-500 to-orange-500',    bg: 'bg-amber-50 dark:bg-amber-500/10'     },
                { label: 'Overdue',   amount: payments?.stats?.totalOverdue||0,  color: 'from-rose-500 to-red-500',        bg: 'bg-rose-50 dark:bg-rose-500/10'       },
              ].map(p => (
                <div key={p.label} className={`${p.bg} rounded-2xl p-3 text-center`}>
                  <p className={`text-sm font-extrabold bg-gradient-to-r ${p.color} bg-clip-text text-transparent`}>ETB {p.amount.toLocaleString()}</p>
                  <p className="text-[10px] text-slate-500 mt-1 font-semibold uppercase tracking-wide">{p.label}</p>
                </div>
              ))}
            </div>
            <div className="space-y-2">
              {(payments?.data || []).slice(0, 4).map(p => (
                <div key={p._id} className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800 last:border-0 gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-emerald-400 to-green-400 flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0">
                      {p.child?.firstName?.[0]?.toUpperCase() || '?'}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 truncate">{p.child?.firstName} {p.child?.lastName}</p>
                      <p className="text-xs text-slate-400 truncate">{p.invoiceNumber} · {p.type}</p>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-bold text-slate-800 dark:text-white">ETB {p.amount}</p>
                    <StatusPill status={p.status} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Upcoming Appointments */}
        <div className="bg-white dark:bg-[#111c2d] rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="att-icon w-9 h-9 rounded-xl flex items-center justify-center shadow-lg">
                <i className="bx bx-calendar text-white text-lg" />
              </div>
              <h3 className="font-bold text-slate-800 dark:text-white">{t('upcomingAppointments', 'Upcoming Appointments')}</h3>
            </div>
            <Link to="/dashboard/admin/appointments" className="text-xs font-semibold text-teal-500 hover:underline">{t('viewAll','View All')}</Link>
          </div>
          <div className="p-5">
            {appointments.length === 0
              ? <div className="flex flex-col items-center py-10 gap-2 text-slate-400"><i className="bx bx-calendar text-4xl opacity-30" /><p className="text-sm">No upcoming appointments</p></div>
              : <div className="space-y-3">
                  {appointments.slice(0, 5).map(a => (
                    <div key={a._id} className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 hover:bg-violet-50 dark:hover:bg-violet-900/10 transition">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-purple-500 flex items-center justify-center flex-shrink-0 shadow">
                        <i className="bx bx-calendar-event text-white text-sm" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 truncate">{a.title}</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {new Date(a.scheduledAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · {new Date(a.scheduledAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                          {a.requestedBy?.fullName && <> · {a.requestedBy.fullName}</>}
                        </p>
                      </div>
                      <StatusPill status={a.status} />
                    </div>
                  ))}
                </div>
            }
          </div>
        </div>
      </div>

      {/* ══ QUICK ACTIONS ═══════════════════════════════════════════════════════ */}
      <div className="bg-white dark:bg-[#111c2d] rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-slate-600 to-slate-700 flex items-center justify-center shadow">
            <i className="bx bx-grid-alt text-white text-lg" />
          </div>
          <h3 className="font-bold text-slate-800 dark:text-white">{t('quickActions', 'Quick Actions')}</h3>
        </div>
        <div className="p-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: t('addChild','Add Child'),      icon: 'bx-user-plus',      path: '/dashboard/admin/register-child',  gradient: 'from-teal-500 to-cyan-500' },
            { label: t('addParent','Add Parent'),    icon: 'bx-group',           path: '/dashboard/admin/parents',         gradient: 'from-violet-500 to-purple-500' },
            { label: t('addStaff','Add Staff'),      icon: 'bx-id-card',         path: '/dashboard/admin/add-staff',       gradient: 'from-blue-500 to-indigo-500' },
            { label: t('attendance','Attendance'),   icon: 'bx-calendar-check',     path: '/dashboard/admin/attendance',     gradient: 'from-amber-500 to-orange-500' },
            { label: t('payments','Payments'),       icon: 'bx-wallet',              path: '/dashboard/admin/payments',       gradient: 'from-emerald-500 to-green-500' },
            { label: t('classrooms','Classrooms'),   icon: 'bx-buildings',           path: '/dashboard/admin/classrooms',     gradient: 'from-rose-500 to-pink-500' },
            { label: t('sendMessage','Message'),     icon: 'bx-message-square-add',  path: '/dashboard/admin/communication',  gradient: 'from-sky-500 to-cyan-500' },
            { label: t('liveStream','Live Stream'),  icon: 'bx-video',               path: '/dashboard/admin/live-stream',    gradient: 'from-red-500 to-rose-500' },
          ].map(action => (
            action.path ? (
              <Link key={action.label} to={action.path}
                className="group flex flex-col items-center gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 hover:bg-white dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 hover:shadow-md transition-all duration-200">
                <div className="action-icon w-11 h-11 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                  <i className={`bx ${action.icon} text-white text-xl`} />
                </div>
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 text-center leading-tight">{action.label}</span>
              </Link>
            ) : (
              <button key={action.label} onClick={action.action}
                className="group flex flex-col items-center gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 hover:bg-white dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 hover:shadow-md transition-all duration-200">
                <div className="action-icon w-11 h-11 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                  <i className={`bx ${action.icon} text-white text-xl`} />
                </div>
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 text-center leading-tight">{action.label}</span>
              </button>
            )
          ))}
        </div>
      </div>

      {/* ══ end of dashboard ══ */}
    </div>
  );
};

export default AdminDashboard;
