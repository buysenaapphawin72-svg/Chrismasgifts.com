import { useEffect, useMemo, useState } from 'react';
import {
  Download,
  Lock,
  LogIn,
  LogOut,
  Search,
  Trash2,
} from 'lucide-react';
import {
  User,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import { WishRecord } from '../data/thailand';
import {
  OWNER_EMAIL,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isOwnerUser,
} from '../firebase';

interface OwnerWishesPanelProps {
  authReady: boolean;
  user: User | null;
}

function formatThaiDateTime(timestamp: number | null): string {
  if (!timestamp) return 'กำลังบันทึกเวลา';
  try {
    return new Date(timestamp).toLocaleString('th-TH', {
      timeZone: 'Asia/Bangkok',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function escapeCsvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

export function OwnerWishesPanel({ authReady, user }: OwnerWishesPanelProps) {
  const [wishes, setWishes] = useState<WishRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [queryText, setQueryText] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [panelError, setPanelError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const isOwner = isOwnerUser(user);
  const uid = user?.uid;

  useEffect(() => {
    if (!authReady || !uid || !isOwner) {
      setWishes([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setPanelError(null);
    const wishesQuery = query(
      collection(db, 'wishes'),
      orderBy('createdAt', 'desc'),
      limit(200)
    );

    const unsubscribe = onSnapshot(
      wishesQuery,
      (snap) => {
        const rows: WishRecord[] = snap.docs.map((d) => {
          const data = d.data();
          const createdTs = data.createdAt?.toMillis
            ? data.createdAt.toMillis()
            : null;
          return {
            id: d.id,
            nickname: typeof data.nickname === 'string' ? data.nickname : '',
            province: typeof data.province === 'string' ? data.province : '',
            wish: typeof data.wish === 'string' ? data.wish : '',
            code: typeof data.code === 'string' ? data.code : '',
            createdAt: createdTs,
          };
        });
        setWishes(rows);
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        const msg = error?.message || '';
        if (msg.toLowerCase().includes('quota')) {
          setPanelError('โควต้าอ่านข้อมูลวันนี้เต็มแล้ว กรุณาลองใหม่พรุ่งนี้ครับ');
        } else {
          setPanelError('ไม่สามารถโหลดรายการคำอธิษฐานได้');
          try {
            handleFirestoreError(error, OperationType.LIST, 'wishes');
          } catch {
            // Logged with full context by handleFirestoreError
          }
        }
      }
    );

    return unsubscribe;
  }, [authReady, uid, isOwner]);

  const filteredWishes = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) return wishes;
    return wishes.filter(
      (item) =>
        item.nickname.toLowerCase().includes(q) ||
        item.province.toLowerCase().includes(q) ||
        item.wish.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q)
    );
  }, [wishes, queryText]);

  const handleSignIn = async () => {
    setPanelError(null);
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code !== 'auth/popup-closed-by-user') {
        setPanelError('เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้งครับ');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setPanelError(null);
    try {
      await signOut(auth);
    } catch {
      setPanelError('ออกจากระบบไม่สำเร็จ');
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    setPanelError(null);
    try {
      await deleteDoc(doc(db, 'wishes', id));
    } catch (error) {
      setPanelError('ไม่สามารถลบรายการนี้ได้');
      try {
        handleFirestoreError(error, OperationType.DELETE, `wishes/${id}`);
      } catch {
        // Logged by handleFirestoreError
      }
    } finally {
      setDeletingId(null);
    }
  };

  const handleExportCsv = () => {
    if (wishes.length === 0) return;
    const header = ['รหัส', 'ชื่อเล่น', 'จังหวัด', 'สิ่งที่อยากได้', 'เวลาที่ส่ง'];
    const rows = wishes.map((item) => [
      escapeCsvCell(item.code),
      escapeCsvCell(item.nickname),
      escapeCsvCell(item.province),
      escapeCsvCell(item.wish),
      escapeCsvCell(formatThaiDateTime(item.createdAt)),
    ]);
    const csvContent = `\uFEFF${[header.join(','), ...rows.map((r) => r.join(','))].join('\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'np26-santa-wishes.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!authReady) {
    return (
      <section className="rounded-2xl border-2 border-amber-400/90 bg-[#FFFDF7] p-6 shadow-xl">
        <p className="text-sm text-slate-600">กำลังตรวจสอบสิทธิ์การเข้าถึง...</p>
      </section>
    );
  }

  if (!user) {
    return (
      <section
        aria-label="พื้นที่สำหรับเจ้าของเว็บ"
        className="rounded-2xl border-2 border-amber-400/90 bg-[#FFFDF7] p-6 shadow-xl"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-700">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-red-700">
              กล่องรับคำอธิษฐาน (เฉพาะเจ้าของเว็บ)
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              พื้นที่นี้ล็อกสิทธิ์ให้ดูได้เฉพาะเจ้าของเว็บเท่านั้น กรุณาเข้าสู่ระบบด้วยบัญชี Google ที่ได้รับสิทธิ์
            </p>
          </div>
        </div>

        {panelError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            {panelError}
          </div>
        )}

        <button
          type="button"
          onClick={handleSignIn}
          disabled={authBusy}
          className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
        >
          <LogIn className="h-4 w-4" />
          {authBusy ? 'กำลังเปิดหน้าต่างเข้าสู่ระบบ...' : 'เข้าสู่ระบบด้วย Google'}
        </button>
      </section>
    );
  }

  if (!isOwner) {
    return (
      <section
        aria-label="ไม่มีสิทธิ์เข้าถึง"
        className="rounded-2xl border-2 border-amber-400/90 bg-[#FFFDF7] p-6 shadow-xl"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
            <Lock className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-red-700">
              บัญชีนี้ไม่มีสิทธิ์ดูรายการ
            </h2>
            <p className="mt-1 break-words text-sm text-slate-600">
              คุณกำลังเข้าสู่ระบบด้วย <strong className="text-slate-900">{user.email}</strong> แต่รายการคำอธิษฐานเปิดให้ดูได้เฉพาะบัญชีเจ้าของเว็บ (<span className="font-mono text-xs">{OWNER_EMAIL}</span>) เท่านั้นครับ
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          <LogOut className="h-4 w-4" />
          ออกจากระบบ
        </button>
      </section>
    );
  }

  return (
    <section
      aria-label="รายการคำอธิษฐานทั้งหมด"
      className="rounded-2xl border-2 border-amber-400/90 bg-[#FFFDF7] p-5 shadow-xl sm:p-6"
    >
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2 border-b border-amber-200/80 pb-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-red-700">
            รายการคำอธิษฐานทั้งหมด
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            รวมจากทุกเครื่องที่ส่งเข้ามา · {wishes.length} รายการ
          </p>
        </div>

        <div className="flex items-center gap-2">
          {wishes.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-amber-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5" />
            ออก
          </button>
        </div>
      </div>

      {panelError && (
        <div
          role="alert"
          className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
        >
          {panelError}
        </div>
      )}

      {loading ? (
        <p className="py-8 text-center text-sm text-slate-500">
          กำลังโหลดคำอธิษฐาน...
        </p>
      ) : wishes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50/40 px-4 py-8 text-center">
          <p className="text-sm font-medium text-slate-700">
            ยังไม่มีคำอธิษฐานถูกส่งเข้ามา
          </p>
          <p className="mt-1 text-xs text-slate-500">
            เมื่อมีคนส่งคำอธิษฐานจากเครื่องใดก็ตาม รายการจะเด้งขึ้นมาที่นี่ทันที
          </p>
        </div>
      ) : (
        <>
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="ค้นหาชื่อเล่น, จังหวัด, หรือของที่อยากได้"
              className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-600 focus:ring-2 focus:ring-red-600/20 focus:outline-none"
            />
          </div>

          <div className="max-h-[380px] divide-y divide-amber-100 overflow-y-auto pr-1">
            {filteredWishes.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                ไม่พบรายการที่ตรงกับคำค้นหา
              </p>
            ) : (
              filteredWishes.map((item) => (
                <article
                  key={item.id}
                  className="flex items-start justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="font-semibold text-slate-900">
                        {item.nickname}
                      </span>
                      <span className="text-xs text-slate-500">
                        · {item.province}
                      </span>
                    </div>
                    <p className="mt-0.5 break-words text-sm text-slate-800">
                      {item.wish}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500">
                      <span className="font-mono font-medium text-red-700 tabular-nums">
                        {item.code}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatThaiDateTime(item.createdAt)}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={deletingId === item.id}
                    onClick={() => handleDelete(item.id)}
                    aria-label={`ลบคำอธิษฐานของ ${item.nickname}`}
                    className="inline-flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </article>
              ))
            )}
          </div>
        </>
      )}
    </section>
  );
}
