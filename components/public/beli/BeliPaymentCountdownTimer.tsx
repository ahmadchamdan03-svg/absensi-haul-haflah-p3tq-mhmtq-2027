'use client';

import { useState, useEffect, useRef } from 'react';
import { Clock } from 'lucide-react';

export default function PaymentCountdownTimer({
  lockedUntil,
  onExpire,
}: {
  lockedUntil: string;
  onExpire: () => void;
}) {
  const computeLeft = (until: string) => {
    const diff = new Date(until).getTime() - Date.now();
    if (!Number.isFinite(diff) || diff <= 0) {
      return { hours: 0, minutes: 0, seconds: 0, expired: true };
    }
    return {
      hours: Math.floor(diff / (1000 * 60 * 60)),
      minutes: Math.floor((diff / (1000 * 60)) % 60),
      seconds: Math.floor((diff / 1000) % 60),
      expired: false,
    };
  };

  const [timeLeft, setTimeLeft] = useState(() => computeLeft(lockedUntil));
  const hasFiredRef = useRef(false);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    hasFiredRef.current = false;
    const initial = computeLeft(lockedUntil);
    setTimeLeft(initial);

    if (initial.expired) {
      hasFiredRef.current = true;
      onExpireRef.current();
      return;
    }

    const interval = setInterval(() => {
      const next = computeLeft(lockedUntil);
      setTimeLeft(next);
      if (next.expired) {
        clearInterval(interval);
        if (!hasFiredRef.current) {
          hasFiredRef.current = true;
          onExpireRef.current();
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [lockedUntil]);

  return (
    <div className="p-4 rounded-2xl bg-sky-50 border-2 border-sky-300 text-blue-950 text-center space-y-2">
      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-900 block">
        SISA WAKTU MENGUNCI PESANAN (6 JAM)
      </span>
      <div className="flex items-center justify-center space-x-2 font-mono font-black text-2xl text-blue-950">
        <Clock className="w-5 h-5 text-amber-700 animate-pulse" />
        <span>
          {String(timeLeft.hours).padStart(2, '0')} : {String(timeLeft.minutes).padStart(2, '0')} :{' '}
          {String(timeLeft.seconds).padStart(2, '0')}
        </span>
      </div>
      <p className="text-[11px] text-blue-900">
        Pesanan akan otomatis dibatalkan jika transfer &amp; unggah bukti tidak dilakukan dalam 6 jam.
      </p>
    </div>
  );
}
