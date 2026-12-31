import type { Component } from "svelte";
import { z } from "zod";
import { slugSchema, type InvitationViewModel } from "../domain/invitations";

const feature = z.enum(["audio", "countdown", "gallery", "stories", "gifts", "rsvp", "wishes"]);
export type ThemeFeature = z.infer<typeof feature>;

const themePath = z.string().regex(/^\/themes\/[a-z0-9-]+\/(?:[\w-]+\/)*[\w-]+\.[a-z0-9]+$/);
const asset = z.strictObject({ role: slugSchema, path: themePath, required: z.boolean() });

export const themeMetadataSchema = z
	.strictObject({
		id: slugSchema,
		slug: slugSchema,
		displayName: z.string().trim().min(1).max(80),
		category: z.string().trim().min(1).max(80),
		version: z.string().regex(/^\d+\.\d+\.\d+$/),
		previewAsset: themePath.nullable(),
		features: z.array(feature).readonly(),
		motion: z.enum(["full", "reduced", "none"]),
		assets: z.array(asset.readonly()).readonly(),
	})
	.refine((meta) => new Set(meta.features).size === meta.features.length)
	.refine((meta) => new Set(meta.assets.map(({ role }) => role)).size === meta.assets.length)
	.refine((meta) => {
		const prefix = "/themes/" + meta.slug + "/";
		return (!meta.previewAsset || meta.previewAsset.startsWith(prefix)) && meta.assets.every(({ path }) => path.startsWith(prefix));
	})
	.readonly();

export type ThemeProps<Settings> = {
	invitation: InvitationViewModel;
	settings: Settings;
	mode: "demo" | "preview" | "public";
  skipCover?: boolean;
};

type Renderer<Settings> = () => Promise<{ default: Component<ThemeProps<Settings>> }>;

export type ThemeManifest<Settings> = z.output<typeof themeMetadataSchema> & {
	readonly defaults: Settings;
	readonly settingsSchema: z.ZodType<Settings>;
	readonly loadRenderer: Renderer<Settings> | null;
	readonly sectionRenderers?: Partial<Record<ThemeFeature, Renderer<Settings>>>;
};

export function unsupportedFeatures(theme: Pick<ThemeManifest<unknown>, "features">, requested: readonly ThemeFeature[]) {
	return requested.filter((name) => !theme.features.includes(name));
}
