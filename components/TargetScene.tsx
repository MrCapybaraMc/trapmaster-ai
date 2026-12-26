"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

// The chosen player in the chosen place. One block is 16 units, like in the game.
export type SceneOptions = {
  skin: string;
  armor: "diamond" | "plain" | "netherite";
  totems: 0 | 1 | 2;
  puller: boolean;
  biome: string;
  terrain: string;
  place: string;
};
type Engine = { renderer: THREE.WebGLRenderer; scene: THREE.Scene; world: THREE.Group; draw: () => void; tick: ((time: number) => void)[] };

const B = 16;

function pixelTexture(size: number, paint: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  paint(canvas.getContext("2d")!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// A grey block texture; every block tints it with its own colour.
const grain = () => pixelTexture(16, (c) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const v = 205 + ((x * 31 + y * 57 + ((x * y) % 7) * 23) % 50) - (x === 15 || y === 15 ? 18 : 0);
    c.fillStyle = `rgb(${v},${v},${v})`;
    c.fillRect(x, y, 1, 1);
  }
});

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

function armorTexture(kind: SceneOptions["armor"], openFace: boolean) {
  const [light, base, dark] = kind === "netherite" ? ["#6b6068", "#4a4147", "#2f282d"] : ["#9ff5ec", "#3fd6cb", "#1d8f8c"];
  return pixelTexture(9, (c) => {
    for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
      if (openFace && y > 2 && x > 1 && x < 7) continue;
      const edge = x === 0 || y === 0 ? light : x === 8 || y === 8 ? dark : (x * 5 + y * 3) % 7 === 0 ? light : (x * 3 + y * 7) % 8 === 0 ? dark : base;
      c.fillStyle = edge;
      c.fillRect(x, y, 1, 1);
    }
  });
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
    const plate = new THREE.MeshLambertMaterial({ map: armorTexture(armor, false) });
    const visor = new THREE.MeshLambertMaterial({ map: armorTexture(armor, true), alphaTest: 0.5, side: THREE.DoubleSide });
    let shine: THREE.MeshBasicMaterial | null = null;
    if (armor !== "plain") {
      const glint = pixelTexture(32, (c) => {
        const g = c.createLinearGradient(0, 0, 32, 32);
        g.addColorStop(0, "#000"); g.addColorStop(0.35, "#5b2bb0"); g.addColorStop(0.5, "#000"); g.addColorStop(0.75, "#3a1c86"); g.addColorStop(1, "#000");
        c.fillStyle = g; c.fillRect(0, 0, 32, 32);
      });
      glint.wrapS = glint.wrapT = THREE.RepeatWrapping;
      glints.push(glint);
      shine = new THREE.MeshBasicMaterial({ map: glint, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.55, depthWrite: false });
    }
    const wear = (part: THREE.Group, size: [number, number, number], y: number, face = false) => {
      const geometry = new THREE.BoxGeometry(...size);
      const mesh = new THREE.Mesh(geometry, face ? [plate, plate, plate, plate, visor, plate] : plate);
      mesh.position.y = y;
      part.add(mesh);
      if (shine) {
        const layer = new THREE.Mesh(geometry, face ? [shine, shine, shine, shine, new THREE.MeshBasicMaterial({ visible: false }), shine] : shine);
        layer.position.y = y;
        layer.scale.setScalar(1.012);
        part.add(layer);
      }
    };
    wear(head, [9.8, 9.8, 9.8], 4, true);
    wear(body, [9.4, 12.6, 5.6], 0);
    [rightArm, leftArm].forEach((part) => wear(part, [arm + 1.5, 6.6, 5.6], -1.2));
    [rightLeg, leftLeg].forEach((part) => { wear(part, [4.7, 7.6, 4.9], -3.6); wear(part, [5.2, 4.4, 5.6], -10); });
  }
  return { root, head, rightArm, leftArm };
}

