import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { KeyRound, Loader2, Lock, Mail, ShieldCheck, WifiOff } from 'lucide-react';
import { ForgeBackground } from './ForgeBackground';
import { ForgeButton } from './ForgeButton';
import { ForgeCrosshair } from './ForgeCrosshair';
import { OfflineIndicator } from './OfflineIndicator';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import {
  LICENSE_RECHECK_INTERVAL_MS,
  clearStoredLicense,
  isWithinOfflineGrace,
  loadStoredLicense,
  saveStoredLicense,
  verifyLicenseWithServer,
  type StoredLicense,
} from '../lib/license';

const SUPPORT_EMAIL = 'maloxieforge@gmail.com';

interface LicenseContextValue {
  license: StoredLicense | null;
  manageLicense: () => void;
}

const LicenseContext = createContext<LicenseContextValue | null>(null);

export function useLicense(): LicenseContextValue {
  const ctx = useContext(LicenseContext);
  if (!ctx) {
    throw new Error('useLicense must be used inside LicenseGate.');
  }
  return ctx;
}

interface LicenseGateProps {
  children: ReactNode;
}

export function LicenseGate({ children }: LicenseGateProps) {
  const isOnline = useOnlineStatus();
  const [storedLicense, setStoredLicense] = useState<StoredLicense | null>(() =>
    loadStoredLicense(),
  );
  const [unlocked, setUnlocked] = useState<boolean>(() => {
    const existing = loadStoredLicense();
    if (!existing) return false;
    return isWithinOfflineGrace(existing);
  });
  const [keyInput, setKeyInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(() => {
    const existing = loadStoredLicense();
    if (existing && !isWithinOfflineGrace(existing)) {
      return 'Your offline license grace period (7 days) has expired. Please reconnect to the internet to verify your license.';
    }
    return null;
  });

  const lockWithReason = useCallback((reason: string | null, clearKey: boolean) => {
    if (clearKey) {
      clearStoredLicense();
      setStoredLicense(null);
    }
    setUnlocked(false);
    setErrorMessage(reason);
  }, []);

  const manageLicense = useCallback(() => {
    clearStoredLicense();
    setStoredLicense(null);
    setUnlocked(false);
    setKeyInput('');
    setErrorMessage(null);
  }, []);

  const runSilentRecheck = useCallback(
    async (current: StoredLicense) => {
      const result = await verifyLicenseWithServer(current.licenseKey, false);

      if (result.status === 'valid') {
        const refreshed: StoredLicense = {
          licenseKey: current.licenseKey,
          planName: result.planName,
          isSubscription: result.isSubscription,
          lastVerifiedAt: Date.now(),
        };
        saveStoredLicense(refreshed);
        setStoredLicense(refreshed);
        setUnlocked(true);
        setErrorMessage(null);
        return;
      }

      if (result.status === 'invalid') {
        lockWithReason(result.reason, true);
        return;
      }

      // Offline or 503 — allow up to 7 days from lastVerifiedAt
      if (isWithinOfflineGrace(current)) {
        setUnlocked(true);
      } else {
        lockWithReason(
          'Your 7-day offline access window has ended. Please connect to the internet to verify your license key.',
          false,
        );
      }
    },
    [lockWithReason],
  );

  // Silent re-check on startup and every 24 hours while online
  useEffect(() => {
    if (!storedLicense) return;

    if (isOnline) {
      void runSilentRecheck(storedLicense);
    } else if (!isWithinOfflineGrace(storedLicense)) {
      lockWithReason(
        'Your 7-day offline access window has ended. Please connect to the internet to verify your license key.',
        false,
      );
    }

    const intervalId = window.setInterval(() => {
      const latest = loadStoredLicense();
      if (!latest) return;
      if (typeof navigator !== 'undefined' && navigator.onLine) {
        void runSilentRecheck(latest);
      } else if (!isWithinOfflineGrace(latest)) {
        lockWithReason(
          'Your 7-day offline access window has ended. Please connect to the internet to verify your license key.',
          false,
        );
      }
    }, LICENSE_RECHECK_INTERVAL_MS);

    return () => window.clearInterval(intervalId);
  }, [storedLicense?.licenseKey, isOnline, runSilentRecheck, lockWithReason]);

  const handleUnlock = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = keyInput.trim();
    if (!trimmed) {
      setErrorMessage('Please enter the license key from your Gumroad receipt email.');
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    const result = await verifyLicenseWithServer(trimmed, true);
    setSubmitting(false);

    if (result.status === 'valid') {
      const nextLicense: StoredLicense = {
        licenseKey: trimmed,
        planName: result.planName,
        isSubscription: result.isSubscription,
        lastVerifiedAt: Date.now(),
      };
      saveStoredLicense(nextLicense);
      setStoredLicense(nextLicense);
      setKeyInput('');
      setErrorMessage(null);
      setUnlocked(true);
      return;
    }

    setErrorMessage(result.reason);
  };

  if (unlocked && storedLicense) {
    return (
      <LicenseContext.Provider value={{ license: storedLicense, manageLicense }}>
        {children}
      </LicenseContext.Provider>
    );
  }

  return (
    <LicenseContext.Provider value={{ license: storedLicense, manageLicense }}>
      <div
        data-theme="light"
        className="relative min-h-dvh h-dvh bg-white text-zinc-950 overflow-y-auto overflow-x-hidden flex items-center justify-center p-5 sm:p-8"
      >
        <ForgeCrosshair activeTool="home" />
        <ForgeBackground activeTool="home" />
        <OfflineIndicator />

        <div className="relative z-10 w-full max-w-md glass-board rounded-3xl p-7 sm:p-9 space-y-6">
          <div className="flex items-center gap-3.5">
            <img
              src="/assets/aistudio/maloxie-logo_5b8c7c60.png"
              alt="Maloxie Forge"
              className="w-11 h-11 object-contain shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500">
                <Lock className="w-3.5 h-3.5" />
                <span>License Required</span>
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950">
                Maloxie Forge
              </h1>
            </div>
          </div>

          <p className="text-sm text-zinc-600 leading-relaxed">
            Enter the paid license key from your Gumroad receipt email to unlock your workspace on
            this device.
          </p>

          {!isOnline && (
            <div className="rounded-2xl bg-amber-50/90 border border-amber-200 px-4 py-3 text-xs text-amber-950 flex items-start gap-2.5">
              <WifiOff className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span className="leading-relaxed">
                You are offline. Connect to the internet to verify and activate your license key.
              </span>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="rounded-2xl bg-rose-50/90 border border-rose-200 px-4 py-3 text-xs text-rose-900 leading-relaxed"
            >
              {errorMessage}
            </div>
          )}

          <form onSubmit={(e) => void handleUnlock(e)} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="gumroad-license-key"
                className="block text-xs font-semibold text-zinc-800"
              >
                Gumroad License Key
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="gumroad-license-key"
                  type="text"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  disabled={submitting}
                  value={keyInput}
                  onChange={(e) => {
                    setKeyInput(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX"
                  className="w-full rounded-xl bg-white/85 border border-zinc-300/90 pl-10 pr-3.5 py-2.5 text-sm font-mono text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-950/20 focus:border-zinc-950 transition disabled:opacity-60"
                />
              </div>
            </div>

            <ForgeButton
              type="submit"
              size="lg"
              fullWidth
              disabled={submitting || !isOnline}
              tint="#09090b"
              opacity={0.95}
              className="text-white font-semibold text-sm"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Verifying license...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Unlock App</span>
                </>
              )}
            </ForgeButton>
          </form>

          <div className="pt-4 border-t border-zinc-950/10 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
            <span>Need help or lost your key?</span>
            <a
              href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Maloxie Forge License Support')}`}
              className="inline-flex items-center gap-1.5 font-semibold text-zinc-900 hover:underline underline-offset-4"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{SUPPORT_EMAIL}</span>
            </a>
          </div>
        </div>
      </div>
    </LicenseContext.Provider>
  );
}
