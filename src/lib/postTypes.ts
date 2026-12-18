export const postTypes = ['work', 'university', 'personal'] as const;
export type PostType = (typeof postTypes)[number];

/** Label and swatch color per post type. Colors match the timeline lanes. */
export const postTypeStyle: Record<PostType, { label: string; swatch: string }> = {
  work: { label: 'Work', swatch: 'bg-series-work' },
  university: { label: 'University', swatch: 'bg-series-education' },
  personal: { label: 'Personal', swatch: 'bg-series-personal' },
};
