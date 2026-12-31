export type ImageSlot = 'cover' | 'partner1' | 'partner2' | 'gallery' | 'story';
export type StudioUploads = {
  change: (delta: number) => void;
  readonly busy: boolean;
  getRevision: () => number;
  imageSaved: (revision: number) => void;
};
