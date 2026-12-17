import {Delete, Lock, ShieldAlert} from 'lucide-react';
import React, {useCallback, useEffect, useState} from 'react';
import {useApp} from '../context/AppContext';
import {getLockThrottleState, recordFailedPinAttempt} from '../utils/security';
import {AppBrandMark} from './AppBrandMark';

const KEYPAD_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export const PinLockScreen: React.FC = () => {
  const {unlockWithPin} = useApp();
  const [pin, setPin] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState<number>(() => {
    const throttle = getLockThrottleState();
    return throttle.lockedUntil > Date.now()
      ? Math.ceil((throttle.lockedUntil - Date.now()) / 1000)
      : 0;
  });

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      const throttle = getLockThrottleState();
      const rem = throttle.lockedUntil > Date.now()
        ? Math.ceil((throttle.lockedUntil - Date.now()) / 1000)
        : 0;
      setCooldownSeconds(rem);
      if (rem === 0) setErrorMsg(null);
    }, 500);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  const submitPin = useCallback(
    async (candidate: string) => {
      if (candidate.length !== 4 || verifying || cooldownSeconds > 0) return;
      setVerifying(true);
      setErrorMsg(null);
      const ok = await unlockWithPin(candidate);
      setVerifying(false);
      if (!ok) {
        const nextThrottle = recordFailedPinAttempt();
        setPin('');
        if (nextThrottle.lockedUntil > Date.now()) {
          const secs = Math.ceil((nextThrottle.lockedUntil - Date.now()) / 1000);
          setCooldownSeconds(secs);
          setErrorMsg(`Too many incorrect attempts. Try again in ${secs}s.`);
        } else {
          setErrorMsg('Incorrect PIN. Please try again.');
        }
      }
    },
    [cooldownSeconds, unlockWithPin, verifying]
  );

  const appendDigit = useCallback(
    (digit: string) => {
      if (verifying || cooldownSeconds > 0) return;
      setErrorMsg(null);
      setPin((prev) => {
        if (prev.length >= 4) return prev;
        const next = `${prev}${digit}`;
        if (next.length === 4) {
          void submitPin(next);
        }
        return next;
      });
    },
    [cooldownSeconds, submitPin, verifying]
  );

  const handleBackspace = useCallback(() => {
    if (verifying) return;
    setErrorMsg(null);
    setPin((prev) => prev.slice(0, -1));
  }, [verifying]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) {
        e.preventDefault();
        appendDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Enter' && pin.length === 4) {
        e.preventDefault();
        void submitPin(pin);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [appendDigit, handleBackspace, pin, submitPin]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-8 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center gap-2.5">
            <AppBrandMark className="h-9 w-9" />
            <span className="font-display text-lg font-bold tracking-tight">
              OpenAttendance
            </span>
          </div>

          <div className="mt-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
            <Lock className="h-5 w-5" />
          </div>

          <h1 className="mt-3 font-display text-lg font-bold text-slate-900 dark:text-white">
            Enter 4-Digit PIN
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Attendance rosters and saved history are locked on this device.
          </p>

          {/* 4-Slot PIN Indicators */}
          <div
            className="mt-6 flex items-center justify-center gap-3.5"
            aria-label={`${pin.length} of 4 digits entered`}
          >
            {[0, 1, 2, 3].map((slot) => {
              const filled = slot < pin.length;
              return (
                <div
                  key={slot}
                  className={`flex h-11 w-11 items-center justify-center rounded-xl border font-mono text-lg font-bold transition ${
                    filled
                      ? 'border-indigo-500 bg-indigo-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-300 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-600'
                  }`}
                >
                  {filled ? '•' : ''}
                </div>
              );
            })}
          </div>

          {(errorMsg || cooldownSeconds > 0) && (
            <div
              role="alert"
              className="mt-4 flex items-center justify-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400"
            >
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
              <span>
                {cooldownSeconds > 0
                  ? `Locked for ${cooldownSeconds}s after repeated attempts`
                  : errorMsg}
              </span>
            </div>
          )}
        </div>

        {/* Ergonomic Numeric Keypad */}
        <div className="mt-6 grid grid-cols-3 gap-2.5">
          {KEYPAD_DIGITS.map((digit) => (
            <button
              key={digit}
              type="button"
              disabled={verifying || cooldownSeconds > 0}
              onClick={() => appendDigit(digit)}
              className="flex min-h-[56px] items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 font-mono text-xl font-bold text-slate-900 transition active:scale-[0.96] hover:bg-slate-100 disabled:opacity-40 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              {digit}
            </button>
          ))}

          <button
            type="button"
            disabled={verifying || pin.length === 0}
            onClick={() => {
              setPin('');
              setErrorMsg(null);
            }}
            className="flex min-h-[56px] items-center justify-center rounded-2xl text-xs font-semibold text-slate-500 transition hover:bg-slate-100 disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            Clear
          </button>

          <button
            type="button"
            disabled={verifying || cooldownSeconds > 0}
            onClick={() => appendDigit('0')}
            className="flex min-h-[56px] items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 font-mono text-xl font-bold text-slate-900 transition active:scale-[0.96] hover:bg-slate-100 disabled:opacity-40 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            0
          </button>

          <button
            type="button"
            disabled={verifying || pin.length === 0}
            onClick={handleBackspace}
            aria-label="Delete last digit"
            className="flex min-h-[56px] items-center justify-center rounded-2xl text-slate-600 transition hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Delete className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
