import { useEffect, useRef, useState } from 'react';
import { gps } from 'exifr';
import { Camera, ImagePlus, RefreshCw, Check, X, Video } from 'lucide-react';
import { compressImage, MAX_EDGE } from '../utils/image';
import { Alert } from './ui';

/**
 * Rear-camera capture (getUserMedia) with live preview, capture and retake, plus a gallery fallback.
 * Photos: [{url, source}]. Max 3 photos, JPEG/PNG/WebP, 5 MB each, compressed to 1280px.
 */
export default function CameraCapture({ photos, onChange, max = 3, onExifLocation, label = 'Photos' }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileRef = useRef(null);
  const [mode, setMode] = useState('idle'); // idle | live | captured
  const [shot, setShot] = useState(null);
  const [error, setError] = useState('');

  const stop = () => { streamRef.current?.getTracks().forEach((t) => t.stop()); streamRef.current = null; };
  useEffect(() => stop, []);
  useEffect(() => {
    if (mode === 'live' && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [mode]);

  async function start() {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia) { setError('The camera is not available in this browser. Please upload from your gallery instead.'); return; }
    try {
      streamRef.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      setMode('live');
    } catch (e) {
      setError(e.name === 'NotAllowedError' ? 'Camera permission was denied. Allow camera access in your browser, or upload from your gallery.' : 'Could not open the camera. Please upload from your gallery instead.');
    }
  }
  function capture() {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const scale = Math.min(1, MAX_EDGE / Math.max(v.videoWidth, v.videoHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(v.videoWidth * scale); c.height = Math.round(v.videoHeight * scale);
    c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
    setShot(c.toDataURL('image/jpeg', 0.85));
    stop(); setMode('captured');
  }
  const retake = () => { setShot(null); start(); };
  const useShot = () => { onChange([...photos, { url: shot, source: 'camera' }]); setShot(null); setMode('idle'); };
  const cancel = () => { stop(); setShot(null); setMode('idle'); };

  async function onFiles(e) {
    setError('');
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    const room = max - photos.length;
    if (files.length > room) setError(`You can add ${room} more photo${room === 1 ? '' : 's'} (maximum ${max}).`);
    const added = [];
    for (const f of files.slice(0, Math.max(room, 0))) {
      try {
        added.push({ url: await compressImage(f), source: 'gallery' });
        if (onExifLocation && !added.some((a) => a.exif)) {
          const g = await gps(f).catch(() => null);
          if (g?.latitude) { onExifLocation({ lat: g.latitude, lng: g.longitude }); added[added.length - 1].exif = true; }
        }
      } catch (err) { setError(err.message); }
    }
    if (added.length) onChange([...photos, ...added.map(({ url, source }) => ({ url, source }))]);
  }
  const full = photos.length >= max;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-secondary" onClick={start} disabled={full || mode !== 'idle'}><Camera size={16} aria-hidden="true" /> Open camera</button>
        <button type="button" className="btn btn-secondary" onClick={() => fileRef.current?.click()} disabled={full}><ImagePlus size={16} aria-hidden="true" /> Upload from gallery</button>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" aria-label="Upload photos from gallery" onChange={onFiles} />
        <span className="text-xs text-gray-600">{label}: {photos.length}/{max} · JPEG, PNG or WebP, up to 5 MB each</span>
      </div>
      {error && <Alert tone="warn">{error}</Alert>}

      {mode === 'live' && (
        <div className="space-y-2">
          <video ref={videoRef} playsInline muted className="max-h-80 w-full rounded border border-gray-300 bg-black" aria-label="Live camera preview" />
          <div className="flex gap-2">
            <button type="button" className="btn btn-primary" onClick={capture}><Video size={16} aria-hidden="true" /> Capture photo</button>
            <button type="button" className="btn btn-secondary" onClick={cancel}><X size={16} aria-hidden="true" /> Cancel</button>
          </div>
        </div>
      )}
      {mode === 'captured' && (
        <div className="space-y-2">
          <img src={shot} alt="Captured preview" className="max-h-80 w-full rounded border border-gray-300 object-contain" />
          <div className="flex gap-2">
            <button type="button" className="btn btn-primary" onClick={useShot}><Check size={16} aria-hidden="true" /> Use this photo</button>
            <button type="button" className="btn btn-secondary" onClick={retake}><RefreshCw size={16} aria-hidden="true" /> Retake</button>
            <button type="button" className="btn btn-secondary" onClick={cancel}>Cancel</button>
          </div>
        </div>
      )}

      {photos.length > 0 && (
        <ul className="grid grid-cols-3 gap-2">
          {photos.map((p, i) => (
            <li key={i} className="relative overflow-hidden rounded border border-gray-200">
              <img src={p.url} alt={`Selected photo ${i + 1}`} className="h-24 w-full object-cover" />
              <button type="button" onClick={() => onChange(photos.filter((_, k) => k !== i))} aria-label={`Remove photo ${i + 1}`}
                className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded bg-white/90 text-red-700 border border-gray-300"><X size={16} aria-hidden="true" /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
