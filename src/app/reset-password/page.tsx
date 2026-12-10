'use client';

import * as React from 'react';
import Link from 'next/link';
import { Lock, Eye, EyeOff, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';

export default function ResetPasswordPage() {
  const [password, setPassword] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const [isChecking, setIsChecking] = React.useState(true);
  const [hasSession, setHasSession] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [done, setDone] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    const supabase = createClient();

    // The recovery link lands here with the session in the URL hash; detectSessionInUrl
    // exchanges it during getSession(), so wait for the auth event rather than the first read.
    supabase.auth.getSession().then(({ data }) => {
      if (!cancelled) {
        setHasSession(!!data.session);
        setIsChecking(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (cancelled) return;
      if (event === 'PASSWORD_RECOVERY' || session) {
        setHasSession(true);
        setIsChecking(false);
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const { error } = await createClient().auth.updateUser({ password });
      if (error) {
        setErrorMsg(error.message);
      } else {
        setDone(true);
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update password');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0a0a0c] px-4 py-24">
      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-zinc-950/75 p-6 sm:p-8 shadow-2xl">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">Set a new password</h1>
        <p className="mt-1 text-xs text-zinc-400">Choose a password you haven&apos;t used before.</p>

        <div className="mt-6 space-y-4">
          {errorMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-300">
              <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {done ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs text-emerald-300">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>Password updated. You can log in with your new password.</span>
              </div>
              <Link href="/">
                <Button className="w-full rounded-xl bg-white py-3 text-xs font-bold text-zinc-950 hover:bg-zinc-200">
                  Go to Cinefolio
                </Button>
              </Link>
            </div>
          ) : isChecking ? (
            <div className="flex justify-center py-6">
              <Loader2 className="h-5 w-5 animate-spin text-zinc-400" />
            </div>
          ) : !hasSession ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-200">
                <AlertCircle className="h-4 w-4 text-amber-500 shrink-0" />
                <span>This reset link is invalid or has expired. Request a new one from the login screen.</span>
              </div>
              <Link href="/">
                <Button className="w-full rounded-xl bg-white py-3 text-xs font-bold text-zinc-950 hover:bg-zinc-200">
                  Back to Cinefolio
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="relative">
                <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-zinc-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="New password"
                  className="w-full rounded-xl border border-white/10 bg-[#12161f] pl-10 pr-10 py-3 text-xs font-medium text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/30 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3.5 text-zinc-500 hover:text-zinc-300"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <Button
                type="submit"
                disabled={isLoading}
                className="w-full rounded-xl bg-white py-3 text-xs font-bold text-zinc-950 hover:bg-zinc-200"
              >
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Update password'}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
