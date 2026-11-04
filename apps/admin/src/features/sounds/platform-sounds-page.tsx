import { useRef, useState } from "react";
import { AudioLinesIcon, UploadIcon } from "lucide-react";
import { EmptyState, ErrorState, PageHeader } from "@/components/page-header";
import { AssetLibraryDialog } from "@/components/asset-library-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  addSoundEventClip,
  listSoundEvents,
  removeSoundEventClip,
  updateSoundEvent,
  uploadAsset,
} from "@/api";
import type { AdminSoundEvent } from "@/types";
import { formatBytes, formatDate, resolveAssetUrl } from "@/lib/format";
import { getErrorMessage, useQuery } from "@/lib/use-query";
import { toast } from "sonner";

const GROUP_ORDER = ["navigation", "feedback", "rewards", "system"] as const;

const GROUP_LABELS: Record<string, string> = {
  navigation: "Navigation & pages",
  feedback: "Answer feedback & progress",
  rewards: "Rewards shop",
  system: "System & screens",
};

interface SoundCardProps {
  event: AdminSoundEvent;
  busy: boolean;
  onToggleEnabled: (event: AdminSoundEvent, enabled: boolean) => Promise<boolean>;
  onVolumeCommit: (event: AdminSoundEvent, volume: number) => Promise<boolean>;
  onSaveText: (event: AdminSoundEvent, text: string) => Promise<boolean>;
  onAddClip: (event: AdminSoundEvent, assetId: string) => Promise<boolean>;
  onUploadClip: (event: AdminSoundEvent, file: File) => Promise<boolean>;
  onRemoveClip: (event: AdminSoundEvent, clipId: string) => Promise<boolean>;
}

