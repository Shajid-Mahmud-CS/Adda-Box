import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, ArrowRight, Sparkles } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { TurnstileWidget } from '@/components/auth/TurnstileWidget';
import { registerSchema } from '@/lib/validation';
import { useSessionStore } from '@/store/useSessionStore';
import { toast } from '@/components/ui/Toast';

export function RegisterPage() {
  const navigate = useNavigate();
  const { register, guestSession } = useSessionStore();
  const [displayName, setDisplayName] = useState(guestSession?.displayName || '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = registerSchema.safeParse({
      displayName,
      email,
      password,
      confirmPassword,
      acceptTerms,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please review your registration details.');
      return;
    }

    setLoading(true);
    const res = await register(parsed.data.displayName, parsed.data.email, parsed.data.password);
    setLoading(false);

    if (!res.ok) {
      setError(res.error || 'Could not create account.');
      return;
    }

    toast.success('Account created!', 'You can now save conversations and manage preferences.');
    navigate('/profile');
  };

  return (
    <div className="mx-auto flex min-h-[78vh] max-w-md items-center px-4 py-14">
      <Card className="w-full space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-400/10 border border-indigo-400/20">
            <UserPlus className="h-5 w-5 text-indigo-300" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white">Optional Account</h1>
          <p className="text-sm text-slate-400">
            Register to save chat history, keep blocked lists across devices, and manage your profile.
          </p>
        </div>

        {guestSession && (
          <div className="rounded-xl border border-cyan-400/25 bg-cyan-400/[0.07] p-3 text-xs text-cyan-100 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-cyan-300 shrink-0" />
            <span>Converting guest alias <strong>{guestSession.displayName}</strong> into your account.</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Display name"
            placeholder="RiverTraveler"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
          />
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Input
            label="Password"
            type="password"
            autoComplete="new-password"
            placeholder="Minimum 10 chars + number"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            hint="Use at least 10 characters with letters and numbers."
            required
          />
          <Input
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            placeholder="Repeat your password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />

          <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={acceptTerms}
              onChange={(e) => setAcceptTerms(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-white/20 bg-midnight-950 text-cyan-400 focus:ring-cyan-400"
            />
            <span>
              I agree to the{' '}
              <Link to="/terms" className="text-cyan-300 hover:underline">Terms of Service</Link> and{' '}
              <Link to="/guidelines" className="text-cyan-300 hover:underline">Community Guidelines</Link>.
            </span>
          </label>

          <TurnstileWidget onVerify={() => undefined} />

          {error && <p className="text-xs text-rose-300">{error}</p>}

          <Button type="submit" className="w-full" size="lg" loading={loading}>
            Create Account <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        <p className="text-center text-xs text-slate-400">
          Already registered?{' '}
          <Link to="/login" className="text-cyan-300 hover:underline font-medium">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
