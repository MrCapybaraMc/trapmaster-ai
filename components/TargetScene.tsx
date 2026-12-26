"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { armorMaterials, blockMaterials, hatchTexture, paneTexture, pixelCanvas, tuftTexture, waterTexture, type Piece } from "../lib/blocks";

// The chosen player in the chosen place. One block is 16 units, like in the game.
export type SceneOptions = {
  skin: string;
  armor: "diamond" | "plain" | "netherite";
  totems: 0 | 1 | 2;
  puller: boolean;
  biome: string;
  terrain: string;
  place: string;
  // Only the player on a block of their armour's metal, turning slowly.
  studio?: boolean;
};
type Engine = { renderer: THREE.WebGLRenderer; scene: THREE.Scene; world: THREE.Group; draw: () => void; tick: ((time: number) => void)[] };

const B = 16;

const pixelTexture = (size: number, paint: (context: CanvasRenderingContext2D) => void) => pixelCanvas(size, size, paint);

// Player ----------------------------------------------------------------------
function skinBox(map: THREE.Texture, [w, h, d]: number[], [u, v]: number[], grow = 0) {
  const geometry = new THREE.BoxGeometry(w + grow, h + grow, d + grow);
  const faces = [[u + d + w, v + d, d, h], [u, v + d, d, h], [u + d, v, w, d], [u + d + w, v, w, d], [u + d, v + d, w, h], [u + 2 * d + w, v + d, w, h]];
  const uv = geometry.attributes.uv as THREE.BufferAttribute;
  faces.forEach(([x, y, fw, fh], i) => {
    const [l, r, t, b] = [x / 64, (x + fw) / 64, 1 - y / 64, 1 - (y + fh) / 64];
    [[l, t], [r, t], [l, b], [r, b]].forEach(([a, c], k) => uv.setXY(i * 4 + k, a, c));
  });
  return new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, side: grow ? THREE.DoubleSide : THREE.FrontSide }));
}

function player(map: THREE.Texture, slim: boolean, armor: SceneOptions["armor"] | null, glints: THREE.Texture[]) {
  const root = new THREE.Group();
  const arm = slim ? 3 : 4;
  const limb = (size: number[], uv: number[], outer: number[], at: number[], pivot: number) => {
    const group = new THREE.Group();
    group.position.set(at[0], at[1], at[2]);
    const inner = skinBox(map, size, uv);
    const cover = skinBox(map, size, outer, 0.5);
    inner.position.y = cover.position.y = pivot;
    group.add(inner, cover);
    root.add(group);
    return group;
  };
  const head = limb([8, 8, 8], [0, 0], [32, 0], [0, 24, 0], 4);
  const body = limb([8, 12, 4], [16, 16], [16, 32], [0, 18, 0], 0);
  const rightArm = limb([arm, 12, 4], [40, 16], [40, 32], [-4 - arm / 2, 22, 0], -4);
  const leftArm = limb([arm, 12, 4], [32, 48], [48, 48], [4 + arm / 2, 22, 0], -4);
  const rightLeg = limb([4, 12, 4], [0, 16], [0, 32], [-2, 12, 0], -6);
  const leftLeg = limb([4, 12, 4], [16, 48], [0, 48], [2, 12, 0], -6);

  if (armor) {
    let shine: THREE.MeshBasicMaterial | null = null;
    if (armor !== "plain") {
      // Soft slanted bands of violet light, like on enchanted items.
      const glint = pixelTexture(64, (c) => {
        const picture = c.createImageData(64, 64);
        for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
          const wave = (Math.PI * 2 * (x + y)) / 64;
          const v = Math.max(0, Math.sin(wave) * 0.6 + Math.sin(wave * 3 + 1.3) * 0.4) ** 2;
          picture.data.set([170 * v, 96 * v, 255 * v, 255], (y * 64 + x) * 4);
        }
        c.putImageData(picture, 0, 0);
      });
      glint.magFilter = glint.minFilter = THREE.LinearFilter;
      glint.wrapS = glint.wrapT = THREE.RepeatWrapping;
      glints.push(glint);
      shine = new THREE.MeshBasicMaterial({ map: glint, blending: THREE.AdditiveBlending, transparent: true, opacity: armor === "netherite" ? 0.34 : 0.3, depthWrite: false });
    }
    const metal = armor === "netherite" ? "netherite" : "diamond";
    const wear = (part: THREE.Group, piece: Piece, size: [number, number, number], grow: number, y: number) => {
      const geometry = new THREE.BoxGeometry(size[0] + grow, size[1] + grow, size[2] + grow);
      const mesh = new THREE.Mesh(geometry, armorMaterials(metal, piece, size));
      mesh.position.y = y;
      part.add(mesh);
      if (!shine) return;
      // The glint follows the metal; the open face of the helmet stays clear.
      const none = new THREE.MeshBasicMaterial({ visible: false });
      const layer = new THREE.Mesh(geometry, [shine, shine, shine, none, piece === "helmet" ? none : shine, shine]);
      layer.position.y = y;
      layer.scale.setScalar(1.01);
      part.add(layer);
    };
    wear(head, "helmet", [8, 8, 8], 2, 4);
    wear(body, "belt", [8, 3, 4], 1, -4.6);
    wear(body, "chest", [8, 11, 4], 2, 0.4);
    // Raised plates over the armour, so it is not just a painted box.
    const plate = (part: THREE.Group, size: [number, number, number], at: [number, number, number]) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), armorMaterials(metal, "trim", [4, 3, 4]));
      mesh.position.set(...at);
      part.add(mesh);
    };
    plate(head, [10.7, 1.5, 1.2], [0, 5, 4.9]);
    plate(head, [1.6, 5.4, 1.1], [0, 7.4, 4.9]);
    [-2.45, 2.45].forEach((x) => plate(body, [4.5, 4.4, 1], [x, 2, 3]));
    plate(body, [2.6, 2.4, 0.8], [0, -4.6, 2.6]);
    [rightArm, leftArm].forEach((part) => plate(part, [arm + 2.9, 2.3, 6.9], [0, 2.2, 0]));
    [rightLeg, leftLeg].forEach((part) => { plate(part, [3.7, 2.7, 0.9], [0, -5.2, 2.5]); plate(part, [4.6, 2, 1.4], [0, -11.2, 3.1]); });
    [rightArm, leftArm].forEach((part) => wear(part, "sleeve", [arm, 6, 4], 2, -1.1));
    [rightLeg, leftLeg].forEach((part, i) => { wear(part, "leg", [4, 8, 4], 0.9 + i * 0.04, -3.8); wear(part, "boot", [4, 5, 4], 1.8 + i * 0.05, -9.4); });
  }
  return { root, head, rightArm, leftArm };
}

