import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  UploadCloud,
  VideoOff,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import {
  compressImageFromSource,
  uploadPhotoWithProgress,
  type CompressedPhotoResult,
} from '../lib/imageUtils';
import type { SubmitComplaintInput } from '../hooks/useCleanCanteenData';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_LOCATIONS,
  COMPLAINT_SEVERITIES,
  type ActiveTab,
  type ComplaintCategory,
  type ComplaintLocation,
  type ComplaintSeverity,
  type HygieneAiSuggestion,
} from '../types/cleancanteen';

interface LiveCameraCaptureProps {
  onSubmitComplaint: (input: SubmitComplaintInput) => Promise<string>;
  onNavigate: (tab: ActiveTab) => void;
}

export const LiveCameraCapture: React.FC<LiveCameraCaptureProps> = ({
  onSubmitComplaint,
  onNavigate,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mobileCameraInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraState, setCameraState] = useState<'idle' | 'requesting' | 'live' | 'denied' | 'captured'>('idle');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedPhoto, setCapturedPhoto] = useState<CompressedPhotoResult | null>(null);
  const [photoConfirmed, setPhotoConfirmed] = useState(false);

  // Complaint Form fields
  const [category, setCategory] = useState<ComplaintCategory>('Dirty Tables');
  const [location, setLocation] = useState<ComplaintLocation>('Dining Tables');
  const [zoneDetail, setZoneDetail] = useState('');
  const [severity, setSeverity] = useState<ComplaintSeverity>('Medium');
  const [description, setDescription] = useState('');
  const [aiSummary, setAiSummary] = useState('');

  // AI inspection state (suggestions only — user decides whether to apply)
  const [analyzingAi, setAnalyzingAi] = useState(false);
  const [aiMessage, setAiMessage] = useState<string | null>(null);
  const [aiSuggestion, setAiSuggestion] = useState<HygieneAiSuggestion | null>(null);
  const [aiApplied, setAiApplied] = useState(false);

  // Upload & submission state
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [liveClock, setLiveClock] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setLiveClock(new Date()), 30000);
    return () => {
      window.clearInterval(timer);
      stopCameraStream();
    };
  }, []);

  // Bind stream to <video> element once live state mounts
  useEffect(() => {
    if (cameraState === 'live' && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {
        // Auto-play may be blocked without muted/playsInline, handled via attributes
      });
    }
  }, [cameraState]);

  function stopCameraStream() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }

  const startLiveCamera = async () => {
    setCameraError(null);
    setSubmitError(null);
    setPhotoConfirmed(false);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraState('denied');
      setCameraError(
        'Live camera stream API is unavailable in this browser context. Use the Device Camera button below to take a live photo.'
      );
      return;
    }

    setCameraState('requesting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraState('live');
    } catch (err) {
      stopCameraStream();
      setCameraState('denied');
      const name = (err as { name?: string })?.name || '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setCameraError(
          'Camera permission was denied. Please allow camera access in your browser site settings, or use the Android/Mobile Device Camera trigger below.'
        );
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setCameraError(
          'No live camera hardware was detected on this device. You can still launch your device camera app below.'
        );
      } else {
        setCameraError(
          'Could not open live camera preview. Tap "Open Device Camera" below to capture a live photograph.'
        );
      }
    }
  };

  const captureFrameFromVideo = async () => {
    if (!videoRef.current) return;
    try {
      const compressed = await compressImageFromSource(videoRef.current, 1080, 0.78);
      stopCameraStream();
      setCapturedPhoto(compressed);
      setCameraState('captured');
      setPhotoConfirmed(false);
      setAiMessage(null);
      setAiSuggestion(null);
      setAiApplied(false);
    } catch (err) {
      setCameraError(err instanceof Error ? err.message : 'Failed to capture photograph.');
    }
  };

  const handleNativeCameraFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCameraError(null);
    try {
      const compressed = await compressImageFromSource(file, 1080, 0.78);
      stopCameraStream();
      setCapturedPhoto(compressed);
      setCameraState('captured');
      setPhotoConfirmed(false);
      setAiMessage(null);
      setAiSuggestion(null);
      setAiApplied(false);
    } catch (err) {
      setCameraError(err instanceof Error ? err.message : 'Could not process captured photograph.');
    }
  };

  const handleRetake = () => {
    setCapturedPhoto(null);
    setPhotoConfirmed(false);
    setAiMessage(null);
    setAiSuggestion(null);
    setAiApplied(false);
    setAiSummary('');
    startLiveCamera();
  };

  const handleAnalyzeWithGemini = async () => {
    if (!capturedPhoto) return;
    const user = auth.currentUser;
    if (!user) return;
    setAnalyzingAi(true);
    setAiMessage(null);
    setAiSuggestion(null);
    setAiApplied(false);

    try {
      const idToken = await user.getIdToken();
      const response = await fetch('/api/analyze-hygiene', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          imageBase64: capturedPhoto.dataUrl,
          mimeType: 'image/jpeg',
        }),
      });
      const payload = (await response.json()) as Partial<HygieneAiSuggestion> & { error?: string };
      if (!response.ok) {
        setAiMessage(payload.error || 'AI inspection unavailable.');
        return;
      }

      const validCategory =
        payload.category && COMPLAINT_CATEGORIES.includes(payload.category)
          ? payload.category
          : 'Other';
      const validLocation =
        payload.location && COMPLAINT_LOCATIONS.includes(payload.location)
          ? payload.location
          : 'Canteen Hall';
      const validSeverity =
        payload.severity && COMPLAINT_SEVERITIES.includes(payload.severity)
          ? payload.severity
          : 'Medium';

      setAiSuggestion({
        visibleIssue: payload.visibleIssue || payload.summary || 'Hygiene issue detected in frame.',
        category: validCategory,
        location: validLocation,
        severity: validSeverity,
        recommendedAction:
          payload.recommendedAction || 'Dispatch cleaning staff to sanitize the affected area.',
        description: payload.description || '',
        summary: payload.summary || payload.visibleIssue || '',
      });
    } catch {
      setAiMessage('Unable to reach AI hygiene analyzer. Please fill details manually.');
    } finally {
      setAnalyzingAi(false);
    }
  };

  const handleApplyAiSuggestion = () => {
    if (!aiSuggestion) return;
    setCategory(aiSuggestion.category);
    setLocation(aiSuggestion.location);
    setSeverity(aiSuggestion.severity);
    if (aiSuggestion.description) {
      setDescription(aiSuggestion.description);
    }
    setAiSummary(`${aiSuggestion.visibleIssue} — Action: ${aiSuggestion.recommendedAction}`);
    setAiApplied(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!capturedPhoto) {
      setSubmitError('Please capture a live photograph of the hygiene issue before submitting.');
      return;
    }
    if (!photoConfirmed) {
      setSubmitError('Please tap "Confirm Photo" in the preview panel before submitting.');
      return;
    }
    if (description.trim().length < 5) {
      setSubmitError('Please describe the hygiene issue (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    setUploadProgress(5);
    try {
      const uid = auth.currentUser?.uid || 'student';
      const filename = `${uid}-${Date.now()}.jpg`;
      const photoURL = await uploadPhotoWithProgress(
        capturedPhoto.blob,
        'complaint-photos',
        filename,
        (pct) => setUploadProgress(pct)
      );

      const createdId = await onSubmitComplaint({
        category,
        location,
        zoneDetail,
        severity,
        description,
        photoURL,
        aiSummary,
      });

      setSubmittedId(createdId);
      setCapturedPhoto(null);
      setPhotoConfirmed(false);
      setDescription('');
      setZoneDetail('');
      setAiSummary('');
      setAiSuggestion(null);
      setAiApplied(false);
      setCameraState('idle');
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Upload or submission failed. Please retry.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1E293B] dark:text-white">
            Raise Cleanliness Complaint
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Live camera evidence is required so supervisors can dispatch cleaning staff immediately.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
          <Clock className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#14B8A6]" aria-hidden="true" />
          <span>
            {liveClock.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}{' '}
            · {liveClock.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Live Camera Capture Module (Module 3) */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#1E293B] dark:text-white">
              1. Live Photograph
            </h2>
            {capturedPhoto && (
              <span className="font-mono text-xs text-[#0F766E] dark:text-[#14B8A6] tabular-nums">
                {capturedPhoto.sizeKB} KB · {capturedPhoto.width}×{capturedPhoto.height}
              </span>
            )}
          </div>

          {/* Camera Stage */}
          <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-center">
            {cameraState === 'idle' && (
              <div className="p-6 text-center flex flex-col items-center gap-3 text-slate-200">
                <div className="w-14 h-14 rounded-2xl bg-[#0F766E]/20 text-[#14B8A6] flex items-center justify-center">
                  <Camera className="w-7 h-7" aria-hidden="true" />
                </div>
                <p className="text-sm font-semibold">Camera Ready for Live Evidence</p>
                <p className="text-xs text-slate-400 max-w-xs">
                  Tap &ldquo;Capture Live Photo&rdquo; to open your device camera. Existing gallery images are disabled to ensure fresh real-time proof.
                </p>
              </div>
            )}

            {cameraState === 'requesting' && (
              <div className="p-6 text-center flex flex-col items-center gap-3 text-slate-200">
                <RefreshCw className="w-7 h-7 text-[#14B8A6] animate-spin" aria-hidden="true" />
                <p className="text-sm font-semibold">Requesting Camera Permission...</p>
                <p className="text-xs text-slate-400">Allow access when prompted by your browser.</p>
              </div>
            )}

            {cameraState === 'live' && (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/80 text-white text-xs font-semibold">
                      <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                      LIVE CAMERA
                    </span>
                  </div>
                  <div className="w-40 h-24 mx-auto border-2 border-white/60 rounded-xl" />
                  <p className="mx-auto px-3 py-1 rounded-lg bg-slate-900/75 text-white text-[11px]">
                    Align hygiene issue inside frame
                  </p>
                </div>
              </>
            )}

            {cameraState === 'denied' && (
              <div className="p-5 text-center flex flex-col items-center gap-2.5 text-slate-200">
                <div className="w-12 h-12 rounded-2xl bg-red-500/20 text-red-400 flex items-center justify-center">
                  <VideoOff className="w-6 h-6" aria-hidden="true" />
                </div>
                <p className="text-sm font-semibold text-white">Camera Permission Needed</p>
                <p className="text-xs text-slate-300 max-w-xs leading-relaxed">
                  {cameraError || 'Live browser stream unavailable.'}
                </p>
              </div>
            )}

            {cameraState === 'captured' && capturedPhoto && (
              <>
                <img
                  src={capturedPhoto.dataUrl}
                  alt="Captured hygiene evidence preview"
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 left-3">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold shadow-sm ${
                      photoConfirmed
                        ? 'bg-[#16A34A] text-white'
                        : 'bg-slate-900/85 text-white'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    {photoConfirmed ? 'Photo Confirmed' : 'Preview — Review Clarity'}
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Hidden native Android/iOS live camera input (capture="environment" opens camera directly) */}
          <input
            ref={mobileCameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleNativeCameraFile}
            className="hidden"
            aria-label="Capture live photograph with device camera"
          />

          {/* Camera Action Controls */}
          {cameraState === 'idle' && (
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={startLiveCamera}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold text-sm shadow-xs active:scale-[0.98] transition-all cursor-pointer"
              >
                <Camera className="w-5 h-5" aria-hidden="true" />
                <span>Capture Live Photo</span>
              </button>
              <button
                type="button"
                onClick={() => mobileCameraInputRef.current?.click()}
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <span>Or Open Native Phone Camera</span>
              </button>
            </div>
          )}

          {cameraState === 'live' && (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  stopCameraStream();
                  setCameraState('idle');
                }}
                className="min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={captureFrameFromVideo}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>Snap Photo</span>
              </button>
            </div>
          )}

          {cameraState === 'denied' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={startLiveCamera}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Retry Permission</span>
              </button>
              <button
                type="button"
                onClick={() => mobileCameraInputRef.current?.click()}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>Open Device Camera</span>
              </button>
            </div>
          )}

          {cameraState === 'captured' && capturedPhoto && (
            <div className="flex flex-col gap-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleRetake}
                  className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Retake</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPhotoConfirmed(true)}
                  className={`min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                    photoConfirmed
                      ? 'bg-[#16A34A] text-white'
                      : 'bg-[#0F766E] hover:bg-[#115E59] text-white'
                  }`}
                >
                  <Check className="w-4 h-4" />
                  <span>{photoConfirmed ? 'Confirmed' : 'Confirm Photo'}</span>
                </button>
              </div>

              {/* Optional Gemini AI Hygiene Suggestion */}
              <button
                type="button"
                onClick={handleAnalyzeWithGemini}
                disabled={analyzingAi}
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-[#0F766E] dark:text-[#14B8A6] text-xs font-semibold hover:bg-teal-100/70 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>
                  {analyzingAi ? 'Analyzing Hygiene with AI...' : 'Analyze Hygiene with AI (Optional)'}
                </span>
              </button>

              {aiSuggestion && (
                <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-800/80 border border-teal-200 dark:border-teal-800 p-3.5 flex flex-col gap-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#0F766E] dark:text-[#14B8A6]">
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      AI Hygiene Suggestions
                    </span>
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      Suggestion only
                    </span>
                  </div>
                  <div className="flex flex-col gap-1.5 text-slate-700 dark:text-slate-200">
                    <p>
                      <span className="font-semibold">Visible Issue:</span> {aiSuggestion.visibleIssue}
                    </p>
                    <p>
                      <span className="font-semibold">Suggested Category:</span>{' '}
                      {aiSuggestion.category} ({aiSuggestion.location})
                    </p>
                    <p>
                      <span className="font-semibold">Suggested Severity:</span>{' '}
                      {aiSuggestion.severity}
                    </p>
                    <p>
                      <span className="font-semibold">Recommended Action:</span>{' '}
                      {aiSuggestion.recommendedAction}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setAiSuggestion(null)}
                      className="min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                    >
                      Dismiss
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyAiSuggestion}
                      className={`min-h-[36px] rounded-lg font-semibold text-white cursor-pointer ${
                        aiApplied
                          ? 'bg-[#16A34A]'
                          : 'bg-[#0F766E] hover:bg-[#115E59]'
                      }`}
                    >
                      {aiApplied ? 'Applied to Form' : 'Apply Suggestions'}
                    </button>
                  </div>
                </div>
              )}

              {aiMessage && (
                <p className="text-xs text-slate-600 dark:text-slate-300 bg-[#F8FAFC] dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5">
                  {aiMessage}
                </p>
              )}
            </div>
          )}
        </section>

        {/* RIGHT COLUMN: Complaint Form (Module 4) */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col gap-5">
          <h2 className="font-display text-base font-bold text-[#1E293B] dark:text-white">
            2. Issue Classification & Details
          </h2>

          {/* Category Selector */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-[#1E293B] dark:text-slate-200">
              Complaint Category
            </span>
            <div className="flex flex-wrap gap-2">
              {COMPLAINT_CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0F766E] text-white border-[#0F766E]'
                        : 'bg-[#F8FAFC] dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#0F766E]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Location + Specific Zone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-[#1E293B] dark:text-slate-200">
                Location
              </span>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value as ComplaintLocation)}
                className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-[#1E293B] dark:text-slate-100 focus:border-[#0F766E] focus:outline-none"
              >
                {COMPLAINT_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-[#1E293B] dark:text-slate-200">
                Table / Zone Detail (optional)
              </span>
              <input
                type="text"
                maxLength={80}
                value={zoneDetail}
                onChange={(e) => setZoneDetail(e.target.value)}
                placeholder="e.g. Wing B, Table 4"
                className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-[#1E293B] dark:text-slate-100 placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none"
              />
            </label>
          </div>

          {/* Severity Selector */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-[#1E293B] dark:text-slate-200">
              Severity Level
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {COMPLAINT_SEVERITIES.map((sev) => {
                const active = severity === sev;
                let activeClasses = 'bg-[#0F766E] text-white border-[#0F766E]';
                if (sev === 'Critical') activeClasses = 'bg-[#DC2626] text-white border-[#DC2626]';
                else if (sev === 'High') activeClasses = 'bg-orange-600 text-white border-orange-600';
                else if (sev === 'Medium') activeClasses = 'bg-[#F59E0B] text-white border-[#F59E0B]';

                return (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => setSeverity(sev)}
                    className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? activeClasses
                        : 'bg-[#F8FAFC] dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {sev}
                  </button>
                );
              })}
            </div>
            {severity === 'Critical' && (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#DC2626] dark:text-red-400">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                Critical complaints trigger an immediate high-priority alert to the Canteen Manager.
              </p>
            )}
          </div>

          {/* Description */}
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-[#1E293B] dark:text-slate-200">
              Description of Issue
            </span>
            <textarea
              rows={3}
              required
              minLength={5}
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what needs cleaning (e.g. spilled curry and uncollected trays near serving counter)..."
              className="w-full px-3.5 py-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-[#1E293B] dark:text-slate-100 placeholder:text-slate-400 focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20 focus:outline-none"
            />
          </label>

          {/* Upload Progress */}
          {submitting && (
            <div className="p-3.5 rounded-xl bg-teal-50/70 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[#0F766E] dark:text-[#14B8A6]">
                <span className="inline-flex items-center gap-1.5">
                  <UploadCloud className="w-4 h-4" />
                  Uploading live evidence & saving report...
                </span>
                <span className="font-mono tabular-nums">{uploadProgress}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-teal-200/70 dark:bg-teal-900 overflow-hidden">
                <div
                  className="h-full bg-[#0F766E] dark:bg-[#14B8A6] transition-all duration-150"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-[#DC2626] dark:text-red-300 text-xs font-medium"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{submitError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 text-white font-bold text-sm shadow-sm active:scale-[0.98] transition-all cursor-pointer"
          >
            <span>{submitting ? 'Submitting Complaint...' : 'Submit Complaint'}</span>
          </button>
        </section>
      </form>

      {/* Submission Confirmation Dialog */}
      {submittedId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="submitted-heading"
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xl flex flex-col items-center text-center gap-4">
            <div className="w-14 h-14 rounded-full bg-green-50 dark:bg-green-950/60 text-[#16A34A] flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
            </div>
            <h2 id="submitted-heading" className="font-display text-xl font-bold text-[#1E293B] dark:text-white">
              Complaint Submitted!
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Your report{' '}
              <span className="font-mono font-semibold text-[#0F766E] dark:text-[#14B8A6] tabular-nums">
                #{submittedId}
              </span>{' '}
              is live on the Canteen Admin Dashboard.
            </p>
            <div className="w-full grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSubmittedId(null);
                  onNavigate('my-complaints');
                }}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#1E293B] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Track Status
              </button>
              <button
                type="button"
                onClick={() => {
                  setSubmittedId(null);
                  onNavigate('home');
                }}
                className="min-h-[44px] rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold cursor-pointer"
              >
                Back Home
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
