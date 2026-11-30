import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SOURCE_URL =
  'https://raw.githubusercontent.com/nguyenduy1133/Free-GIS-Data/main/' +
  encodeURI(
    'Vietnam Administrative Divisions (Pre-2025) - Đơn vị hành chính Việt Nam (Trước 2025)/Provinces_included_Paracel_SpratlyIslands.geojson',
  );

const WOOD_TONES = ['walnut', 'oak', 'maple', 'birch', 'ash', 'amber'];
const EPSILON_DEG = 0.018;
const MIN_ISLAND_AREA_DEG2 = 0.0009;

function makeIdFromProps(props) {
  const note = String(props?.Note ?? '');
  if (note.includes('Hoang Sa')) return 'hoang-sa';
  if (note.includes('Truong Sa')) return 'truong-sa';
  const rawName = String(props?.Name ?? '')
    .replace(/\s+city$/i, '')
    .trim();
  return rawName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function ringSignedArea(ring) {
  let area = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  return area * 0.5;
}

function ringCentroid(ring) {
  let sx = 0;
  let sy = 0;
  for (const p of ring) {
    sx += p[0];
    sy += p[1];
  }
  return [sx / Math.max(1, ring.length), sy / Math.max(1, ring.length)];
}

function keyOf(pt) {
  return `${Math.round(pt[0] * 1e5)},${Math.round(pt[1] * 1e5)}`;
}

function pointSegDistSq(p, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  if (dx === 0 && dy === 0) {
    return (p[0] - a[0]) ** 2 + (p[1] - a[1]) ** 2;
  }
  const t = Math.max(
    0,
    Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)),
  );
  const px = a[0] + t * dx;
  const py = a[1] + t * dy;
  return (p[0] - px) ** 2 + (p[1] - py) ** 2;
}

function simplifyDP(points, epsilon) {
  if (points.length <= 2) return points;
  const epsSq = epsilon * epsilon;
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];

  while (stack.length > 0) {
    const [start, end] = stack.pop();
    if (end - start <= 1) continue;
    let maxDistSq = -1;
    let maxIdx = -1;
    for (let i = start + 1; i < end; i++) {
      const dSq = pointSegDistSq(points[i], points[start], points[end]);
      if (dSq > maxDistSq) {
        maxDistSq = dSq;
        maxIdx = i;
      }
    }
    if (maxDistSq > epsSq && maxIdx !== -1) {
      keep[maxIdx] = 1;
      stack.push([start, maxIdx], [maxIdx, end]);
    }
  }

  const out = [];
  for (let i = 0; i < points.length; i++) {
    if (keep[i]) out.push(points[i]);
  }
  return out;
}

function pointInRing(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function computePoleOfInaccessibility(rings) {
  // Choose largest polygon for the label anchor
  let bestPoly = rings[0];
  let bestArea = -1;
  for (const r of rings) {
    const a = Math.abs(ringSignedArea(r));
    if (a > bestArea) {
      bestArea = a;
      bestPoly = r;
    }
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [x, y] of bestPoly) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  let bestX = (minX + maxX) * 0.5;
  let bestY = (minY + maxY) * 0.5;
  let bestDist = 0;

  const steps = 11;
  for (let ix = 1; ix < steps; ix++) {
    for (let iy = 1; iy < steps; iy++) {
      const px = minX + ((maxX - minX) * ix) / steps;
      const py = minY + ((maxY - minY) * iy) / steps;
      if (!pointInRing(px, py, bestPoly)) continue;
      let minEdgeSq = Infinity;
      for (let k = 0; k < bestPoly.length; k++) {
        const a = bestPoly[k];
        const b = bestPoly[(k + 1) % bestPoly.length];
        const dSq = pointSegDistSq([px, py], a, b);
        if (dSq < minEdgeSq) minEdgeSq = dSq;
      }
      const d = Math.sqrt(minEdgeSq);
      if (d > bestDist) {
        bestDist = d;
        bestX = px;
        bestY = py;
      }
    }
  }

  return {
    labelX: Math.round(bestX * 1000) / 1000,
    labelY: Math.round(bestY * 1000) / 1000,
    labelSpan: Math.round(Math.max(0.24, bestDist * 2.15) * 1000) / 1000,
  };
}

function makeIslandClusterPolygons(centerX, centerY, seeds) {
  return seeds.map(([dx, dy, rx, ry, rot]) => {
    const pts = [];
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const wobble = 0.78 + 0.28 * Math.sin(i * 2.7 + rot);
      const lx = Math.cos(a) * rx * wobble;
      const ly = Math.sin(a) * ry * wobble;
      const wx = centerX + dx + lx * Math.cos(rot) - ly * Math.sin(rot);
      const wy = centerY + dy + lx * Math.sin(rot) + ly * Math.cos(rot);
      pts.push([Math.round(wx * 1000) / 1000, Math.round(wy * 1000) / 1000]);
    }
    return pts;
  });
}