// Small items made of cubes, drawn row by row.
function voxels(rows: string[], ink: Record<string, string>, size: number, depth = 1) {
  const cells = rows.flatMap((row, y) => [...row].flatMap((cell, x) => (ink[cell] ? [[x, y, ink[cell]] as const] : [])));
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(size, size, size * depth), new THREE.MeshLambertMaterial(), cells.length);
  const at = new THREE.Matrix4();
  cells.forEach(([x, y, color], i) => {
    mesh.setMatrixAt(i, at.makeTranslation((x - rows[0].length / 2 + 0.5) * size, (rows.length / 2 - y - 0.5) * size, 0));
    mesh.setColorAt(i, new THREE.Color(color));
  });
  return mesh;
}
const TOTEM = ["...yyyy...", "..yYYYYy..", "..YgYYgY..", "..YYooYY..", ".yyYYYYyy.", "yYoyYYyoYy", "yo.yggy.oy", "...yYYy...", "...yYYy...", "...oYYo...", "....oo...."];
const TOTEM_INK = { y: "#f0cf52", Y: "#fbe98a", o: "#b98a1e", g: "#2fa85a" };
const PEARL = ["..kkkk..", ".kllEEk.", "klwEEEEk", "klEEEEek", "kEEEEeek", "kEEEeeek", ".kEeeek.", "..kkkk.."];
const PEARL_INK = { k: "#0a332e", l: "#8fe3cd", w: "#e9fff8", E: "#2b9c88", e: "#12594e" };

// Places ----------------------------------------------------------------------
type Look = { top: string; side: string; sky: string; light: string; prop: "oak" | "spruce" | "cactus" | "acacia" | "jungle" | "cherry" | "spikes" | "fungus" | "chorus" | "coral" | "mesa" | "bush"; water?: string };
const LOOKS: Record<string, Look> = {
  plains: { top: "#7cbd52", side: "#8a6242", sky: "#8fc7ff", light: "#fff6e0", prop: "bush" },
  forest: { top: "#5da03c", side: "#7d573a", sky: "#8cc4f5", light: "#fff3d6", prop: "oak" },
  taiga: { top: "#5f8f5b", side: "#75543a", sky: "#9fbfd6", light: "#eaf2ff", prop: "spruce" },
  snow: { top: "#f3f8fb", side: "#8a6a54", sky: "#cfe2f0", light: "#f2f7ff", prop: "spruce" },
  desert: { top: "#e2d3a0", side: "#d1bd86", sky: "#a9d3f7", light: "#fff0c8", prop: "cactus" },
  savanna: { top: "#b5ae55", side: "#8a6242", sky: "#a8d2f2", light: "#fff0cf", prop: "acacia" },
  jungle: { top: "#4fb02e", side: "#7a5536", sky: "#93d1f0", light: "#fff5d8", prop: "jungle" },
  swamp: { top: "#5c6b34", side: "#5d4632", sky: "#7f9b9c", light: "#e8edcf", prop: "oak", water: "#4d5a34" },
  badlands: { top: "#c0632b", side: "#9c4a28", sky: "#f0c493", light: "#ffe0b5", prop: "mesa" },
  cherry: { top: "#86c45f", side: "#8a6242", sky: "#c7dcf7", light: "#fff1f1", prop: "cherry" },
  ocean: { top: "#d8cc9a", side: "#bfae7c", sky: "#6fb4ea", light: "#e6f6ff", prop: "coral" },
  caves: { top: "#7b7b7f", side: "#5e5e63", sky: "#15131a", light: "#ffd9a8", prop: "spikes" },
  nether: { top: "#7a2b2b", side: "#5a1d1d", sky: "#2e0a0a", light: "#ff9a5c", prop: "fungus", water: "#e2560e" },
  end: { top: "#dcdc9f", side: "#c5c587", sky: "#120c1c", light: "#e3d0ff", prop: "chorus", water: "#1b1226" },
};

