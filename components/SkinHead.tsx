"use client";

import { useEffect, useState, type CSSProperties } from "react";

// The head of a Minecraft skin as a real 3D box, turned to its side.
// Every face shows its own 8×8 piece of the 64 pixel wide skin.
const FACES: [name: string, x: number, y: number, turn: string, light: number][] = [
  ["front", 8, 8, "", 1],
  ["back", 24, 8, "rotateY(180deg)", 0.6],
  ["right", 0, 8, "rotateY(-90deg)", 0.84],
  ["left", 16, 8, "rotateY(90deg)", 0.7],
  ["top", 8, 0, "rotateX(90deg)", 1.12],
  ["bottom", 16, 0, "rotateX(-90deg)", 0.5],
];

export default function SkinHead({ skin, size = 128, label }: { skin: string; size?: number; label: string }) {
  // Very old skins have a solid block of colour where the hat goes. The game
  // ignores such a layer, so it is shown only when some of it is see-through.
  const [hat, setHat] = useState(false);
  useEffect(() => {
    let stopped = false;
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 32; canvas.height = 16;
      const context = canvas.getContext("2d");
      if (!context || stopped) return;
      context.drawImage(image, 32, 0, 32, 16, 0, 0, 32, 16);
      // The four sides of the hat: a row of 32 by 8 pixels.
      const { data } = context.getImageData(0, 8, 32, 8);
      let clear = false;
      for (let i = 3; i < data.length; i += 4) if (data[i] < 128) { clear = true; break; }
      setHat(clear);
    };
    image.src = skin;
    return () => { stopped = true; };
  }, [skin]);

  // The second layer (hats, hair) floats a little above the head, as in the game.
  const layer = (shift: number, box: number) => FACES.map(([name, x, y, turn, light]) => {
    const px = box / 8;
    const style: CSSProperties = {
      width: box, height: box, left: -box / 2, top: -box / 2,
      transform: `${turn} translateZ(${box / 2}px)`,
      backgroundImage: `url("${skin}")`, backgroundSize: `${64 * px}px auto`, backgroundPosition: `${-(x + shift) * px}px ${-y * px}px`,
      filter: `brightness(${light})`,
    };
    return <span key={`${shift}${name}`} style={style} />;
  });
  return (
    <span role="img" aria-label={label} className="tm-head" style={{ width: size * 1.5, height: size * 1.5 }}>
      <span className="tm-head-turn">{layer(0, size)}{hat && layer(32, size * 1.09)}</span>
    </span>
  );
}
