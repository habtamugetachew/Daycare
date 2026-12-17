import React, { useState, useEffect, useRef } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/useLanguage';
import {
  Lock,
  ShieldCheck,
  Users,
  User,
  Sun,
  Video,
  Mic,
  Volume2,
  VolumeX,
  Camera,
  Maximize2,
  Minimize2,
  Settings,
  Wifi,
  Heart,
  Eye,
  EyeOff,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Grid,
  Square,
  ChevronDown,
  Check,
  Baby,
  Clock,
  History,
  Download,
  Play,
  Pause,
  Trash2,
  Film,
  HardDrive,
  Sliders,
  Calendar,
  X,
  Sparkles,
  Radio,
  Timer,
  Save,
  Search
} from 'lucide-react';

const LiveStreamMonitoring = () => {
  const { user } = useAuth();
  const { t, locale } = useLanguage();

  // Multi-language helper
  const isAm = locale === 'am';
  const isOm = locale === 'om';
  const isTi = locale === 'ti';
  const loc = (en, am, om, ti) => {
    if (isAm) return am || en;
    if (isOm) return om || en;
    if (isTi) return ti || en;
    return en;
  };

  // Data state
  const [rooms, setRooms] = useState([]);
  const [selectedRoomId, setSelectedRoomId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  // Parent multi-child states
  const [parentChildren, setParentChildren] = useState([]);
  const [selectedChildId, setSelectedChildId] = useState(null);
  const [isChildDropdownOpen, setIsChildDropdownOpen] = useState(false);
  const childDropdownRef = useRef(null);

  // Interactive video controls
  const [volume, setVolume] = useState(65);
  const [isMuted, setIsMuted] = useState(false);
  const [isMicActive, setIsMicActive] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [streamQuality, setStreamQuality] = useState('1080p');
  const [nightVision, setNightVision] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Room switcher dropdown state
  const [isRoomDropdownOpen, setIsRoomDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Admin view toggle (single vs matrix)
  const [viewMode, setViewMode] = useState('single');

  // 24-Hour History & Settings state
  const [mainTab, setMainTab] = useState('live'); // 'live' | 'history'
  const [showHistorySettings, setShowHistorySettings] = useState(false);
  const [streamSettings, setStreamSettings] = useState({
    autoRecord: true,
    retentionHours: 24,
    recordingCycleHours: 24,
    autoPurgeAfter24h: true,
    recordQuality: '1080p',
    recordAudio: true,
    storageUsedMB: 1420,
    storageLimitMB: 51200
  });

  const usedStorageGB = ((Number(streamSettings?.storageUsedMB ?? streamSettings?.usedStorageMB ?? 1420)) / 1024).toFixed(2);
  const maxStorageGB = Math.max(1, Math.round((Number(streamSettings?.storageLimitMB ?? streamSettings?.maxStorageMB ?? 51200)) / 1024));
  const storagePercent = Math.min(100, Math.max(2, Math.round(((Number(streamSettings?.storageUsedMB ?? streamSettings?.usedStorageMB ?? 1420)) / (Number(streamSettings?.storageLimitMB ?? streamSettings?.maxStorageMB ?? 51200))) * 100)));
  const [savingSettings, setSavingSettings] = useState(false);
  const [historyList, setHistoryList] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyFilterRoom, setHistoryFilterRoom] = useState('all');
  const [historySearch, setHistorySearch] = useState('');
  const [savingToHistory, setSavingToHistory] = useState(false);
  const [playbackModalItem, setPlaybackModalItem] = useState(null);

  const playerContainerRef = useRef(null);
  const videoRef = useRef(null);

  // Live real-time clock updating every second
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Synchronize audio volume and mute state with video element
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
      videoRef.current.volume = isMuted ? 0 : volume / 100;
      const playPromise = videoRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          if (videoRef.current) {
            videoRef.current.muted = true;
            setIsMuted(true);
            videoRef.current.play().catch(() => {});
          }
        });
      }
    }
  }, [isMuted, volume]);

  // Close dropdowns on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsRoomDropdownOpen(false);
      }
      if (childDropdownRef.current && !childDropdownRef.current.contains(e.target)) {
        setIsChildDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Map room name to its corresponding video feed if available (Rainbow Room video feed)
  const getRoomVideo = (name = '', angle = 1) => {
    const lower = (name || '').toLowerCase();
    if (
      lower.includes('rainbow') ||
      lower.includes('rain bow') ||
      lower.includes('rein bow') ||
      lower.includes('reinbow') ||
      (angle === 2 && !lower.includes('sunshine') && !lower.includes('play'))
    ) {
      return '/assets/images/rein%20bow%20room.mp4';
    }
    return null;
  };

  // Map room name and optional angle index to its corresponding camera feed photo
  const getRoomImage = (name = '', angle = 1) => {
    if (angle === 2) return '/assets/images/daycare-rainbow-room.jpg';
    if (angle === 3) return '/assets/images/daycare-play-area.jpg';
    const lower = (name || '').toLowerCase();
    if (lower.includes('rainbow') || lower.includes('art') || lower.includes('color')) {
      return '/assets/images/daycare-rainbow-room.jpg';
    }
    if (lower.includes('play') || lower.includes('activity')) {
      return '/assets/images/daycare-play-area.jpg';
    }
    return '/assets/images/daycare-sunshine-room.jpg';
  };

  // Format timestamp: "Sep 21, 2026  12:31:24 PM" exactly like reference image
  const formatLiveTimestamp = (date) => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[date.getMonth()];
    const day = date.getDate();
    const year = date.getFullYear();
    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    return `${month} ${day}, ${year}  ${hours}:${minutes}:${seconds} ${ampm}`;
  };

  // Fetch permitted rooms from backend
  const fetchRooms = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/live-stream/rooms');
      if (res.data.success) {
        const roomList = res.data.data || [];
        setRooms(roomList);
        const myKids = res.data.myChildren || [];
        setParentChildren(myKids);

        if (myKids.length > 0) {
          setSelectedChildId(prev => prev || myKids[0]._id);
          if (myKids[0].classroomId) {
            setSelectedRoomId(prev => prev || myKids[0].classroomId);
          }
        } else if (roomList.length > 0 && !selectedRoomId) {
          setSelectedRoomId(roomList[0].roomId);
        }
      }
    } catch (err) {
      // For teachers with no assigned classroom yet, or any other non-critical error,
      // just log it — the page still renders with placeholder content.
      console.warn('Live stream rooms fetch:', err.response?.data?.message || err.message);
      // Only show an error if it's truly unexpected (not a "no rooms" situation)
      if (err.response?.status && err.response.status !== 404 && err.response.status !== 403) {
        setError(err.response?.data?.message || 'Failed to connect to daycare live monitoring server.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Fetch Stream History
  const fetchHistory = async () => {
    try {
      setHistoryLoading(true);
      const res = await api.get('/live-stream/history');
      if (res.data.success) {
        setHistoryList(res.data.data || []);
      }
    } catch (err) {
      console.warn('Live stream history fetch:', err.response?.data?.message || err.message);
    } finally {
      setHistoryLoading(false);
    }
  };

  // Fetch Stream Settings
  const fetchSettings = async () => {
    try {
      const res = await api.get('/live-stream/settings');
      if (res.data.success && res.data.data) {
        setStreamSettings(res.data.data);
      }
    } catch (err) {
      console.warn('Live stream settings fetch:', err.response?.data?.message || err.message);
    }
  };

  useEffect(() => {
    fetchRooms();
    fetchSettings();
    fetchHistory();
  }, []);

  // Save Settings Handler
  const handleSaveSettings = async (e) => {
    if (e) e.preventDefault();
    try {
      setSavingSettings(true);
      const res = await api.put('/live-stream/settings', streamSettings);
      if (res.data.success) {
        setStreamSettings(res.data.data);
        setActionSuccess(loc(
          'Live stream and 24-hour history settings saved successfully!',
          'የቀጥታ ስርጭት እና የ 24-ሰዓት ሂስትሪ ሴቲንግ በተሳካ ሁኔታ ተቀምጧል!',
          'Qindaa\'inni tamsaasa kallattii fi kuusaa sa\'aatii 24 milkaa\'inaan olkaa\'ameera!',
          'ናይ ቀጥታ ፈነወን ናይ 24 ሰዓት መዝገብን ቅጥዒ ብዓወት ተዓቂቡ!'
        ));
        setTimeout(() => setActionSuccess(''), 3500);
        setShowHistorySettings(false);
      }
    } catch (err) {
      setError(err.response?.data?.message || loc(
        'Failed to update settings',
        'ሴቲንጉን ማስተካከል አልተቻለም',
        'Qindaa\'ina haaromsuun hin danda\'amne',
        'ቅጥዒ ምዕራይ ኣይተኻእለን'
      ));
      setTimeout(() => setError(''), 4000);
    } finally {
      setSavingSettings(false);
    }
  };

  // Archive Current Active Feed to 24H History
  const handleArchiveCurrentSession = async () => {
    try {
      setSavingToHistory(true);
      const targetRoom = selectedRoom || { roomId: 'default', name: roomName };
      const res = await api.post('/live-stream/history', {
        classroom: targetRoom.roomId,
        roomName: targetRoom.name || roomName,
        title: `${targetRoom.name || roomName} Live Session`,
        durationMinutes: 45,
        resolution: streamQuality || '1080p',
        videoUrl: getRoomVideo(targetRoom.name) || '/assets/images/rein%20bow%20room.mp4'
      });
      if (res.data.success) {
        setActionSuccess(loc(
          'Current stream archived to 24-hour history (retained for 24h)!',
          'የቀጥታ ስርጭቱ በ 24-ሰዓት ሂስትሪ ውስጥ ተቀምጧል! ለ 24 ሰዓት ይቆያል።',
          'Tamsaasni ammaa kuusaa sa\'aatii 24tti olkaa\'ameera (sa\'aatii 24f tura)!',
          'ናይ ሕጂ ፈነወ ናብ ናይ 24 ሰዓት መዝገብ ተዓቂቡ (ን 24 ሰዓት ይጸንሕ)!'
        ));
        setTimeout(() => setActionSuccess(''), 4000);
        fetchHistory();
      }
    } catch (err) {
      setError(err.response?.data?.message || loc(
        'Failed to archive stream recording',
        'ስርጭቱን ወደ ሂስትሪ ማስቀመጥ አልተቻለም',
        'Tamsaasa olkaawuun hin danda\'amne',
        'ፈነወ ናብ መዝገብ ምእታው ኣይተኻእለን'
      ));
      setTimeout(() => setError(''), 4000);
    } finally {
      setSavingToHistory(false);
    }
  };

  // Delete History Item
  const handleDeleteHistoryItem = async (historyId, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm(loc(
      'Do you want to delete this 24-hour recording?',
      'ይህንን የ 24-ሰዓት ስርጭት ሂስትሪ መሰረዝ ይፈልጋሉ?',
      'Galmee sa\'aatii 24 kana haquu barbaadduu?',
      'ነዚ ናይ 24 ሰዓት ቅዳሕ ክትድምስሶ ትደሊ ዲኻ?'
    ))) return;
    try {
      const res = await api.delete(`/live-stream/history/${historyId}`);
      if (res.data.success) {
        setHistoryList(prev => prev.filter(item => item._id !== historyId));
        setActionSuccess(loc(
          'Recording deleted successfully!',
          'ሂስትሪው በተሳካ ሁኔታ ተሰርዟል!',
          'Galmeen milkaa\'inaan haqameera!',
          'እቲ ቅዳሕ ብዓወት ተደምሲሱ!'
        ));
        setTimeout(() => setActionSuccess(''), 3000);
      }
    } catch (err) {
      setError(err.response?.data?.message || loc(
        'Failed to delete stream history item',
        'ሂስትሪውን መሰረዝ አልተቻለም',
        'Galmee haquun hin danda\'amne',
        'ነቲ ቅዳሕ ምድምሳስ ኣይተኻእለን'
      ));
      setTimeout(() => setError(''), 4000);
    }
  };

  const filteredHistory = historyList.filter(item => {
    const matchesRoom = historyFilterRoom === 'all' || item.classroom === historyFilterRoom || item.roomName?.toLowerCase().includes(historyFilterRoom.toLowerCase());
    const matchesSearch = !historySearch || 
      item.title?.toLowerCase().includes(historySearch.toLowerCase()) || 
      item.roomName?.toLowerCase().includes(historySearch.toLowerCase());
    return matchesRoom && matchesSearch;
  });

  const selectedRoom = rooms.find(r => r.roomId === selectedRoomId) || rooms[0] || null;
  const selectedChild = parentChildren.find(c => c._id === selectedChildId) || parentChildren[0] || null;

  // Derive display values matching the screenshot
  const roomName = selectedRoom?.name || selectedChild?.classroomName || 'Sunshine Room';
  const childrenCount = selectedRoom ? (selectedRoom.enrolledCount || selectedRoom.visibleChildren?.length || 8) : 8;
  const nannyName = selectedRoom?.teacher?.fullName?.split(' ')[0] || user?.fullName?.split(' ')[0] || 'Sarah';

  // Toggle Mute
  const toggleMute = () => {
    setIsMuted(!isMuted);
  };

  // Volume Change
  const handleVolumeChange = (e) => {
    const val = Number(e.target.value);
    setVolume(val);
    if (val === 0) setIsMuted(true);
    else if (isMuted) setIsMuted(false);
  };

  // Toggle Mic
  const toggleMic = () => {
    const nextMic = !isMicActive;
    setIsMicActive(nextMic);
    setActionSuccess(nextMic ? loc(
      'Classroom audio active',
      'የክፍሉ ድምጽ በርቷል',
      'Sagaleen kutaa banaadha',
      'ናይ ክፍሊ ድምጺ ተኸፊቱ'
    ) : loc(
      'Classroom audio muted',
      'የክፍሉ ድምጽ ጠፍቷል',
      'Sagaleen kutaa cufameera',
      'ናይ ክፍሊ ድምጺ ተዓጽዩ'
    ));
    setTimeout(() => setActionSuccess(''), 2500);
  };

  // Fullscreen Handler
  const toggleFullscreen = () => {
    if (!playerContainerRef.current) return;
    if (!document.fullscreenElement) {
      playerContainerRef.current.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  useEffect(() => {
    const handleFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Take Snapshot Download
  const handleTakeSnapshot = () => {
    try {
      if (videoRef.current && getRoomVideo(roomName)) {
        const video = videoRef.current;
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth || 1920;
        canvas.height = video.videoHeight || 1080;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        // Watermark
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.fillRect(30, canvas.height - 80, 520, 50);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText(`${roomName} - Camera 01  |  ${formatLiveTimestamp(currentTime)}`, 45, canvas.height - 48);

        const dataUrl = canvas.toDataURL('image/png');
        const filename = `Mint-Daycare-${roomName.replace(/\s+/g, '-')}-${Date.now()}.png`;
        const link = document.createElement('a');
        link.download = filename;
        link.href = dataUrl;
        link.click();

        setActionSuccess(loc(
          'Snapshot saved to downloads!',
          'ፎቶው ወደ ዳውንሎድ ተቀምጧል!',
          'Suurri buufataatti olkaa\'ameera!',
          'ስእሊ ናብ ዳውንሎድ ተዓቂቡ!'
        ));
        setTimeout(() => setActionSuccess(''), 3000);
        return;
      }

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = getRoomImage(roomName);
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 1920;
        canvas.height = img.naturalHeight || 1080;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);

        // Watermark
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.fillRect(30, canvas.height - 80, 520, 50);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText(`${roomName} - Camera 01  |  ${formatLiveTimestamp(currentTime)}`, 45, canvas.height - 48);

        const dataUrl = canvas.toDataURL('image/png');
        const filename = `Mint-Daycare-${roomName.replace(/\s+/g, '-')}-${Date.now()}.png`;
        const link = document.createElement('a');
        link.download = filename;
        link.href = dataUrl;
        link.click();

        setActionSuccess(loc(
          'Snapshot saved to downloads!',
          'ፎቶው ወደ ዳውንሎድ ተቀምጧል!',
          'Suurri buufataatti olkaa\'ameera!',
          'ስእሊ ናብ ዳውንሎድ ተዓቂቡ!'
        ));
        setTimeout(() => setActionSuccess(''), 3000);
      };
    } catch (err) {
      console.error('Snapshot failed:', err);
    }
  };

  // Privacy Toggle
  const handleTogglePrivacy = async (roomId, currentPrivacy) => {
    try {
      const res = await api.put(`/live-stream/rooms/${roomId}/settings`, {
        privacyMode: !currentPrivacy
      });
      if (res.data.success) {
        setRooms(prev => prev.map(r => r.roomId === roomId ? { ...r, privacyMode: !currentPrivacy } : r));
        setActionSuccess(!currentPrivacy ? loc(
          'Privacy mode enabled (Camera masked)',
          'የግላዊነት ሁነታ በርቷል (ካሜራው ተሸፍኗል)',
          'Haalli dhuunfaa banameera (Kaameraan haguugameera)',
          'ናይ ብሕትውና ሁነታ ተኸፊቱ (ካሜራ ተኸዊሉ)'
        ) : loc(
          'Privacy mode disabled (Feed restored)',
          'የግላዊነት ሁነታ ጠፍቷል (ካሜራው ተመልሷል)',
          'Haalli dhuunfaa cufameera (Kaameraan deebi\'eera)',
          'ናይ ብሕትውና ሁነታ ተዓጽዩ (ካሜራ ተመሊሱ)'
        ));
        setTimeout(() => setActionSuccess(''), 3000);
      }
    } catch (err) {
      setError(err.response?.data?.message || loc(
        'Could not update camera privacy.',
        'የካሜራ ግላዊነት ማስተካከል አልተቻለም።',
        'Nageenya kaameraa haaromsuun hin danda\'amne.',
        'ናይ ካሜራ ብሕትውና ምዕራይ ኣይተኻእለን።'
      ));
    }
  };

  const isAdminOrReception = user?.role === 'admin' || user?.role === 'reception';
  const isTeacher = user?.role === 'teacher';
  const isParent = user?.role === 'parent';

  return (
    <div className="space-y-5 animate-fade-in text-slate-800 dark:text-slate-100 font-sans select-none">
      {/* ── 1. Top Header Bar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Left Side: Glowing Green Lock + Title + Live Badge */}
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/20 border border-emerald-500/30 dark:border-emerald-500/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-lg shadow-emerald-500/10 shrink-0">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl lg:text-[26px] font-bold text-slate-900 dark:text-white tracking-tight leading-none">
                {loc('Live Stream', 'የቀጥታ ቪዲዮ ስርጭት', 'Tamsaasa Kallattii', 'ቀጥታ ፈነወ')}
              </h1>
              <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse"></span>
                {loc('LIVE', 'በቀጥታ', 'KALLATTII', 'ብቀጥታ')}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">
              {loc('Real-Time Live Video Streaming & Room Monitoring', 'የክፍል ውስጥ የቀጥታ ቪዲዮ ስርጭት እና ደህንነት ክትትል', 'Hordoffii fi Tamsaasa Viidiyoo Kallattii Yeroo Qabatamaa', 'ናይ ሓቂ ግዜ ቀጥታ ቪድዮ ምክትታልን ድሕንነትን')}
            </p>
          </div>
        </div>

        {/* Right Side: Focus & Multi-Cam Switcher + Role Scope Banner */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* Focus & Multi-Cam Toggle Pill */}
          <div className="flex items-center bg-slate-100 dark:bg-[#071f30] p-1 rounded-xl border border-slate-200 dark:border-teal-500/40 shadow-inner">
            <button
              type="button"
              onClick={() => setViewMode('single')}
              className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                viewMode === 'single'
                  ? 'bg-[#00b4d8] text-white shadow-md shadow-cyan-500/25'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Square className="w-3.5 h-3.5 stroke-[2.5]" />
              {loc('Focus', 'ነጠላ እይታ', 'Xiyyeeffannoo', 'ነጸላ ርእየት')}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('matrix')}
              className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                viewMode === 'matrix'
                  ? 'bg-[#00b4d8] text-white shadow-md shadow-cyan-500/25'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Grid className="w-3.5 h-3.5 stroke-[2.5]" />
              {loc('Multi-Cam', 'ባለብዙ ካሜራ', 'Kaameraa Hedduu', 'ብዙሕ ካሜራ')}
            </button>
          </div>

          {/* Access Scope Banner matching user mockup */}
          <div className="bg-white dark:bg-[#071f30] border border-slate-200 dark:border-teal-500/40 rounded-2xl px-5 py-2.5 flex items-center gap-3.5 shadow-sm dark:shadow-lg transition-colors">
            <div className="w-9 h-9 rounded-full bg-teal-500/10 dark:bg-teal-500/15 border border-teal-500/20 dark:border-teal-500/30 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-white leading-tight">
                {isAdminOrReception && loc('Full Campus Access', 'የሙሉ ግቢ መዳረሻ', 'Eeyyama Guutuu Mooraa', 'ምሉእ መእተዊ ግቢ')}
                {isTeacher && loc('Assigned Classroom Access', 'የተመደበ ክፍል መዳረሻ', 'Eeyyama Kutaa Ramadamee', 'ዝተመደበ ክፍሊ ፍቓድ')}
                {isParent && loc('Child Monitoring Access', 'የልጅ ክትትል መዳረሻ', 'Eeyyama Hordoffii Mucaa', 'ናይ ቆልዓ ምክትታል ፍቓድ')}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {isAdminOrReception && loc('Monitoring all active classrooms', 'ሁሉንም ንቁ ክፍሎች በመከታተል ላይ', 'Kutaalee hojjetan hunda hordofaa jira', 'ንኹሎም ንጡፋት ክፍልታት ምክትታል')}
                {isTeacher && loc('Monitoring your assigned classroom feeds', 'የተመደቡበትን ክፍል ስርጭት በመከታተል ላይ', 'Tamsaasa kutaa keessan ramadame hordofaa jira', 'ናይ ዝተመደበልኩም ክፍሊ ፈነወታት ምክትታል')}
                {isParent && (parentChildren.length > 1
                  ? loc("Monitoring your children's feeds", "የልጆችዎን የቀጥታ ስርጭት በመከታተል ላይ", "Tamsaasa ijoollee keessanii hordofaa jira", "ናይ ቆልዑትኩም ቀጥታ ፈነወ ምክትታል")
                  : loc("Monitoring your child's classroom", "የልጅዎን ክፍል በመከታተል ላይ", "Kutaa mucaa keessanii hordofaa jira", "ናይ ቆልዓኹም ክፍሊ ምክትታል"))}
              </p>
            </div>
            <div className="w-9 h-9 rounded-full bg-emerald-500/10 border border-emerald-500/20 dark:border-teal-500/30 text-emerald-600 dark:text-teal-400 flex items-center justify-center ml-2 shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>

      {/* ── Tab Switcher & 24H Controls Bar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-[#071f30] p-2.5 rounded-2xl border border-slate-200/80 dark:border-teal-500/30 shadow-sm">
        {/* Left: Main Tab Switcher (Live Feed vs 24H History) */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMainTab('live')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              mainTab === 'live'
                ? 'bg-teal-600 text-white shadow-md shadow-teal-500/25 ring-2 ring-teal-400/30'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5'
            }`}
          >
            <Radio className={`w-3.5 h-3.5 ${mainTab === 'live' ? 'text-red-300 animate-pulse' : 'text-slate-400'}`} />
            <span>{loc('Live Feed', 'ቀጥታ ስርጭት', 'Tamsaasa Kallattii', 'ቀጥታ ፈነወ')}</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          </button>

          <button
            type="button"
            onClick={() => setMainTab('history')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              mainTab === 'history'
                ? 'bg-teal-600 text-white shadow-md shadow-teal-500/25 ring-2 ring-teal-400/30'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>{loc('24-Hour Archive', '24-ሰዓት ማህደር', 'Kuusaa Sa\'aatii 24', 'ናይ 24-ሰዓት መዝገብ')}</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-teal-500/20 text-teal-300 border border-teal-500/30">
              {historyList.length}
            </span>
          </button>
        </div>

        {/* Right: Quick 24H History Settings Button + Archive Now Button */}
        <div className="flex items-center gap-2 self-end sm:self-auto">
          {mainTab === 'live' && (
            <button
              type="button"
              onClick={handleArchiveCurrentSession}
              disabled={savingToHistory}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-600/90 hover:bg-red-500 text-white text-xs font-bold transition-all shadow-md shadow-red-600/20 cursor-pointer disabled:opacity-50"
              title={loc('Archive current live stream to 24-hour history', 'አሁን ያለውን ስርጭት ወደ 24-ሰዓት ሂስትሪ አስቀምጥ', 'Tamsaasa ammaa gara kuusaa sa\'aatii 24tti dabali', 'ናይ ሕጂ ፈነወ ናብ ናይ 24 ሰዓት መዝገብ ኣእቱ')}
            >
              <Film className={`w-3.5 h-3.5 ${savingToHistory ? 'animate-spin' : ''}`} />
              <span>{savingToHistory ? loc('Archiving...', 'በመቀመጥ ላይ...', 'Kuusaa jira...', 'ኣብ ምዕቃብ...') : loc('Archive Now (24H)', 'ስርጭቱን አስቀምጥ (24H)', 'Amma Kuusi (24H)', 'ሕጂ መዝግብ (24H)')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              const nextState = !showHistorySettings;
              setShowHistorySettings(nextState);
              if (nextState) {
                setTimeout(() => {
                  document.getElementById('video-settings-card')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }, 50);
              }
            }}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer shadow-sm ${
              showHistorySettings
                ? 'bg-teal-600 text-white border-teal-500 shadow-teal-500/30 ring-2 ring-teal-400/40'
                : 'bg-gradient-to-r from-teal-500/10 to-emerald-500/10 hover:from-teal-500/20 hover:to-emerald-500/20 border-teal-500/40 text-teal-600 dark:text-teal-300 hover:shadow-teal-500/20'
            }`}
            title={loc('Live Stream & 24-Hour Archive Settings', 'የቀጥታ ስርጭት እና የ 24-ሰዓት ሂስትሪ ሴቲንግ', 'Qindaa\'ina Tamsaasaa fi Kuusaa 24H', 'ናይ ፈነወን ናይ 24H መዝገብን ቅጥዒ')}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>⚙️ {loc('24H Settings', 'የ 24-ሰዓት ሴቲንግ', 'Qindaa\'ina 24H', 'ናይ 24H ቅጥዒ')}</span>
            <span className={`w-1.5 h-1.5 rounded-full ${showHistorySettings ? 'bg-white' : 'bg-emerald-400 animate-pulse'}`} />
          </button>
        </div>
      </div>

      {/* ── TOP VIDEO SETTINGS CARD (ከላይ ቶፕ ላይ የሚታይ) ── */}
      {showHistorySettings && (
        <div id="video-settings-card" className="scroll-mt-6 bg-[#081827] border-2 border-teal-500/60 rounded-2xl p-4 sm:p-5 shadow-2xl text-slate-100 space-y-4 animate-fade-in ring-4 ring-teal-500/10 transition-all">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-500/30 text-teal-400 flex items-center justify-center shadow-lg shadow-teal-500/20 shrink-0">
                <Sliders className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-white leading-tight">
                  ⚙️ {loc('Live Stream & 24-Hour Archive Settings', 'የቀጥታ ስርጭት እና የ 24-ሰዓት ሂስትሪ ሴቲንግ', 'Qindaa\'ina Tamsaasaa fi Kuusaa 24H', 'ናይ ፈነወን ናይ 24H መዝገብን ቅጥዒ')}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {loc(
                    'Configure automated 24-hour recording, retention cycles, and video storage',
                    'ሁሉንም የቀጥታ ስርጭቶች በራስ-ሰር በየ 24 ሰዓት ለመመዝገብና ለማቆየት ማስተካከያ',
                    'Waraabbii sa\'aatii 24, marsaa tursiisaa fi kuusaa viidiyoo qindeessi',
                    'ኣውቶማቲክ ናይ 24 ሰዓት ቅዳሕን ናይ ቪድዮ መኽዘንን ኣመዓራሪ'
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowHistorySettings(false)}
              className="p-1.5 sm:p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors cursor-pointer"
              title={loc('Close Settings', 'ሴቲንግ ዝጋ', 'Qindaa\'ina Cufi', 'ቅጥዒ ዕጾ')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {/* Setting 1: Auto Record All Feeds */}
              <div className="bg-[#0b2438] border border-teal-900/60 rounded-xl p-3.5 flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Film className="w-4 h-4 text-teal-400" />
                    <p className="text-xs sm:text-sm font-bold text-white">
                      {loc('Auto-Record All Feeds', 'ሁሉንም ሂስትሪ በራስ-ሰር አስቀምጥ', 'Tamsaasa Hunda Ofumaan Waraabi', 'ንኹሉ ፈነወታት ብኣውቶማቲክ ቅዳሕ')}
                    </p>
                    <span className="px-2 py-0.2 rounded-full text-[9px] font-bold bg-teal-500/20 text-teal-300">
                      Auto-Record
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    {loc(
                      'Automatically archive all classroom live streams into the rolling 24-hour history.',
                      'የሁሉም ክፍሎች የቀጥታ ስርጭቶች በራስ-ሰር ወደ 24-ሰዓት ማህደር ይቀመጣሉ።',
                      'Tamsaasa kutaalee hunda ofumaan gara kuusaa sa\'aatii 24tti galcha.',
                      'ናይ ኩሎም ክፍልታት ቀጥታ ፈነወታት ብኣውቶማቲክ ናብ ናይ 24 ሰዓት መዝገብ ይኣቱ።'
                    )}
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={streamSettings.autoRecord}
                    onChange={(e) => setStreamSettings({ ...streamSettings, autoRecord: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-500"></div>
                </label>
              </div>

              {/* Setting 3: Auto Purge after 24H */}
              <div className="bg-[#0b2438] border border-teal-900/60 rounded-xl p-3.5 flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Trash2 className="w-4 h-4 text-amber-400" />
                    <p className="text-xs sm:text-sm font-bold text-white">
                      {loc('Auto-Purge Expired Recordings', 'ከ 24 ሰዓት በኋላ በራስ-ሰር አጽዳ', 'Galmee Yeroon Darbe Ofumaan Haqi', 'ግዚኦም ዝሓለፈ ቅዳሓት ብኣውቶማቲክ ኣጽሪ')}
                    </p>
                    <span className="px-2 py-0.2 rounded-full text-[9px] font-bold bg-amber-500/20 text-amber-300">
                      Auto-Purge
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    {loc(
                      'Automatically remove recordings older than 24 hours to optimize disk storage.',
                      'የ 24 ሰዓት ቆይታው ያለቀበት ሂስትሪ ማከማቻን ለመቆጠብ በራስ-ሰር ይሰረዛል።',
                      'Kuusaa qusachuuf galmee sa\'aatii 24 caale ofumaan haqa.',
                      'ቦታ መኽዘን ንምቑጣብ ልዕሊ 24 ሰዓት ዝገበሩ ብኣውቶማቲክ ይድምሰሱ።'
                    )}
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={streamSettings.autoPurgeAfter24h}
                    onChange={(e) => setStreamSettings({ ...streamSettings, autoPurgeAfter24h: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
                </label>
              </div>
            </div>

            {/* Setting 2: Retention Policy: 24 Hours Highlight */}
            <div className="bg-gradient-to-r from-teal-950/80 to-[#071f30] border-2 border-teal-500/50 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <Timer className="w-4 h-4 text-emerald-400" />
                  <p className="text-xs sm:text-sm font-bold text-white">
                    {loc('Recording Retention Policy', 'የእያንዳንዱ ሂስትሪ ቆይታ ጊዜ', 'Imaammata Tursiisa Waraabbii', 'ናይ ምዕቃብ ፖሊሲ ቅዳሕ')}
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  {loc('24 Hours (Active)', '24 ሰዓት (ገባሪ)', 'Sa\'aatii 24 (Hojjechaa)', '24 ሰዓታት (ንጡፍ)')}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                {loc(
                  'Per policy: Each recorded live stream is retained for exactly 24 hours. Once the 24-hour window expires, old recordings are automatically cleared to make room for new feeds.',
                  'በተጠቃሚው ጥያቄ መሰረት፡ እያንዳንዱ የተቀመጠ የቀጥታ ስርጭት ለ 24 ሰዓታት ተቀምጦ ይቆያል። የ 24 ሰዓቱ ገደብ ሲያልቅ አዲስ ስርጭት ለመመዝገብ በራስ-ሰር ይጸዳል።',
                  'Akka imaammataatti: Tamsaasni waraabame hundi sa\'aatii 24 qofaaf tura. Yeroon yoo xumuramu galmeen durii ofumaan haqama.',
                  'ከም ፖሊሲ፡ ነፍሲ ወከፍ ዝተቐድሔ ፈነወ ን 24 ሰዓት ይጸንሕ። እቲ ናይ 24 ሰዓት ግዜ ምስ ተወድአ ድማ ሓደሽቲ ንምትእትታው ብኣውቶማቲክ ይጸርግ።'
                )}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  {
                    hours: 24,
                    label: loc('★ 24 Hours (Default)', '★ 24 ሰዓት (መደበኛ)', '★ Sa\'aatii 24 (Dursa)', '★ 24 ሰዓታት (ቀንዲ)'),
                    desc: loc('Every 24 Hours', 'በየ 24 ሰዓት', 'Sa\'aatii 24 hunda', 'ኣብ ነፍሲ ወከፍ 24 ሰዓታት')
                  },
                  {
                    hours: 12,
                    label: loc('12 Hours (Half-Day)', '12 ሰዓት (ግማሽ ቀን)', 'Sa\'aatii 12 (Walakkaa Guyyaa)', '12 ሰዓታት (ፍርቂ መዓልቲ)'),
                    desc: loc('Day retention', 'የቀን ቆይታ', 'Tursiisa guyyaa', 'ናይ መዓልቲ ጻንሖት')
                  },
                  {
                    hours: 48,
                    label: loc('48 Hours (2 Days)', '48 ሰዓት (2 ቀናት)', 'Sa\'aatii 48 (Guyyoota 2)', '48 ሰዓታት (2 መዓልታት)'),
                    desc: loc('Long-term', 'የረጅም ጊዜ', 'Yeroo dheeraa', 'ንነዊሕ ግዜ')
                  }
                ].map(opt => (
                  <button
                    key={opt.hours}
                    type="button"
                    onClick={() => setStreamSettings({ ...streamSettings, retentionHours: opt.hours, recordingCycleHours: opt.hours })}
                    className={`p-2 rounded-lg text-left border transition-all cursor-pointer ${
                      streamSettings.retentionHours === opt.hours
                        ? 'bg-teal-600/30 border-teal-400 text-teal-200 ring-2 ring-teal-500/40 shadow-sm'
                        : 'bg-[#081827] border-white/10 text-slate-400 hover:border-white/30'
                    }`}
                  >
                    <p className="text-xs font-bold">{opt.label}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{opt.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {/* Setting 4: Recording Resolution */}
              <div className="bg-[#0b2438] border border-teal-900/60 rounded-xl p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Camera className="w-4 h-4 text-teal-400" />
                    <p className="text-xs sm:text-sm font-bold text-white">
                      {loc('Recording Quality', 'የቀረጻ ጥራት', 'Qulqullina Waraabbii', 'ጽሬት ምቕዳሕ')}
                    </p>
                  </div>
                  <span className="text-xs text-teal-300 font-semibold">{streamSettings.recordQuality}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {['1080p', '720p', '480p'].map(qual => (
                    <button
                      key={qual}
                      type="button"
                      onClick={() => setStreamSettings({ ...streamSettings, recordQuality: qual })}
                      className={`py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        streamSettings.recordQuality === qual
                          ? 'bg-teal-600 text-white shadow-md shadow-teal-600/30'
                          : 'bg-black/30 text-slate-400 hover:text-white border border-white/5'
                      }`}
                    >
                      {qual}
                    </button>
                  ))}
                </div>
              </div>

              {/* Setting 5: Audio Recording */}
              <div className="bg-[#0b2438] border border-teal-900/60 rounded-xl p-3.5 flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Mic className="w-4 h-4 text-teal-400" />
                    <p className="text-xs sm:text-sm font-bold text-white">
                      {loc('Record Room Audio', 'የክፍል ድምጽ አብሮ ይቅረጽ', 'Sagalee Kutaa Waraabi', 'ናይ ክፍሊ ድምጺ ቅዳሕ')}
                    </p>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    {loc(
                      'Include classroom microphone audio alongside video in the 24-hour archive.',
                      'ቪዲዮው ሲቀረጽ የክፍሉን ድምጽ ጨምሮ በ 24-ሰዓት ሂስትሪው ውስጥ ያስቀምጣል።',
                      'Sagalee maaykiroofoonii kutaa viidiyoo waliin kuusaa sa\'aatii 24 keessatti galcha.',
                      'ድምጺ ማይክሮፎን ክፍሊ ምስ ቪድዮ ኣብቲ ናይ 24 ሰዓት መዝገብ ይሕወስ።'
                    )}
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={streamSettings.recordAudio}
                    onChange={(e) => setStreamSettings({ ...streamSettings, recordAudio: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-500"></div>
                </label>
              </div>
            </div>

            {/* Storage Bar & Footer Actions */}
            <div className="bg-black/40 border border-white/10 rounded-xl p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="space-y-1 w-full sm:w-auto flex-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400 flex items-center gap-1.5 font-medium">
                    <HardDrive className="w-3.5 h-3.5 text-teal-400" />
                    {loc('Storage Usage:', 'የማከማቻ መጠን:', 'Fayyadama Kuusaa:', 'ጥቕሚ መኽዘን:')}
                  </span>
                  <span className="text-white font-bold">
                    {usedStorageGB} GB / {maxStorageGB} GB
                  </span>
                </div>
                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-teal-500 to-emerald-400 rounded-full"
                    style={{ width: `${storagePercent}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={() => setShowHistorySettings(false)}
                  className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-300 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  {loc('Close', 'ዝጋ', 'Cufi', 'ዕጾ')}
                </button>
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition-all shadow-md shadow-teal-600/30 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingSettings ? loc('Saving...', 'በማስቀመጥ ላይ...', 'Olkaa\'aa jira...', 'ኣብ ምዕቃብ...') : loc('Save Settings', 'ማስተካከያውን አስቀምጥ', 'Qindaa\'ina Olkaawi', 'ቅጥዒ ዓቅብ')}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Success / Error Banners */}
      {actionSuccess && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}
      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2 animate-fade-in">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* ── LIVE FEEDS VIEW ── */}
      {mainTab === 'live' ? (
        <>
          {/* ── Multi-Room Selector Tabs for Admin ── */}
      {isAdminOrReception && rooms.length > 1 && viewMode === 'single' && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {rooms.map(room => (
            <button
              key={room.roomId}
              type="button"
              onClick={() => setSelectedRoomId(room.roomId)}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border cursor-pointer ${room.roomId === selectedRoom?.roomId ? 'bg-teal-600 text-white border-teal-500 shadow-md shadow-teal-500/20' : 'bg-white dark:bg-[#081827] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-teal-900/40 hover:border-teal-500/40'}`}
            >
              <span className={`w-2 h-2 rounded-full ${room.privacyMode ? 'bg-amber-400' : 'bg-emerald-400 animate-pulse'}`} />
              <span>{room.name}</span>
            </button>
          ))}
        </div>
      )}

      {/* ── 2. Main Content Grid (65% Left / 35% Right) ── */}
      {viewMode === 'single' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* ──── LEFT COLUMN: THE LIVE STREAM VIDEO (8 Cols) ──── */}
          <div className="lg:col-span-8">
            <div className="bg-white dark:bg-[#081827] border border-slate-200/80 dark:border-teal-900/50 rounded-2xl p-4 sm:p-5 shadow-sm dark:shadow-2xl space-y-4 transition-colors">
              {/* Inner Card Top Header */}
              <div className="flex items-center justify-between gap-3 flex-wrap">
                {/* Left: Icon, Sun, Room Name */}
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-500/20 border border-teal-200 dark:border-teal-500/30 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0 shadow-sm shadow-teal-500/10">
                    {isParent ? <Baby className="w-5 h-5" /> : <Users className="w-5 h-5" />}
                  </div>
                  <Sun className="w-6 h-6 text-amber-500 dark:text-amber-400 shrink-0" />
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium leading-none">
                      {isParent ? loc('My Child’s Classroom', 'የልጄ ክፍል', 'Kutaa Mucaa Kiyyaa', 'ክፍሊ ቆልዓይ') : loc('My Assigned Classroom', 'የተመደብኩበት ክፍል', 'Kutaa Natti Ramadame', 'ዝተመደበለይ ክፍሊ')}
                    </p>
                    <p className="text-lg font-bold text-slate-900 dark:text-white mt-1 leading-tight tracking-wide">
                      {isParent && selectedChild ? `${selectedChild.firstName}'s Classroom (${roomName})` : roomName}
                    </p>
                  </div>
                </div>

                {/* Right: Live Pill, Real-time badge, Dynamic Timestamp */}
                <div className="flex items-center gap-3 text-xs flex-wrap">
                  <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-red-600 text-white font-bold text-[11px] shadow-sm shadow-red-600/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping"></span>
                    {loc('LIVE', 'በቀጥታ', 'KALLATTII', 'ብቀጥታ')}
                  </span>
                  <span className="flex items-center gap-1 text-teal-600 dark:text-teal-400 font-medium text-xs">
                    <Wifi className="w-3.5 h-3.5" />
                    {loc('Real-time', 'የቀጥታ እይታ', 'Yeroo Qabatamaa', 'ናይ ሓቂ ግዜ')}
                  </span>
                  <span className="text-slate-500 dark:text-slate-300 font-mono text-[11px] whitespace-nowrap">
                    {formatLiveTimestamp(currentTime)}
                  </span>
                </div>
              </div>

              {/* Video Player Display */}
              <div
                ref={playerContainerRef}
                className="relative rounded-2xl overflow-hidden aspect-video bg-black shadow-inner border border-slate-800/80 group select-none"
              >
                {/* Privacy Mode Overlay */}
                {selectedRoom?.privacyMode ? (
                  <div className="absolute inset-0 z-20 bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
                    <div className="w-16 h-16 rounded-full bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-3 animate-pulse">
                      <EyeOff className="w-8 h-8" />
                    </div>
                    <h4 className="text-lg font-bold text-white">
                      {loc('Privacy Shield Active', 'የግላዊነት ጋሻ በርቷል', 'Eegumsi Dhuunfaa Hojjechaa Jira', 'ናይ ብሕትውና palee ንጡፍ ኣሎ')}
                    </h4>
                    <p className="text-xs text-slate-400 max-w-sm mt-1">
                      {loc("Camera feed is temporarily shielded for children's privacy.", "የልጆች ግላዊነት ለመጠበቅ የካሜራ እይታው ለጊዜው ተሸፍኗል።", "Nageenya ijoolleetiif jecha kaameraan yeroof haguugameera.", "ንብሕትውና ቆልዑ ተባሂሉ ፈነወ ካሜራ ንግዚኡ ተኸዊሉ ኣሎ።")}
                    </p>
                    {isAdminOrReception && (
                      <button
                        type="button"
                        onClick={() => handleTogglePrivacy(selectedRoom.roomId, true)}
                        className="mt-4 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold transition-all shadow-md"
                      >
                        {loc('Disable Privacy Mode', 'የግላዊነት ሁነታን አጥፋ', 'Haala Dhuunfaa Cufi', 'ናይ ብሕትውና ሁነታ ኣጥፍእ')}
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    {/* The Crisp Classroom Feed (Video for Rainbow Room, Image for others) */}
                    {getRoomVideo(roomName) ? (
                      <video
                        ref={videoRef}
                        key={roomName}
                        src={getRoomVideo(roomName)}
                        autoPlay
                        loop
                        muted={isMuted}
                        playsInline
                        className="w-full h-full object-cover transition-all duration-300"
                        style={{
                          filter: nightVision ? 'invert(10%) contrast(150%) hue-rotate(90deg)' : 'none'
                        }}
                      />
                    ) : (
                      <img
                        src={getRoomImage(roomName)}
                        alt="Daycare Live Stream"
                        className="w-full h-full object-cover transition-all duration-300"
                        style={{
                          filter: nightVision ? 'invert(10%) contrast(150%) hue-rotate(90deg)' : 'none'
                        }}
                      />
                    )}

                    {/* Subtle CCTV Ambient Scanlines Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/30 pointer-events-none" />

                    {/* Top-Left: "● LIVE" Badge */}
                    <div className="absolute top-3.5 left-3.5 z-10 pointer-events-none">
                      <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-black/60 backdrop-blur-md text-white font-bold text-xs border border-white/10 shadow-md">
                        <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                        {loc('LIVE', 'በቀጥታ', 'KALLATTII', 'ብቀጥታ')}
                      </span>
                    </div>

                    {/* Security Watermark for Parent Feed */}
                    {isParent && (
                      <div className="absolute inset-0 pointer-events-none z-10 flex items-center justify-center opacity-20 px-4">
                        <p className="text-white text-xs sm:text-sm font-mono tracking-widest transform -rotate-12 select-none text-center">
                          MINT DAYCARE SECURE FEED • PARENT: {user?.fullName?.toUpperCase()} • CHILD: {selectedChild ? `${selectedChild.firstName} ${selectedChild.lastName}`.toUpperCase() : 'STUDENT'} • {currentTime.toISOString().split('T')[0]}
                        </p>
                      </div>
                    )}

                    {/* Bottom-Left: Room & Camera Tag */}
                    <div className="absolute bottom-3.5 left-3.5 z-10 pointer-events-none">
                      <span className="px-3 py-1.5 rounded-md bg-black/60 backdrop-blur-md text-white font-medium text-xs border border-white/10 shadow-md">
                        {roomName} – {loc('Camera 01', 'ካሜራ 01', 'Kaameraa 01', 'ካሜራ 01')}
                      </span>
                    </div>

                    {/* Bottom Floating Control Dock */}
                    <div className="absolute bottom-3.5 right-3.5 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 z-10 bg-black/75 backdrop-blur-md border border-white/15 px-4 py-2 rounded-2xl flex items-center gap-3.5 shadow-2xl">
                      {/* Volume Icon + Range Slider */}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={toggleMute}
                          className="text-white hover:text-teal-400 transition-colors cursor-pointer"
                          title={isMuted ? loc('Unmute', 'ድምጽ አብራ', 'Sagalee Bani', 'ድምጺ ኽፈት') : loc('Mute', 'ድምጽ አጥፋ', 'Sagalee Cufi', 'ድምጺ ዕጾ')}
                        >
                          {isMuted || volume === 0 ? (
                            <VolumeX className="w-4 h-4 text-slate-400" />
                          ) : (
                            <Volume2 className="w-4 h-4 text-teal-400" />
                          )}
                        </button>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={isMuted ? 0 : volume}
                          onChange={handleVolumeChange}
                          className="w-16 sm:w-20 accent-teal-400 h-1 bg-white/20 rounded-lg cursor-pointer"
                          title={`Volume: ${isMuted ? 0 : volume}%`}
                        />
                      </div>

                      {/* Mic Button */}
                      <button
                        type="button"
                        onClick={toggleMic}
                        className={`w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${isMicActive ? 'bg-teal-500 text-white shadow-md shadow-teal-500/30' : 'bg-white/10 text-slate-400 hover:bg-white/20'}`}
                        title={isMicActive ? loc('Mute Classroom Microphone', 'የክፍሉን ማይክሮፎን አጥፋ', 'Maaykiroofoonii Kutaa Cufi', 'ማይክሮፎን ክፍሊ ዕጾ') : loc('Enable Classroom Microphone', 'የክፍሉን ማይክሮፎን አብራ', 'Maaykiroofoonii Kutaa Bani', 'ማይክሮፎን ክፍሊ ኽፈት')}
                      >
                        <Mic className="w-4 h-4" />
                      </button>

                      {/* Snapshot Camera Button */}
                      <button
                        type="button"
                        onClick={handleTakeSnapshot}
                        className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all cursor-pointer shadow-sm"
                        title={loc('Capture Instant Snapshot', 'ፈጣን ፎቶ አንሳ', 'Suuraa Qabadhu', 'ቅልጡፍ ስእሊ ኣልዕል')}
                      >
                        <Camera className="w-4 h-4" />
                      </button>

                      {/* Fullscreen Button */}
                      <button
                        type="button"
                        onClick={toggleFullscreen}
                        className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all cursor-pointer shadow-sm"
                        title={isFullscreen ? loc('Exit Fullscreen', 'ሙሉ ገጽ ዝጋ', 'Iskiriinii Guutuu Ba\'i', 'ካብ ምሉእ ስክሪን ውጻእ') : loc('View Fullscreen', 'ሙሉ ገጽ አሳይ', 'Iskiriinii Guutuutti Agarsiisi', 'ብምሉእ ስክሪን ርአ')}
                      >
                        {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                      </button>

                      {/* 24H Quick Archive Button */}
                      <button
                        type="button"
                        onClick={handleArchiveCurrentSession}
                        disabled={savingToHistory}
                        className="h-8 px-2.5 rounded-full bg-red-600/90 hover:bg-red-500 text-white flex items-center gap-1.5 transition-all cursor-pointer shadow-sm text-xs font-semibold disabled:opacity-50"
                        title={loc('Archive current stream to 24H history', 'ይህንን የቀጥታ ስርጭት ወደ 24-ሰዓት ሂስትሪ አስቀምጥ', 'Tamsaasa ammaa gara kuusaa 24Htti olkaawi', 'ነዚ ፈነወ ናብ ናይ 24H መዝገብ ኣእቱ')}
                      >
                        <Film className={`w-3.5 h-3.5 ${savingToHistory ? 'animate-spin' : ''}`} />
                        <span className="hidden sm:inline">{savingToHistory ? loc('Saving...', 'በማስቀመጥ ላይ...', 'Olkaa\'aa jira...', 'ኣብ ምዕቃብ...') : loc('24H Save', '24H አስቀምጥ', '24H Olkaawi', '24H ዓቅብ')}</span>
                      </button>

                      {/* Settings Gear */}
                      <button
                        type="button"
                        onClick={() => setShowSettings(!showSettings)}
                        className={`w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-sm ${showSettings ? 'bg-teal-500 text-white' : 'bg-white/10 hover:bg-white/20 text-white'}`}
                        title={loc('Stream Settings', 'የስርጭት ሴቲንግ', 'Qindaa\'ina Tamsaasaa', 'ናይ ፈነወ ቅጥዒ')}
                      >
                        <Settings className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Quick Settings Dropdown Overlay */}
                    {showSettings && (
                      <div className="absolute bottom-16 right-3.5 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 z-30 bg-[#081827]/95 backdrop-blur-md border border-teal-500/30 rounded-2xl p-4 w-64 shadow-2xl text-xs space-y-3">
                        <p className="font-bold text-white border-b border-white/10 pb-2">
                          {loc('Stream Configuration', 'የስርጭት ቅንብር', 'Qindaa\'ina Tamsaasaa', 'ናይ ፈነወ ቅርጺ')}
                        </p>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-300">
                            {loc('Resolution', 'የምስል ጥራት', 'Qulqullina Mul\'ataa', 'ጽሬት ቪድዮ')}
                          </span>
                          <select
                            value={streamQuality}
                            onChange={(e) => setStreamQuality(e.target.value)}
                            className="bg-slate-900 border border-teal-500/40 text-teal-300 text-xs rounded-lg px-2 py-1 outline-none"
                          >
                            <option value="1080p">1080p Full HD</option>
                            <option value="720p">720p HD</option>
                            <option value="480p">480p SD</option>
                          </select>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-300">
                            {loc('Night Vision (IR)', 'የሌሊት እይታ (IR)', 'Mul\'ata Halkanii (IR)', 'ናይ ለይቲ ርእየት (IR)')}
                          </span>
                          <button
                            type="button"
                            onClick={() => setNightVision(!nightVision)}
                            className={`px-2.5 py-1 rounded-lg font-bold text-[11px] ${nightVision ? 'bg-emerald-500 text-white' : 'bg-white/10 text-slate-400'}`}
                          >
                            {nightVision ? loc('ON', 'በርቷል', 'BANAADHA', 'ክፉት') : loc('OFF', 'ጠፍቷል', 'CUFAMEERA', 'ዕጹው')}
                          </button>
                        </div>
                        <div className="pt-2 border-t border-white/10">
                          <button
                            type="button"
                            onClick={() => {
                              setShowSettings(false);
                              setShowHistorySettings(true);
                              setTimeout(() => {
                                document.getElementById('video-settings-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                              }, 50);
                            }}
                            className="w-full py-1.5 rounded-lg bg-teal-600/30 hover:bg-teal-600/50 text-teal-300 border border-teal-500/40 font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Sliders className="w-3.5 h-3.5" />
                            <span>{loc('Open 24H Settings', 'የ 24-ሰዓት ሴቲንግ ክፈት', 'Qindaa\'ina 24H Bani', 'ናይ 24H ቅጥዒ ኽፈት')}</span>
                          </button>
                        </div>
                        {(isAdminOrReception || isTeacher) && (
                          <div className="pt-2 border-t border-white/10">
                            <button
                              type="button"
                              onClick={() => handleTogglePrivacy(selectedRoom?.roomId, selectedRoom?.privacyMode)}
                              className="w-full py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 font-semibold"
                            >
                              {selectedRoom?.privacyMode 
                                ? loc('Turn Off Privacy Shield', 'የግላዊነት መሸፈኛ አጥፋ', 'Eegumsa Dhuunfaa Cufi', 'ናይ ብሕትውና palee ኣጥፍእ')
                                : loc('Turn On Privacy Shield', 'የግላዊነት መሸፈኛ አብራ', 'Eegumsa Dhuunfaa Bani', 'ናይ ብሕትውና palee ኽፈት')}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* ──── RIGHT COLUMN: ROOM INFO & STATUS CARDS (4 Cols) ──── */}
          <div className="lg:col-span-4 space-y-5">
            {isParent ? (
              /* ─── PARENT VIEW: CHILD & CLASSROOM INFORMATION ─── */
              <div className="bg-white dark:bg-[#081827] border border-slate-200/80 dark:border-teal-900/50 rounded-2xl p-5 shadow-sm dark:shadow-2xl space-y-4 transition-colors">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {loc('Child & Room Information', 'የልጅ እና የክፍል መረጃ', 'Odeeffannoo Mucaa fi Kutaa', 'ሓበሬታ ቆልዓን ክፍሊን')}
                  </h3>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-400 border border-teal-200 dark:border-teal-500/30">
                    {loc('Parent Portal', 'የወላጅ ፖርታል', 'Poortaalii Maatii', 'ናይ ወላዲ ፖርታል')}
                  </span>
                </div>

                {/* If Parent has 2 or more children: Interactive Child Dropdown */}
                {parentChildren.length >= 2 ? (
                  <div ref={childDropdownRef} className="relative">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mb-1.5 flex items-center justify-between">
                      <span>{loc('Select Child:', 'ልጅ ይምረጡ:', 'Mucaa Filadhu:', 'ቆልዓ ምረጽ:')}</span>
                      <span className="text-teal-600 dark:text-teal-400 text-[10px] font-semibold">{parentChildren.length} {loc('children registered', 'የተመዘገቡ ልጆች', 'ijoollee galmaa\'an', 'ዝተመዝገቡ ቆልዑ')}</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsChildDropdownOpen(!isChildDropdownOpen)}
                      className="w-full bg-slate-50 hover:bg-slate-100 dark:bg-[#0b2438] dark:hover:bg-[#0c2e47] border border-slate-200 dark:border-teal-500/30 hover:border-teal-500/40 dark:hover:border-teal-500/50 rounded-xl p-3.5 flex items-center justify-between gap-3.5 transition-all text-left group cursor-pointer shadow-sm"
                      title={loc('Click to switch between your children', 'በልጆችዎ መካከል ለመቀያየር እዚህ ይጫኑ', 'Ijoollee gidduu jijjiiruuf cuqqaali', 'ኣብ መንጎ ቆልዑትኩም ንምቕያር ጠውቑ')}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-teal-500 to-emerald-500 text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-md shadow-teal-500/20 group-hover:scale-105 transition-transform">
                          {selectedChild?.firstName?.[0]}{selectedChild?.lastName?.[0]}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs text-teal-700 dark:text-teal-400 font-bold leading-none flex items-center gap-1.5">
                            <span>{selectedChild?.firstName} {selectedChild?.lastName}</span>
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-normal">{loc('Active', 'ገባሪ', 'Hojjechaa', 'ንጡፍ')}</span>
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-tight truncate">
                            {loc('Classroom:', 'ክፍል:', 'Kutaa:', 'ክፍሊ:')} <strong className="text-slate-900 dark:text-white">{selectedChild?.classroomName || roomName}</strong>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 text-slate-400 group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors shrink-0">
                        <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isChildDropdownOpen ? 'rotate-180 text-teal-600 dark:text-teal-400' : ''}`} />
                      </div>
                    </button>

                    {/* Dropdown Menu for Children */}
                    {isChildDropdownOpen && (
                      <div className="absolute top-full left-0 right-0 mt-2 z-40 bg-white dark:bg-[#071929]/95 backdrop-blur-xl border border-slate-200 dark:border-teal-500/40 rounded-2xl p-2 shadow-2xl space-y-1 animate-fade-in">
                        <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-white/5 uppercase tracking-wider flex items-center justify-between">
                          <span>{loc('Your Enrolled Children', 'የተመዘገቡ ልጆችዎ', 'Ijoollee Keessan Galmaa\'an', 'ዝተመዝገቡ ቆልዑትኩም')}</span>
                          <span className="text-teal-600 dark:text-teal-400 font-normal lowercase">{parentChildren.length} {loc('total', 'በጠቅላላ', 'ida\'ama', 'ጠቕላላ')}</span>
                        </div>

                        <div className="max-h-56 overflow-y-auto space-y-1 pt-1 pr-1 scrollbar-thin">
                          {parentChildren.map((child) => {
                            const isSelected = child._id === selectedChild?._id;
                            return (
                              <button
                                key={child._id}
                                type="button"
                                onClick={() => {
                                  setSelectedChildId(child._id);
                                  if (child.classroomId) {
                                    setSelectedRoomId(child.classroomId);
                                  }
                                  setIsChildDropdownOpen(false);
                                  setActionSuccess(`${loc('Switched camera to ', 'ካሜራው ወደ ተቀየረ: ', 'Kaameraan gara kanatti jijjiirame: ', 'ካሜራ ናብዚ ተቐዪሩ: ')}${child.firstName} (${child.classroomName})`);
                                  setTimeout(() => setActionSuccess(''), 2500);
                                }}
                                className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left text-xs transition-all cursor-pointer ${
                                  isSelected
                                    ? 'bg-teal-50 dark:bg-teal-600/30 border border-teal-300 dark:border-teal-500/50 text-teal-900 dark:text-white font-bold'
                                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#0c2e47] hover:text-slate-900 dark:hover:text-white border border-transparent'
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="w-8 h-8 rounded-full bg-teal-500/10 dark:bg-teal-500/20 text-teal-600 dark:text-teal-300 font-bold text-xs flex items-center justify-center shrink-0">
                                    {child.firstName?.[0]}{child.lastName?.[0]}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="truncate font-semibold">{child.firstName} {child.lastName}</p>
                                    <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                      {child.classroomName} • {child.classroomNumber || 'Room 1'}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  {isSelected && <Check className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  /* Single Child Card for Parent */
                  <div className="bg-slate-50 dark:bg-[#0b2438] border border-slate-200 dark:border-teal-500/20 rounded-xl p-3.5 flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-full bg-teal-500/10 dark:bg-teal-500/20 text-teal-600 dark:text-teal-400 border border-teal-500/20 dark:border-teal-500/30 flex items-center justify-center shrink-0 shadow-sm shadow-teal-500/20">
                      <Baby className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium leading-none">
                        {selectedChild ? `${selectedChild.firstName} ${selectedChild.lastName}` : loc('Enrolled Child', 'የተመዘገበ ልጅ', 'Mucaa Galmaa\'e', 'ዝተመዝገበ ቆልዓ')}
                      </p>
                      <p className="text-base font-bold text-slate-900 dark:text-white mt-1 leading-tight tracking-wide">
                        {roomName}
                      </p>
                    </div>
                  </div>
                )}

                {/* Parent Metrics Rows */}
                <div className="space-y-3 pt-1">
                  {/* Row 1: Selected Child */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
                      <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-500 dark:text-slate-400">
                        <Baby className="w-3.5 h-3.5" />
                      </div>
                      <span>{loc('Child', 'ልጅ', 'Mucaa', 'ቆልዓ')}</span>
                    </div>
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {selectedChild ? `${selectedChild.firstName} ${selectedChild.lastName}` : loc('My Child', 'ልጄ', 'Mucaa Kiyya', 'ቆልዓይ')}
                    </span>
                  </div>

                  {/* Row 2: Classroom */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
                      <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-500 dark:text-slate-400">
                        <Sun className="w-3.5 h-3.5" />
                      </div>
                      <span>{loc('Classroom', 'ክፍል', 'Kutaa', 'ክፍሊ')}</span>
                    </div>
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{roomName}</span>
                  </div>

                  {/* Row 3: Nanny on Duty */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
                      <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-500 dark:text-slate-400">
                        <User className="w-3.5 h-3.5" />
                      </div>
                      <span>{loc('Nanny on Duty', 'ሞግዚት በስራ ላይ', 'Guddiftuu Hojii Irra Jirtu', 'ኣላይት ኣብ ስራሕ')}</span>
                    </div>
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{nannyName}</span>
                  </div>

                  {/* Row 4: Camera Feed Status */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
                      <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-500 dark:text-slate-400">
                        <Video className="w-3.5 h-3.5" />
                      </div>
                      <span>{loc('Camera', 'ካሜራ', 'Kaameraa', 'ካሜራ')}</span>
                    </div>
                    <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 text-sm font-semibold">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse"></span>
                      {loc('Online', 'በመስመር ላይ', 'Toora Irra', 'ኣብ መስመር')}
                    </span>
                  </div>

                  {/* Row 5: Secure Watermarked Stream */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
                      <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-500 dark:text-slate-400">
                        <ShieldCheck className="w-3.5 h-3.5" />
                      </div>
                      <span>{loc('Secure Stream', 'ደህንነቱ የተጠበቀ ስርጭት', 'Tamsaasa Eegamaa', 'ውሑስ ፈነወ')}</span>
                    </div>
                    <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 text-sm font-semibold">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse"></span>
                      {loc('Encrypted & Watermarked', 'የተመሰጠረ እና ማህተም ያለው', 'Icciitii fi Mallattoo Qabu', 'ዝተመስጠረን ምልክት ዝተገብረሉን')}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              /* ─── NON-PARENT VIEW: ROOM INFORMATION FOR NANNY / ADMIN ─── */
              <div className="bg-white dark:bg-[#081827] border border-slate-200/80 dark:border-teal-900/50 rounded-2xl p-5 shadow-sm dark:shadow-2xl space-y-4 transition-colors">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {loc('Room Information', 'የክፍል መረጃ', 'Odeeffannoo Kutaa', 'ሓበሬታ ክፍሊ')}
                </h3>

                {/* Assigned Room Dropdown Box */}
                <div ref={dropdownRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setIsRoomDropdownOpen(!isRoomDropdownOpen)}
                    className="w-full bg-slate-50 hover:bg-slate-100 dark:bg-[#0b2438] dark:hover:bg-[#0c2e47] border border-slate-200 dark:border-teal-500/20 hover:border-teal-500/40 dark:hover:border-teal-500/40 rounded-xl p-3.5 flex items-center justify-between gap-3.5 transition-all text-left group cursor-pointer shadow-sm"
                    title={loc('Click to select another assigned room', 'ሌላ የተመደበ ክፍል ለመምረጥ እዚህ ይጫኑ', 'Kutaa biraa filachuuf cuqqaali', 'ካልእ ዝተመደበ ክፍሊ ንምምራጽ ጠውቑ')}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-amber-500/10 dark:bg-amber-500/20 text-amber-500 dark:text-amber-400 border border-amber-500/20 dark:border-amber-500/30 flex items-center justify-center shrink-0 shadow-sm shadow-amber-500/20 group-hover:scale-105 transition-transform">
                        <Sun className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium leading-none flex items-center gap-1.5">
                          <span>{loc('Assigned Room', 'የተመደበ ክፍል', 'Kutaa Ramadame', 'ዝተመደበ ክፍሊ')}</span>
                          {rooms.length > 1 && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-teal-50 dark:bg-teal-500/20 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-transparent font-semibold">
                              {rooms.length} {loc('rooms', 'ክፍሎች', 'kutaalee', 'ክፍልታት')}
                            </span>
                          )}
                        </p>
                        <p className="text-base font-bold text-slate-900 dark:text-white mt-1 leading-tight tracking-wide truncate">
                          {roomName}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 text-slate-400 group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors shrink-0">
                      <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isRoomDropdownOpen ? 'rotate-180 text-teal-600 dark:text-teal-400' : ''}`} />
                    </div>
                  </button>

                  {/* Interactive Dropdown Menu */}
                  {isRoomDropdownOpen && (
                    <div className="absolute top-full left-0 right-0 mt-2 z-40 bg-white dark:bg-[#071929]/95 backdrop-blur-xl border border-slate-200 dark:border-teal-500/30 rounded-2xl p-2 shadow-2xl space-y-1 animate-fade-in">
                      <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-white/5 uppercase tracking-wider flex items-center justify-between">
                        <span>{loc('Select Assigned Room', 'የተመደበ ክፍል ይምረጡ', 'Kutaa Ramadame Filadhu', 'ዝተመደበ ክፍሊ ምረጽ')}</span>
                        <span className="text-teal-600 dark:text-teal-400 font-normal lowercase">{rooms.length} {loc('available', 'የሚገኙ', 'kan jiran', 'ዘለዉ')}</span>
                      </div>

                      <div className="max-h-56 overflow-y-auto space-y-1 pt-1 pr-1 scrollbar-thin">
                        {rooms.map((room) => {
                          const isSelected = room.roomId === selectedRoom?.roomId;
                          return (
                            <button
                              key={room.roomId}
                              type="button"
                              onClick={() => {
                                setSelectedRoomId(room.roomId);
                                setIsRoomDropdownOpen(false);
                                setActionSuccess(`${loc('Switched camera to ', 'ካሜራው ወደ ተቀየረ: ', 'Kaameraan gara kanatti jijjiirame: ', 'ካሜራ ናብዚ ተቐዪሩ: ')}${room.name}`);
                                setTimeout(() => setActionSuccess(''), 2500);
                              }}
                              className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left text-xs transition-all cursor-pointer ${
                                isSelected
                                  ? 'bg-teal-50 dark:bg-teal-600/30 border border-teal-300 dark:border-teal-500/50 text-teal-900 dark:text-white font-bold'
                                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#0c2e47] hover:text-slate-900 dark:hover:text-white border border-transparent'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className={`w-2 h-2 rounded-full shrink-0 ${room.privacyMode ? 'bg-amber-400' : 'bg-emerald-500 animate-pulse'}`} />
                                <div className="min-w-0">
                                  <p className="truncate font-semibold">{room.name}</p>
                                  <p className="text-[10px] text-slate-500 dark:text-slate-400">{room.roomNumber || loc('Classroom', 'ክፍል', 'Kutaa', 'ክፍሊ')}</p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 font-mono">
                                  {room.enrolledCount || 8} {loc('kids', 'ልጆች', 'ijoollee', 'ቆልዑ')}
                                </span>
                                {isSelected && <Check className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Information Rows matching mockup */}
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
                      <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-500 dark:text-slate-400">
                        <Users className="w-3.5 h-3.5" />
                      </div>
                      <span>{loc('Children Present', 'ክፍል ውስጥ ያሉ ልጆች', 'Ijoollee Kutaa Keessa Jiran', 'ኣብ ክፍሊ ዘለዉ ቆልዑ')}</span>
                    </div>
                    <span className="text-base font-bold text-slate-900 dark:text-white">{childrenCount}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
                      <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-500 dark:text-slate-400">
                        <User className="w-3.5 h-3.5" />
                      </div>
                      <span>{loc('Nanny', 'ሞግዚት', 'Guddiftuu', 'ኣላይት')}</span>
                    </div>
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{nannyName}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
                      <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-500 dark:text-slate-400">
                        <Video className="w-3.5 h-3.5" />
                      </div>
                      <span>{loc('Camera', 'ካሜራ', 'Kaameraa', 'ካሜራ')}</span>
                    </div>
                    <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 text-sm font-semibold">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse"></span>
                      {loc('Online', 'በመስመር ላይ', 'Toora Irra', 'ኣብ መስመር')}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
                      <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-500 dark:text-slate-400">
                        <ShieldCheck className="w-3.5 h-3.5" />
                      </div>
                      <span>{loc('Secure Encrypted Stream', 'ደህንነቱ የተጠበቀ ምስጠራ', 'Tamsaasa Icciitii Eegame', 'ውሑስ ዝተመስጠረ ፈነወ')}</span>
                    </div>
                    <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 text-sm font-semibold">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse"></span>
                      {loc('Yes', 'አዎ', 'Eeyyee', 'እወ')}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* 2. Room Monitoring Status Card */}
            <div className="bg-white dark:bg-[#081827] border border-slate-200/80 dark:border-teal-900/50 rounded-2xl p-5 shadow-sm dark:shadow-2xl space-y-4 transition-colors">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {loc('Room Monitoring Status', 'የክፍል ክትትል ሁኔታ', 'Haala Hordoffii Kutaa', 'ኩነታት ምክትታል ክፍሊ')}
              </h3>

              {/* 3 Status Mini Cards Grid */}
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                {/* Status 1: Camera Online */}
                <div className="bg-slate-50 hover:bg-slate-100 dark:bg-[#071f30] border border-slate-200/80 dark:border-teal-500/30 hover:border-teal-500/40 dark:hover:border-teal-400/50 rounded-xl p-3 flex flex-col items-center justify-center text-center gap-2 transition-all shadow-sm group">
                  <Video className="w-5 h-5 text-teal-600 dark:text-teal-400 group-hover:scale-110 transition-transform" />
                  <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200 leading-tight">
                    {loc('Camera Online', 'ካሜራ በመስመር ላይ', 'Kaameraan Toora Irra', 'ካሜራ ኣብ መስመር')}
                  </p>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 shadow-sm shadow-emerald-400/50"></span>
                </div>

                {/* Status 2: Audio Active */}
                <div className="bg-slate-50 hover:bg-slate-100 dark:bg-[#071f30] border border-slate-200/80 dark:border-teal-500/30 hover:border-teal-500/40 dark:hover:border-teal-400/50 rounded-xl p-3 flex flex-col items-center justify-center text-center gap-2 transition-all shadow-sm group">
                  <Mic className="w-5 h-5 text-teal-600 dark:text-teal-400 group-hover:scale-110 transition-transform" />
                  <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200 leading-tight">
                    {loc('Audio Active', 'ድምጽ ይሰራል', 'Sagaleen Hojjechaa Jira', 'ድምጺ ይሰርሕ ኣሎ')}
                  </p>
                  <span className={`w-2 h-2 rounded-full ${isMicActive ? 'bg-emerald-500 dark:bg-emerald-400 shadow-sm shadow-emerald-400/50' : 'bg-slate-300 dark:bg-slate-500'}`}></span>
                </div>

                {/* Status 3: Secure Connection */}
                <div className="bg-slate-50 hover:bg-slate-100 dark:bg-[#071f30] border border-slate-200/80 dark:border-teal-500/30 hover:border-teal-500/40 dark:hover:border-teal-400/50 rounded-xl p-3 flex flex-col items-center justify-center text-center gap-2 transition-all shadow-sm group">
                  <ShieldCheck className="w-5 h-5 text-teal-600 dark:text-teal-400 group-hover:scale-110 transition-transform" />
                  <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200 leading-tight">
                    {loc('Secure Connection', 'ደህንነቱ የተጠበቀ ግንኙነት', 'Walqunnamtii Eegamaa', 'ውሑስ ርክብ')}
                  </p>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 shadow-sm shadow-emerald-400/50"></span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Multi-Cam Matrix Grid (Role-Based for Parent, Nanny, and Admin) ── */}
      {viewMode === 'matrix' && (
        <div className="space-y-4 animate-fade-in">
          <div className="flex items-center justify-between px-1 flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping"></span>
              <span className="text-sm font-bold text-slate-900 dark:text-white tracking-wide">
                {isParent && (parentChildren.length > 1 ? loc("Multi-Cam Monitoring: All Your Children", "ባለብዙ ካሜራ ክትትል፡ ሁሉም ልጆችዎ", "Hordoffii Kaameraa Hedduu: Ijoollee Keessan Hunda", "ብዙሕ ካሜራ ምክትታል፡ ኩሎም ቆልዑትኩም") : (loc("Multi-Cam Angle View: ", "የተለያዩ የካሜራ አቅጣጫዎች፡ ", "Mul'ata Kaameraa Hedduu: ", "ዝተፈላለየ ኣንፈት ካሜራ፡ ") + (selectedChild?.firstName ? `${selectedChild.firstName}'s ` : '') + loc("Room", "ክፍል", "Kutaa", "ክፍሊ")))}
                {isTeacher && (rooms.length > 1 ? loc("Multi-Cam Monitoring: Your Assigned Rooms", "ባለብዙ ካሜራ ክትትል፡ የተመደቡባቸው ክፍሎች", "Hordoffii Kaameraa Hedduu: Kutaalee Keessan", "ብዙሕ ካሜራ ምክትታል፡ ዝተመደቡልኩም ክፍልታት") : (loc("Multi-Cam Angle View: ", "የተለያዩ የካሜራ አቅጣጫዎች፡ ", "Mul'ata Kaameraa Hedduu: ", "ዝተፈላለየ ኣንፈት ካሜራ፡ ") + roomName))}
                {isAdminOrReception && loc("Full Campus Multi-Cam Surveillance", "የሙሉ ግቢ የካሜራ ክትትል", "Hordoffii Kaameraa Hedduu Mooraa Guutuu", "ምሉእ ግቢ ብዙሕ ካሜራ ምክትታል")}
              </span>
            </div>
            <span className="text-xs text-teal-600 dark:text-teal-400 font-medium font-mono">
              {formatLiveTimestamp(currentTime)}
            </span>
          </div>

          {/* 1. PARENT MULTI-CAM: For parent its child only */}
          {isParent && (
            parentChildren.length >= 2 ? (
              // Multi-child parent: show dedicated camera feed for each child
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {parentChildren.map((child) => {
                  const childRoomName = child.classroomName || 'Classroom';
                  const childImg = getRoomImage(childRoomName);
                  const isCurrent = child._id === selectedChildId;
                  return (
                    <div
                      key={child._id}
                      className={`bg-white dark:bg-[#081827] rounded-2xl overflow-hidden border transition-all shadow-sm dark:shadow-xl group ${
                        isCurrent ? 'border-teal-500 shadow-teal-500/20' : 'border-slate-200/80 dark:border-teal-900/50 hover:border-teal-500/40'
                      }`}
                    >
                      <div className="p-3 bg-slate-50 dark:bg-black/70 flex items-center justify-between text-slate-900 dark:text-white text-xs border-b border-slate-200 dark:border-white/5">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                          <Baby className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                          <span className="font-bold text-slate-900 dark:text-white">{child.firstName} {child.lastName}</span>
                        </div>
                        <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-teal-50 dark:bg-teal-500/20 text-teal-700 dark:text-teal-300 font-medium border border-teal-200 dark:border-teal-500/30">
                          {childRoomName} {child.classroomNumber ? `(${child.classroomNumber})` : ''}
                        </span>
                      </div>

                      <div className="aspect-video relative bg-slate-900 overflow-hidden">
                        {getRoomVideo(childRoomName) ? (
                          <video
                            src={getRoomVideo(childRoomName)}
                            autoPlay
                            loop
                            muted
                            playsInline
                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                          />
                        ) : (
                          <img
                            src={childImg}
                            alt={`${child.firstName}'s Classroom`}
                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                          />
                        )}
                        <div className="absolute top-2.5 left-2.5 flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-red-600/90 text-white font-bold text-[10px] flex items-center gap-1 shadow">
                            <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping"></span>
                            {loc('LIVE', 'በቀጥታ', 'KALLATTII', 'ብቀጥታ')}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-black/70 backdrop-blur-md text-[10px] text-teal-300 font-mono">
                            {loc('Camera 01', 'ካሜራ 01', 'Kaameraa 01', 'ካሜራ 01')}
                          </span>
                        </div>
                        <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-black/70 backdrop-blur-md text-[10px] font-mono text-slate-200">
                          {formatLiveTimestamp(currentTime)}
                        </div>
                        {/* Security Watermark HUD */}
                        <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-25">
                          <p className="text-[11px] font-mono font-black text-white/70 tracking-widest uppercase rotate-[-12deg] text-center select-none">
                            PARENT: {user?.fullName || 'VERIFIED'} • CHILD: {child.firstName} {child.lastName}
                          </p>
                        </div>
                      </div>

                      <div className="p-3.5 bg-slate-50 dark:bg-[#0b2438] flex items-center justify-between text-xs border-t border-slate-200 dark:border-white/5">
                        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse"></span>
                          <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">{loc('Live & Encrypted', 'ቀጥታ እና የተመሰጠረ', 'Kallattii fi Icciitii', 'ቀጥታን ዝተመስጠረን')}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedChildId(child._id);
                            if (child.classroomId) setSelectedRoomId(child.classroomId);
                            setViewMode('single');
                            setActionSuccess(`${loc('Focused on ', 'እይታው ወደ ተቀየረ: ', 'Xiyyeeffannoon gara: ', 'ርእየት ናብ: ')}${child.firstName}`);
                            setTimeout(() => setActionSuccess(''), 2500);
                          }}
                          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-semibold text-xs transition-all shadow-md shadow-teal-600/20 cursor-pointer"
                        >
                          <Square className="w-3.5 h-3.5 stroke-[2.5]" />
                          {loc('Focus Child', 'የልጁን እይታ አጉላ', 'Xiyyeeffannoo Mucaa', 'ናይ ቆልዓ ርእየት')}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              // Single child parent: show multiple camera angles for that child's room only
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {[
                  { id: 'cam1', name: loc('Main Activity Area', 'ዋና የተግባር ቦታ', 'Bakka Hojii Guddaa', 'ቀንዲ ናይ ንጥፈታት ቦታ'), label: loc('Camera 01', 'ካሜራ 01', 'Kaameraa 01', 'ካሜራ 01'), angle: 1 },
                  { id: 'cam2', name: loc('Play & Learning Zone', 'የመጫወቻ እና የመማሪያ ቦታ', 'Bakka Taphalloo fi Barumsaa', 'ናይ ጸወታን ትምህርትን ቦታ'), label: loc('Camera 02', 'ካሜራ 02', 'Kaameraa 02', 'ካሜራ 02'), angle: 2 },
                  { id: 'cam3', name: loc('Rest & Reading Corner', 'የማረፊያ እና የንባብ ማእዘን', 'Bakka Boqonnaa fi Dubbisaa', 'ናይ ዕረፍትን ንባብን ኩርናዕ'), label: loc('Camera 03', 'ካሜራ 03', 'Kaameraa 03', 'ካሜራ 03'), angle: 3 }
                ].map((cam) => (
                  <div
                    key={cam.id}
                    className="bg-white dark:bg-[#081827] rounded-2xl overflow-hidden border border-slate-200/80 dark:border-teal-900/50 hover:border-teal-500/40 transition-all shadow-sm dark:shadow-xl group"
                  >
                    <div className="p-3 bg-slate-50 dark:bg-black/70 flex items-center justify-between text-slate-900 dark:text-white text-xs border-b border-slate-200 dark:border-white/5">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                        <span className="font-bold text-slate-900 dark:text-white">{cam.label} • {cam.name}</span>
                      </div>
                      <span className="text-[10px] text-teal-600 dark:text-teal-400 font-mono">{roomName}</span>
                    </div>

                    <div className="aspect-video relative bg-slate-900 overflow-hidden">
                      {getRoomVideo(roomName, cam.angle) ? (
                        <video
                          src={getRoomVideo(roomName, cam.angle)}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      ) : (
                        <img
                          src={getRoomImage(roomName, cam.angle)}
                          alt={cam.name}
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      )}
                      <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-red-600/90 text-white font-bold text-[10px] flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping"></span>
                          {loc('LIVE', 'በቀጥታ', 'KALLATTII', 'ብቀጥታ')}
                        </span>
                      </div>
                      <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-black/70 backdrop-blur-md text-[10px] font-mono text-slate-200">
                        {formatLiveTimestamp(currentTime)}
                      </div>
                      <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-25">
                        <p className="text-[10px] font-mono font-black text-white/70 tracking-widest uppercase rotate-[-12deg] text-center select-none">
                          PARENT: {user?.fullName || 'VERIFIED'} • {selectedChild?.firstName || 'CHILD'}
                        </p>
                      </div>
                    </div>

                    <div className="p-3.5 bg-slate-50 dark:bg-[#0b2438] flex items-center justify-between text-xs border-t border-slate-200 dark:border-white/5">
                      <span className="text-[11px] text-slate-600 dark:text-slate-300">{loc('Nanny:', 'ሞግዚት፡', 'Guddiftuu:', 'ኣላይት፡')} <strong className="text-slate-900 dark:text-white">{nannyName}</strong></span>
                      <button
                        type="button"
                        onClick={() => {
                          setViewMode('single');
                          setActionSuccess(`${loc('Focused on ', 'እይታው ወደ ተቀየረ: ', 'Xiyyeeffannoon gara: ', 'ርእየት ናብ: ')}${cam.label} (${cam.name})`);
                          setTimeout(() => setActionSuccess(''), 2500);
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-semibold text-xs transition-all shadow-md shadow-teal-600/20 cursor-pointer"
                      >
                        <Square className="w-3.5 h-3.5 stroke-[2.5]" />
                        {loc('Focus Feed', 'ስርጭቱን አጉላ', 'Xiyyeeffannoo Tamsaasaa', 'ፈነወ ኣዕብይ')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {/* 2. NANNY MULTI-CAM: For nanny its assigned room only */}
          {isTeacher && (
            rooms.length > 1 ? (
              // Nanny with multiple assigned rooms
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {rooms.map((room) => {
                  const isCurrent = room.roomId === selectedRoom?.roomId;
                  return (
                    <div
                      key={room.roomId}
                      className={`bg-white dark:bg-[#081827] rounded-2xl overflow-hidden border transition-all shadow-sm dark:shadow-xl group ${
                        isCurrent ? 'border-teal-500 shadow-teal-500/20' : 'border-slate-200/80 dark:border-teal-900/50 hover:border-teal-500/40'
                      }`}
                    >
                      <div className="p-3 bg-slate-50 dark:bg-black/70 flex items-center justify-between text-slate-900 dark:text-white text-xs border-b border-slate-200 dark:border-white/5">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                          <span className="font-bold text-slate-900 dark:text-white">{room.name}</span>
                        </div>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-500/20 text-teal-700 dark:text-teal-300 font-mono border border-teal-200 dark:border-transparent">
                          {room.roomNumber || loc('Classroom', 'ክፍል', 'Kutaa', 'ክፍሊ')}
                        </span>
                      </div>

                      <div className="aspect-video relative bg-slate-900 overflow-hidden">
                        {getRoomVideo(room.name) ? (
                          <video
                            src={getRoomVideo(room.name)}
                            autoPlay
                            loop
                            muted
                            playsInline
                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                          />
                        ) : (
                          <img
                            src={getRoomImage(room.name)}
                            alt={room.name}
                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                          />
                        )}
                        <div className="absolute top-2.5 left-2.5 flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-red-600/90 text-white font-bold text-[10px] flex items-center gap-1 shadow">
                            <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping"></span>
                            {loc('LIVE', 'በቀጥታ', 'KALLATTII', 'ብቀጥታ')}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-black/70 backdrop-blur-md text-[10px] text-teal-300 font-mono">
                            {loc('Camera 01', 'ካሜራ 01', 'Kaameraa 01', 'ካሜራ 01')}
                          </span>
                        </div>
                        <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-black/70 backdrop-blur-md text-[10px] font-mono text-slate-200">
                          {formatLiveTimestamp(currentTime)}
                        </div>
                        <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-25">
                          <p className="text-[11px] font-mono font-black text-white/70 tracking-widest uppercase rotate-[-12deg] text-center select-none">
                            NANNY: {user?.fullName || 'STAFF'} • ROOM: {room.name}
                          </p>
                        </div>
                      </div>

                      <div className="p-3.5 bg-slate-50 dark:bg-[#0b2438] flex items-center justify-between text-xs border-t border-slate-200 dark:border-white/5">
                        <span className="text-slate-600 dark:text-slate-300 font-medium">{loc('Present:', 'ያሉ:', 'Kan Jiran:', 'ዘለዉ:')} <strong className="text-slate-900 dark:text-white">{room.enrolledCount || 8} {loc('Children', 'ልጆች', 'Ijoollee', 'ቆልዑ')}</strong></span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedRoomId(room.roomId);
                            setViewMode('single');
                            setActionSuccess(`${loc('Focused on ', 'እይታው ወደ ተቀየረ: ', 'Xiyyeeffannoon gara: ', 'ርእየት ናብ: ')}${room.name}`);
                            setTimeout(() => setActionSuccess(''), 2500);
                          }}
                          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-semibold text-xs transition-all shadow-md shadow-teal-600/20 cursor-pointer"
                        >
                          <Square className="w-3.5 h-3.5 stroke-[2.5]" />
                          {loc('Focus Room', 'ክፍሉን አጉላ', 'Xiyyeeffannoo Kutaa', 'ክፍሊ ኣዕብይ')}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              // Nanny with 1 assigned room: multi-angle cameras for her room
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {[
                  { id: 'cam1', name: loc('Main Teaching & Group Area', 'ዋና የማስተማሪያ እና የቡድን ቦታ', 'Bakka Barsiisaa fi Garee Guddaa', 'ቀንዲ መምሃሪን ናይ ጉጅለን ቦታ'), label: loc('Camera 01', 'ካሜራ 01', 'Kaameraa 01', 'ካሜራ 01'), angle: 1 },
                  { id: 'cam2', name: loc('Activity & Craft Zone', 'የእጅ ስራ እና የተግባር ቦታ', 'Bakka Hojii Harkaa fi Sochii', 'ናይ ኢደ-ጥበብን ንጥፈትን ቦታ'), label: loc('Camera 02', 'ካሜራ 02', 'Kaameraa 02', 'ካሜራ 02'), angle: 2 },
                  { id: 'cam3', name: loc('Rest & Nap Station', 'የእንቅልፍ እና የማረፊያ ቦታ', 'Bakka Rafinsaa fi Boqonnaa', 'ናይ ድቃስን ዕረፍትን ቦታ'), label: loc('Camera 03', 'ካሜራ 03', 'Kaameraa 03', 'ካሜራ 03'), angle: 3 }
                ].map((cam) => (
                  <div
                    key={cam.id}
                    className="bg-white dark:bg-[#081827] rounded-2xl overflow-hidden border border-slate-200/80 dark:border-teal-900/50 hover:border-teal-500/40 transition-all shadow-sm dark:shadow-xl group"
                  >
                    <div className="p-3 bg-slate-50 dark:bg-black/70 flex items-center justify-between text-slate-900 dark:text-white text-xs border-b border-slate-200 dark:border-white/5">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                        <span className="font-bold text-slate-900 dark:text-white">{cam.label} • {cam.name}</span>
                      </div>
                      <span className="text-[10px] text-teal-600 dark:text-teal-400 font-mono">{roomName}</span>
                    </div>

                    <div className="aspect-video relative bg-slate-900 overflow-hidden">
                      {getRoomVideo(roomName, cam.angle) ? (
                        <video
                          src={getRoomVideo(roomName, cam.angle)}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      ) : (
                        <img
                          src={getRoomImage(roomName, cam.angle)}
                          alt={cam.name}
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      )}
                      <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-red-600/90 text-white font-bold text-[10px] flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping"></span>
                          {loc('LIVE', 'በቀጥታ', 'KALLATTII', 'ብቀጥታ')}
                        </span>
                      </div>
                      <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-black/70 backdrop-blur-md text-[10px] font-mono text-slate-200">
                        {formatLiveTimestamp(currentTime)}
                      </div>
                      <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-25">
                        <p className="text-[10px] font-mono font-black text-white/70 tracking-widest uppercase rotate-[-12deg] text-center select-none">
                          NANNY: {user?.fullName || 'STAFF'} • {roomName}
                        </p>
                      </div>
                    </div>

                    <div className="p-3.5 bg-slate-50 dark:bg-[#0b2438] flex items-center justify-between text-xs border-t border-slate-200 dark:border-white/5">
                      <span className="text-slate-600 dark:text-slate-300 font-medium">{loc('Present:', 'ያሉ:', 'Kan Jiran:', 'ዘለዉ:')} <strong className="text-slate-900 dark:text-white">{childrenCount} {loc('Children', 'ልጆች', 'Ijoollee', 'ቆልዑ')}</strong></span>
                      <button
                        type="button"
                        onClick={() => {
                          setViewMode('single');
                          setActionSuccess(`${loc('Focused on ', 'እይታው ወደ ተቀየረ: ', 'Xiyyeeffannoon gara: ', 'ርእየት ናብ: ')}${cam.label} (${cam.name})`);
                          setTimeout(() => setActionSuccess(''), 2500);
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-semibold text-xs transition-all shadow-md shadow-teal-600/20 cursor-pointer"
                      >
                        <Square className="w-3.5 h-3.5 stroke-[2.5]" />
                        {loc('Focus Feed', 'ስርጭቱን አጉላ', 'Xiyyeeffannoo Tamsaasaa', 'ፈነወ ኣዕብይ')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {/* 3. ADMIN / RECEPTION MULTI-CAM: Full campus classrooms */}
          {isAdminOrReception && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {rooms.map(room => (
                <div
                  key={room.roomId}
                  className="bg-white dark:bg-[#081827] rounded-2xl overflow-hidden border border-slate-200/80 dark:border-teal-900/50 shadow-sm dark:shadow-xl relative group transition-all hover:border-teal-500/50"
                >
                  <div className="p-3 bg-slate-50 dark:bg-black/60 flex items-center justify-between text-slate-900 dark:text-white text-xs font-mono border-b border-slate-200 dark:border-white/5">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                      <span className="font-bold text-slate-900 dark:text-white">{room.name}</span>
                    </div>
                    <span className="text-slate-500 dark:text-slate-400">{room.roomNumber}</span>
                  </div>
                  <div className="aspect-video relative bg-slate-900 overflow-hidden">
                    {getRoomVideo(room.name) ? (
                      <video
                        src={getRoomVideo(room.name)}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    ) : (
                      <img
                        src={getRoomImage(room.name)}
                        alt={room.name}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    )}
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-red-600/90 text-white font-bold text-[10px] flex items-center gap-1 shadow">
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping"></span>
                        {loc('LIVE', 'በቀጥታ', 'KALLATTII', 'ብቀጥታ')}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-black/70 backdrop-blur-md text-[10px] text-teal-300 font-mono">
                        {loc('Camera 01', 'ካሜራ 01', 'Kaameraa 01', 'ካሜራ 01')}
                      </span>
                    </div>
                    <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-black/70 backdrop-blur-md text-[10px] font-mono text-slate-200">
                      {formatLiveTimestamp(currentTime)}
                    </div>
                  </div>
                  <div className="p-3.5 bg-slate-50 dark:bg-[#0b2438] flex items-center justify-between text-xs border-t border-slate-200 dark:border-white/5">
                    <span className="text-slate-600 dark:text-slate-300 font-medium">{loc('Present:', 'ያሉ:', 'Kan Jiran:', 'ዘለዉ:')} {room.enrolledCount || 8} {loc('Children', 'ልጆች', 'Ijoollee', 'ቆልዑ')}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedRoomId(room.roomId);
                        setViewMode('single');
                        setActionSuccess(`${loc('Focused on ', 'እይታው ወደ ተቀየረ: ', 'Xiyyeeffannoon gara: ', 'ርእየት ናብ: ')}${room.name}`);
                        setTimeout(() => setActionSuccess(''), 2500);
                      }}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-semibold text-xs transition-all shadow-md shadow-teal-600/20 cursor-pointer"
                    >
                      <Square className="w-3.5 h-3.5 stroke-[2.5]" />
                      {loc('Focus Feed', 'ስርጭቱን አጉላ', 'Xiyyeeffannoo Tamsaasaa', 'ፈነወ ኣዕብይ')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
        </>
      ) : (
        /* ── 24H HISTORY & ARCHIVE VIEW ── */
        <div className="space-y-5 animate-fade-in">
          {/* Top Hero Banner */}
          <div className="bg-gradient-to-r from-teal-900/60 via-[#071f30] to-slate-900 border border-teal-500/40 rounded-2xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
            <div className="absolute -right-10 -bottom-10 w-44 h-44 rounded-full bg-teal-500/10 blur-3xl pointer-events-none" />
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-500/20 text-teal-300 border border-teal-500/30 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-teal-400" />
                    {loc('24-Hour Rolling Retention Policy', 'የ 24-ሰዓት ተቀያያሪ የቆይታ ፖሊሲ', 'Imaammata Tursiisa Gulantii Sa\'aatii 24', 'ናይ 24-ሰዓት ዝተቀያየረ ፖሊሲ ምዕቃብ')}
                  </span>
                  <span className="text-xs text-slate-400">|</span>
                  <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    {loc('Active Countdown', 'ገባሪ ቆጣሪ', 'Lakkaa\'aa Hojjetaa', 'ንጡፍ ቆጸራ')}
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  {loc('24-Hour Live Stream Archive', 'የ 24-ሰዓት የቀጥታ ስርጭት ማህደር', 'Kuusaa Tamsaasa Kallattii Sa\'aatii 24', 'ናይ 24-ሰዓት ቀጥታ ፈነወ መዝገብ')}
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
                  {loc(
                    'All classroom streams are archived here. Each recording is retained for exactly 24 hours before automatic rolling cleanup.',
                    'ሁሉም የክፍል ስርጭቶች እዚህ ማህደር ውስጥ ይቀመጣሉ። እያንዳንዱ ሂስትሪ ለ 24 ሰዓታት የሚቆይ ሲሆን፣ የ 24 ሰዓቱ ገደብ ሲያበቃ አዳዲስ ስርጭቶችን ለመመዝገብ በራስ-ሰር ይጸዳል (Rolling Purge)።'
                  )}
                </p>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                <button
                  type="button"
                  onClick={handleArchiveCurrentSession}
                  disabled={savingToHistory}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-all shadow-lg shadow-red-600/30 cursor-pointer disabled:opacity-50"
                >
                  <Film className={`w-4 h-4 ${savingToHistory ? 'animate-spin' : ''}`} />
                  <span>{savingToHistory ? loc('Archiving...', 'በመቀመጥ ላይ...', 'Kuusaa jira...', 'ኣብ ምዕቃብ...') : loc('Archive Now (+ 24H)', 'ስርጭቱን አሁን መዝግብ (+ Archive Now)', 'Amma Kuusi (+ 24H)', 'ሕጂ መዝግብ (+ 24H)')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowHistorySettings(true);
                    setTimeout(() => {
                      document.getElementById('video-settings-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }, 50);
                  }}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition-all shadow-lg shadow-teal-600/30 cursor-pointer"
                >
                  <Settings className="w-4 h-4" />
                  <span>{loc('Configure 24H', 'ሴቲንግ ቀይር (Configure 24H)', 'Qindaa\'i 24H', 'ቅጥዒ 24H')}</span>
                </button>
                <button
                  type="button"
                  onClick={fetchHistory}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all cursor-pointer"
                  title={loc('Refresh', 'አድስ', 'Haaromsi', 'ሓድሽ')}
                >
                  <RefreshCw className={`w-4 h-4 ${historyLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-white/10">
              <div className="bg-black/30 backdrop-blur-md rounded-xl p-3 border border-white/5">
                <div className="flex items-center justify-between text-slate-400 text-[11px] font-medium">
                  <span>{loc('Archived Streams', 'የተቀመጡ ሂስትሪዎች', 'Tamsaasa Kuufame', 'ዝተቐምጠ ፈነወ')}</span>
                  <Film className="w-3.5 h-3.5 text-teal-400" />
                </div>
                <p className="text-lg font-bold text-white mt-1">
                  {historyList.length} {loc('recordings', 'ቀረጻዎች', 'waraabbii', 'ቅዳሓት')}
                </p>
                <p className="text-[10px] text-teal-300 mt-0.5">{loc('All rooms included', 'ሁሉም ክፍሎች የተካተቱ', 'Kutaalee hunda hammata', 'ኩሎም ክፍልታት ዝሓቖፈ')}</p>
              </div>

              <div className="bg-black/30 backdrop-blur-md rounded-xl p-3 border border-white/5">
                <div className="flex items-center justify-between text-slate-400 text-[11px] font-medium">
                  <span>{loc('Retention Window', 'የእያንዳንዱ ቆይታ', 'Foddaa Tursiisa', 'ናይ ምዕቃብ ዝሰፍሐ')}</span>
                  <Timer className="w-3.5 h-3.5 text-emerald-400" />
                </div>
                <p className="text-lg font-bold text-emerald-400 mt-1">{loc('24 Hours', '24 ሰዓት', 'Sa\'aatii 24', '24 ሰዓት')}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">{loc('Rolling policy', 'የተቀመጠው ደንብ', 'Imaammata Gulantii', 'ዝተሓቖፈ ፖሊሲ')}</p>
              </div>

              <div className="bg-black/30 backdrop-blur-md rounded-xl p-3 border border-white/5">
                <div className="flex items-center justify-between text-slate-400 text-[11px] font-medium">
                  <span>{loc('Used Storage', 'የተያዘ ማከማቻ', 'Kuusaa Fayyadame', 'ዝተጠቕመ ዕቃ ኣቐምጦ')}</span>
                  <HardDrive className="w-3.5 h-3.5 text-amber-400" />
                </div>
                <p className="text-lg font-bold text-white mt-1">
                  {usedStorageGB} GB
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  {loc('of', 'ከ', 'irraa', 'ካብ')} {maxStorageGB} GB {loc('limit', 'ገደብ', 'daangaa', 'ደረት')}
                </p>
              </div>

              <div className="bg-black/30 backdrop-blur-md rounded-xl p-3 border border-white/5">
                <div className="flex items-center justify-between text-slate-400 text-[11px] font-medium">
                  <span>{loc('Auto-Purge', 'ራስ-ሰር ጽዳት', 'Ofumaan Haqquu', 'ብኣውቶማቲክ ምጽራይ')}</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />
                </div>
                <p className="text-lg font-bold text-white mt-1">
                  {streamSettings.autoPurgeAfter24h ? loc('Active', 'ገባሪ', 'Hojjetaa', 'ንጡፍ') : loc('Disabled', 'ጠፍቷል', 'Dhorkaameera', 'ተዓጽዩ')}
                </p>
                <p className="text-[10px] text-teal-300 mt-0.5">{loc('After 24 hours', 'ከ 24 ሰዓት በኋላ', 'Sa\'aatii 24 booda', 'ድሕሪ 24 ሰዓት')}</p>
              </div>
            </div>
          </div>

          {/* Search & Filter Toolbar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-[#081827] p-3 rounded-2xl border border-slate-200/80 dark:border-teal-900/50 shadow-sm">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
              <button
                type="button"
                onClick={() => setHistoryFilterRoom('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  historyFilterRoom === 'all'
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-[#071f30] text-slate-600 dark:text-slate-300 hover:text-white'
                }`}
              >
                {loc('All Rooms', 'ሁሉም ክፍሎች', 'Kutaalee Hunda', 'ኩሎም ክፍልታት')} ({historyList.length})
              </button>
              {rooms.map(r => (
                <button
                  key={r.roomId}
                  type="button"
                  onClick={() => setHistoryFilterRoom(r.roomId)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    historyFilterRoom === r.roomId
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-[#071f30] text-slate-600 dark:text-slate-300 hover:text-white'
                  }`}
                >
                  {r.name}
                </button>
              ))}
            </div>

            <div className="relative min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder={loc('Search recordings...', 'ሂስትሪ ፈልግ...', 'Waraabbii barbaadi...', 'ቅዳሓት ድለ...')}
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                className="w-full bg-slate-50 dark:bg-[#071f30] border border-slate-200 dark:border-teal-900/60 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-teal-500 transition-colors"
              />
            </div>
          </div>

          {/* Recordings Grid */}
          {historyLoading ? (
            <div className="py-20 text-center">
              <RefreshCw className="w-8 h-8 text-teal-500 animate-spin mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                {loc('Loading 24-Hour stream history...', 'የ 24-ሰዓት ስርጭት ሂስትሪ በመጫን ላይ...', 'Seenaa tamsaasa sa\'aatii 24 fe\'aa jira...', 'ናይ 24-ሰዓት ፈነወ ታሪኽ ይጻዓን...')}
              </p>
            </div>
          ) : filteredHistory.length === 0 ? (
            <div className="py-16 text-center bg-white dark:bg-[#081827] rounded-2xl border border-slate-200/80 dark:border-teal-900/50 p-8 space-y-3">
              <div className="w-14 h-14 rounded-full bg-teal-500/10 text-teal-400 flex items-center justify-center mx-auto">
                <Film className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {loc('No 24-Hour History Found', 'ምንም የተቀመጠ የ 24-ሰዓት ሂስትሪ የለም', 'Seenaa Sa\'aatii 24 Hin Argamne', 'ናይ 24-ሰዓት ታሪኽ ኣይተረኽበን')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                {loc(
                  'No recordings found matching your current filter. Click "Archive Now" above to save the current live feed.',
                  'በአሁኑ ወቅት በዚህ ማጣሪያ የተቀመጠ ስርጭት አልተገኘም። ከላይ ያለውን "ስርጭቱን አሁን መዝግብ" በመጫን አሁን ያለውን የቀጥታ ስርጭት ማስቀመጥ ይችላሉ።',
                  'Galmeewwan naannoo kee murgaachisuuf hin argamne. Tamsa\'aa laga jiru ol kaa\'uuf "Amma Ol Kaa\'i" cuqaasi.',
                  'ብዘሎ ፊልተርካ ዝሰማማዕ ቅዳሕ ኣይተረኽበን። ሎሚ ዘሎ ቀጥታ ፈነወ ንምዕቃብ ኣብ ላዕሊ "ሕጂ ዕቀብ" ጠውቕ።'
                )}
              </p>
              <button
                type="button"
                onClick={handleArchiveCurrentSession}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition-all shadow-md shadow-teal-600/20 cursor-pointer"
              >
                <Film className="w-4 h-4" />
                <span>{loc('Archive Current Stream (+ Record)', 'አሁን ያለውን ስርጭት መዝግብ (+ Record)', 'Tamsaasa Ammaa Ol Kaa\'i (+ Galmeessi)', 'ናይ ሕጂ ፈነወ ዕቀብ (+ ምዝጋብ)')}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredHistory.map(item => {
                const isExpiringSoon = item.isExpiringSoon || (item.hoursRemaining !== undefined && item.hoursRemaining < 4);
                return (
                  <div
                    key={item._id}
                    className="bg-white dark:bg-[#081827] rounded-2xl border border-slate-200/80 dark:border-teal-900/50 hover:border-teal-500/50 shadow-sm dark:shadow-xl overflow-hidden flex flex-col justify-between group transition-all duration-300"
                  >
                    {/* Thumbnail & Video Preview */}
                    <div className="relative aspect-video bg-slate-950 overflow-hidden cursor-pointer" onClick={() => setPlaybackModalItem(item)}>
                      <img
                        src={item.thumbnailUrl || getRoomImage(item.roomName)}
                        alt={item.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-black/30 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                        <div className="w-11 h-11 rounded-full bg-teal-500/90 hover:bg-teal-400 text-white flex items-center justify-center shadow-lg shadow-teal-500/30 transform group-hover:scale-110 transition-transform">
                          <Play className="w-5 h-5 fill-current ml-0.5" />
                        </div>
                      </div>

                      {/* Top Badges */}
                      <div className="absolute top-2 left-2 flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-black/75 backdrop-blur-md text-[10px] font-bold text-white flex items-center gap-1">
                          <Film className="w-3 h-3 text-teal-400" />
                          {item.roomName}
                        </span>
                      </div>

                      {/* 24-Hour Expiration Countdown Badge */}
                      <div className="absolute top-2 right-2">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold backdrop-blur-md flex items-center gap-1 shadow-sm ${
                          isExpiringSoon
                            ? 'bg-amber-500/90 text-white animate-pulse'
                            : 'bg-emerald-600/90 text-white'
                        }`}>
                          <Timer className="w-3 h-3" />
                          {item.timeRemainingFormatted || '24h left'}
                        </span>
                      </div>

                      {/* Bottom Badges */}
                      <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[10px] text-white font-mono pointer-events-none">
                        <span className="px-1.5 py-0.5 rounded bg-black/70 backdrop-blur-md">
                          {item.durationMinutes} {loc('min', 'ደቂቃ', 'daqiiqaa', 'ደቒቓ')} ({item.durationMinutes}m)
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-black/70 backdrop-blur-md">
                          {item.resolution || '1080p'}
                        </span>
                      </div>
                    </div>

                    {/* Content Details */}
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1 group-hover:text-teal-400 transition-colors" title={item.title}>
                          {item.title}
                        </h4>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                          <Calendar className="w-3 text-teal-500" />
                          <span>{new Date(item.recordedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span>
                        </div>
                      </div>

                      {/* 24-Hour Retention Timeline Progress */}
                      <div className="space-y-1 bg-slate-50 dark:bg-[#071f30] p-2.5 rounded-xl border border-slate-100 dark:border-teal-900/40">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1">
                            <Clock className="w-3 h-3 text-teal-500" />
                            {loc('24H Retention:', 'የ 24-ሰዓት ቆይታ:', 'Ol Kaa\'uu Sa\'aatii 24:', 'ናይ 24-ሰዓት ዕቃበ:')}
                          </span>
                          <span className={`font-bold ${isExpiringSoon ? 'text-amber-400' : 'text-emerald-400'}`}>
                            {item.timeRemainingFormatted}
                          </span>
                        </div>
                        <div className="w-full bg-slate-200 dark:bg-white/10 h-1.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              isExpiringSoon ? 'bg-gradient-to-r from-amber-500 to-rose-500' : 'bg-gradient-to-r from-teal-500 to-emerald-400'
                            }`}
                            style={{
                              width: `${Math.min(100, Math.max(5, ((item.hoursRemaining || 24) / 24) * 100))}%`
                            }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[9px] text-slate-400">
                          <span>{loc('Size:', 'መጠን:', 'Bal\'inni:', 'ዓቐን:')} {item.fileSizeMB} MB</span>
                          <span>{loc('Auto-deletes after 24 hours', 'ከ 24 ሰዓት በኋላ ይሰረዛል', 'Sa\'aatii 24 booda ofumaan ni haqa', 'ድሕሪ 24 ሰዓት ብናቱ ይጽረግ')}</span>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center gap-2 pt-1 border-t border-slate-100 dark:border-white/5">
                        <button
                          type="button"
                          onClick={() => setPlaybackModalItem(item)}
                          className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold transition-all shadow-sm cursor-pointer"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>{loc('Play', 'አጫውት', 'Taphadhu', 'ጻወት')}</span>
                        </button>
                        <a
                          href={item.videoUrl || '/assets/images/rein%20bow%20room.mp4'}
                          download={`Daycare-Archive-${item.roomName}-${item._id}.mp4`}
                          className="p-1.5 rounded-lg bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                          title={loc('Download', 'አውርድ', 'Buusi', 'ኣውርድ')}
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                        {(isAdminOrReception || isTeacher) && (
                          <button
                            type="button"
                            onClick={(e) => handleDeleteHistoryItem(item._id, e)}
                            className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 transition-colors cursor-pointer"
                            title={loc('Delete', 'ሰርዝ', 'Haqi', 'ሰርዝ')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── 3. Bottom Footer Banner matching reference mockup ── */}
      <div className="bg-white dark:bg-[#081d2e]/90 border border-slate-200 dark:border-teal-900/50 rounded-2xl px-5 py-3.5 flex flex-col md:flex-row items-center justify-between gap-3 text-xs shadow-sm dark:shadow-xl transition-colors">
        {/* Left: Glowing Cyan Lock + Message */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-teal-500/10 dark:bg-teal-500/20 text-teal-600 dark:text-teal-400 border border-teal-500/20 dark:border-teal-500/30 flex items-center justify-center shrink-0 shadow-sm shadow-teal-500/10">
            <Lock className="w-4 h-4" />
          </div>
          <p className="text-slate-600 dark:text-slate-300 font-medium text-xs leading-relaxed">
            Your assigned classroom is being monitored in real-time. &nbsp;|&nbsp; Keep children safe &nbsp;•&nbsp; Ensure a positive learning environment
          </p>
        </div>

        {/* Right: MinT ♡ brand typography */}
        <div className="text-right flex flex-col items-center md:items-end shrink-0">
          <div className="flex items-center gap-1 text-teal-600 dark:text-teal-400 font-serif text-lg font-bold tracking-wider leading-none">
            <span>MinT</span>
            <Heart className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 fill-teal-500/20 stroke-teal-600 dark:stroke-teal-400" />
          </div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 font-light">
            Together for a brighter tomorrow
          </p>
        </div>
      </div>
      {/* ── INTERACTIVE PLAYBACK MODAL ── */}
      {playbackModalItem && (
        <div className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-md overflow-y-auto flex justify-center items-start pt-6 sm:pt-10 pb-12 px-4 animate-fade-in">
          <div className="bg-[#081827] border border-teal-500/40 rounded-3xl w-full max-w-4xl overflow-hidden shadow-2xl text-slate-100 flex flex-col max-h-[95vh]">
            {/* Modal Header */}
            <div className="p-4 bg-[#0b2438] border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center shrink-0">
                  <Play className="w-4 h-4 fill-current" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white leading-tight">
                    {playbackModalItem.title} - {playbackModalItem.roomName}
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {loc('Recorded at:', 'የተቀረጸበት፡', 'Galmeeffame:', 'ዝተቐደሐሉ:')} {new Date(playbackModalItem.recordedAt).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5">
                  <Timer className="w-3.5 h-3.5" />
                  <span>{playbackModalItem.timeRemainingFormatted} {loc('remaining', 'ይቀራል', 'hafee jira', 'ተሪፉ ኣሎ')}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setPlaybackModalItem(null)}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Video Player */}
            <div className="bg-black relative aspect-video flex items-center justify-center overflow-hidden">
              <video
                src={playbackModalItem.videoUrl || '/assets/images/rein%20bow%20room.mp4'}
                controls
                autoPlay
                className="w-full h-full object-contain"
              />
            </div>

            {/* Modal Footer Info */}
            <div className="p-4 bg-[#071f30] border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-4 flex-wrap text-slate-300 text-[11px]">
                <span>{loc('Room:', 'ክፍል፡', 'Kutaa:', 'ክፍሊ:')} <strong className="text-white">{playbackModalItem.roomName}</strong></span>
                <span>{loc('Duration:', 'ቆይታ፡', 'Yeroo:', 'ዕቐብ-ግዜ:')} <strong className="text-white">{playbackModalItem.durationMinutes} {loc('min', 'ደቂቃ', 'daqiiqaa', 'ደቒቓ')}</strong></span>
                <span>{loc('Quality:', 'ጥራት፡', 'Qulqullina:', 'ጽሬት:')} <strong className="text-white">{playbackModalItem.resolution}</strong></span>
                <span>{loc('Size:', 'መጠን:', 'Bal\'inni:', 'ዓቐን:')} <strong className="text-white">{playbackModalItem.fileSizeMB} MB</strong></span>
                <span className="text-amber-400 font-semibold">ℹ️ {loc('This file will be automatically cleared after 24 hours.', 'ይህ ፋይል ከ 24 ሰዓት በኋላ በራስ-ሰር ይጸዳል።', 'Faayilli kun sa\'aatii 24 booda ofumaan ni qulqulaa\'a.', 'እዚ ፋይል ድሕሪ 24 ሰዓት ብናቱ ይጸርግ።')}</span>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <a
                  href={playbackModalItem.videoUrl || '/assets/images/rein%20bow%20room.mp4'}
                  download={`Daycare-${playbackModalItem.roomName}-${playbackModalItem._id}.mp4`}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold transition-all shadow-md shadow-teal-600/30 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{loc('Download Video', 'ቪዲዮውን አውርድ', 'Viidiyoo Buusi', 'ቪዲዮ ኣውርድ')}</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPlaybackModalItem(null)}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold transition-colors cursor-pointer"
                >
                  {loc('Close', 'ዝጋ', 'Cufii', 'ዕጸዎ')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LiveStreamMonitoring;
