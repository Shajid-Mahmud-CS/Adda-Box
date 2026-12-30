import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Lock, ShieldAlert } from 'lucide-react';
import { useSessionStore } from '@/store/useSessionStore';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

interface ProtectedRouteProps {
  children: ReactNode;
  requireAdmin?: boolean;
}

/**
 * UI-level route guard for UX convenience.
 * SECURITY NOTE: Never rely on React route guards for security!
 * Real authorization is enforced server-side by PostgreSQL Row Level Security (RLS).
 */
export function ProtectedRoute({ children, requireAdmin = false }: ProtectedRouteProps) {
  const { user } = useSessionStore();

  if (!user) {
    return (
      <div className="mx-auto flex min-h-[65vh] max-w-md items-center px-4 py-16">
        <Card className="w-full text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-400/10 border border-cyan-400/25">
            <Lock className="h-5 w-5 text-cyan-300" />
          </div>
          <h2 className="text-xl font-semibold text-white">Account Required</h2>
          <p className="text-sm text-slate-400">
            This page is available for optional registered accounts. You can still match and chat anonymously as a guest anytime.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2 justify-center">
            <Link to="/login">
              <Button className="w-full sm:w-auto">Sign In</Button>
            </Link>
            <Link to="/matching">
              <Button variant="secondary" className="w-full sm:w-auto">Chat as Guest</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  if (requireAdmin && user.role !== 'admin' && user.role !== 'moderator') {
    return (
      <div className="mx-auto flex min-h-[65vh] max-w-md items-center px-4 py-16">
        <Card className="w-full text-center space-y-4 border-rose-500/20">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/10 border border-rose-400/25">
            <ShieldAlert className="h-5 w-5 text-rose-300" />
          </div>
          <h2 className="text-xl font-semibold text-white">Restricted Area</h2>
          <p className="text-sm text-slate-400">
            Moderator or administrator role verified by the backend is required to access this dashboard.
          </p>
          <Link to="/">
            <Button variant="secondary">Return Home</Button>
          </Link>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
