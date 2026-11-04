import { BadRequestException, Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AssetsService } from '../assets/assets.service';
import { SOUND_EVENTS, soundEventDef } from '@dyslexia/sound-events';

const SOUND_INCLUDE = {
  clips: { orderBy: { createdAt: 'asc' as const }, include: { asset: true } },
} as const;

@Injectable()
export class SoundsService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly assets: AssetsService,
  ) {}

  /** One slot per catalog entry (idempotent; admin edits are never reset). */
  async onModuleInit(): Promise<void> {
    for (const def of SOUND_EVENTS) {
      await this.prisma.soundEvent.upsert({
        where: { key: def.key },
        update: {},
        create: {
          key: def.key,
          group: def.group,
          label: def.label,
          description: def.description,
          ttsText: def.ttsDefault,
        },
      });
    }
    // Slots for keys that left the catalog (e.g. carried-over legacy rows)
    // would never fire again — drop them so the admin shows only real slots.
    await this.prisma.soundEvent.deleteMany({
      where: { key: { notIn: SOUND_EVENTS.map((event) => event.key) } },
    });
  }

  async listForAdmin() {
    const rows = await this.prisma.soundEvent.findMany({
      orderBy: [{ group: 'asc' }, { key: 'asc' }],
      include: SOUND_INCLUDE,
    });
    return Promise.all(
      rows.map(async (row) => ({
        key: row.key,
        group: row.group,
        label: row.label,
        description: row.description,
        enabled: row.enabled,
        volume: row.volume,
        ttsText: row.ttsText,
        clips: await Promise.all(
          row.clips.map(async (clip) => ({
            id: clip.id,
            url: await this.assets.presignedGetUrl(clip.asset.storageKey),
            mimeType: clip.asset.mimeType,
            sizeBytes: clip.asset.sizeBytes,
            createdAt: clip.createdAt,
          })),
        ),
      })),
    );
  }

  async update(
    key: string,
    dto: { enabled?: boolean; volume?: number; ttsText?: string | null },
  ) {
    await this.requireSlot(key);
    if (dto.volume !== undefined && (dto.volume < 0 || dto.volume > 100)) {
      throw new BadRequestException('volume must be 0–100');
    }
    await this.prisma.soundEvent.update({
      where: { key },
      data: {
        enabled: dto.enabled,
        volume: dto.volume,
        // null / empty clears the fallback: the slot goes fully silent.
        ttsText: dto.ttsText === undefined ? undefined : dto.ttsText?.trim() || null,
      },
    });
    return this.getForAdmin(key);
  }

  async addClip(key: string, assetId: string) {
    await this.requireSlot(key);
    await this.assets.assertAudioAsset(assetId);
    const clip = await this.prisma.soundEventClip
      .create({ data: { eventId: (await this.slotId(key))!, assetId } })
      .catch(() => {
        throw new BadRequestException('That audio file is already bound to a sound event');
      });
    return { id: clip.id };
  }

  async removeClip(key: string, clipId: string): Promise<void> {
    await this.requireSlot(key);
    const deleted = await this.prisma.soundEventClip
      .deleteMany({ where: { id: clipId, event: { key } } })
      .catch(() => ({ count: 0 }));
    if (deleted.count === 0) {
      await this.requireSlot(key); // keep the 404 semantics for unknown ids
      throw new BadRequestException('Clip not found on this sound event');
    }
  }

  private async getForAdmin(key: string) {
    const rows = await this.listForAdmin();
    return rows.find((row) => row.key === key);
  }

  private async slotId(key: string): Promise<string | undefined> {
    const row = await this.prisma.soundEvent.findUnique({ where: { key }, select: { id: true } });
    return row?.id;
  }

  private async requireSlot(key: string): Promise<void> {
    if (soundEventDef(key) === undefined && (await this.slotId(key)) === undefined) {
      throw new BadRequestException(`Unknown sound event: ${key}`);
    }
  }

  /** Child-app payload: per key, whether it plays, its clips and fallback text. */
  async soundsForApp() {
    const rows = await this.prisma.soundEvent.findMany({ include: SOUND_INCLUDE });
    const out: Record<
      string,
      { enabled: boolean; volume: number; clips: string[]; ttsText: string | null }
    > = {};
    await Promise.all(
      rows.map(async (row) => {
        out[row.key] = {
          enabled: row.enabled,
          volume: row.volume,
          clips: await Promise.all(
            row.clips.map(async (clip) => this.assets.presignedGetUrl(clip.asset.storageKey)),
          ),
          ttsText: row.ttsText,
        };
      }),
    );
    return out;
  }
}