async function main() {
  console.log('Fetching Vietnam 63-province + archipelagos GeoJSON...');
  const res = await fetch(SOURCE_URL, { headers: { 'User-Agent': 'stem-3d-builder' } });
  if (!res.ok) {
    throw new Error(`Failed to fetch GeoJSON: ${res.status} ${res.statusText}`);
  }
  const geo = await res.json();

  const rawProvinces = [];
  for (const f of geo.features) {
    const id = makeIdFromProps(f.properties);
    if (id === 'hoang-sa' || id === 'truong-sa') {
      continue;
    }

    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    const outerRings = [];
    for (const poly of polys) {
      const outer = poly[0];
      if (!outer || outer.length < 4) continue;
      // Clean closing duplicate if present
      const clean = outer.slice(0, outer.length - 1);
      const [cx] = ringCentroid(clean);
      // Exclude distant East Sea islets bundled under Khanh Hoa / Da Nang mainland polygons
      if (cx > 109.6) continue;
      const absArea = Math.abs(ringSignedArea(clean));
      outerRings.push({ ring: clean, absArea });
    }

    outerRings.sort((a, b) => b.absArea - a.absArea);
    const filtered = outerRings
      .filter((item, idx) => idx === 0 || (idx < 3 && item.absArea >= MIN_ISLAND_AREA_DEG2))
      .map((item) => item.ring);

    if (filtered.length === 0) {
      throw new Error(`No mainland polygon found for ${id}`);
    }
    rawProvinces.push({ id, rings: filtered });
  }

  // Build undirected vertex adjacency graph across all rings for shared-arc extraction
  const neighbors = new Map();
  const edgeOwners = new Map();
  const addNeighbor = (ka, kb, pid) => {
    if (ka === kb) return;
    if (!neighbors.has(ka)) neighbors.set(ka, new Set());
    if (!neighbors.has(kb)) neighbors.set(kb, new Set());
    neighbors.get(ka).add(kb);
    neighbors.get(kb).add(ka);

    const eKey = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
    if (!edgeOwners.has(eKey)) edgeOwners.set(eKey, new Set());
    edgeOwners.get(eKey).add(pid);
  };

  for (const prov of rawProvinces) {
    for (const ring of prov.rings) {
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i];
        const b = ring[(i + 1) % ring.length];
        addNeighbor(keyOf(a), keyOf(b), prov.id);
      }
    }
  }

  // Record adjacency graph from shared undirected edges
  const adjacency = new Map();
  for (const prov of rawProvinces) {
    adjacency.set(prov.id, new Set());
  }
  for (const owners of edgeOwners.values()) {
    if (owners.size >= 2) {
      const arr = [...owners];
      for (let i = 0; i < arr.length; i++) {
        for (let j = i + 1; j < arr.length; j++) {
          adjacency.get(arr[i]).add(arr[j]);
          adjacency.get(arr[j]).add(arr[i]);
        }
      }
    }
  }

  // Extract & cache simplified arcs between junction nodes (degree !== 2)
  const arcCache = new Map();
  const simplifyRingSharedArcs = (ring) => {
    const keys = ring.map(keyOf);
    const junctionIndices = [];
    for (let i = 0; i < keys.length; i++) {
      const deg = neighbors.get(keys[i])?.size ?? 2;
      if (deg !== 2) {
        junctionIndices.push(i);
      }
    }

    // Closed standalone islands with no triple junctions: split at minX & maxX so DP never collapses
    if (junctionIndices.length < 2) {
      let minIdx = 0;
      let maxIdx = 0;
      for (let i = 1; i < ring.length; i++) {
        if (ring[i][0] < ring[minIdx][0]) minIdx = i;
        if (ring[i][0] > ring[maxIdx][0]) maxIdx = i;
      }
      if (minIdx === maxIdx) {
        maxIdx = Math.floor(ring.length / 2);
      }
      junctionIndices.length = 0;
      junctionIndices.push(Math.min(minIdx, maxIdx), Math.max(minIdx, maxIdx));
    }

    const out = [];
    const jCount = junctionIndices.length;
    for (let j = 0; j < jCount; j++) {
      const startIdx = junctionIndices[j];
      const endIdx = junctionIndices[(j + 1) % jCount];
      const seg = [];
      let idx = startIdx;
      while (true) {
        seg.push(ring[idx]);
        if (idx === endIdx && seg.length > 1) break;
        idx = (idx + 1) % ring.length;
        if (seg.length > ring.length + 2) break;
      }

      const fwdKeys = seg.map(keyOf);
      const revKeys = [...fwdKeys].reverse();
      const fwdSig = fwdKeys.join(';');
      const revSig = revKeys.join(';');
      const forwardCanonical = fwdSig <= revSig;
      const canonicalSig = forwardCanonical ? fwdSig : revSig;

      let simp = arcCache.get(canonicalSig);
      if (!simp) {
        const baseSeq = forwardCanonical ? seg : [...seg].reverse();
        simp = simplifyDP(baseSeq, EPSILON_DEG);
        arcCache.set(canonicalSig, simp);
      }

      const oriented = forwardCanonical ? simp : [...simp].reverse();
      for (let k = 0; k < oriented.length - 1; k++) {
        out.push(oriented[k]);
      }
    }

    return out.length >= 3 ? out : simplifyDP([...ring, ring[0]], EPSILON_DEG).slice(0, -1);
  };

  // Compute global projection bounds across all 63 mainland provinces
  let minLon = Infinity;
  let maxLon = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;
  for (const prov of rawProvinces) {
    for (const r of prov.rings) {
      for (const [lon, lat] of r) {
        if (lon < minLon) minLon = lon;
        if (lon > maxLon) maxLon = lon;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      }
    }
  }

  const lonCenter = (minLon + maxLon) * 0.5;
  const latCenter = (minLat + maxLat) * 0.5;
  const cosLat = Math.cos((16 * Math.PI) / 180);
  const scale = 13.2 / (maxLat - minLat);
  const worldOffsetX = -1.6;
  const worldOffsetY = 0.0;

  const projectPt = ([lon, lat]) => [
    Math.round(((lon - lonCenter) * cosLat * scale + worldOffsetX) * 1000) / 1000,
    Math.round(((lat - latCenter) * scale + worldOffsetY) * 1000) / 1000,
  ];

  // Greedy 6-color graph coloring sorted by neighbor count descending
  const colorIdxMap = new Map();
  const sortedForColor = [...rawProvinces].sort(
    (a, b) => adjacency.get(b.id).size - adjacency.get(a.id).size,
  );
  sortedForColor.forEach((prov, orderIdx) => {
    const used = new Set();
    for (const nbr of adjacency.get(prov.id)) {
      if (colorIdxMap.has(nbr)) used.add(colorIdxMap.get(nbr));
    }
    let chosen = -1;
    for (let offset = 0; offset < WOOD_TONES.length; offset++) {
      const candidate = (orderIdx + offset) % WOOD_TONES.length;
      if (!used.has(candidate)) {
        chosen = candidate;
        break;
      }
    }
    colorIdxMap.set(prov.id, chosen === -1 ? orderIdx % WOOD_TONES.length : chosen);
  });

  // Verify zero neighboring tone collisions
  let collisions = 0;
  for (const [pid, nbrs] of adjacency.entries()) {
    for (const nid of nbrs) {
      if (colorIdxMap.get(pid) === colorIdxMap.get(nid)) collisions++;
    }
  }
  console.log(`Simplified 63 mainland provinces; adjacent wood-tone collisions: ${collisions}`);

  const finalFeatures = rawProvinces.map((prov) => {
    const simplifiedProjPolys = prov.rings
      .map((ring) => simplifyRingSharedArcs(ring).map(projectPt))
      .filter((poly) => poly.length >= 3);
    const { labelX, labelY, labelSpan } = computePoleOfInaccessibility(simplifiedProjPolys);
    return {
      id: prov.id,
      woodTone: WOOD_TONES[colorIdxMap.get(prov.id)],
      labelX,
      labelY,
      labelSpan,
      polygons: simplifiedProjPolys,
    };
  });

  // Add Hoàng Sa & Trường Sa sculpted wood-island clusters matching wall-map layout
  const hoangSaPolys = makeIslandClusterPolygons(4.8, 0.55, [
    [-0.52, 0.28, 0.22, 0.14, 0.3],
    [0.05, 0.42, 0.28, 0.16, -0.4],
    [0.58, 0.22, 0.24, 0.15, 0.5],
    [-0.25, -0.18, 0.26, 0.16, -0.2],
    [0.32, -0.22, 0.25, 0.14, 0.7],
    [0.72, -0.12, 0.19, 0.12, -0.6],
    [-0.68, -0.15, 0.18, 0.12, 0.15],
  ]);
  finalFeatures.push({
    id: 'hoang-sa',
    woodTone: 'birch',
    labelX: 4.8,
    labelY: 0.55,
    labelSpan: 1.5,
    polygons: hoangSaPolys,
  });

  const truongSaPolys = makeIslandClusterPolygons(5.6, -4.35, [
    [-0.7, 0.48, 0.24, 0.15, 0.4],
    [-0.12, 0.62, 0.22, 0.14, -0.3],
    [0.52, 0.52, 0.26, 0.16, 0.2],
    [-0.55, -0.05, 0.22, 0.13, -0.5],
    [0.08, 0.08, 0.28, 0.16, 0.1],
    [0.68, -0.02, 0.22, 0.14, -0.25],
    [-0.22, -0.52, 0.25, 0.14, 0.55],
    [0.42, -0.56, 0.24, 0.15, -0.4],
    [0.85, -0.35, 0.18, 0.11, 0.3],
  ]);
  finalFeatures.push({
    id: 'truong-sa',
    woodTone: 'ash',
    labelX: 5.6,
    labelY: -4.35,
    labelSpan: 1.6,
    polygons: truongSaPolys,
  });

  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const outPath = path.resolve(__dirname, '../src/vietnam/vietnamGeoData.ts');
  await fs.mkdir(path.dirname(outPath), { recursive: true });

  const tsContent = `// Auto-generated by scripts/buildVietnamGeo.mjs from Free-GIS-Data Pre-2025 63 provinces + Hoàng Sa & Trường Sa
export type WoodTone = 'walnut' | 'oak' | 'maple' | 'birch' | 'ash' | 'amber';

export interface VietnamGeoFeature {
  id: string;
  woodTone: WoodTone;
  labelX: number;
  labelY: number;
  labelSpan: number;
  polygons: readonly (readonly [number, number][])[];
}

export const VIETNAM_GEO_FEATURES: readonly VietnamGeoFeature[] = ${JSON.stringify(finalFeatures)};
`;

  await fs.writeFile(outPath, tsContent, 'utf8');
  console.log(
    `Wrote ${finalFeatures.length} features (${Math.round(tsContent.length / 1024)} KB) to ${outPath}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