// Small items made of cubes, drawn row by row.
function voxels(rows: string[], ink: Record<string, string>, size: number, depth = 1) {
  const cells = rows.flatMap((row, y) => [...row].flatMap((cell, x) => (ink[cell] ? [[x, y, ink[cell]] as const] : [])));
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(size, size, size * depth), new THREE.MeshLambertMaterial({ emissive: "#ffffff", emissiveIntensity: 0.06 }), cells.length);
  const at = new THREE.Matrix4();
  cells.forEach(([x, y, color], i) => {
    mesh.setMatrixAt(i, at.makeTranslation((x - rows[0].length / 2 + 0.5) * size, (rows.length / 2 - y - 0.5) * size, 0));
    mesh.setColorAt(i, new THREE.Color(color));
  });
  return mesh;
}
// Half of the totem; the other half mirrors it.
const TOTEM = ["....dddd", "...dYYYY", "..dYyyyy", "..dyyyyy", "..dogGoy", "..dyGGyo", "..doyyoY", "ddddoyyy", "dYYydooo", "dYyyyddY", ".doyyydy", "..ddoydG", "....dydg", "....doyy", ".....dyo", "......dd"].map((row) => row + [...row].reverse().join(""));
const TOTEM_INK = { d: "#8f5f12", o: "#d19a2c", y: "#f7d54f", Y: "#fff7b8", g: "#15804a", G: "#4df08c" };
const PEARL = ["..kkkk..", ".kllEEk.", "klwEEEEk", "klEEEEek", "kEEEEeek", "kEEEeeek", ".kEeeek.", "..kkkk.."];
const PEARL_INK = { k: "#0a332e", l: "#8fe3cd", w: "#e9fff8", E: "#2b9c88", e: "#12594e" };

type Model = ReturnType<typeof player>;
function hold(model: Model, totems: number) {
  ([[model.rightArm, -1], [model.leftArm, 1]] as const).slice(0, totems).forEach(([part, side]) => {
    const item = voxels(TOTEM, TOTEM_INK, 0.62, 1.9);
    item.position.set(side * 0.6, -10.5, 4.9);
    part.add(item);
    part.rotation.x = -0.5;
    item.rotation.x = 0.5;
  });
}
const breathe = (model: Model, glints: THREE.Texture[]) => (time: number) => {
  const sway = Math.sin(time / 700) * 0.045;
  model.rightArm.rotation.z = -0.06 - sway;
  model.leftArm.rotation.z = 0.06 + sway;
  model.head.rotation.y = Math.sin(time / 1900) * 0.22;
  glints.forEach((g) => g.offset.set((time / 9000) % 1, (time / 7600) % 1));
};
// A soft round shadow, made of pixels like everything else.
function shadow(size: number) {
  const map = pixelTexture(12, (c) => { for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) { const r = Math.hypot(x - 5.5, y - 5.5); if (r < 6) { c.fillStyle = `rgba(0,0,0,${(0.42 * (1 - r / 6.4)).toFixed(2)})`; c.fillRect(x, y, 1, 1); } } });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.2;
  return mesh;
}

// One round of the puller: the pearl waits, breaks and is thrown again.
const CYCLE = 10800;
const OAK = "planks:#c29d62";

