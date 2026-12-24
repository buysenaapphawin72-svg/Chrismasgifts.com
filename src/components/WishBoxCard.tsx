import { FormEvent, useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, RotateCcw, Send } from 'lucide-react';
import {
  collection,
  doc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  NICKNAME_MAX,
  PROVINCE_MAX,
  STORAGE_KEY,
  THAI_PROVINCES,
  WISH_CODE_REGEX,
  WISH_MAX,
  WishPass,
} from '../data/thailand';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { downloadWishPassPng } from '../utils/passImage';

type CardMode = 'form' | 'loading' | 'pass';

function loadSavedPass(): WishPass | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WishPass>;
    if (
      typeof parsed.n === 'string' &&
      typeof parsed.p === 'string' &&
      typeof parsed.w === 'string' &&
      typeof parsed.c === 'string'
    ) {
      return { n: parsed.n, p: parsed.p, w: parsed.w, c: parsed.c };
    }
  } catch {
    return null;
  }
  return null;
}

export function WishBoxCard() {
  const [savedPass, setSavedPass] = useState<WishPass | null>(() => loadSavedPass());
  const [mode, setMode] = useState<CardMode>(() => (savedPass ? 'pass' : 'form'));
  const submitTimerRef = useRef<number | null>(null);

  const [nickname, setNickname] = useState('');
  const [province, setProvince] = useState('');
  const [wish, setWish] = useState('');
  const [notAi, setNotAi] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    return () => {
      if (submitTimerRef.current !== null) {
        window.clearTimeout(submitTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (mode !== 'loading') return;
    setProgress(18);
    const step1 = window.setTimeout(() => setProgress(64), 250);
    const step2 = window.setTimeout(() => setProgress(92), 900);
    return () => {
      window.clearTimeout(step1);
      window.clearTimeout(step2);
    };
  }, [mode]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (mode !== 'form') return;
    setErrorMsg(null);

    const cleanNickname = nickname.trim().slice(0, NICKNAME_MAX);
    const cleanProvince = province.trim().slice(0, PROVINCE_MAX);
    const cleanWish = wish.trim().slice(0, WISH_MAX);
    const code = `NP26-TH-${1000 + Math.floor(Math.random() * 9000)}`;

    if (
      !cleanNickname ||
      !cleanProvince ||
      !cleanWish ||
      !notAi ||
      !WISH_CODE_REGEX.test(code)
    ) {
      setErrorMsg('กรุณากรอกข้อมูลให้ครบถ้วนและยืนยันก่อนส่งครับ');
      return;
    }

    const nextPass: WishPass = {
      n: cleanNickname,
      p: cleanProvince,
      w: cleanWish,
      c: code,
      createdAt: Date.now(),
    };

    setMode('loading');
    const startedAt = Date.now();

    try {
      const wishRef = doc(collection(db, 'wishes'));
      try {
        await setDoc(wishRef, {
          nickname: cleanNickname,
          province: cleanProvince,
          wish: cleanWish,
          code,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `wishes/${wishRef.id}`);
      }

      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextPass));
      } catch {
        // Ignore storage quota issues gracefully
      }

      const elapsed = Date.now() - startedAt;
      const waitMs = Math.max(0, 1200 - elapsed);

      submitTimerRef.current = window.setTimeout(() => {
        submitTimerRef.current = null;
        setProgress(100);
        setSavedPass(nextPass);
        setMode('pass');
      }, waitMs);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('quota')) {
        setErrorMsg('วันนี้กล่องคำอธิษฐานเต็มโควต้าแล้ว กรุณาลองใหม่อีกครั้งในวันพรุ่งนี้ครับ');
      } else {
        setErrorMsg('ไม่สามารถส่งคำอธิษฐานได้ในขณะนี้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่ครับ');
      }
      setProgress(0);
      setMode('form');
    }
  };

  const handleCopyCode = async () => {
    if (!savedPass) return;
    try {
      await navigator.clipboard.writeText(savedPass.c);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore if clipboard unavailable
    }
  };

  const handleDownload = () => {
    if (!savedPass) return;
    downloadWishPassPng(savedPass);
    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 1800);
  };

  const handleReset = () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    setSavedPass(null);
    setNickname('');
    setProvince('');
    setWish('');
    setNotAi(false);
    setErrorMsg(null);
    setConfirmReset(false);
    setCopied(false);
    setDownloaded(false);
    setProgress(0);
    setMode('form');
  };

  if (mode === 'loading') {
    return (
      <section
        aria-live="polite"
        className="rounded-2xl border-2 border-amber-400/90 bg-[#FFFDF7] p-6 shadow-xl"
      >
        <div className="flex flex-col items-start gap-3">
          <h2 className="text-lg font-bold text-red-700">
            กำลังส่งถึงเลื่อนซานต้า...
          </h2>
          <p className="text-sm text-slate-600">
            กำลังคำนวณเส้นทางและส่งคำอธิษฐานขึ้นไปยังศูนย์ควบคุม NP-26
          </p>
          <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-gradient-to-r from-red-600 to-amber-500 transition-all duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </section>
    );
  }

  if (mode === 'pass' && savedPass) {
    return (
      <section
        aria-label="บัตรโดยสารคำอธิษฐาน"
        className="animate-fade-up relative overflow-hidden rounded-2xl border-[3px] border-dashed border-red-600 bg-[#FFFBEB] p-5 shadow-xl sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-amber-300/80 pb-3.5">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-red-700">
              🎄 บัตรโดยสารคำอธิษฐาน
            </h2>
            <p className="mt-0.5 text-sm font-semibold text-emerald-700">
              ซานต้าได้รับคำอธิษฐานแล้ว · ขอบคุณนะ 🎄
            </p>
          </div>
          <span className="font-mono text-sm font-semibold text-red-700 tabular-nums">
            {savedPass.c}
          </span>
        </div>

        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-5 gap-y-3 text-sm sm:text-base">
          <dt className="text-slate-500">ชื่อเล่น</dt>
          <dd className="min-w-0 break-words font-semibold text-slate-900">
            {savedPass.n}
          </dd>

          <dt className="text-slate-500">จังหวัด</dt>
          <dd className="min-w-0 break-words font-semibold text-slate-900">
            {savedPass.p}
          </dd>

          <dt className="text-slate-500">อยากได้</dt>
          <dd className="min-w-0 break-words font-semibold text-slate-900">
            {savedPass.w}
          </dd>

          <dt className="text-slate-500">รหัส</dt>
          <dd className="font-mono font-semibold text-red-700 tabular-nums">
            {savedPass.c}
          </dd>
        </dl>

        {/* Actions */}
        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-orange-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-transform hover:brightness-105 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 whitespace-nowrap"
          >
            {downloaded ? <Check className="h-4 w-4" /> : <Download className="h-4 w-4" />}
            {downloaded ? 'บันทึกรูปแล้ว' : 'บันทึกเป็นรูปภาพ'}
          </button>

          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-amber-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-amber-50 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 whitespace-nowrap"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            {copied ? 'คัดลอกรหัสแล้ว' : 'คัดลอกรหัส'}
          </button>
        </div>

        {/* Inline reset confirmation */}
        <div className="mt-4 border-t border-amber-200/80 pt-3.5">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              เขียนคำอธิษฐานใบใหม่
            </button>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-slate-700">
                ต้องการลบบัตรใบนี้แล้วเขียนใหม่หรือไม่?
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-3 font-medium text-slate-700 hover:bg-slate-50"
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="min-h-[36px] rounded-lg bg-red-600 px-3 font-semibold text-white hover:bg-red-700"
                >
                  ยืนยันเขียนใหม่
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="กล่องคำอธิษฐานลับ"
      className="rounded-2xl border-2 border-amber-400/90 bg-[#FFFDF7] p-5 shadow-xl sm:p-6"
    >
      <div className="mb-4 border-b border-amber-200/80 pb-3">
        <h2 className="text-lg font-bold tracking-tight text-red-700">
          กล่องคำอธิษฐานลับ
        </h2>
        <p className="mt-0.5 text-sm text-slate-600">
          ฝากสิ่งที่อยากได้ 1 อย่าง แล้วรับบัตรโดยสารคำอธิษฐานเก็บไว้เป็นของขวัญคริสต์มาส
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="wish-nickname"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            ชื่อเล่น
          </label>
          <input
            id="wish-nickname"
            type="text"
            required
            maxLength={NICKNAME_MAX}
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="เช่น มิ้นท์, ต้น, แพรว"
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-600 focus:ring-2 focus:ring-red-600/20 focus:outline-none"
          />
          <div className="mt-1 text-right font-mono text-[11px] text-slate-400 tabular-nums">
            {nickname.length}/{NICKNAME_MAX}
          </div>
        </div>

        <div>
          <label
            htmlFor="wish-province"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            จังหวัด
          </label>
          <input
            id="wish-province"
            type="text"
            list="thai-provinces-list"
            required
            maxLength={PROVINCE_MAX}
            value={province}
            onChange={(e) => setProvince(e.target.value)}
            placeholder="เลือกหรือพิมพ์ชื่อจังหวัด"
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-600 focus:ring-2 focus:ring-red-600/20 focus:outline-none"
          />
          <datalist id="thai-provinces-list">
            {THAI_PROVINCES.map((prov) => (
              <option key={prov} value={prov} />
            ))}
          </datalist>
        </div>

        <div>
          <label
            htmlFor="wish-item"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            สิ่งที่อยากได้ 1 อย่าง
          </label>
          <input
            id="wish-item"
            type="text"
            required
            maxLength={WISH_MAX}
            value={wish}
            onChange={(e) => setWish(e.target.value)}
            placeholder="เช่น สุขภาพแข็งแรง, หูฟังใหม่, เที่ยวญี่ปุ่น"
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-600 focus:ring-2 focus:ring-red-600/20 focus:outline-none"
          />
          <div className="mt-1 text-right font-mono text-[11px] text-slate-400 tabular-nums">
            {wish.length}/{WISH_MAX}
          </div>
        </div>

        <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-amber-50/50 px-3.5 py-2 text-sm text-slate-800 select-none">
          <input
            type="checkbox"
            required
            checked={notAi}
            onChange={(e) => setNotAi(e.target.checked)}
            className="h-4.5 w-4.5 rounded border-slate-400 accent-red-600"
          />
          <span>ยืนยันว่าฉันไม่ใช่ AI</span>
        </label>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            {errorMsg}
          </div>
        )}

        <button
          type="submit"
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-orange-600 px-5 py-3 text-base font-semibold text-white shadow-md transition-transform hover:brightness-105 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          <Send className="h-4 w-4" />
          ส่งคำอธิษฐาน
        </button>
      </form>
    </section>
  );
}