function SoundCard({
  event,
  busy,
  onToggleEnabled,
  onVolumeCommit,
  onSaveText,
  onAddClip,
  onUploadClip,
  onRemoveClip,
}: SoundCardProps) {
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [volume, setVolume] = useState(event.volume);
  const [syncedVolume, setSyncedVolume] = useState(event.volume);
  const [text, setText] = useState(event.ttsText ?? "");
  const [syncedText, setSyncedText] = useState(event.ttsText ?? "");
  const [confirmClipId, setConfirmClipId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (event.volume !== syncedVolume) {
    setSyncedVolume(event.volume);
    setVolume(event.volume);
  }
  if ((event.ttsText ?? "") !== syncedText) {
    setSyncedText(event.ttsText ?? "");
    setText(event.ttsText ?? "");
  }

  function commitVolume(next: number): void {
    const clamped = Math.max(0, Math.min(100, Math.round(next)));
    setVolume(clamped);
    if (clamped !== event.volume) {
      void onVolumeCommit(event, clamped);
    }
  }

  async function handleSaveText(): Promise<void> {
    const trimmed = text.trim();
    const ok = await onSaveText(event, trimmed);
    if (ok) {
      setText(trimmed);
    }
  }

  async function handleFileChange(): Promise<void> {
    const file = fileInputRef.current?.files?.[0];
    if (fileInputRef.current !== null) {
      fileInputRef.current.value = "";
    }
    if (file !== undefined) {
      await onUploadClip(event, file);
    }
  }

  async function handleRemoveClip(): Promise<void> {
    const clipId = confirmClipId;
    if (clipId === null) {
      return;
    }
    const ok = await onRemoveClip(event, clipId);
    if (ok) {
      setConfirmClipId(null);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
          <span>{event.label}</span>
          <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs font-normal text-muted-foreground">
            {event.key}
          </span>
        </CardTitle>
        <CardDescription>{event.description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-2">
          <Switch
            id={`sound-enabled-${event.key}`}
            checked={event.enabled}
            disabled={busy}
            onCheckedChange={(checked) => void onToggleEnabled(event, checked)}
          />
          <Label htmlFor={`sound-enabled-${event.key}`}>Enabled</Label>
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor={`sound-volume-${event.key}`}>Volume</Label>
          <div className="flex items-center gap-3">
            <input
              id={`sound-volume-${event.key}`}
              type="range"
              min={0}
              max={100}
              step={1}
              value={volume}
              disabled={busy}
              onChange={(e) => setVolume(Number(e.target.value))}
              onPointerUp={() => commitVolume(volume)}
              onKeyUp={() => commitVolume(volume)}
              onBlur={() => commitVolume(volume)}
              className="h-2 w-full cursor-pointer appearance-none rounded-full bg-input accent-primary"
            />
            <Input
              type="number"
              min={0}
              max={100}
              aria-label={`Volume for ${event.label}`}
              value={volume}
              disabled={busy}
              onChange={(e) => setVolume(Number(e.target.value))}
              onBlur={() => commitVolume(volume)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  commitVolume(volume);
                }
              }}
              className="w-20"
            />
          </div>
        </div>

        <div className="space-y-3">
          <Label>Audio clips ({event.clips.length})</Label>
          {event.clips.length === 0 ? (
            <p className="rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground">
              No audio uploaded
            </p>
          ) : (
            <div className="space-y-3">
              {event.clips.map((clip) => (
                <div key={clip.id} className="space-y-1.5 rounded-lg border p-2.5">
                  <audio
                    controls
                    preload="metadata"
                    src={resolveAssetUrl(clip.url)}
                    className="h-10 w-full"
                  />
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="secondary">{clip.mimeType}</Badge>
                    <Badge variant="outline">{formatBytes(clip.sizeBytes)}</Badge>
                    <Badge variant="outline">{formatDate(clip.createdAt)}</Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="ml-auto text-destructive"
                      disabled={busy}
                      onClick={() => setConfirmClipId(clip.id)}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={busy}
              onClick={() => fileInputRef.current?.click()}
            >
              <UploadIcon />
              Upload audio
            </Button>
            <Button variant="secondary" size="sm" disabled={busy} onClick={() => setLibraryOpen(true)}>
              <AudioLinesIcon />
              Choose from library
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={() => void handleFileChange()}
            />
          </div>
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor={`sound-text-${event.key}`}>TTS fallback text (Arabic)</Label>
          <div className="flex gap-2">
            <Input
              id={`sound-text-${event.key}`}
              dir="rtl"
              lang="ar"
              value={text}
              disabled={busy}
              onChange={(e) => setText(e.target.value)}
            />
            <Button disabled={busy || text === (event.ttsText ?? "")} onClick={() => void handleSaveText()}>
              Save
            </Button>
          </div>
          {event.ttsText === null ? (
            <p className="text-xs text-muted-foreground">Fully silent when no audio</p>
          ) : null}
        </div>
      </CardContent>

      <AlertDialog
        open={confirmClipId !== null}
        onOpenChange={(open) => (!open ? setConfirmClipId(null) : undefined)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove audio from &quot;{event.label}&quot;?</AlertDialogTitle>
            <AlertDialogDescription>
              The audio file stays in Assets. The slot will use its remaining clips or the
              TTS fallback.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={busy}
              onClick={() => void handleRemoveClip()}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AssetLibraryDialog
        open={libraryOpen}
        onOpenChange={setLibraryOpen}
        type="AUDIO"
        title="Audio library"
        onSelect={(selectedAssets) => {
          const asset = selectedAssets[0];
          if (asset !== undefined) {
            void onAddClip(event, asset.id);
          }
        }}
      />
    </Card>
  );
}

export function PlatformSoundsPage() {
  const soundsQuery = useQuery(listSoundEvents, []);

  const [overrides, setOverrides] = useState<Record<string, AdminSoundEvent>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const sounds =
    soundsQuery.data === null
      ? null
      : soundsQuery.data.map((event) => overrides[event.key] ?? event);
  const busy = busyKey !== null;

  const grouped = new Map<string, AdminSoundEvent[]>();
  if (sounds !== null) {
    for (const group of GROUP_ORDER) {
      grouped.set(group, []);
    }
    for (const event of sounds) {
      const list = grouped.get(event.group) ?? [];
      list.push(event);
      grouped.set(event.group, list);
    }
  }
  const withAudio = (sounds ?? []).filter((event) => event.clips.length > 0).length;
  const total = sounds?.length ?? 0;

  async function runMutation(
    key: string,
    action: () => Promise<AdminSoundEvent>,
    successMessage: string,
  ): Promise<boolean> {
    if (busyKey !== null) {
      return false;
    }
    setBusyKey(key);
    try {
      const updated = await action();
      setOverrides((current) => ({ ...current, [key]: updated }));
      toast.success(successMessage);
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err));
      return false;
    } finally {
      setBusyKey(null);
    }
  }

  async function runClipMutation(
    event: AdminSoundEvent,
    action: () => Promise<unknown>,
    successMessage: string,
  ): Promise<boolean> {
    const ok = await runMutation(event.key, async () => {
      await action();
      return event;
    }, successMessage);
    if (ok) {
      // Clip lists come from the server; drop the stale override and refetch.
      setOverrides((current) => {
        const next = { ...current };
        delete next[event.key];
        return next;
      });
      soundsQuery.reload();
    }
    return ok;
  }

  async function handleToggleEnabled(event: AdminSoundEvent, enabled: boolean): Promise<boolean> {
    return runMutation(
      event.key,
      () => updateSoundEvent(event.key, { enabled }),
      `"${event.label}" ${enabled ? "enabled" : "disabled"}`,
    );
  }

  async function handleVolumeCommit(event: AdminSoundEvent, volume: number): Promise<boolean> {
    return runMutation(
      event.key,
      () => updateSoundEvent(event.key, { volume }),
      `Volume set to ${volume}% for "${event.label}"`,
    );
  }

  async function handleSaveText(event: AdminSoundEvent, text: string): Promise<boolean> {
    return runMutation(
      event.key,
      () => updateSoundEvent(event.key, { ttsText: text === "" ? null : text }),
      text === ""
        ? `Fallback text cleared for "${event.label}"`
        : `Fallback text saved for "${event.label}"`,
    );
  }

  async function handleAddClip(event: AdminSoundEvent, assetId: string): Promise<boolean> {
    return runClipMutation(
      event,
      () => addSoundEventClip(event.key, assetId),
      `Audio added to "${event.label}"`,
    );
  }

  async function handleUploadClip(event: AdminSoundEvent, file: File): Promise<boolean> {
    return runClipMutation(
      event,
      async () => {
        const asset = await uploadAsset(file, "AUDIO");
        await addSoundEventClip(event.key, asset.id);
      },
      `Audio uploaded and added to "${event.label}"`,
    );
  }

  async function handleRemoveClip(event: AdminSoundEvent, clipId: string): Promise<boolean> {
    return runClipMutation(
      event,
      () => removeSoundEventClip(event.key, clipId),
      `Audio removed from "${event.label}"`,
    );
  }

  return (
    <div>
      <PageHeader
        title="Sounds"
        description="Child-app sound moments with alternate recordings and an Arabic TTS fallback."
      >
        <div className="text-sm text-muted-foreground">
          {withAudio} of {total} slots have audio
        </div>
      </PageHeader>

      {soundsQuery.error !== null ? (
        <ErrorState
          message={soundsQuery.error}
          onRetry={() => {
            setOverrides({});
            soundsQuery.reload();
          }}
        />
      ) : null}
      {soundsQuery.error === null && soundsQuery.loading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {[0, 1, 2, 3].map((cell) => (
            <Card key={cell}>
              <CardHeader>
                <Skeleton className="h-5 w-1/3" />
              </CardHeader>
              <CardContent className="space-y-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-9 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}
      {soundsQuery.error === null && !soundsQuery.loading && sounds !== null ? (
        sounds.length === 0 ? (
          <EmptyState
            title="No sound slots"
            description="The expected sound events were not found."
          />
        ) : (
          <div className="space-y-8">
            {GROUP_ORDER.map((group) => {
              const events = grouped.get(group) ?? [];
              if (events.length === 0) {
                return null;
              }
              const groupWithAudio = events.filter((event) => event.clips.length > 0).length;
              return (
                <section key={group}>
                  <div className="mb-3 flex items-center gap-3">
                    <h2 className="text-lg font-semibold">{GROUP_LABELS[group] ?? group}</h2>
                    <Badge variant="outline">
                      {groupWithAudio}/{events.length} with audio
                    </Badge>
                  </div>
                  <div className="grid gap-4 lg:grid-cols-2">
                    {events.map((event) => (
                      <SoundCard
                        key={event.key}
                        event={event}
                        busy={busy}
                        onToggleEnabled={handleToggleEnabled}
                        onVolumeCommit={handleVolumeCommit}
                        onSaveText={handleSaveText}
                        onAddClip={handleAddClip}
                        onUploadClip={handleUploadClip}
                        onRemoveClip={handleRemoveClip}
                      />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )
      ) : null}
    </div>
  );
}
