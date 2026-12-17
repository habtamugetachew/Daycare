import React, { useState, useEffect, useCallback, useMemo } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/useLanguage';

// ── Helpers ───────────────────────────────────────────────────────────────────
const fmt = (date) =>
  new Date(date).toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });

const fmtTime = (val) => {
  if (!val || val === '-') return '—';
  // Handle both ISO date strings and HH:MM strings
  if (val.includes('T') || val.includes('Z')) {
    return new Date(val).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return val;
};

const toInputDate = (d) => {
  const dt = new Date(d);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
};

// ── Status configs ────────────────────────────────────────────────────────────
const CHILD_STATUS_META = {
  present:              { label: 'Present',    color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400', dot: 'bg-emerald-500' },
  late:                 { label: 'Late',        color: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400',     dot: 'bg-amber-500'   },
  absent:               { label: 'Absent',      color: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400',         dot: 'bg-rose-500'    },
  sick:                 { label: 'Sick',        color: 'bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-400', dot: 'bg-purple-500'  },
  'authorized-absence': { label: 'Excused',     color: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-400',             dot: 'bg-sky-500'     },
  permission:           { label: 'Permission',  color: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-400',             dot: 'bg-sky-500'     },
  excused:              { label: 'Excused',     color: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-400',             dot: 'bg-sky-500'     },
};

const NANNY_STATUS_META = {
  present:  { label: 'Present',  color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400', dot: 'bg-emerald-500' },
  late:     { label: 'Late',     color: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400',     dot: 'bg-amber-500'   },
  absent:   { label: 'Absent',   color: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400',         dot: 'bg-rose-500'    },
  'on-leave': { label: 'On Leave', color: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-400', dot: 'bg-indigo-500' },
};

const StatusBadge = ({ status, metaMap }) => {
  const map = metaMap || CHILD_STATUS_META;
  const meta = map[status] || { label: status, color: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300', dot: 'bg-slate-400' };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${meta.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${meta.dot}`} />
      {meta.label}
    </span>
  );
};

// ── Reusable Pagination ───────────────────────────────────────────────────────
const Pagination = ({ page, pages, total, itemsPerPage, onPageChange }) => {
  const delta = 2;
  const range = [];
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || (i >= page - delta && i <= page + delta)) range.push(i);
  }
  const items = [];
  let prev = null;
  for (const i of range) {
    if (prev !== null && i - prev > 1) {
      items.push({ type: 'dots', mid: Math.round((prev + i) / 2), key: `d-${prev}-${i}` });
    }
    items.push({ type: 'page', num: i });
    prev = i;
  }

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
      <p className="text-xs text-slate-500 dark:text-slate-400 order-2 sm:order-1">
        Showing{' '}
        <span className="font-semibold text-slate-700 dark:text-slate-300">
          {Math.min((page - 1) * itemsPerPage + 1, total)}–{Math.min(page * itemsPerPage, total)}
        </span>{' '}
        of{' '}
        <span className="font-semibold text-slate-700 dark:text-slate-300">{total}</span>{' '}
        records
      </p>
      <div className="flex items-center gap-1 order-1 sm:order-2 flex-wrap justify-center">
        <button onClick={() => onPageChange(1)} disabled={page === 1}
          className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-500 hover:border-[#00ADB5] hover:text-[#00ADB5] disabled:opacity-30 disabled:cursor-not-allowed transition">
          <i className="bx bx-chevrons-left text-base" />
        </button>
        <button onClick={() => onPageChange(page - 1)} disabled={page <= 1}
          className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-500 hover:border-[#00ADB5] hover:text-[#00ADB5] disabled:opacity-30 disabled:cursor-not-allowed transition">
          <i className="bx bx-chevron-left text-base" />
        </button>

        {items.map(item =>
          item.type === 'dots' ? (
            <button key={item.key} onClick={() => onPageChange(item.mid)}
              className="w-8 h-8 flex items-center justify-center rounded-lg text-xs text-slate-400 hover:text-[#00ADB5] transition">
              •••
            </button>
          ) : (
            <button key={item.num} onClick={() => onPageChange(item.num)}
              className={`w-8 h-8 flex items-center justify-center rounded-lg text-xs font-bold transition border ${
                item.num === page
                  ? 'bg-[#00ADB5] border-[#00ADB5] text-white shadow-md shadow-[#00ADB5]/20'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-[#00ADB5] hover:text-[#00ADB5]'
              }`}>
              {item.num}
            </button>
          )
        )}

        <button onClick={() => onPageChange(page + 1)} disabled={page >= pages}
          className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-500 hover:border-[#00ADB5] hover:text-[#00ADB5] disabled:opacity-30 disabled:cursor-not-allowed transition">
          <i className="bx bx-chevron-right text-base" />
        </button>
        <button onClick={() => onPageChange(pages)} disabled={page === pages}
          className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-500 hover:border-[#00ADB5] hover:text-[#00ADB5] disabled:opacity-30 disabled:cursor-not-allowed transition">
          <i className="bx bx-chevrons-right text-base" />
        </button>
      </div>
    </div>
  );
};

const ITEMS_PER_PAGE = 10;

// ══════════════════════════════════════════════════════════════════════════════
// CHILD ATTENDANCE HISTORY TAB
// ══════════════════════════════════════════════════════════════════════════════
const ChildAttendanceHistory = ({ classrooms, canShowClassroomFilter, t }) => {
  const today    = new Date();
  const sevenAgo = new Date(today); sevenAgo.setDate(today.getDate() - 6);

  const [startDate, setStartDate] = useState(toInputDate(sevenAgo));
  const [endDate,   setEndDate]   = useState(toInputDate(today));
  const [status,    setStatus]    = useState('all');
  const [classroom, setClassroom] = useState('all');
  const [search,    setSearch]    = useState('');
  const [view,      setView]      = useState('grouped');
  const [page,      setPage]      = useState(1);
  const [records,   setRecords]   = useState([]);
  const [total,     setTotal]     = useState(0);
  const [pages,     setPages]     = useState(1);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState('');

  const fetchHistory = useCallback(async (p = 1) => {
    setLoading(true); setError('');
    try {
      const params = new URLSearchParams({ startDate, endDate, limit: ITEMS_PER_PAGE, page: p });
      if (status    !== 'all') params.set('status',      status);
      if (classroom !== 'all') params.set('classroomId', classroom);
      const res = await api.get(`/attendance?${params}`);
      setRecords(res.data.data  || []);
      setTotal(res.data.total   || 0);
      setPages(res.data.pages   || 1);
      setPage(p);
    } catch { setError('Failed to load attendance history.'); }
    finally  { setLoading(false); }
  }, [startDate, endDate, status, classroom]);

  useEffect(() => { fetchHistory(1); }, [fetchHistory]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return records;
    return records.filter(r =>
      `${r.child?.firstName || ''} ${r.child?.lastName || ''}`.toLowerCase().includes(q)
    );
  }, [records, search]);

  const grouped = useMemo(() => {
    const map = new Map();
    filtered.forEach(r => {
      const key = toInputDate(r.date);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(r);
    });
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered]);

  const stats = useMemo(() => {
    const s = { present: 0, absent: 0, late: 0, sick: 0, excused: 0 };
    filtered.forEach(r => {
      if      (r.status === 'present') s.present++;
      else if (r.status === 'absent')  s.absent++;
      else if (r.status === 'late')    s.late++;
      else if (r.status === 'sick')    s.sick++;
      else                             s.excused++;
    });
    return s;
  }, [filtered]);

  const applyPreset = (days) => {
    const end = new Date(); const start = new Date();
    start.setDate(end.getDate() - (days - 1));
    setStartDate(toInputDate(start)); setEndDate(toInputDate(end)); setPage(1);
  };

  return (
    <div className="space-y-5">
      {/* ── Filters ── */}
      <div className="bg-white dark:bg-[#0d1929] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-4 space-y-4">
        <div className="flex flex-wrap gap-2">
          {[7, 14, 30, 90].map(d => (
            <button key={d} onClick={() => applyPreset(d)}
              className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:border-[#00ADB5] hover:text-[#00ADB5] transition">
              Last {d} days
            </button>
          ))}
          <div className="ml-auto flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl p-1">
            {['grouped', 'table'].map(v => (
              <button key={v} onClick={() => setView(v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition capitalize ${view === v ? 'bg-white dark:bg-[#1e2d42] text-[#00ADB5] shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}>
                <i className={`bx ${v === 'grouped' ? 'bx-list-ul' : 'bx-table'} mr-1`} />{v}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wider">From</label>
            <input type="date" value={startDate} max={endDate}
              onChange={e => { setStartDate(e.target.value); setPage(1); }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1520] px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus:border-[#00ADB5] focus:outline-none focus:ring-2 focus:ring-[#00ADB5]/20" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wider">To</label>
            <input type="date" value={endDate} min={startDate} max={toInputDate(today)}
              onChange={e => { setEndDate(e.target.value); setPage(1); }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1520] px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus:border-[#00ADB5] focus:outline-none focus:ring-2 focus:ring-[#00ADB5]/20" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wider">Status</label>
            <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1520] px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus:border-[#00ADB5] focus:outline-none focus:ring-2 focus:ring-[#00ADB5]/20">
              <option value="all">All Statuses</option>
              <option value="present">Present</option>
              <option value="absent">Absent</option>
              <option value="late">Late</option>
              <option value="sick">Sick</option>
              <option value="authorized-absence">Excused / Permission</option>
            </select>
          </div>
          {canShowClassroomFilter ? (
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wider">Classroom</label>
              <select value={classroom} onChange={e => { setClassroom(e.target.value); setPage(1); }}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1520] px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus:border-[#00ADB5] focus:outline-none focus:ring-2 focus:ring-[#00ADB5]/20">
                <option value="all">All Classrooms</option>
                {classrooms.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
          ) : null}
        </div>
        <div className="relative">
          <i className="bx bx-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-base pointer-events-none" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by child name..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1520] pl-9 pr-4 py-2 text-sm text-slate-800 dark:text-slate-200 focus:border-[#00ADB5] focus:outline-none focus:ring-2 focus:ring-[#00ADB5]/20" />
        </div>
      </div>

      {/* ── Stats ── */}
      {!loading && filtered.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { key: 'present', label: 'Present',  color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20' },
            { key: 'absent',  label: 'Absent',   color: 'text-rose-600 dark:text-rose-400',       bg: 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/20'           },
            { key: 'late',    label: 'Late',      color: 'text-amber-600 dark:text-amber-400',     bg: 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/20'       },
            { key: 'sick',    label: 'Sick',      color: 'text-purple-600 dark:text-purple-400',   bg: 'bg-purple-50 dark:bg-purple-500/10 border-purple-200 dark:border-purple-500/20'   },
            { key: 'excused', label: 'Excused',   color: 'text-sky-600 dark:text-sky-400',         bg: 'bg-sky-50 dark:bg-sky-500/10 border-sky-200 dark:border-sky-500/20'               },
          ].map(s => (
            <div key={s.key} className={`rounded-2xl border p-4 ${s.bg} flex flex-col gap-1`}>
              <span className={`text-2xl font-extrabold ${s.color}`}>{stats[s.key]}</span>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{s.label}</span>
            </div>
          ))}
        </div>
      )}

      {error && <div className="flex items-center gap-3 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 rounded-2xl px-4 py-3 text-sm text-rose-600 dark:text-rose-400"><i className="bx bx-error-circle text-lg" />{error}</div>}
      {loading && <div className="flex items-center justify-center py-20 gap-3 text-slate-400"><i className="bx bx-loader-alt animate-spin text-2xl" /><span className="text-sm">Loading child attendance history...</span></div>}
      {!loading && filtered.length === 0 && !error && (
        <div className="flex flex-col items-center justify-center py-20 gap-3 text-slate-400">
          <i className="bx bx-calendar-x text-5xl opacity-30" />
          <p className="text-sm font-medium">No child attendance records found for this period.</p>
        </div>
      )}

      {/* ── Grouped view ── */}
      {!loading && filtered.length > 0 && view === 'grouped' && (
        <div className="space-y-4">
          {grouped.map(([dateKey, dayRecs]) => {
            const ds = { present: 0, absent: 0, late: 0, sick: 0, excused: 0 };
            dayRecs.forEach(r => {
              if (r.status === 'present') ds.present++;
              else if (r.status === 'absent') ds.absent++;
              else if (r.status === 'late')   ds.late++;
              else if (r.status === 'sick')   ds.sick++;
              else ds.excused++;
            });
            const rate = dayRecs.length > 0 ? Math.round((ds.present + ds.late) / dayRecs.length * 100) : 0;
            return (
              <div key={dateKey} className="bg-white dark:bg-[#0d1929] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-slate-50 dark:bg-[#0a1520] border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#00ADB5]/10 flex items-center justify-center"><i className="bx bx-calendar text-[#00ADB5] text-lg" /></div>
                    <div>
                      <p className="font-bold text-slate-800 dark:text-white text-sm">{fmt(dateKey)}</p>
                      <p className="text-[11px] text-slate-500">{dayRecs.length} records · {rate}% attendance rate</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ds.present > 0 && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">{ds.present} Present</span>}
                    {ds.absent  > 0 && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400">{ds.absent} Absent</span>}
                    {ds.late    > 0 && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400">{ds.late} Late</span>}
                    {ds.sick    > 0 && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-400">{ds.sick} Sick</span>}
                    {ds.excused > 0 && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-400">{ds.excused} Excused</span>}
                  </div>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {dayRecs.map(record => (
                    <div key={record._id} className="flex flex-wrap items-center gap-3 px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-teal-400 to-cyan-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                        {(record.child?.firstName?.[0] || '?').toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-[120px]">
                        <p className="text-sm font-semibold text-slate-800 dark:text-white">{record.child?.firstName || '—'} {record.child?.lastName || ''}</p>
                        {record.classroom?.name && <p className="text-[11px] text-slate-400">{record.classroom.name}</p>}
                      </div>
                      <StatusBadge status={record.status} metaMap={CHILD_STATUS_META} />
                      <div className="flex items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="flex items-center gap-1"><i className="bx bx-log-in text-emerald-400" />{fmtTime(record.checkIn?.time)}</span>
                        <span className="flex items-center gap-1"><i className="bx bx-log-out text-rose-400" />{fmtTime(record.checkOut?.time)}</span>
                      </div>
                      {record.napStart && (
                        <span className="flex items-center gap-1 text-[11px] text-indigo-400">
                          <i className="bx bx-moon" />{fmtTime(record.napStart)} – {fmtTime(record.napEnd)}
                          {record.napQuality && <span className="ml-1 capitalize">({record.napQuality})</span>}
                        </span>
                      )}
                      {record.notes && <span className="text-[11px] text-slate-400 italic truncate max-w-[160px]" title={record.notes}><i className="bx bx-note mr-1" />{record.notes}</span>}
                      {record.checkIn?.recordedBy?.fullName && <span className="text-[10px] text-slate-400 ml-auto shrink-0">by {record.checkIn.recordedBy.fullName}</span>}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Table view ── */}
      {!loading && filtered.length > 0 && view === 'table' && (
        <div className="bg-white dark:bg-[#0d1929] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0a1520]">
                  {['Date','Child','Classroom','Status','Check-In','Check-Out','Nap','Notes','Recorded By'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map(r => (
                  <tr key={r._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap font-medium">{fmt(r.date)}</td>
                    <td className="px-4 py-3 font-semibold text-slate-800 dark:text-white whitespace-nowrap">{r.child?.firstName || '—'} {r.child?.lastName || ''}</td>
                    <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{r.classroom?.name || '—'}</td>
                    <td className="px-4 py-3"><StatusBadge status={r.status} metaMap={CHILD_STATUS_META} /></td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">{fmtTime(r.checkIn?.time)}</td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">{fmtTime(r.checkOut?.time)}</td>
                    <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">{r.napStart ? `${fmtTime(r.napStart)} – ${fmtTime(r.napEnd)}` : '—'}</td>
                    <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 max-w-[180px] truncate">{r.notes || '—'}</td>
                    <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">{r.checkIn?.recordedBy?.fullName || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Pagination ── */}
      {!loading && total > 0 && (
        <Pagination page={page} pages={pages} total={total} itemsPerPage={ITEMS_PER_PAGE} onPageChange={fetchHistory} />
      )}
    </div>
  );
};

// ══════════════════════════════════════════════════════════════════════════════
// NANNY ATTENDANCE HISTORY TAB
// ══════════════════════════════════════════════════════════════════════════════
const NannyAttendanceHistory = ({ t }) => {
  const today    = new Date();
  const sevenAgo = new Date(today); sevenAgo.setDate(today.getDate() - 6);

  const [startDate, setStartDate] = useState(toInputDate(sevenAgo));
  const [endDate,   setEndDate]   = useState(toInputDate(today));
  const [status,    setStatus]    = useState('all');
  const [search,    setSearch]    = useState('');
  const [view,      setView]      = useState('grouped');
  const [page,      setPage]      = useState(1);
  const [records,   setRecords]   = useState([]);
  const [total,     setTotal]     = useState(0);
  const [pages,     setPages]     = useState(1);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState('');

  const fetchHistory = useCallback(async (p = 1) => {
    setLoading(true); setError('');
    try {
      const params = new URLSearchParams({ startDate, endDate, limit: ITEMS_PER_PAGE, page: p });
      if (status !== 'all') params.set('status', status);
      const res = await api.get(`/teacher-attendance/history?${params}`);
      setRecords(res.data.data  || []);
      setTotal(res.data.total   || 0);
      setPages(res.data.pages   || 1);
      setPage(p);
    } catch { setError('Failed to load nanny attendance history.'); }
    finally  { setLoading(false); }
  }, [startDate, endDate, status]);

  useEffect(() => { fetchHistory(1); }, [fetchHistory]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return records;
    return records.filter(r =>
      (r.teacher?.fullName || '').toLowerCase().includes(q)
    );
  }, [records, search]);

  const grouped = useMemo(() => {
    const map = new Map();
    filtered.forEach(r => {
      const key = toInputDate(r.date);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(r);
    });
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered]);

  const stats = useMemo(() => {
    const s = { present: 0, absent: 0, late: 0, onLeave: 0 };
    filtered.forEach(r => {
      if      (r.status === 'present')  s.present++;
      else if (r.status === 'absent')   s.absent++;
      else if (r.status === 'late')     s.late++;
      else if (r.status === 'on-leave') s.onLeave++;
    });
    return s;
  }, [filtered]);

  const applyPreset = (days) => {
    const end = new Date(); const start = new Date();
    start.setDate(end.getDate() - (days - 1));
    setStartDate(toInputDate(start)); setEndDate(toInputDate(end)); setPage(1);
  };

  return (
    <div className="space-y-5">
      {/* ── Filters ── */}
      <div className="bg-white dark:bg-[#0d1929] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-4 space-y-4">
        <div className="flex flex-wrap gap-2">
          {[7, 14, 30, 90].map(d => (
            <button key={d} onClick={() => applyPreset(d)}
              className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:border-[#00ADB5] hover:text-[#00ADB5] transition">
              Last {d} days
            </button>
          ))}
          <div className="ml-auto flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl p-1">
            {['grouped', 'table'].map(v => (
              <button key={v} onClick={() => setView(v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition capitalize ${view === v ? 'bg-white dark:bg-[#1e2d42] text-[#00ADB5] shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}>
                <i className={`bx ${v === 'grouped' ? 'bx-list-ul' : 'bx-table'} mr-1`} />{v}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wider">From</label>
            <input type="date" value={startDate} max={endDate}
              onChange={e => { setStartDate(e.target.value); setPage(1); }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1520] px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus:border-[#00ADB5] focus:outline-none focus:ring-2 focus:ring-[#00ADB5]/20" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wider">To</label>
            <input type="date" value={endDate} min={startDate} max={toInputDate(today)}
              onChange={e => { setEndDate(e.target.value); setPage(1); }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1520] px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus:border-[#00ADB5] focus:outline-none focus:ring-2 focus:ring-[#00ADB5]/20" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wider">Status</label>
            <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1520] px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus:border-[#00ADB5] focus:outline-none focus:ring-2 focus:ring-[#00ADB5]/20">
              <option value="all">All Statuses</option>
              <option value="present">Present</option>
              <option value="absent">Absent</option>
              <option value="late">Late</option>
              <option value="on-leave">On Leave</option>
            </select>
          </div>
        </div>
        <div className="relative">
          <i className="bx bx-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-base pointer-events-none" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by nanny name..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1520] pl-9 pr-4 py-2 text-sm text-slate-800 dark:text-slate-200 focus:border-[#00ADB5] focus:outline-none focus:ring-2 focus:ring-[#00ADB5]/20" />
        </div>
      </div>

      {/* ── Stats ── */}
      {!loading && filtered.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { key: 'present',  label: 'Present',  color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20' },
            { key: 'absent',   label: 'Absent',   color: 'text-rose-600 dark:text-rose-400',       bg: 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/20'           },
            { key: 'late',     label: 'Late',      color: 'text-amber-600 dark:text-amber-400',     bg: 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/20'       },
            { key: 'onLeave',  label: 'On Leave',  color: 'text-indigo-600 dark:text-indigo-400',   bg: 'bg-indigo-50 dark:bg-indigo-500/10 border-indigo-200 dark:border-indigo-500/20'   },
          ].map(s => (
            <div key={s.key} className={`rounded-2xl border p-4 ${s.bg} flex flex-col gap-1`}>
              <span className={`text-2xl font-extrabold ${s.color}`}>{stats[s.key]}</span>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{s.label}</span>
            </div>
          ))}
        </div>
      )}

      {error && <div className="flex items-center gap-3 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 rounded-2xl px-4 py-3 text-sm text-rose-600 dark:text-rose-400"><i className="bx bx-error-circle text-lg" />{error}</div>}
      {loading && <div className="flex items-center justify-center py-20 gap-3 text-slate-400"><i className="bx bx-loader-alt animate-spin text-2xl" /><span className="text-sm">Loading nanny attendance history...</span></div>}
      {!loading && filtered.length === 0 && !error && (
        <div className="flex flex-col items-center justify-center py-20 gap-3 text-slate-400">
          <i className="bx bx-calendar-x text-5xl opacity-30" />
          <p className="text-sm font-medium">No nanny attendance records found for this period.</p>
        </div>
      )}

      {/* ── Grouped view ── */}
      {!loading && filtered.length > 0 && view === 'grouped' && (
        <div className="space-y-4">
          {grouped.map(([dateKey, dayRecs]) => {
            const ds = { present: 0, absent: 0, late: 0, onLeave: 0 };
            dayRecs.forEach(r => {
              if      (r.status === 'present')  ds.present++;
              else if (r.status === 'absent')   ds.absent++;
              else if (r.status === 'late')     ds.late++;
              else                              ds.onLeave++;
            });
            return (
              <div key={dateKey} className="bg-white dark:bg-[#0d1929] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-slate-50 dark:bg-[#0a1520] border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-violet-500/10 flex items-center justify-center"><i className="bx bx-user-check text-violet-500 text-lg" /></div>
                    <div>
                      <p className="font-bold text-slate-800 dark:text-white text-sm">{fmt(dateKey)}</p>
                      <p className="text-[11px] text-slate-500">{dayRecs.length} nanny records</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ds.present  > 0 && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">{ds.present} Present</span>}
                    {ds.absent   > 0 && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400">{ds.absent} Absent</span>}
                    {ds.late     > 0 && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400">{ds.late} Late</span>}
                    {ds.onLeave  > 0 && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-400">{ds.onLeave} On Leave</span>}
                  </div>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {dayRecs.map(record => (
                    <div key={record._id} className="flex flex-wrap items-center gap-3 px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-400 to-purple-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                        {(record.teacher?.fullName?.[0] || '?').toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-[120px]">
                        <p className="text-sm font-semibold text-slate-800 dark:text-white">{record.teacher?.fullName || '—'}</p>
                        <p className="text-[11px] text-slate-400 capitalize">{record.teacher?.role || 'Nanny'}</p>
                      </div>
                      <StatusBadge status={record.status} metaMap={NANNY_STATUS_META} />
                      <div className="flex items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="flex items-center gap-1"><i className="bx bx-log-in text-emerald-400" />{fmtTime(record.checkIn)}</span>
                        <span className="flex items-center gap-1"><i className="bx bx-log-out text-rose-400" />{fmtTime(record.checkOut)}</span>
                      </div>
                      {record.note && <span className="text-[11px] text-slate-400 italic truncate max-w-[160px]" title={record.note}><i className="bx bx-note mr-1" />{record.note}</span>}
                      {record.markedBy?.fullName && <span className="text-[10px] text-slate-400 ml-auto shrink-0">by {record.markedBy.fullName}</span>}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Table view ── */}
      {!loading && filtered.length > 0 && view === 'table' && (
        <div className="bg-white dark:bg-[#0d1929] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0a1520]">
                  {['Date','Nanny','Status','Check-In','Check-Out','Note','Marked By'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map(r => (
                  <tr key={r._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap font-medium">{fmt(r.date)}</td>
                    <td className="px-4 py-3 font-semibold text-slate-800 dark:text-white whitespace-nowrap">{r.teacher?.fullName || '—'}</td>
                    <td className="px-4 py-3"><StatusBadge status={r.status} metaMap={NANNY_STATUS_META} /></td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">{fmtTime(r.checkIn)}</td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">{fmtTime(r.checkOut)}</td>
                    <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 max-w-[180px] truncate">{r.note || '—'}</td>
                    <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">{r.markedBy?.fullName || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Pagination ── */}
      {!loading && total > 0 && (
        <Pagination page={page} pages={pages} total={total} itemsPerPage={ITEMS_PER_PAGE} onPageChange={fetchHistory} />
      )}
    </div>
  );
};

// ══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ══════════════════════════════════════════════════════════════════════════════
const DailyAttendanceHistory = () => {
  const { user } = useAuth();
  const { t }    = useLanguage();

  const isAdminOrReception = ['admin', 'reception'].includes(user?.role);
  const [activeTab, setActiveTab] = useState('child');
  const [classrooms, setClassrooms] = useState([]);

  useEffect(() => {
    if (isAdminOrReception) {
      api.get('/classrooms').then(r => setClassrooms(r.data.data || [])).catch(() => {});
    }
  }, [isAdminOrReception]);

  return (
    <div className="space-y-6">

      {/* ── Page header ── */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[#00ADB5] mb-1">
          Attendance · History
        </p>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-white leading-tight">
          Daily Attendance History
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Browse past attendance records by date, name, or status
        </p>
      </div>

      {/* ── Tabs (admin & reception only) ── */}
      {isAdminOrReception && (
        <div className="bg-white dark:bg-[#0d1929] rounded-2xl p-2 flex flex-col sm:flex-row gap-2 border border-slate-200 dark:border-slate-800 shadow-sm">
          {[
            { id: 'child', icon: 'bx-child',      label: 'Child Attendance History',    sub: 'Browse daily check-ins and statuses for children',    badge: 'Children', badgeColor: 'bg-amber-500' },
            { id: 'nanny', icon: 'bx-user-check',  label: 'Nanny Attendance History',    sub: 'Browse nanny presence records marked by reception',   badge: 'Nannies',  badgeColor: 'bg-violet-500' },
          ].map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={`relative flex-1 flex items-center gap-4 px-5 py-4 rounded-xl text-left transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-[#00ADB5] ${
                  isActive
                    ? 'bg-[#00ADB5]/8 border border-[#00ADB5]/40 shadow-sm dark:bg-[#00ADB5]/10 dark:border-[#00ADB5]/30'
                    : 'border border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:border-slate-200 dark:hover:border-slate-700'
                }`}>
                <span className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 transition-all ${isActive ? 'bg-[#00ADB5]/15 text-[#00ADB5]' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>
                  <i className={`bx ${tab.icon} text-xl`} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-sm font-bold ${isActive ? 'text-[#00ADB5]' : 'text-slate-600 dark:text-slate-400'}`}>{tab.label}</span>
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full text-white ${tab.badgeColor}`}>{tab.badge}</span>
                  </div>
                  <p className={`text-xs mt-0.5 truncate ${isActive ? 'text-[#00ADB5]/60' : 'text-slate-400 dark:text-slate-500'}`}>{tab.sub}</p>
                </div>
                {isActive && <span className="absolute top-3 right-3 w-2 h-2 rounded-full bg-[#00ADB5] shadow-[0_0_6px_rgba(0,173,181,0.6)] animate-pulse" />}
              </button>
            );
          })}
        </div>
      )}

      {/* ── Tab content ── */}
      {activeTab === 'child' && (
        <ChildAttendanceHistory
          classrooms={classrooms}
          canShowClassroomFilter={isAdminOrReception}
          t={t}
        />
      )}
      {isAdminOrReception && activeTab === 'nanny' && (
        <NannyAttendanceHistory t={t} />
      )}
    </div>
  );
};

export default DailyAttendanceHistory;
