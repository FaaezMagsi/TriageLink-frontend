/** One control style for input, select and textarea (the soft edge itself lives in index.css as .field).
 *  States: rest · hover · focus (accent edge and halo) · disabled · invalid (error edge and tint). */
export const CONTROL =
  'field w-full h-12 rounded-md px-4 text-body text-ink placeholder:text-muted disabled:cursor-not-allowed disabled:text-muted'
