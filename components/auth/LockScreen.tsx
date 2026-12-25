import React, { useState, useRef, useEffect } from 'react';
import { getTranslator } from '../../constants/translations';
import type { Settings } from '../../types';
import { verifyAccessPasscode, getCooldownSeconds } from '../../utils/accessGate';
import {
  LockIcon,
  EyeIcon,
  EyeOffIcon,
  SpinnerIcon,
  LanguageIcon,
  SunIcon,
  MoonIcon
} from '../icons';

interface LockScreenProps {
  settings: Settings;
  onSettingsChange: (newSettings: Partial<Settings>) => void;
  onUnlock: () => void;
}

const LockScreen: React.FC<LockScreenProps> = ({
  settings,
  onSettingsChange,
  onUnlock
}) => {
  const t = getTranslator(settings.language);
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [errorKey, setErrorKey] = useState<'empty' | 'invalid' | 'cooldown' | 'unsupported' | null>(null);
  const [cooldownSec, setCooldownSec] = useState(() => getCooldownSeconds());
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = window.setInterval(() => {
      const next = getCooldownSeconds();
      setCooldownSec(next);
      if (next <= 0) {
        setErrorKey((prev) => (prev === 'cooldown' ? null : prev));
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [cooldownSec]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isChecking) return;

    const currentCooldown = getCooldownSeconds();
    if (currentCooldown > 0) {
      setCooldownSec(currentCooldown);
      setErrorKey('cooldown');
      return;
    }

    setIsChecking(true);
    setErrorKey(null);
    try {
      const result = await verifyAccessPasscode(passcode);
      if (result.ok) {
        setPasscode('');
        onUnlock();
        return;
      }

      if (result.reason === 'cooldown') {
        setCooldownSec(result.retryAfterSec ?? 30);
        setErrorKey('cooldown');
      } else {
        setErrorKey(result.reason ?? 'invalid');
      }
      inputRef.current?.focus();
    } catch {
      setErrorKey('unsupported');
    } finally {
      setIsChecking(false);
    }
  };

  const errorMessage = errorKey
    ? errorKey === 'cooldown'
      ? t('auth_error_cooldown').replace('{seconds}', String(Math.max(1, cooldownSec)))
      : t(
          errorKey === 'empty'
            ? 'auth_error_empty'
            : errorKey === 'unsupported'
              ? 'auth_error_unsupported'
              : 'auth_error_invalid'
        )
    : '';

  return (
    <div className="min-h-screen bg-[color:var(--bg-primary)] text-[color:var(--text-primary)] font-sans flex flex-col transition-colors duration-200">
      <div className="flex justify-end items-center gap-2 px-4 sm:px-6 pt-4">
        <button
          type="button"
          onClick={() =>
            onSettingsChange({ language: settings.language === 'th' ? 'en' : 'th' })
          }
          aria-label={t('language_button_aria')}
          className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-[color:var(--text-secondary)] hover:bg-[color:var(--bg-card-hover)] hover:text-[color:var(--text-primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--text-highlight)]"
        >
          <LanguageIcon className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() =>
            onSettingsChange({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
          }
          aria-label={
            settings.theme === 'dark'
              ? t('theme_button_light_aria')
              : t('theme_button_dark_aria')
          }
          className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-[color:var(--text-secondary)] hover:bg-[color:var(--bg-card-hover)] hover:text-[color:var(--text-primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--text-highlight)]"
        >
          {settings.theme === 'dark' ? (
            <SunIcon className="w-5 h-5" />
          ) : (
            <MoonIcon className="w-5 h-5" />
          )}
        </button>
      </div>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-[color:var(--bg-card)] border border-[color:var(--border-primary)] rounded-2xl p-6 sm:p-8 shadow-lg">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-12 h-12 rounded-xl bg-[color:var(--bg-secondary)] border border-[color:var(--border-primary)] flex items-center justify-center mb-4">
              <LockIcon className="w-6 h-6 text-[color:var(--text-highlight)]" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[color:var(--text-primary)] [text-wrap:balance]">
              {t('auth_lock_title')}
            </h1>
            <p className="text-sm text-[color:var(--text-secondary)] mt-1.5">
              {t('auth_lock_subtitle')}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="site-passcode-input"
                className="block text-sm font-semibold text-[color:var(--text-primary)] mb-1.5"
              >
                {t('auth_passcode_label')}
              </label>
              <div className="relative">
                <input
                  ref={inputRef}
                  id="site-passcode-input"
                  type={showPasscode ? 'text' : 'password'}
                  value={passcode}
                  onChange={(e) => {
                    setPasscode(e.target.value);
                    if (errorKey && errorKey !== 'cooldown') {
                      setErrorKey(null);
                    }
                  }}
                  placeholder={t('auth_passcode_placeholder')}
                  autoComplete="current-password"
                  disabled={isChecking || cooldownSec > 0}
                  className="w-full rounded-lg bg-[color:var(--bg-secondary)] border border-[color:var(--border-primary)] pl-3.5 pr-11 py-2.5 text-sm text-[color:var(--text-primary)] placeholder:text-[color:var(--text-tertiary)] focus:outline-none focus:ring-2 focus:ring-[color:var(--text-highlight)] focus:border-transparent transition disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode((prev) => !prev)}
                  aria-label={
                    showPasscode ? t('auth_hide_passcode') : t('auth_show_passcode')
                  }
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-md text-[color:var(--text-secondary)] hover:text-[color:var(--text-primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--text-highlight)]"
                >
                  {showPasscode ? (
                    <EyeOffIcon className="w-4 h-4" />
                  ) : (
                    <EyeIcon className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {errorMessage && (
              <p
                role="alert"
                className="text-sm font-medium text-red-500 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2"
              >
                {errorMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={isChecking || cooldownSec > 0}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-[color:var(--text-highlight)] text-white font-semibold text-sm py-2.5 px-4 min-h-[44px] hover:opacity-90 transition-opacity disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[color:var(--text-highlight)]"
            >
              {isChecking && <SpinnerIcon className="w-4 h-4 animate-spin" />}
              <span>{t('auth_submit_unlock')}</span>
            </button>
          </form>

          <p className="text-xs text-center text-[color:var(--text-tertiary)] mt-5">
            {t('auth_session_note')}
          </p>
        </div>
      </main>
    </div>
  );
};

export default LockScreen;
