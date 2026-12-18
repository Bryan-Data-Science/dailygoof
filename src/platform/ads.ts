export type Entitlements = { adFree: boolean };
export const visitor: Entitlements = { adFree: false };
export type Placement = 'below' | 'sidebar';
export function adMode(adFree: boolean, preview: boolean, placement: Placement, sidebar: boolean) {
  if (adFree || (placement === 'sidebar' && !sidebar)) return 'off';
  return preview ? 'placeholder' : 'off';
}
