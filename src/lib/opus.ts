import { getCollection, type CollectionEntry } from 'astro:content';

type OpusEntry = CollectionEntry<'opus'>;

export function getOpusEntries(filter: (entry: OpusEntry) => boolean = () => true) {
  const includeDrafts = import.meta.env.OPUS_INCLUDE_DRAFTS === 'true';
  return getCollection('opus', (entry) => (includeDrafts || !entry.data.draft) && filter(entry));
}

export function opusImageSrc(image: OpusEntry['data']['image']) {
  return typeof image === 'string'
    ? `${import.meta.env.BASE_URL}${image.replace(/^\//, '')}`
    : image.src;
}
