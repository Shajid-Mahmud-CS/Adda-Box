import { Settings, MapPin, Shield, Ban, Trash2, Info } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { MANUAL_REGIONS } from '@/constants/matching';
import { SUPPORTED_LANGUAGES } from '@/constants/safety';
import { useSessionStore } from '@/store/useSessionStore';
import { requestBrowserLocation } from '@/services/geolocation';
import { toast } from '@/components/ui/Toast';
import type { MatchingMode } from '@/types';

export function SettingsPage() {
  const {
    preferences,
    updatePreferences,
    currentLocation,
    setLocation,
    blockedUsers,
    unblockUser,
    user,
  } = useSessionStore();

  const handleToggleLocation = async () => {
    if (preferences.allowLocationPermission) {
      updatePreferences({ allowLocationPermission: false });
      toast.info('Browser location disabled', 'Using manual region fallback.');
      return;
    }
    const res = await requestBrowserLocation();
    if (res.ok && res.location) {
      setLocation(res.location);
      updatePreferences({ allowLocationPermission: true });
      toast.success('Approximate location updated', `${res.location.city}, ${res.location.country}`);
    } else {
      toast.warning(res.error || 'Location permission unavailable.');
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 text-cyan-300 text-xs font-medium uppercase tracking-wider">
          <Settings className="h-3.5 w-3.5" /> Preferences &amp; Privacy
        </div>
        <h1 className="font-display text-3xl font-bold text-white">Settings</h1>
        <p className="text-sm text-slate-400">
          Customize how Two Strangers BD matches you and what approximate information is shared.
        </p>
      </div>

      {/* Matching & Language */}
      <Card className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-white">Matching Preferences</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Select
            label="Preferred language"
            value={preferences.language}
            onChange={(e) => updatePreferences({ language: e.target.value })}
          >
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code} className="bg-midnight-900">
                {l.label}
              </option>
            ))}
          </Select>

          <Select
            label="Matching scope"
            value={preferences.matchingMode}
            onChange={(e) => updatePreferences({ matchingMode: e.target.value as MatchingMode })}
          >
            <option value="local" className="bg-midnight-900">Local first (10 km → Global)</option>
            <option value="national" className="bg-midnight-900">Bangladesh only first</option>
            <option value="worldwide" className="bg-midnight-900">Worldwide immediately</option>
          </Select>

          <Select
            label="Manual region"
            value={preferences.preferredRegionId}
            onChange={(e) => updatePreferences({ preferredRegionId: e.target.value, allowLocationPermission: false })}
          >
            {MANUAL_REGIONS.map((r) => (
              <option key={r.id} value={r.id} className="bg-midnight-900">
                {r.name} ({r.country})
              </option>
            ))}
          </Select>
        </div>

        <div className="rounded-xl border border-white/[0.07] bg-midnight-950/50 p-3.5 text-xs text-slate-400 flex items-start gap-2.5">
          <Info className="h-4 w-4 text-indigo-300 shrink-0 mt-0.5" />
          <p>
            <strong className="text-slate-200">Age range matching note:</strong> Two Strangers BD does <em>not</em> promise age-filtered matching based on unverified self-reported ages. Any future age-range filter will require a verified age status. Currently: <span className="text-slate-200">{user?.ageVerified ? 'Verified' : 'Unverified (open pool)'}</span>.
          </p>
        </div>
      </Card>

      {/* Location & Privacy */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-cyan-300" />
          <h2 className="font-display text-lg font-semibold text-white">Location &amp; Experience</h2>
        </div>

        <div className="divide-y divide-white/[0.06]">
          <div className="flex items-center justify-between gap-4 py-3.5">
            <div>
              <p className="text-sm font-medium text-white">Browser geolocation permission</p>
              <p className="text-xs text-slate-400">
                Current region: {currentLocation.city}, {currentLocation.country} ({currentLocation.source.replace('_', ' ')})
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={handleToggleLocation}>
              {preferences.allowLocationPermission ? 'Disable GPS' : 'Enable GPS'}
            </Button>
          </div>

          <div className="flex items-center justify-between gap-4 py-3.5">
            <div>
              <p className="text-sm font-medium text-white">Contribute to approximate globe clusters</p>
              <p className="text-xs text-slate-400">
                Aggregated only with minimum cluster threshold (k ≥ 3) so individuals are never shown.
              </p>
            </div>
            <input
              type="checkbox"
              checked={preferences.shareApproxRegionOnGlobe}
              onChange={(e) => updatePreferences({ shareApproxRegionOnGlobe: e.target.checked })}
              className="h-4 w-4 rounded border-white/20 bg-midnight-950 text-cyan-400"
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-3.5">
            <div>
              <p className="text-sm font-medium text-white">Sound notifications</p>
              <p className="text-xs text-slate-400">Play a gentle chime when a match is found or a message arrives.</p>
            </div>
            <input
              type="checkbox"
              checked={preferences.soundEnabled}
              onChange={(e) => updatePreferences({ soundEnabled: e.target.checked })}
              className="h-4 w-4 rounded border-white/20 bg-midnight-950 text-cyan-400"
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-3.5">
            <div>
              <p className="text-sm font-medium text-white">Reduced motion</p>
              <p className="text-xs text-slate-400">Minimize animations for accessibility or low-end devices.</p>
            </div>
            <input
              type="checkbox"
              checked={preferences.reducedMotion}
              onChange={(e) => updatePreferences({ reducedMotion: e.target.checked })}
              className="h-4 w-4 rounded border-white/20 bg-midnight-950 text-cyan-400"
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-3.5">
            <div>
              <p className="text-sm font-medium text-white">Atmosphere theme</p>
              <p className="text-xs text-slate-400">Switch between Midnight Navy and Deep Indigo ambient glows.</p>
            </div>
            <select
              value={preferences.theme}
              onChange={(e) => updatePreferences({ theme: e.target.value as 'midnight' | 'deep-indigo' })}
              className="rounded-lg border border-white/10 bg-midnight-950 px-3 py-1.5 text-xs text-slate-100 focus:border-cyan-400/50 focus:outline-none"
            >
              <option value="midnight" className="bg-midnight-900">Midnight Navy</option>
              <option value="deep-indigo" className="bg-midnight-900">Deep Indigo</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Blocked Users */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Ban className="h-4 w-4 text-amber-300" />
            <h2 className="font-display text-lg font-semibold text-white">Blocked Strangers</h2>
          </div>
          <Badge>{blockedUsers.length}</Badge>
        </div>

        {blockedUsers.length === 0 ? (
          <div className="rounded-xl border border-white/[0.06] bg-midnight-950/40 p-6 text-center text-sm text-slate-400 flex flex-col items-center gap-2">
            <Shield className="h-5 w-5 text-teal-300" />
            You haven&apos;t blocked anyone yet.
          </div>
        ) : (
          <div className="space-y-2">
            {blockedUsers.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-midnight-950/50 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white">{entry.displayName}</p>
                  <p className="text-xs text-slate-400 font-mono truncate">
                    {entry.blockedPublicId} {entry.reason ? `· ${entry.reason}` : ''}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    unblockUser(entry.blockedPublicId);
                    toast.info('Stranger unblocked');
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5 text-slate-400" /> Unblock
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