// Pieces of real blocks: the picture keeps its size, whatever the piece is.
function slab(kind: string, [w, h, d]: [number, number, number], position: [number, number, number], light: THREE.Color) {
  const geometry = new THREE.BoxGeometry(w, h, d);
  const uv = geometry.attributes.uv as THREE.BufferAttribute;
  [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]].forEach(([a, b], side) => { for (let k = side * 4; k < side * 4 + 4; k++) uv.setXY(k, 0.5 + ((uv.getX(k) - 0.5) * a) / B, 1 + ((uv.getY(k) - 1) * b) / B); });
  const materials = blockMaterials(kind, light);
  materials.forEach(({ map: picture }) => { if (picture) picture.wrapS = picture.wrapT = THREE.RepeatWrapping; });
  const mesh = new THREE.Mesh(geometry, materials);
  mesh.position.set(...position);
  return mesh;
}
// The stand under the player: polished steps, a gold trim and a block of the
// armour's metal with lit corners. Its top is at zero.
function podium(armor: SceneOptions["armor"], light: THREE.Color, low: boolean) {
  const stand = new THREE.Group();
  const add = (kind: string, size: [number, number, number], y: number) => stand.add(slab(kind, size, [0, y, 0], light));
  if (low) {
    add("polished", [28, 2, 28], 1); add("gold", [23, 1, 23], 2.5); add("polished", [22, 2, 22], 4);
    stand.position.y = -5;
  } else {
    const metal = new THREE.Mesh(new THREE.BoxGeometry(18, 9, 18), blockMaterials(armor === "netherite" ? "netheriteblock" : "diamondblock", light));
    metal.position.y = -4.5;
    stand.add(metal);
    add("gold", [20, 1.2, 20], -9.6); add("polished", [25, 3.4, 25], -11.9); add("polished", [32, 3.4, 32], -15.3);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => { stand.add(slab("gold", [3.4, 1, 3.4], [x * 13.4, -13.1, z * 13.4], light), slab("glow", [2.6, 4, 2.6], [x * 13.4, -10.6, z * 13.4], light)); });
  }
  return stand;
}

// Places ----------------------------------------------------------------------
type Look = { top: string; side: string; sky: string; light: string; prop: "oak" | "spruce" | "cactus" | "acacia" | "jungle" | "cherry" | "spikes" | "fungus" | "chorus" | "coral" | "mesa" | "bush"; water?: string };
const LOOKS: Record<string, Look> = {
  plains: { top: "grass:#79c05a", side: "dirt", sky: "#8fc7ff", light: "#fff6e0", prop: "bush" },
  forest: { top: "grass:#59ae30", side: "dirt", sky: "#8cc4f5", light: "#fff3d6", prop: "oak" },
  taiga: { top: "grass:#68a464", side: "dirt", sky: "#9fbfd6", light: "#eaf2ff", prop: "spruce" },
  snow: { top: "snow", side: "dirt", sky: "#cfe2f0", light: "#f2f7ff", prop: "spruce" },
  desert: { top: "sand", side: "sandstone", sky: "#a9d3f7", light: "#fff0c8", prop: "cactus" },
  savanna: { top: "grass:#bfb755", side: "dirt", sky: "#a8d2f2", light: "#fff0cf", prop: "acacia" },
  jungle: { top: "grass:#59c93c", side: "dirt", sky: "#93d1f0", light: "#fff5d8", prop: "jungle" },
  swamp: { top: "grass:#6a7039", side: "dirt", sky: "#7f9b9c", light: "#e8edcf", prop: "oak", water: "#4d5a34" },
  badlands: { top: "redsand", side: "terra:#9c5432", sky: "#f0c493", light: "#ffe0b5", prop: "mesa" },
  cherry: { top: "grass:#8fd062", side: "dirt", sky: "#c7dcf7", light: "#fff1f1", prop: "cherry" },
  ocean: { top: "sand", side: "sand", sky: "#6fb4ea", light: "#e6f6ff", prop: "coral" },
  caves: { top: "stone", side: "deepslate", sky: "#15131a", light: "#ffd9a8", prop: "spikes" },
  nether: { top: "netherrack", side: "netherrack", sky: "#2e0a0a", light: "#ff9a5c", prop: "fungus", water: "#e2560e" },
  end: { top: "endstone", side: "endstone", sky: "#120c1c", light: "#e3d0ff", prop: "chorus", water: "#1b1226" },
};