function build(engine: Engine, options: SceneOptions, map: THREE.Texture, slim: boolean, friendMap: THREE.Texture | null) {
  const { world, scene } = engine;
  const look = LOOKS[options.biome] ?? LOOKS.plains;
  const terrain = options.terrain || (options.biome === "caves" ? "underground" : "flat");
  const cubes = new Map<string, [number, number, number, string]>();
  const put = (x: number, y: number, z: number, color: string) => cubes.set(`${x},${y},${z}`, [x, y, z, color]);
  const fill = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, color: string) => {
    for (let x = x1; x <= x2; x++) for (let y = y1; y <= y2; y++) for (let z = z1; z <= z2; z++) put(x, y, z, color);
  };

  // Flat spots under the target (0,0) and the pearl chamber (3,-3).
  const calm = (x: number, z: number) => Math.min(Math.hypot(x, z) - 1.6, options.puller ? Math.hypot(x - 2.5, z + 3) - 1.8 : 9);
  const height = (x: number, z: number) => {
    const free = Math.max(0, calm(x, z));
    if (terrain === "hills") return Math.round(Math.min(2.4, free * 0.9) * (0.5 + 0.5 * Math.sin(x * 1.1 + z * 0.7)));
    if (terrain === "slope") return Math.round(Math.min(free * 1.4, Math.max(0, (-x - z * 0.4) * 0.9)));
    return 0;
  };
  const inside = (x: number, z: number) => terrain !== "sky" || Math.hypot(x, z + 1) < 4.7;

  for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) {
    if (!inside(x, z)) continue;
    if (terrain === "water" && calm(x, z) > 0) { put(x, -3, z, look.side); continue; }
    const top = height(x, z);
    put(x, top - 1, z, terrain === "water" ? "#a9824f" : (x * 7 + z * 13) % 6 === 0 ? look.side : look.top);
    const under = terrain === "sky" ? Math.round(4 - Math.hypot(x, z + 1) * 0.8) : top + 1;
    for (let y = 1; y <= under; y++) put(x, top - 1 - y, z, look.side);
  }
  if (terrain === "underground") {
    const rock = options.biome === "nether" ? "#5a1d1d" : options.biome === "end" ? "#c5c587" : "#5b5b60";
    fill(-5, 0, -6, 5, 5, -6, rock);
    fill(-6, 0, -5, -6, 5, 0, rock);
    fill(-5, 5, -5, 5, 5, -2, rock);
    [[-3, -4], [1, -5], [4, -3]].forEach(([x, z]) => put(x, 4, z, "#93705a"));
  }

  const free = (x: number, z: number) => inside(x, z) && terrain !== "water";
  const tree = (x: number, z: number, log: string, leaf: string, tall: number) => {
    const y = height(x, z);
    fill(x, y, z, x, y + tall, z, log);
    fill(x - 1, y + tall, z - 1, x + 1, y + tall, z + 1, leaf);
    put(x, y + tall + 1, z, leaf);
  };
  ([[-4, 2], [4, 1], [5, -1]] as const).forEach(([x, z], i) => {
    if (!free(x, z)) return;
    const y = height(x, z);
    switch (look.prop) {
      case "oak": tree(x, z, "#6d5230", "#3f7d2a", 2 + (i % 2)); break;
      case "spruce": tree(x, z, "#4a3520", options.biome === "snow" ? "#dfeaf0" : "#2f5a3a", 3); break;
      case "acacia": tree(x, z, "#7d6a5e", "#7b8f2f", 3); break;
      case "jungle": tree(x, z, "#5f4a26", "#2f8f1d", 4); break;
      case "cherry": tree(x, z, "#3b2730", "#f3b3d1", 2); break;
      case "cactus": fill(x, y, z, x, y + 1 + (i % 2), z, "#4f8b3a"); break;
      case "fungus": fill(x, y, z, x, y + 2, z, "#6b2740"); fill(x - 1, y + 3, z, x + 1, y + 3, z, "#8c1717"); break;
      case "chorus": fill(x, y, z, x, y + 2, z, "#6b4a6e"); put(x + (i % 2 ? 1 : -1), y + 2, z, "#6b4a6e"); put(x, y + 3, z, "#b58cb9"); break;
      case "mesa": put(x, y, z, "#d98a4a"); put(x, y + 1, z, "#e6c49a"); put(x, y + 2, z, "#9c4a28"); break;
      case "coral": put(x, y, z, ["#e0529c", "#e8d23a", "#3b57d6"][i]); break;
      case "bush": put(x, y, z, "#4f8f33"); break;
      case "spikes": put(x, y, z, "#93705a"); break;
    }
  });

  // Where the trap stands, always behind the target on the left. An empty
  // colour clears a block.
  if (options.place && options.place !== "open") {
    fill(-4, 0, -4, -2, 4, -2, "");
    fill(-4, -1, -4, -2, -1, -2, options.place === "structure" ? "#6f7469" : "#a9824f");
    if (options.place === "structure") {
      const brick = "#7d7d7d", moss = "#6c7a55";
      fill(-4, 0, -4, -4, 3, -4, brick); fill(-2, 0, -4, -2, 3, -4, moss); fill(-4, 3, -4, -2, 3, -4, brick);
      fill(-4, 0, -2, -4, 2, -2, moss); put(-4, 3, -3, brick); put(-2, 0, -2, brick); put(-3, 4, -4, moss);
    } else {
      const own = options.place === "build";
      const wall = own ? "#c9a36a" : "#8f8f8f", log = own ? "#5b4426" : "#6b6b6b";
      fill(-4, 0, -4, -2, 2, -4, wall); fill(-4, 0, -4, -4, 2, -2, wall);
      fill(-4, 0, -4, -4, 3, -4, log); fill(-2, 0, -4, -2, 3, -4, log); fill(-4, 0, -2, -4, 3, -2, log);
      if (own) { fill(-4, 3, -4, -2, 3, -3, "#8c3b2e"); fill(-4, 4, -4, -2, 4, -4, "#a14a3a"); put(-3, 1, -4, "#bfe6f2"); }
      // A fake base: chests, a furnace, a crafting table, a bed and a light as bait.
      else { put(-3, 0, -3, "#b5803a"); put(-2, 0, -3, "#4d4d4d"); put(-3, 1, -3, "#8a5a2c"); put(-3, 0, -2, "#b23a3a"); put(-2, 1, -3, "#ff9d3b"); }
    }
  }

  const solid = [...cubes.values()].filter(([, , , color]) => color);
  const blocks = new THREE.InstancedMesh(new THREE.BoxGeometry(B, B, B), new THREE.MeshLambertMaterial({ map: grain() }), solid.length);
  const at = new THREE.Matrix4();
  solid.forEach(([x, y, z, color], i) => {
    blocks.setMatrixAt(i, at.makeTranslation(x * B, y * B + B / 2, z * B));
    blocks.setColorAt(i, new THREE.Color(color));
  });
  world.add(blocks);

  if (terrain === "water") {
    const lava = options.biome === "nether";
    const water = new THREE.Mesh(new THREE.PlaneGeometry(11 * B, 11 * B), new THREE.MeshLambertMaterial({ color: look.water ?? "#2f6fd6", transparent: !lava, opacity: 0.72, emissive: lava ? "#a83200" : "#000000" }));
    water.rotation.x = -Math.PI / 2;
    water.position.y = -4;
    world.add(water);
    engine.tick.push((time) => { water.position.y = -4 + Math.sin(time / 900) * 0.6; });
  }

  // Target
  const glints: THREE.Texture[] = [];
  const target = player(map, slim, options.armor, glints);
  world.add(target.root);
  const totem = (part: THREE.Group, side: number) => {
    const item = voxels(TOTEM, TOTEM_INK, 0.85, 1.2);
    item.position.set(side * 0.6, -10.5, 4.6);
    part.add(item);
    part.rotation.x = -0.5;
    item.rotation.x = 0.5;
  };
  if (options.totems > 0) totem(target.rightArm, -1);
  if (options.totems > 1) totem(target.leftArm, 1);
  engine.tick.push((time) => {
    const sway = Math.sin(time / 700) * 0.045;
    target.rightArm.rotation.z = -0.06 - sway;
    target.leftArm.rotation.z = 0.06 + sway;
    target.head.rotation.y = Math.sin(time / 1900) * 0.22;
    glints.forEach((g) => g.offset.set((time / 5200) % 1, (time / 7600) % 1));
  });

  // The puller: a friend at the target's pearl chamber. The pearl floats in a
  // bubble column on soul sand; closing the trapdoor on top teleports the target.
  if (options.puller) {
    const chamber = new THREE.Group();
    chamber.position.set(3.4 * B, 0, -3.4 * B);
    chamber.rotation.y = -0.3;
    const box = (size: [number, number, number], color: string, position: [number, number, number], opacity = 1) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshLambertMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1 }));
      mesh.position.set(...position);
      chamber.add(mesh);
      return mesh;
    };
    box([20, 5, 20], "#4c3a30", [0, 2.5, 0]);
    box([15, 38, 15], "#3f8df0", [0, 24, 0], 0.45);
    [[-9, -9], [9, -9], [-9, 9], [9, 9]].forEach(([x, z]) => box([2, 42, 2], "#5b4426", [x, 23, z]));
    [-9, 9].forEach((side) => { box([18, 38, 0.6], "#dff6ff", [0, 24, side], 0.16); box([0.6, 38, 18], "#dff6ff", [side, 24, 0], 0.16); });
    const hatch = new THREE.Group();
    hatch.position.set(0, 44, -9);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(18, 2.4, 18), new THREE.MeshLambertMaterial({ color: "#8a6237", map: grain() }));
    lid.position.set(0, 0, 9);
    hatch.add(lid);
    hatch.rotation.x = -1.35;
    chamber.add(hatch);
    const pearl = voxels(PEARL, PEARL_INK, 1.05, 2.2);
    chamber.add(pearl);
    const bubbles = Array.from({ length: 9 }, (_, i) => box([1.1, 1.1, 1.1], "#e6f8ff", [((i * 5) % 11) - 5, 8, ((i * 7) % 11) - 5], 0.8));
    engine.tick.push((time) => {
      pearl.position.y = 32 + Math.sin(time / 420) * 2.6;
      pearl.rotation.y = time / 1300;
      bubbles.forEach((bubble, i) => { bubble.position.y = 7 + ((time / 45 + i * 4.3) % 34); });
    });
    world.add(chamber);

    const friend = player(friendMap ?? map, friendMap ? false : slim, null, glints);
    friend.root.position.set(2 * B, 0, -2.6 * B);
    friend.root.rotation.y = 1.25;
    world.add(friend.root);
    engine.tick.push((time) => {
      friend.rightArm.rotation.x = -2.2 + Math.sin(time / 600) * 0.14;
      friend.head.rotation.x = -0.25;
    });
  }

  scene.background = new THREE.Color(look.sky);
  scene.fog = new THREE.Fog(look.sky, 190, 380);
  const dim = terrain === "underground" ? 0.75 : 1;
  world.add(new THREE.HemisphereLight(look.light, look.side, 2.1 * dim));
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

