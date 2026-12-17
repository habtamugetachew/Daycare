import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/useLanguage';
import { useSettings } from '../../context/SettingsContext';

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return '🌤️ Good Morning';
  if (h < 17) return '☀️ Good Afternoon';
  return '🌙 Good Evening';
};

const StatusPill = ({ status }) => {
  const map = {
    present: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400',
    absent:  'bg-rose-100    text-rose-700    dark:bg-rose-500/15    dark:text-rose-400',
    late:    'bg-amber-100   text-amber-700   dark:bg-amber-500/15   dark:text-amber-400',
    sick:    'bg-purple-100  text-purple-700  dark:bg-purple-500/15  dark:text-purple-400',
  };
  const cls = map[status] || 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300';
  return <span className={`inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${cls}`}>{status || 'Not Marked'}</span>;
};

const TeacherDashboard = () => {
  const { user }      = useAuth();
  const { t }         = useLanguage();
  const { isFreeMode } = useSettings();

  const [classroom,     setClassroom]     = useState(null);
  const [attendance,    setAttendance]    = useState({ records: [], absentChildren: [], summary: {} });
  const [appointments,  setAppointments]  = useState([]);
  const [meals,         setMeals]         = useState([]);
  const [naps,          setNaps]          = useState([]);
  const [payments,      setPayments]      = useState([]);
  const [loading,       setLoading]       = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [classroomRes, attendanceRes, apptsRes, mealsRes, paymentsRes] = await Promise.all([
          api.get('/classrooms/my-classroom').catch(() => ({ data: { data: null } })),
          api.get('/attendance/today').catch(() => ({ data: { data: { records: [], absentChildren: [], summary: {} } } })),
          api.get('/appointments/upcoming').catch(() => ({ data: { data: [] } })),
          api.get('/meals').catch(() => ({ data: { data: [] } })),
          api.get('/payments/summary').catch(() => ({ data: { stats: {}, data: [] } })),
        ]);
        const attData = attendanceRes.data?.data || { records: [], absentChildren: [], summary: {} };
        const classroomRaw = classroomRes.data?.data;
        setClassroom(Array.isArray(classroomRaw) ? (classroomRaw[0] || null) : (classroomRaw || null));
        setAttendance(attData);
        setNaps(attData.records || []);
        setAppointments(apptsRes.data?.data || []);
        setMeals(mealsRes.data?.data || []);
        setPayments(paymentsRes.data?.data || []);
      } catch (err) {
        console.error('Teacher dashboard error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-64 gap-3">
      <div className="w-10 h-10 rounded-full border-4 border-blue-500/30 border-t-blue-500 animate-spin" />
      <span className="text-sm text-slate-400 animate-pulse">Loading dashboard…</span>
    </div>
  );

  const totalStudents = classroom?.children?.length || 0;
  const presentCount  = attendance.summary?.present || attendance.records?.filter(r => r.status === 'present').length || 0;
  const absentCount   = (attendance.summary?.absent || 0) + (attendance.absentChildren?.length || 0);
  const nappingCount  = naps.filter(n => n.napStart && !n.napEnd).length;
  const attRate       = totalStudents > 0 ? Math.round((presentCount / totalStudents) * 100) : 0;

  const unpaidChildrenIds = new Set(
    payments.filter(p => ['pending','overdue','unpaid'].includes(p.status?.toLowerCase()))
      .map(p => p.child?._id || (typeof p.child === 'string' ? p.child : null)).filter(Boolean)
  );

  const todayMeals = meals.filter(m => m.date === new Date().toISOString().split('T')[0]);

  return (
    <div className="space-y-7 pb-8">

      {/* ══ HERO ═══════════════════════════════════════════════════════════════ */}
      <div className="hero-gradient relative overflow-hidden rounded-2xl p-6 sm:p-8 shadow-2xl">
        <div className="pointer-events-none absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/5 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-12 -left-12 w-48 h-48 rounded-full bg-white/5 blur-3xl" />
        <div className="relative flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <p className="text-blue-300 text-xs font-semibold uppercase tracking-widest mb-1">Nanny Portal</p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
              {greeting()}, {user?.fullName?.split(' ')[0]}!
            </h1>
            <p className="text-slate-300 text-sm mt-1.5">
              {classroom ? <><span className="text-blue-300 font-semibold">{classroom.name}</span> · {classroom.ageGroup}</> : 'No classroom assigned'}
            </p>
          </div>
          {classroom && (
            <div className="flex gap-3">
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl px-4 py-3 text-center border border-white/10">
                <p className="text-2xl font-extrabold text-white">{presentCount}</p>
                <p className="text-[10px] text-blue-200 font-semibold uppercase tracking-wide mt-0.5">Present</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl px-4 py-3 text-center border border-white/10">
                <p className="text-2xl font-extrabold text-white">{totalStudents}</p>
                <p className="text-[10px] text-blue-200 font-semibold uppercase tracking-wide mt-0.5">Total</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl px-4 py-3 text-center border border-white/10">
                <p className="text-2xl font-extrabold text-white">{attRate}%</p>
                <p className="text-[10px] text-blue-200 font-semibold uppercase tracking-wide mt-0.5">Rate</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ══ STAT CARDS ═════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: t('totalChildren','Total Children'), value: totalStudents,  icon: 'bx-group',      path: '/dashboard/teacher/child-list' },
          { label: t('present','Present Today'),        value: presentCount,   icon: 'bx-user-check', path: '/dashboard/teacher/attendance' },
          { label: t('absent','Absent Today'),          value: absentCount,    icon: 'bx-user-x',     path: '/dashboard/teacher/attendance' },
          { label: t('currentlyNapping','Napping'),     value: nappingCount,   icon: 'bx-moon',       path: '/dashboard/teacher/attendance' },
        ].map(s => (
          <Link key={s.label} to={s.path}
            className="group relative overflow-hidden rounded-2xl bg-white dark:bg-[#111c2d] border border-slate-200 dark:border-slate-800 p-4 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200">
            <div className="accent-bar absolute top-0 left-0 right-0 h-1 rounded-t-2xl" />
            <div className="accent-badge w-9 h-9 rounded-xl flex items-center justify-center mt-1 shadow-lg">
              <i className={`bx ${s.icon} text-white text-lg`} />
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-slate-800 dark:text-white mt-3">{s.value}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">{s.label}</p>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* ── Attendance Roster ── */}
        <div className="bg-white dark:bg-[#111c2d] rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between"
              style={{ background: 'var(--primary-soft)' }}>
            <div className="flex items-center gap-3">
              <div className="att-icon w-10 h-10 rounded-xl flex items-center justify-center shadow-lg">
                <i className="bx bx-calendar-check text-white text-xl" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 dark:text-white">{t('attendanceDashboard','Today\'s Attendance')}</h3>
                <p className="text-xs text-slate-500">{presentCount}/{totalStudents} · {attRate}%</p>
              </div>
            </div>
            <Link to="/dashboard/teacher/attendance"
              className="btn-primary flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition shadow">
              {t('markAttendance','Mark')} <i className="bx bx-chevron-right" />
            </Link>
          </div>
          {/* progress bar */}
          <div className="px-5 pt-3">
            <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div className="accent-progress h-full rounded-full transition-all duration-700" style={{ width: `${attRate}%` }} />
            </div>
          </div>
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 mt-2">
            {!classroom?.children?.length
              ? <p className="text-xs text-slate-400 text-center py-8">{t('noStudentsFound','No students found.')}</p>
              : classroom.children.map(child => {
                  const record   = attendance.records?.find(r => r.child?._id === child._id);
                  const isUnpaid = !isFreeMode && unpaidChildrenIds.has(child._id);
                  return (
                    <div key={child._id} className="flex items-center justify-between px-5 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                      <div className="flex items-center gap-2.5">
                        <div className="action-icon w-8 h-8 rounded-full flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0">
                          {child.firstName?.[0]}{child.lastName?.[0]}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-800 dark:text-white">{child.firstName} {child.lastName}</p>
                          {isUnpaid && <span className="text-[9px] font-bold bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400 px-1.5 py-0.5 rounded-full uppercase">Unpaid</span>}
                        </div>
                      </div>
                      <StatusPill status={record?.status} />
                    </div>
                  );
                })
            }
          </div>
        </div>

        {/* ── Right column ── */}
        <div className="space-y-5">

          {/* Quick Actions */}
          <div className="bg-white dark:bg-[#111c2d] rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
              <div className="att-icon w-9 h-9 rounded-xl flex items-center justify-center shadow">
                <i className="bx bx-grid-alt text-white text-lg" />
              </div>
              <h3 className="font-bold text-slate-800 dark:text-white">{t('quickActions','Quick Actions')}</h3>
            </div>
            <div className="p-4 grid grid-cols-2 gap-3">
              {[
                { label: t('markAttendance','Mark Attendance'), icon: 'bx-calendar-check', path: '/dashboard/teacher/attendance',   gradient: 'from-blue-500 to-indigo-500' },
                { label: t('dailyReports','Daily Reports'),      icon: 'bx-edit',           path: '/dashboard/teacher/daily-report', gradient: 'from-emerald-500 to-green-500' },
                { label: t('childList','Child List'),            icon: 'bx-list-ul',        path: '/dashboard/teacher/child-list',   gradient: 'from-teal-500 to-cyan-500' },
                { label: t('communication','Communication'),     icon: 'bx-message-square', path: '/dashboard/teacher/communication',gradient: 'from-violet-500 to-purple-500' },
              ].map(a => (
                <Link key={a.label} to={a.path}
                  className="group flex flex-col items-center gap-2.5 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 hover:bg-white dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 hover:shadow-md transition-all duration-200">
                  <div className="action-icon w-10 h-10 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <i className={`bx ${a.icon} text-white text-lg`} />
                  </div>
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 text-center leading-tight">{a.label}</span>
                </Link>
              ))}
            </div>
          </div>

          {/* Upcoming Appointments */}
          {appointments.length > 0 && (
            <div className="bg-white dark:bg-[#111c2d] rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
                <div className="att-icon w-9 h-9 rounded-xl flex items-center justify-center shadow-lg">
                  <i className="bx bx-calendar text-white text-lg" />
                </div>
                <h3 className="font-bold text-slate-800 dark:text-white">{t('upcomingAppointments','Appointments')}</h3>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {appointments.slice(0, 3).map(a => (
                  <div key={a._id} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                    <div className="w-8 h-8 rounded-xl bg-amber-500/10 flex items-center justify-center flex-shrink-0">
                      <i className="bx bx-time text-amber-500 text-sm" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{a.title}</p>
                      <p className="text-xs text-slate-400">
                        {new Date(a.scheduledAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · {new Date(a.scheduledAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Today's Meals */}
          {todayMeals.length > 0 && (
            <div className="bg-white dark:bg-[#111c2d] rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
                <div className="att-icon w-9 h-9 rounded-xl flex items-center justify-center shadow-lg">
                  <i className="bx bx-restaurant text-white text-lg" />
                </div>
                <h3 className="font-bold text-slate-800 dark:text-white">{t('mealsToday',"Today's Meals")}</h3>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {todayMeals.slice(0, 3).map(meal => (
                  <div key={meal._id} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                    <i className="bx bx-bowl-hot text-amber-400 text-lg flex-shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{meal.name}</p>
                      <p className="text-xs text-slate-400">{meal.time} · {meal.type}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TeacherDashboard;