function build(engine: Engine, options: SceneOptions, map: THREE.Texture, slim: boolean, friendMap: THREE.Texture | null) {
  const { world, scene } = engine;
  if (options.studio) {
    const glints: THREE.Texture[] = [];
    const model = player(map, slim, options.armor, glints);
    hold(model, options.totems);
    world.add(model.root);
    world.add(podium(options.armor, new THREE.Color("#ffffff"), false), shadow(17), new THREE.HemisphereLight("#ffffff", "#77707c", 2.4));
    const lamp = new THREE.DirectionalLight("#fff4e4", 2.2);
    lamp.position.set(50, 90, 80);
    world.add(lamp);
    engine.tick.push(breathe(model, glints));
    scene.background = null;
    scene.fog = null;
    return;
  }
  const look = LOOKS[options.biome] ?? LOOKS.plains;
  const terrain = options.terrain || (options.biome === "caves" ? "underground" : "flat");
  const plants: [number, number, number][] = [];
  const cubes = new Map<string, [number, number, number, string]>();
  const put = (x: number, y: number, z: number, color: string) => cubes.set(`${x},${y},${z}`, [x, y, z, color]);
  const fill = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, color: string) => {
    for (let x = x1; x <= x2; x++) for (let y = y1; y <= y2; y++) for (let z = z1; z <= z2; z++) put(x, y, z, color);
  };

  // Flat spots under the target (0,0) and the pearl chamber (3,-3).
  const housed = !!options.place && options.place !== "open";
  const calm = (x: number, z: number) => Math.min(Math.hypot(x, z) - 1.6, options.puller ? Math.hypot(x - 3.6, z + 3.4) - 2.6 : 9, housed ? Math.hypot(x + 3, z + 3) - 2.4 : 9);
  const height = (x: number, z: number) => {
    const free = Math.max(0, calm(x, z));
    // No hills between the camera and the player.
    if (z > 0 || terrain === "sky" || terrain === "water" || terrain === "underground") return 0;
    const wave = 0.5 + 0.3 * Math.sin(x * 0.7 + z * 0.4) + 0.2 * Math.sin(x * 0.31 - z * 0.9);
    // Far hills close the view behind the player in every open place.
    const far = Math.min(3, Math.max(0, -z - 7) * 0.5 * (0.35 + wave) + (z < -3 ? Math.max(0, Math.abs(x) - 9) * 0.35 : 0));
    if (terrain === "hills") return Math.round(Math.min(3.4, free * 0.9) * wave + far);
    if (terrain === "slope") return Math.round(Math.min(free * 1.2, Math.max(0, -z * 0.8 - x * 0.25)) + far * 0.6);
    return Math.round(far);
  };
  const inside = (x: number, z: number) => terrain !== "sky" || Math.hypot(x, z + 1) < 4.7;

  const open = terrain !== "sky" && terrain !== "underground";
  const [wide, back, front] = open ? [14, 14, 10] : [5, 5, 5];
  for (let x = -wide; x <= wide; x++) for (let z = -back; z <= front; z++) {
    if (!inside(x, z)) continue;
    if (terrain === "water" && calm(x, z) > 0) { put(x, -3, z, look.side); continue; }
    const top = height(x, z);
    put(x, top - 1, z, terrain === "water" ? OAK : look.top);
    if (look.top.startsWith("grass") && terrain !== "water" && calm(x, z) > 0 && (((x * 37 + z * 91 + x * z * 13) % 7) + 7) % 7 < 2) plants.push([x, top, z]);
    const under = terrain === "sky" ? Math.round(4 - Math.hypot(x, z + 1) * 0.8) : top + 1;
    for (let y = 1; y <= under; y++) put(x, top - 1 - y, z, look.side);
  }
  if (terrain === "underground") {
    const rock = options.biome === "nether" ? "netherrack" : options.biome === "end" ? "endstone" : "stone";
    fill(-5, 0, -6, 5, 5, -6, rock);
    fill(-6, 0, -5, -6, 5, 0, rock);
    fill(-5, 5, -5, 5, 5, -2, rock);
    [[-3, -4], [1, -5], [4, -3]].forEach(([x, z]) => put(x, 4, z, "terra:#93705a"));
  }

  const free = (x: number, z: number) => inside(x, z) && terrain !== "water";
  // "crown" is the width of the leaves on every level, from the lowest one.
  const tree = (x: number, z: number, log: string, leaf: string, tall: number, crown = [2, 2, 1, 0]) => {
    const y = height(x, z);
    crown.forEach((r, level) => {
      for (let i = -r; i <= r; i++) for (let k = -r; k <= r; k++) {
        const corner = Math.abs(i) === r && Math.abs(k) === r;
        if (r && corner && (r > 1 || level === crown.length - 1 || (x + i + k + level) % 2)) continue;
        put(x + i, y + tall - 1 + level, z + k, `leaves:${leaf}`);
      }
    });
    fill(x, y, z, x, y + tall, z, `log:${log}`);
  };
  (open ? [[-8, -2], [9, -3], [-6, -8], [2, -9], [8, -9], [-12, -7], [13, -6], [-1, -12], [5, 3], [-7, 4]] : [[-4, 2], [4, 1], [5, -1]]).forEach(([x, z], i) => {
    if (!free(x, z)) return;
    // Only small things grow next to the camera.
    if (open && z > 0) { if (look.prop === "cactus") put(x, 0, z, "cactus"); else if (look.top.startsWith("grass")) put(x, 0, z, `leaves:${look.top.split(":")[1]}`); return; }
    const y = height(x, z);
    switch (look.prop) {
      case "oak": tree(x, z, "#8a6a40", options.biome === "swamp" ? "#6a7039" : "#59ae30", 3 + (i % 2)); break;
      case "spruce": tree(x, z, "#5a4026", options.biome === "snow" ? "#dfeaf0" : "#4a7a50", 3, [2, 1, 2, 1, 1, 0]); break;
      case "acacia": tree(x, z, "#8f8078", "#96a53a", 4, [0, 3, 1]); break;
      case "jungle": tree(x, z, "#75602f", "#3fae28", 6); break;
      case "cherry": tree(x, z, "#543844", "#ffc2dd", 3, [2, 3, 2, 1]); break;
      case "cactus": fill(x, y, z, x, y + 1 + (i % 2), z, "cactus"); break;
      case "fungus": tree(x, z, "#8a3a58", "#a31c1c", 4, [2, 2, 1]); put(x + 1, y + 3, z + 1, "glow"); break;
      case "chorus": fill(x, y, z, x, y + 2, z, "wool:#7b5580"); put(x + (i % 2 ? 1 : -1), y + 2, z, "wool:#7b5580"); put(x, y + 3, z, "wool:#c9a3cd"); break;
      case "mesa": fill(x - 1, y, z - 1, x + 1, y, z, "terra:#a35328"); fill(x - 1, y + 1, z - 1, x, y + 1, z, "terra:#d1b1a1"); fill(x, y + 2, z - 1, x, y + 3, z, "terra:#8f3d2e"); break;
      case "coral": put(x, y, z, ["wool:#e0529c", "wool:#e8d23a", "wool:#3b57d6"][i % 3]); break;
      case "bush": if (i % 3) put(x, y, z, "leaves:#59ae30"); else tree(x, z, "#8a6a40", "#59ae30", 3); break;
      case "spikes": put(x, y, z, "terra:#93705a"); break;
    }
  });

  // Where the trap stands, always behind the target on the left. An empty
  // colour clears a block.
  if (options.place && options.place !== "open") {
    fill(-4, 0, -4, -2, 4, -2, "");
    fill(-4, -1, -4, -2, -1, -2, options.place === "structure" ? "cobble" : OAK);
    if (options.place === "structure") {
      const brick = "bricks", moss = "bricks:#b4c796";
      fill(-4, 0, -4, -4, 3, -4, brick); fill(-2, 0, -4, -2, 3, -4, moss); fill(-4, 3, -4, -2, 3, -4, brick);
      fill(-4, 0, -2, -4, 2, -2, moss); put(-4, 3, -3, brick); put(-2, 0, -2, brick); put(-3, 4, -4, moss);
    } else {
      const own = options.place === "build";
      const wall = own ? OAK : "cobble", log = own ? "log:#8a6a40" : "bricks";
      fill(-4, 0, -4, -2, 2, -4, wall); fill(-4, 0, -4, -4, 2, -2, wall);
      fill(-4, 0, -4, -4, 3, -4, log); fill(-2, 0, -4, -2, 3, -4, log); fill(-4, 0, -2, -4, 3, -2, log);
      if (own) { fill(-4, 3, -4, -2, 3, -3, "planks:#7a4a2c"); fill(-4, 4, -4, -2, 4, -4, "planks:#7a4a2c"); put(-3, 1, -4, "glass"); }
      // A fake base: chests, a furnace, a crafting table, a bed and a light as bait.
      else { put(-3, 0, -3, "furnace"); put(-3, 1, -3, "craft"); put(-3, 0, -2, "chest"); put(-2, 0, -3, "chest"); put(-2, 1, -3, "glow"); }
    }
  }

  const solid = [...cubes.values()].filter(([, , , color]) => color);
  const dim = terrain === "underground" ? 0.78 : 1;
  const light = new THREE.Color(look.light).lerp(new THREE.Color("#ffffff"), 0.6).multiplyScalar(dim);
  const at = new THREE.Matrix4();
  const shade = new THREE.Color();
  const kinds = new Map<string, [number, number, number][]>();
  solid.forEach(([x, y, z, kind]) => kinds.set(kind, [...(kinds.get(kind) ?? []), [x, y, z]]));
  kinds.forEach((spots, kind) => {
    const blocks = new THREE.InstancedMesh(new THREE.BoxGeometry(B, B, B), blockMaterials(kind, light), spots.length);
    spots.forEach(([x, y, z], i) => { blocks.setMatrixAt(i, at.makeTranslation(x * B, y * B + B / 2, z * B)); const high = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => cubes.get(`${x + a},${y + 1},${z + b}`)?.[3]).length;
      // Corners next to taller blocks are darker, like in the game.
      blocks.setColorAt(i, shade.setScalar((0.95 + ((((x * 7 + y * 13 + z * 23) % 5) + 5) % 5) * 0.0125) * (1 - high * 0.07))); });
    world.add(blocks);
  });

  // Grass and flowers are two crossed pictures, as in the game.
  const spare = plants.filter(([x, y, z]) => !cubes.get(`${x},${y},${z}`)?.[3]);
  [tuftTexture(look.top.split(":")[1] ?? "#79c05a"), tuftTexture("#79c05a", options.biome === "cherry" ? "#f7b9d7" : "#e8443a")].forEach((map, flower) => {
    const mine = spare.filter((_, i) => (i % 4 === 3) === !!flower);
    const material = new THREE.MeshBasicMaterial({ map, color: light, alphaTest: 0.5, side: THREE.DoubleSide });
    [1, -1].forEach((turn) => {
      const cross = new THREE.InstancedMesh(new THREE.PlaneGeometry(B, B), material, mine.length);
      mine.forEach(([x, y, z], i) => cross.setMatrixAt(i, at.makeRotationY(turn * Math.PI / 4).setPosition(x * B, y * B + B / 2, z * B)));
      world.add(cross);
    });
  });

  if (terrain === "water") {
    const lava = options.biome === "nether";
    const surface = waterTexture(lava);
    surface.repeat.set(44, 44);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(44 * B, 44 * B), new THREE.MeshBasicMaterial({ map: surface, color: options.biome === "swamp" ? "#8f9a62" : options.biome === "end" ? "#5a4a80" : "#ffffff", transparent: !lava, opacity: lava ? 1 : 0.74 }));
    water.rotation.x = -Math.PI / 2;
    water.position.y = -4;
    world.add(water);
    engine.tick.push((time) => { water.position.y = -4 + Math.sin(time / 900) * 0.6; });
  }

  // Target
  const glints: THREE.Texture[] = [];
  const target = player(map, slim, options.armor, glints);
  const stand = podium(options.armor, light, true);
  stand.position.y = 0;
  const under = shadow(18);
  under.position.y = 5.2;
  target.root.position.y = 5;
  world.add(target.root, stand, under);
  hold(target, options.totems);
  engine.tick.push(breathe(target, glints));

  // The puller: a friend at the target's pearl chamber. The pearl floats in a
  // bubble column on soul sand; closing the trapdoor on top teleports the target.
  if (options.puller) {
    const chamber = new THREE.Group();
    chamber.position.set(3.6 * B, 0, -3.4 * B);
    const piece = (kind: string, size: [number, number, number], position: [number, number, number]) => { const mesh = slab(kind, size, position, light); chamber.add(mesh); return mesh; };
    // A stone step, one block of soul sand, two blocks of water and a trapdoor.
    piece("bricks", [48, 8, 48], [0, 4, 0]);
    piece("polished", [20, 2, 20], [0, 9, 0]);
    piece("soulsand", [16, 8, 16], [0, 12, 0]);
    [[-21, -21], [21, -21], [-21, 21], [21, 21]].forEach(([x, z]) => { piece("log:#6b4a2a", [4, 50, 4], [x, 33, z]); piece("glow", [5, 6, 5], [x, 53, z]); });
    [-21, 21].forEach((side) => { piece("planks:#7a5530", [38, 3, 3], [0, 55, side]); piece("planks:#7a5530", [3, 3, 38], [side, 55, 0]); });
    // Around the trapdoor stands a frame of planks on the glass.
    [-9.6, 9.6].forEach((side) => { piece("planks:#8a6237", [22, 3, 3], [0, 47, side]); piece("planks:#8a6237", [3, 3, 16], [side, 47, 0]); });
    const flow = waterTexture(false);
    flow.repeat.set(1, 2.1);
    const column = new THREE.Mesh(new THREE.BoxGeometry(15, 32, 15), new THREE.MeshBasicMaterial({ map: flow, transparent: true, opacity: 0.55, depthWrite: false }));
    column.position.y = 31.5;
    chamber.add(column);
    const pane = paneTexture();
    pane.wrapT = THREE.RepeatWrapping;
    pane.repeat.set(1, 2);
    const glass = new THREE.MeshBasicMaterial({ map: pane, transparent: true, opacity: 0.6, alphaTest: 0.05, side: THREE.DoubleSide, depthWrite: false });
    [[0, 8.5, 0], [0, -8.5, 0], [8.5, 0, Math.PI / 2], [-8.5, 0, Math.PI / 2]].forEach(([x, z, turn]) => { const sheet = new THREE.Mesh(new THREE.PlaneGeometry(17, 32), glass); sheet.position.set(x, 31, z); sheet.rotation.y = turn; chamber.add(sheet); });

    const hatch = new THREE.Group();
    hatch.position.set(0, 50, -8);
    const wood = new THREE.MeshLambertMaterial({ map: hatchTexture(), alphaTest: 0.5, side: THREE.DoubleSide });
    const rim = new THREE.MeshLambertMaterial({ color: "#5a3f1f" });
    const lid = new THREE.Mesh(new THREE.BoxGeometry(16, 2.6, 16), [rim, rim, wood, wood, rim, rim]);
    lid.position.set(0, 0, 8);
    hatch.add(lid);
    chamber.add(hatch);

    const pearl = voxels(PEARL, PEARL_INK, 1.05, 1.6);
    chamber.add(pearl);
    const bubbles = Array.from({ length: 12 }, (_, i) => { const bubble = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: "#e9faff", transparent: true, opacity: 0.85 })); bubble.position.set(((i * 5) % 12) - 5.5, 16, ((i * 7) % 12) - 5.5); chamber.add(bubble); return bubble; });
    // When the pearl breaks, the target is gone in a cloud of purple sparks.
    const sparks = Array.from({ length: 60 }, (_, i) => { const spark = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.2), new THREE.MeshBasicMaterial({ color: ["#d58bff", "#9a3fe0", "#5c1f96"][i % 3] })); world.add(spark); return spark; });
    const CLOSE = 6000;
    const LAND: [number, number] = [2.3 * B, -1.1 * B];
    engine.tick.push((time) => {
      const t = time % CYCLE;
      const shut = Math.min(1, Math.max(0, (t - CLOSE) / 180)) - Math.min(1, Math.max(0, (t - 9600) / 400));
      hatch.rotation.x = -1.4 * (1 - shut);
      flow.offset.y = -((time / 2600) % 1);
      pearl.visible = t < CLOSE + 180 || t > 10100;
      pearl.position.y = 33 + Math.sin(time / 420) * 2.6;
      pearl.rotation.y = time / 1300;
      bubbles.forEach((bubble, i) => { bubble.position.y = 16 + ((time / 45 + i * 3.1) % 30); });
      const age = (t - CLOSE - 150) / 1100;
      // Gone from the stand, and a moment later in front of the chamber.
      const moved = age > 0.12 && t < 10200;
      target.root.visible = !(age > 0.12 && age < 0.45);
      target.root.position.set(moved ? LAND[0] : 0, moved ? 0 : 5, moved ? LAND[1] : 0);
      under.visible = !moved;
      sparks.forEach((spark, i) => {
        const second = i % 2;
        const own = second ? age - 0.35 : age;
        spark.visible = own > 0 && own < 1;
        const turn = i * 2.4;
        const far = 3 + own * (7 + (i % 5) * 2.4);
        spark.position.set((second ? LAND[0] : 0) + Math.cos(turn) * far, ((i * 11) % 32) + own * 9, (second ? LAND[1] : 0) + Math.sin(turn) * far);
        spark.scale.setScalar(Math.max(0.05, 1 - own));
      });
    });
    world.add(chamber);

    const friend = player(friendMap ?? map, friendMap ? false : slim, null, glints);
    friend.root.position.set(3.6 * B - 17, 8, -3.4 * B + 5);
    friend.root.rotation.y = 1.2;
    friend.root.add(shadow(18));
    world.add(friend.root);
    engine.tick.push((time) => {
      const t = time % CYCLE;
      friend.rightArm.rotation.x = (t > 5750 && t < 6300 ? -1.5 : -2.4) + Math.sin(time / 600) * 0.08;
      friend.head.rotation.x = -0.25;
    });
  }

  // Flat square clouds over places with a daytime sky.
  if (terrain !== "underground" && !["nether", "end", "caves"].includes(options.biome)) {
    const cloud = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.75, fog: false });
    const drift = new THREE.Group();
    [[-190, 120, -290, 70, 26], [-150, 120, -270, 46, 20], [20, 140, -310, 84, 30], [70, 140, -290, 44, 24], [210, 116, -280, 66, 24]].forEach(([x, y, z, w, d]) => { const puff = new THREE.Mesh(new THREE.BoxGeometry(w, 7, d), cloud); puff.position.set(x, y, z); drift.add(puff); });
    world.add(drift);
    engine.tick.push((time) => { drift.position.x = Math.sin(time / 40000) * 60; });
  }

  // The sky is darker above and pale at the horizon, where the land fades into it.
  const night = ["nether", "end", "caves"].includes(options.biome) || terrain === "underground";
  const horizon = new THREE.Color(terrain === "underground" ? "#121016" : look.sky).lerp(new THREE.Color("#ffffff"), night ? 0.02 : 0.42);
  const zenith = new THREE.Color(terrain === "underground" ? "#0a090c" : look.sky).multiplyScalar(night ? 0.55 : 0.78);
  const dome = new THREE.SphereGeometry(520, 24, 24);
  const heights = dome.attributes.position;
  const colors = new Float32Array(heights.count * 3);
  for (let i = 0; i < heights.count; i++) horizon.clone().lerp(zenith, Math.min(1, Math.max(0, heights.getY(i) / 330))).toArray(colors, i * 3);
  dome.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  world.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })));
  if (!night) {
    [[46, "#fff6c9", 0.35], [32, "#fffbe6", 1]].forEach(([size, color, opacity], i) => { const disc = new THREE.Mesh(new THREE.PlaneGeometry(size as number, size as number), new THREE.MeshBasicMaterial({ color: color as string, transparent: true, opacity: opacity as number, fog: false, depthWrite: false })); disc.position.set(150, 170, -400 + i); world.add(disc); });
  }
  scene.background = horizon;
  scene.fog = new THREE.Fog(horizon, terrain === "underground" ? 190 : 170, terrain === "underground" ? 380 : 330);
  world.add(new THREE.HemisphereLight(look.light, "#8a7f78", 2.2 * dim));
  const sun = new THREE.DirectionalLight(look.light, 2.2 * dim);
  sun.position.set(60, 110, 90);
  world.add(sun);
  if (terrain === "underground") {
    const torch = new THREE.PointLight("#ffb052", 2600, 220);
    torch.position.set(-20, 40, 30);
    world.add(torch);
  }
}