export default function TargetScene(options: SceneOptions) {
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<Engine | null>(null);
  const { skin, armor, totems, puller, biome, terrain, place } = options;

  useEffect(() => {
    const element = host.current!;
    const low = document.documentElement.dataset.perf === "low";
    const renderer = new THREE.WebGLRenderer({ antialias: !low });
    renderer.setPixelRatio(low ? 1 : Math.min(2, window.devicePixelRatio));
    element.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const world = new THREE.Group();
    scene.add(world);
    const camera = new THREE.PerspectiveCamera(42, 1, 1, 600);
    camera.position.set(-18, 46, 112);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(12, 19, -10);
    controls.enablePan = false;
    controls.minDistance = 60;
    controls.maxDistance = 190;
    controls.maxPolarAngle = Math.PI * 0.52;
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
  }, []);

  useEffect(() => {
    let stopped = false;
    void Promise.all([
      loadSkin(skin).catch(() => loadSkin("/skins/zenek.png")),
      puller ? loadSkin(skin.includes("zenek") ? "/skins/capi.png" : "/skins/zenek.png").catch(() => null) : null,
    ]).then(([own, friend]) => {
      if (stopped || !engine.current) return;
      clear(engine.current);
      build(engine.current, { skin, armor, totems, puller, biome, terrain, place }, own.map, own.slim, friend?.map ?? null);
      engine.current.draw();
    }).catch((error) => console.error("Nie udało się zbudować podglądu:", error));
    return () => { stopped = true; };
  }, [skin, armor, totems, puller, biome, terrain, place]);

  return <div ref={host} className="h-[420px] w-full overflow-hidden rounded-2xl md:h-[520px]" />;
}
