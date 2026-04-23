import type { Point } from "geojson";
import type { AtlasFeature } from "../data/types";

export type CameraPointFeature = AtlasFeature & { geometry: Point };

const EARTH_RADIUS_M = 6_371_000;

function toRadians(value: number): number {
  return (value * Math.PI) / 180;
}

function toDegrees(value: number): number {
  return (value * 180) / Math.PI;
}

export function haversineMeters(a: [number, number], b: [number, number]): number {
  const [lon1, lat1] = a;
  const [lon2, lat2] = b;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const latRad1 = toRadians(lat1);
  const latRad2 = toRadians(lat2);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(latRad1) * Math.cos(latRad2) * Math.sin(dLon / 2) ** 2;

  return 2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function bearingDegrees(from: [number, number], to: [number, number]): number {
  const [lon1, lat1] = from.map(toRadians);
  const [lon2, lat2] = to.map(toRadians);
  const dLon = lon2 - lon1;

  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return (toDegrees(Math.atan2(y, x)) + 360) % 360;
}

export function nearestAnchorId(
  center: [number, number],
  anchors: AtlasFeature[],
  maxDistanceMeters: number
): string | null {
  let bestId: string | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;

  anchors.forEach((anchor) => {
    if (anchor.geometry.type !== "Point") {
      return;
    }
    const candidate = anchor.geometry.coordinates as [number, number];
    const distance = haversineMeters(center, candidate);
    if (distance <= maxDistanceMeters && distance < bestDistance) {
      bestDistance = distance;
      bestId = anchor.properties.id;
    }
  });

  return bestId;
}
