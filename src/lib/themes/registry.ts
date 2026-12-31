import { larasati } from './larasati/manifest';
import { anselma } from './anselma/manifest';
import { artSunda } from './art-sunda/manifest';
import { artSundaBlue } from './art-sunda-blue/manifest';

// Entries are owner-approved, statically imported metadata. Never use input as an import path.
const registry = [artSunda, artSundaBlue, anselma, larasati] as const;

export function listThemes() {
	return registry.map(({ slug, displayName, category, version, previewAsset, loadRenderer }) => ({
		slug,
		displayName,
		category,
		version,
		previewAsset,
		available: loadRenderer !== null && previewAsset !== null
	}));
}

export function resolveTheme(slug: string, version: string) {
	const theme = registry.find((item) => item.slug === slug && item.version === version);
	if (!theme) throw new RangeError('Tema atau versi tidak tersedia.');
	return theme;
}
