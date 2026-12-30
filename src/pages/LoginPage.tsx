import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, ArrowRight, FlaskConical } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { loginSchema } from '@/lib/validation';
import { APP_MODE } from '@/lib/supabase';
import { useSessionStore } from '@/store/useSessionStore';
import { toast } from '@/components/ui/Toast';

export function LoginPage() {
  const navigate = useNavigate();
  const { login } = useSessionStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Invalid credentials.');
      return;
    }

    setLoading(true);
    const res = await login(parsed.data.email, parsed.data.password);
    setLoading(false);

    if (!res.ok) {
      setError(res.error || 'Could not sign in.');
      return;
    }

    toast.success('Signed in', APP_MODE === 'development' ? 'Local Development Mode session active.' : 'Welcome back!');
    navigate('/profile');
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-14">
      <Card className="w-full space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-400/10 border border-cyan-400/20">
            <LogIn className="h-5 w-5 text-cyan-300" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white">Welcome Back</h1>
          <p className="text-sm text-slate-400">
            Accounts are optional. You can always{' '}
            <Link to="/matching" className="text-cyan-300 hover:underline">
              chat as a guest
            </Link>
            .
          </p>
        </div>

        {APP_MODE === 'development' && (
          <div className="rounded-xl border border-amber-400/25 bg-amber-500/[0.08] p-3 text-xs text-amber-100 flex items-start gap-2">
            <FlaskConical className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" />
            <span>
              <strong>Dev Mode:</strong> Sign in with any email. Tip: use <code className="font-mono text-amber-200">admin@example.com</code> to preview the Admin Panel UI (real admin auth runs server-side via RLS).
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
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
            autoComplete="current-password"
            placeholder="••••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {error && <p className="text-xs text-rose-300">{error}</p>}
          <Button type="submit" className="w-full" size="lg" loading={loading}>
            Sign In <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        <p className="text-center text-xs text-slate-400">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="text-cyan-300 hover:underline font-medium">
            Create one optionally
          </Link>
        </p>
      </Card>
    </div>
  );
}