function clear(engine: Engine) {
  engine.tick.length = 0;
  engine.world.traverse((item) => {
    const mesh = item as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry.dispose();
    (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((material) => { (material as THREE.MeshLambertMaterial).map?.dispose(); material.dispose(); });
    if ((mesh as THREE.InstancedMesh).isInstancedMesh) (mesh as THREE.InstancedMesh).dispose();
  });
  engine.world.clear();
}

async function loadSkin(url: string) {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = url;
  await image.decode();
  let slim = false;
  const map = pixelTexture(64, (c) => {
    c.drawImage(image, 0, 0);
    if (image.height === 32) {
      // Old skins have one arm and one leg; the other side reuses them.
      c.drawImage(image, 0, 16, 16, 16, 16, 48, 16, 16);
      c.drawImage(image, 40, 16, 16, 16, 32, 48, 16, 16);
    }
    slim = image.height === 64 && c.getImageData(54, 20, 1, 1).data[3] === 0;
  });
  return { map, slim };
}

export default function TargetScene({ onPick, className = "h-[380px] sm:h-[420px] md:h-[520px]", ...options }: SceneOptions & { onPick?: () => void; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<Engine | null>(null);
  const { skin, armor, totems, puller, biome, terrain, place, studio = false } = options;

  useEffect(() => {
    const element = host.current!;
    const low = document.documentElement.dataset.perf === "low";
    const renderer = new THREE.WebGLRenderer({ antialias: !low, alpha: studio });
    renderer.setPixelRatio(low ? 1 : Math.min(2, window.devicePixelRatio));
    element.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const world = new THREE.Group();
    scene.add(world);
    const camera = new THREE.PerspectiveCamera(42, 1, 1, 900);
    camera.position.set(-14, 44, 92);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(12, 19, -10);
    controls.enablePan = false;
    controls.minDistance = 60;
    controls.maxDistance = 135;
    controls.maxPolarAngle = Math.PI * 0.52;
    // The building stands behind the target, so the camera stays in front of it.
    controls.minAzimuthAngle = -1;
    controls.maxAzimuthAngle = 1;
    if (studio) {
      camera.position.set(-27, 24, 76);
      controls.target.set(0, 7, 0);
      controls.enableZoom = false;
      controls.minAzimuthAngle = -Infinity;
      controls.maxAzimuthAngle = Infinity;
      controls.autoRotate = true;
      controls.autoRotateSpeed = 2.4;
    }
    // One finger over the picture still scrolls a phone up and down.
    renderer.domElement.style.touchAction = "pan-y";
    const tick: Engine["tick"] = [];
    const draw = () => { const now = performance.now(); tick.forEach((step) => step(now)); renderer.render(scene, camera); };
    engine.current = { renderer, scene, world, draw, tick };

    const fit = () => {
      const { clientWidth: w, clientHeight: h } = element;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      draw();
    };
    const sizes = new ResizeObserver(fit);
    sizes.observe(element);
    controls.update();
    // Weak computers get a still picture that is redrawn only while turning it.
    if (low || document.documentElement.dataset.motion === "off") controls.addEventListener("change", draw);
    else renderer.setAnimationLoop(() => { controls.update(); draw(); });

    return () => {
      sizes.disconnect();
      renderer.setAnimationLoop(null);
      controls.dispose();
      if (engine.current) clear(engine.current);
      engine.current = null;
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [studio]);

  useEffect(() => {
    let stopped = false;
    void Promise.all([
      loadSkin(skin).catch(() => loadSkin("/skins/zenek.png")),
      puller ? loadSkin(skin.includes("zenek") ? "/skins/capi.png" : "/skins/zenek.png").catch(() => null) : null,
    ]).then(([own, friend]) => {
      if (stopped || !engine.current) return;
      clear(engine.current);
      build(engine.current, { skin, armor, totems, puller, biome, terrain, place, studio }, own.map, own.slim, friend?.map ?? null);
      engine.current.draw();
    }).catch((error) => console.error("Nie udało się zbudować podglądu:", error));
    return () => { stopped = true; };
  }, [skin, armor, totems, puller, biome, terrain, place, studio]);

  return <div ref={host} onClick={onPick} className={`w-full overflow-hidden rounded-2xl ${className}`} />;
}
