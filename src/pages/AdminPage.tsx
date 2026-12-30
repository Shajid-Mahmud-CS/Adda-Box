import { useEffect, useState } from 'react';
import {
  ShieldAlert,
  Users,
  MessageSquare,
  Flag,
  Settings,
  ScrollText,
  CheckCircle2,
  XCircle,
  Save,
  Ban,
  Radar,
  RefreshCw,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { devAdapter } from '@/services/devAdapter';
import { supabaseAdapter } from '@/services/supabaseAdapter';
import { dataService } from '@/services/dataService';
import { APP_MODE } from '@/lib/supabase';
import { platformSettingsSchema } from '@/lib/validation';
import { formatRelativeDate } from '@/lib/utils';
import { useChatStore } from '@/store/useChatStore';
import { toast } from '@/components/ui/Toast';
import type { AbuseReport, ModerationLog, PlatformSettings, PlatformStats, RadiusStage } from '@/types';

export function AdminPage() {
  const [stats, setStats] = useState<PlatformStats>(() => devAdapter.getPlatformStats());
  const [reports, setReports] = useState<AbuseReport[]>([]);
  const [logs, setLogs] = useState<ModerationLog[]>([]);
  const [settings, setSettings] = useState<PlatformSettings>(() => devAdapter.getPlatformSettings());
  const [radiusDraft, setRadiusDraft] = useState<RadiusStage[]>(() => devAdapter.getPlatformSettings().radiusStages);

  const [guestHours, setGuestHours] = useState(String(settings.guestSessionHours));
  const [msgRate, setMsgRate] = useState(String(settings.messagesPerMinute));
  const [matchRate, setMatchRate] = useState(String(settings.matchRequestsPerMinute));
  const [minCluster, setMinCluster] = useState(String(settings.minClusterSizeForGlobe));
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');

  const loadAll = async () => {
    setLoading(true);
    setLoadError('');
    try {
      if (APP_MODE === 'live') {
        const [liveStats, liveReports, liveLogs, liveSettings] = await Promise.all([
          dataService.getPlatformStats(),
          supabaseAdapter.getAdminReports(),
          supabaseAdapter.getModerationLogs(),
          dataService.getPlatformSettings(),
        ]);
        setStats(liveStats);
        setReports(liveReports);
        setLogs(liveLogs);
        setSettings(liveSettings);
        setRadiusDraft(liveSettings.radiusStages);
        setGuestHours(String(liveSettings.guestSessionHours));
        setMsgRate(String(liveSettings.messagesPerMinute));
        setMatchRate(String(liveSettings.matchRequestsPerMinute));
        setMinCluster(String(liveSettings.minClusterSizeForGlobe));
      } else {
        const devSettings = devAdapter.getPlatformSettings();
        setStats(devAdapter.getPlatformStats());
        setReports(devAdapter.getReports());
        setLogs(devAdapter.getModerationLogs());
        setSettings(devSettings);
        setRadiusDraft(devSettings.radiusStages);
        setGuestHours(String(devSettings.guestSessionHours));
        setMsgRate(String(devSettings.messagesPerMinute));
        setMatchRate(String(devSettings.matchRequestsPerMinute));
        setMinCluster(String(devSettings.minClusterSizeForGlobe));
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load admin records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const updateReport = async (id: string, status: AbuseReport['status']) => {
    try {
      if (APP_MODE === 'live') {
        await supabaseAdapter.updateAdminReportStatus(id, status);
        await loadAll();
      } else {
        const next = devAdapter.updateReportStatus(id, status);
        setReports(next);
        setLogs(devAdapter.getModerationLogs());
      }
      toast.success(`Report marked ${status}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update report');
    }
  };

  const suspendTarget = async (targetPublicId: string, reason: string) => {
    try {
      if (APP_MODE === 'live') {
        await supabaseAdapter.suspendByPublicId(targetPublicId, reason, true);
        await loadAll();
      } else {
        toast.info('Dev Mode simulation', `Would suspend ${targetPublicId} via admin-actions Edge Function.`);
        return;
      }
      toast.success(`Suspended ${targetPublicId}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not suspend target.');
    }
  };

  const updateStageField = (idx: number, patch: Partial<RadiusStage>) => {
    setRadiusDraft((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const saveConfig = async () => {
    const parsed = platformSettingsSchema.safeParse({
      guestSessionHours: Number(guestHours),
      messagesPerMinute: Number(msgRate),
      matchRequestsPerMinute: Number(matchRate),
      minClusterSizeForGlobe: Number(minCluster),
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || 'Invalid configuration values.');
      return;
    }

    const nextSettings: PlatformSettings = {
      ...settings,
      ...parsed.data,
      radiusStages: radiusDraft,
    };

    setSaving(true);
    try {
      if (APP_MODE === 'live') {
        await supabaseAdapter.updatePlatformSettings(nextSettings);
      } else {
        devAdapter.updatePlatformSettings(nextSettings);
        setLogs(devAdapter.getModerationLogs());
      }
      setSettings(nextSettings);
      await useChatStore.getState().loadStages();
      toast.success(
        'Platform configuration saved',
        APP_MODE === 'development'
          ? 'Updated in memory for this Development Mode session.'
          : 'Persisted to platform_settings in PostgreSQL.'
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save configuration.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <Badge variant="amber">
              <ShieldAlert className="h-3.5 w-3.5" /> Protected Moderation Area
            </Badge>
            {APP_MODE === 'development' ? (
              <Badge variant="rose">Local Sample Data</Badge>
            ) : (
              <Badge variant="emerald">Live Supabase RLS</Badge>
            )}
          </div>
          <h1 className="font-display text-3xl font-bold text-white">Admin &amp; Moderation Dashboard</h1>
          <p className="text-sm text-slate-400 mt-1">
            Every read and write in production is strictly verified by PostgreSQL RLS (<code className="font-mono text-xs text-cyan-200">is_admin_or_mod()</code>).
          </p>
        </div>

        <Button variant="secondary" size="sm" onClick={() => void loadAll()} loading={loading}>
          <RefreshCw className="h-3.5 w-3.5" /> Refresh Data
        </Button>
      </div>

      {loadError && (
        <Card className="border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          {loadError}
        </Card>
      )}

      {/* Aggregate metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Active users (agg.)', value: stats.onlineUsers ?? 0, icon: Users },
          { label: 'Active conversations', value: stats.activeConversations ?? 0, icon: MessageSquare },
          { label: 'Open reports', value: reports.filter((r) => r.status === 'open').length, icon: Flag },
          { label: 'Radius stages', value: radiusDraft.length, icon: Settings },
        ].map((card) => (
          <Card key={card.label} className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400">{card.label}</p>
              <p className="mt-1 font-display text-3xl font-bold text-white">{card.value}</p>
            </div>
            <card.icon className="h-5 w-5 text-cyan-300" />
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Abuse reports queue */}
        <Card className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
              <Flag className="h-4 w-4 text-rose-300" /> Abuse Reports Queue
            </h2>
            <Badge>{reports.length} total</Badge>
          </div>

          {reports.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">No abuse reports in queue.</p>
          ) : (
            <div className="space-y-3">
              {reports.map((report) => (
                <div
                  key={report.id}
                  className="rounded-xl border border-white/[0.08] bg-midnight-950/60 p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          report.severity === 'high' ? 'rose' : report.severity === 'medium' ? 'amber' : 'default'
                        }
                      >
                        {report.severity}
                      </Badge>
                      <span className="text-xs font-semibold text-white capitalize">
                        {report.category.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <Badge
                      variant={
                        report.status === 'resolved' ? 'emerald' : report.status === 'dismissed' ? 'default' : 'cyan'
                      }
                    >
                      {report.status}
                    </Badge>
                  </div>

                  <p className="text-sm text-slate-300">{report.details}</p>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-mono text-slate-500">
                    <span>
                      Target: {report.reportedPublicId} · By: {report.reporterPublicId}
                    </span>
                    <span>{formatRelativeDate(report.createdAt)}</span>
                  </div>

                  {report.status !== 'resolved' && report.status !== 'dismissed' && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button variant="secondary" size="sm" onClick={() => void updateReport(report.id, 'resolved')}>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" /> Resolve
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => void updateReport(report.id, 'dismissed')}>
                        <XCircle className="h-3.5 w-3.5 text-slate-400" /> Dismiss
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() =>
                          void suspendTarget(report.reportedPublicId, `Reported for ${report.category}`)
                        }
                      >
                        <Ban className="h-3.5 w-3.5" /> Suspend Target
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Platform Limits Configuration + Operational Logs */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="space-y-4">
            <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
              <Settings className="h-4 w-4 text-cyan-300" /> Security &amp; Rate Limits
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Guest TTL (hours)"
                type="number"
                value={guestHours}
                onChange={(e) => setGuestHours(e.target.value)}
              />
              <Input
                label="Msgs / min"
                type="number"
                value={msgRate}
                onChange={(e) => setMsgRate(e.target.value)}
              />
              <Input
                label="Matches / min"
                type="number"
                value={matchRate}
                onChange={(e) => setMatchRate(e.target.value)}
              />
              <Input
                label="Globe k-anonymity"
                type="number"
                value={minCluster}
                onChange={(e) => setMinCluster(e.target.value)}
              />
            </div>
            <Button onClick={() => void saveConfig()} loading={saving} className="w-full">
              <Save className="h-4 w-4" /> Save Settings &amp; Stages
            </Button>
          </Card>

          <Card className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
              <ScrollText className="h-4 w-4 text-indigo-300" /> Operational Logs
            </h2>
            <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
              {logs.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">No operational logs recorded yet.</p>
              ) : (
                logs.map((log) => (
                  <div key={log.id} className="rounded-lg border border-white/[0.06] bg-midnight-950/50 p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-slate-200">{log.action}</span>
                      <span className="font-mono text-[10px] text-slate-500">{formatRelativeDate(log.createdAt)}</span>
                    </div>
                    <p className="mt-1 font-mono text-[10px] text-slate-400">
                      {log.actor} → {log.target}
                    </p>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Configurable Matching Radius Stages */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
              <Radar className="h-4 w-4 text-cyan-300" /> Matching Radius Expansion Stages
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Adjust labels, search radii (km), and wait seconds between stages, then click &ldquo;Save Settings &amp; Stages&rdquo; above.
            </p>
          </div>
          <Badge variant="cyan">{radiusDraft.length} stages</Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/[0.08] uppercase text-slate-400">
              <tr>
                <th className="py-2 pr-3">Stage</th>
                <th className="py-2 pr-3">Label</th>
                <th className="py-2 pr-3">Radius (km)</th>
                <th className="py-2 pr-3">Wait (sec)</th>
                <th className="py-2">Scope</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {radiusDraft.map((stage, idx) => (
                <tr key={stage.stage}>
                  <td className="py-2 pr-3 font-mono text-cyan-300">#{stage.stage}</td>
                  <td className="py-2 pr-3">
                    <input
                      type="text"
                      value={stage.label}
                      onChange={(e) => updateStageField(idx, { label: e.target.value })}
                      className="w-40 rounded-lg border border-white/10 bg-midnight-950/70 px-2.5 py-1.5 text-xs text-slate-100 focus:border-cyan-400/50 focus:outline-none"
                    />
                  </td>
                  <td className="py-2 pr-3">
                    {stage.radiusKm === null ? (
                      <span className="text-slate-500 italic">Boundary / Open</span>
                    ) : (
                      <input
                        type="number"
                        min={1}
                        max={20000}
                        value={stage.radiusKm}
                        onChange={(e) =>
                          updateStageField(idx, { radiusKm: Math.max(1, Number(e.target.value) || 1) })
                        }
                        className="w-24 rounded-lg border border-white/10 bg-midnight-950/70 px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:border-cyan-400/50 focus:outline-none"
                      />
                    )}
                  </td>
                  <td className="py-2 pr-3">
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={stage.waitSeconds}
                      onChange={(e) =>
                        updateStageField(idx, { waitSeconds: Math.min(60, Math.max(1, Number(e.target.value) || 1)) })
                      }
                      className="w-20 rounded-lg border border-white/10 bg-midnight-950/70 px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:border-cyan-400/50 focus:outline-none"
                    />
                  </td>
                  <td className="py-2">
                    <Badge>{stage.scope.replace('_', ' ')}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
