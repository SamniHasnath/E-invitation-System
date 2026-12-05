import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface PlatformSettings {
  siteName: string;
  supportEmail: string;
  allowRegistration: boolean;
  maxGuestsPerEvent: number;
  maxEventsPerCustomer: number;
  /** ISO 4217 code used for template prices and payments, e.g. LKR, INR, USD */
  currency: string;
  /** Pay-to-publish on/off. Off = every template is free to publish, whatever its price. */
  paymentsEnabled: boolean;
}

export const DEFAULT_SETTINGS: PlatformSettings = {
  siteName: 'InviteAura',
  supportEmail: 'support@inviteaura.local',
  allowRegistration: true,
  maxGuestsPerEvent: 500,
  maxEventsPerCustomer: 20,
  currency: 'LKR',
  paymentsEnabled: true,
};

/** Admin-editable platform settings (key/value rows merged over defaults). */
@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async get(): Promise<PlatformSettings> {
    const rows = await this.prisma.platformSetting.findMany();
    const stored = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    return { ...DEFAULT_SETTINGS, ...(stored as Partial<PlatformSettings>) };
  }

  /** What customers pay to publish a template right now (0 when pay-to-publish is off). */
  async pricing() {
    const { currency, paymentsEnabled } = await this.get();
    return { currency, paymentsEnabled, priceOf: (price: number) => (paymentsEnabled ? price : 0) };
  }

  async update(patch: Partial<PlatformSettings>): Promise<PlatformSettings> {
    const entries = Object.entries(patch).filter(([k, v]) => k in DEFAULT_SETTINGS && v !== undefined);
    await this.prisma.$transaction(
      entries.map(([key, value]) =>
        this.prisma.platformSetting.upsert({
          where: { key },
          create: { key, value: value as Prisma.InputJsonValue },
          update: { value: value as Prisma.InputJsonValue },
        }),
      ),
    );
    return this.get();
  }
}
