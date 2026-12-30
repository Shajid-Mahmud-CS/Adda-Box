import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, ShieldCheck, Trash2, History, Settings, Save } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Input, Textarea, Select } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { SUPPORTED_LANGUAGES } from '@/constants/safety';
import { displayNameSchema } from '@/lib/validation';
import { useSessionStore } from '@/store/useSessionStore';
import { toast } from '@/components/ui/Toast';

export function ProfilePage() {
  const navigate = useNavigate();
  const { user, updateProfile, deleteAccount, logout, signOutOtherSessions } = useSessionStore();
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [preferredLanguage, setPreferredLanguage] = useState(user?.preferredLanguage || 'en');
  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!user) return null;

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = displayNameSchema.safeParse(displayName);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || 'Invalid display name');
      return;
    }
    setSaving(true);
    await updateProfile({ displayName: parsed.data, bio: bio.trim(), preferredLanguage });
    setSaving(false);
    toast.success('Profile updated');
  };

  const handleDelete = async () => {
    setDeleting(true);
    const res = await deleteAccount();
    setDeleting(false);
    if (!res.ok) {
      toast.error(res.error || 'Could not delete account');
      return;
    }
    setDeleteOpen(false);
    toast.success('Account deleted', 'Your profile and local data have been removed.');
    navigate('/');
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400/25 to-indigo-400/25 border border-cyan-400/30 font-display text-2xl font-bold text-cyan-200">
            {user.displayName.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-2xl font-bold text-white">{user.displayName}</h1>
              <Badge variant={user.role === 'admin' ? 'amber' : 'cyan'}>{user.role}</Badge>
            </div>
            <p className="text-xs text-slate-400">{user.email}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link to="/history">
            <Button variant="secondary" size="sm"><History className="h-3.5 w-3.5" /> History</Button>
          </Link>
          <Link to="/settings">
            <Button variant="secondary" size="sm"><Settings className="h-3.5 w-3.5" /> Settings</Button>
          </Link>
        </div>
      </div>

      <Card className="space-y-5">
        <div className="flex items-center gap-2">
          <User className="h-4 w-4 text-cyan-300" />
          <h2 className="font-display text-lg font-semibold text-white">Profile Details</h2>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Display name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
            <Select
              label="Preferred language"
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value)}
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} className="bg-midnight-900">
                  {l.label} ({l.nativeLabel})
                </option>
              ))}
            </Select>
          </div>

          <Textarea
            label="Short bio (optional, private unless shared)"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={240}
          />

          <div className="flex items-center justify-between pt-2">
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-teal-300" />
              Age verification: {user.ageVerified ? 'Verified' : 'Not verified'}
            </span>
            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" /> Save Changes
            </Button>
          </div>
        </form>
      </Card>

      <Card className="border-rose-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-rose-200">Account Actions &amp; Deletion</h2>
          <p className="mt-1 text-xs text-slate-400">
            Sign out of your session or permanently delete your registered account and associated preferences.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              void signOutOtherSessions().then((res) =>
                res.ok
                  ? toast.success('Other sessions signed out')
                  : toast.error(res.error || 'Unable to sign out other sessions')
              )
            }
          >
            Sign Out Other Sessions
          </Button>
          <Button variant="secondary" size="sm" onClick={() => void logout().then(() => navigate('/'))}>
            Sign Out
          </Button>
          <Button variant="danger" size="sm" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="h-3.5 w-3.5" /> Delete Account
          </Button>
        </div>
      </Card>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete your account?"
        description="This permanently removes your profile, preferences, blocked list, and saved history. This action cannot be undone."
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={() => setDeleteOpen(false)}>Cancel</Button>
          <Button variant="danger" loading={deleting} onClick={handleDelete}>Permanently Delete</Button>
        </div>
      </Modal>
    </div>
  );
}
