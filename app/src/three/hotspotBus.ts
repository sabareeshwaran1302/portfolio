export type HotspotPoint = { x: number; y: number; visible: boolean };

export const hotspotScreen: Record<string, HotspotPoint> = {
  core: { x: 0, y: 0, visible: false },
  ring: { x: 0, y: 0, visible: false },
  cluster: { x: 0, y: 0, visible: false },
};
