"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  EdgesGeometry,
  MathUtils,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
  type MeshPhysicalMaterial,
} from "three";
import { useTheme } from "./theme";
import { useSceneDrag } from "./use-scene-drag";

type Position = [number, number, number];

const layerMeta = [
  { code: "01", name: "Interface", tools: "React · Next.js · Angular" },
  { code: "02", name: "Application APIs", tools: "Node.js · Express · REST" },
  { code: "03", name: "Business logic", tools: "Validation · Rules · Workflows" },
  { code: "04", name: "Data", tools: "MongoDB · MySQL" },
  { code: "05", name: "Integrations", tools: "Tipalti · Whop · SendGrid" },
  { code: "06", name: "Delivery", tools: "Docker · Nginx · PM2" },
] as const;

// Spacious isometric-inspired layout: 4 core vertical layers on left, 2 satellite layers on right
const positions: Position[] = [
  [-0.95, 1.56, 0.08],
  [-0.95, 0.56, 0.02],
  [-0.95, -0.44, -0.04],
  [-0.95, -1.44, -0.1],
  [1.62, 0.36, -0.14],
  [1.62, -1.16, -0.2],
];

const SLAB_W = 2.52;
const SLAB_H = 0.66;
const SLAB_D = 0.92;

const architecturePalette = {
  dark: {
    accents: ["#f0c482", "#9bd2f2", "#e4cfb0", "#7ee0ce", "#f4be84", "#adc8e8"],
    glass: "#2e3c46",
    glassActive: "#4b5a63",
    edge: "#b8c7d1",
    connection: "#7fa0b5",
    labelInk: "#f7f3eb",
    labelMuted: "#c8d2d6",
    gridMain: "#5e6f78",
    gridSub: "#3c464d",
  },
  light: {
    accents: ["#8c5b24", "#2e659e", "#7e6346", "#2c796b", "#9b642c", "#476985"],
    glass: "#dce7ee",
    glassActive: "#eef4f7",
    edge: "#5d7382",
    connection: "#6b8291",
    labelInk: "#1d2226",
    labelMuted: "#4f5961",
    gridMain: "#9aa5ab",
    gridSub: "#cfd6d9",
  },
};

function createGlowTexture(rgb = "240,196,130") {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, `rgba(255,255,255,1)`);
    grad.addColorStop(0.28, `rgba(${rgb},0.85)`);
    grad.addColorStop(0.62, `rgba(${rgb},0.28)`);
    grad.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

function createSlabLabelTexture(
  code: string,
  name: string,
  tools: string,
  accent: string,
  theme: "dark" | "light",
  active: boolean,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const palette = architecturePalette[theme];
    ctx.clearRect(0, 0, 512, 144);

    // Subtle frosted inner plate highlight
    const bg = ctx.createLinearGradient(0, 0, 512, 144);
    bg.addColorStop(0, theme === "dark" ? "rgba(255,255,255,0.09)" : "rgba(255,255,255,0.45)");
    bg.addColorStop(1, theme === "dark" ? "rgba(255,255,255,0.02)" : "rgba(255,255,255,0.18)");
    ctx.fillStyle = bg;
    ctx.fillRect(8, 8, 496, 128);

    // Accent bar on left
    ctx.fillStyle = accent;
    ctx.shadowColor = accent;
    ctx.shadowBlur = active ? 18 : 8;
    ctx.fillRect(18, 26, 7, 92);
    ctx.shadowBlur = 0;

    // Code badge
    ctx.font = "600 22px monospace";
    ctx.fillStyle = accent;
    ctx.fillText(code, 42, 54);

    // Layer title
    ctx.font = "600 38px sans-serif";
    ctx.fillStyle = palette.labelInk;
    ctx.fillText(name, 88, 60);

    // Subtitle tools
    ctx.font = "400 21px monospace";
    ctx.fillStyle = palette.labelMuted;
    ctx.fillText(tools, 42, 102);

    // Active status dot
    ctx.beginPath();
    ctx.arc(470, 48, active ? 8 : 5, 0, Math.PI * 2);
    ctx.fillStyle = active ? accent : palette.labelMuted;
    if (active) {
      ctx.shadowColor = accent;
      ctx.shadowBlur = 14;
    }
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

// Route definitions connecting layers for glowing flowing data packets
const conduitPaths: Array<[number, number, Position[]]> = [
  [
    0,
    1,
    [
      [-0.95, 1.23, 0.25],
      [-0.95, 0.89, 0.19],
    ],
  ],
  [
    1,
    2,
    [
      [-0.95, 0.23, 0.19],
      [-0.95, -0.11, 0.13],
    ],
  ],
  [
    2,
    3,
    [
      [-0.95, -0.77, 0.13],
      [-0.95, -1.11, 0.07],
    ],
  ],
  [
    1,
    4,
    [
      [0.32, 0.56, 0.12],
      [0.85, 0.52, 0.18],
      [1.18, 0.42, 0.02],
    ],
  ],
  [
    2,
    4,
    [
      [0.32, -0.44, 0.06],
      [0.92, -0.2, 0.16],
      [1.22, 0.2, 0.0],
    ],
  ],
  [
    3,
    5,
    [
      [0.32, -1.44, 0.0],
      [0.95, -1.38, 0.08],
      [1.24, -1.24, -0.06],
    ],
  ],
  [
    4,
    5,
    [
      [1.62, 0.02, -0.02],
      [1.62, -0.82, -0.08],
    ],
  ],
];

function GlassLayer({
  index,
  position,
  active,
  accent,
  theme,
  edgeGeo,
  onSelect,
}: {
  index: number;
  position: Position;
  active: boolean;
  accent: string;
  theme: "dark" | "light";
  edgeGeo: EdgesGeometry;
  onSelect?: (index: number) => void;
}) {
  const group = useRef<Group>(null);
  const materialRef = useRef<MeshPhysicalMaterial>(null);
  const meta = layerMeta[index];
  const palette = architecturePalette[theme];

  const labelTex = useMemo(
    () => createSlabLabelTexture(meta.code, meta.name, meta.tools, accent, theme, active),
    [meta.code, meta.name, meta.tools, accent, theme, active],
  );
  useEffect(() => () => labelTex.dispose(), [labelTex]);

  useFrame(({ clock }, delta) => {
    const node = group.current;
    if (!node) return;
    const dt = Math.min(delta, 0.05);
    const targetZ =
      position[2] + (active ? 0.42 : 0) + Math.sin(clock.elapsedTime * 1.1 + index * 0.9) * 0.025;
    const targetY = position[1] + Math.sin(clock.elapsedTime * 0.9 + index * 1.2) * 0.02;
    node.position.z = MathUtils.damp(node.position.z, targetZ, 7, dt);
    node.position.y = MathUtils.damp(node.position.y, targetY, 7, dt);
    if (materialRef.current) {
      const targetOpacity = active
        ? theme === "dark"
          ? 0.72
          : 0.88
        : theme === "dark"
          ? 0.46
          : 0.72;
      materialRef.current.opacity = MathUtils.damp(
        materialRef.current.opacity,
        targetOpacity,
        7,
        dt,
      );
      materialRef.current.emissiveIntensity = MathUtils.damp(
        materialRef.current.emissiveIntensity,
        active ? 0.42 : 0.14,
        7,
        dt,
      );
    }
  });

  return (
    <group
      ref={group}
      position={position}
      onClick={(event) => {
        event.stopPropagation();
        if (event.delta < 6) onSelect?.(index);
      }}
    >
      {/* Main translucent glass slab */}
      <mesh>
        <boxGeometry args={[SLAB_W, SLAB_H, SLAB_D]} />
        <meshPhysicalMaterial
          ref={materialRef}
          color={active ? palette.glassActive : palette.glass}
          emissive={accent}
          emissiveIntensity={active ? 0.42 : 0.14}
          roughness={0.14}
          metalness={0.12}
          clearcoat={1}
          clearcoatRoughness={0.12}
          transparent
          opacity={active ? 0.72 : 0.46}
        />
      </mesh>
      {/* Bright inner core plane */}
      <mesh position={[0, 0, -0.02]}>
        <boxGeometry args={[SLAB_W - 0.16, SLAB_H - 0.14, 0.08]} />
        <meshBasicMaterial
          color={accent}
          transparent
          opacity={active ? 0.16 : 0.06}
          depthWrite={false}
        />
      </mesh>
      {/* Crisp luminous wireframe edge frame */}
      <lineSegments geometry={edgeGeo}>
        <lineBasicMaterial
          color={active ? accent : palette.edge}
          transparent
          opacity={active ? 1 : 0.58}
        />
      </lineSegments>
      {/* Top luminous accent rim */}
      <mesh position={[0, SLAB_H / 2 + 0.008, SLAB_D / 2 - 0.03]}>
        <boxGeometry args={[SLAB_W - 0.08, 0.024, 0.036]} />
        <meshBasicMaterial color={accent} toneMapped={false} />
      </mesh>
      {/* Etched glass front label */}
      <mesh position={[0, 0, SLAB_D / 2 + 0.012]}>
        <planeGeometry args={[SLAB_W - 0.06, SLAB_H - 0.04]} />
        <meshBasicMaterial map={labelTex} transparent toneMapped={false} depthWrite={false} />
      </mesh>
      {/* Subtle reflective top face sheen */}
      <mesh position={[0, SLAB_H / 2 + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[SLAB_W - 0.08, SLAB_D - 0.08]} />
        <meshBasicMaterial
          color={accent}
          transparent
          opacity={active ? 0.19 : 0.08}
          blending={theme === "dark" ? AdditiveBlending : undefined}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function RequestBeam({
  from,
  to,
  color,
  glow,
}: {
  from: number;
  to: number;
  color: string;
  glow: CanvasTexture;
}) {
  const packet = useRef<Group>(null);
  const beam = useRef<MeshBasicMaterial>(null);
  const elapsed = useRef(0);
  const { curve, tube } = useMemo(() => {
    const low = Math.min(from, to);
    const high = Math.max(from, to);
    const points = conduitPaths.slice(low, high).flatMap(([, , gaps], index) => {
      const start = positions[low + index];
      return [
        new Vector3(start[0], start[1], 0.82),
        ...gaps.map(([x, y, z]) => new Vector3(x, y, z + 0.63)),
      ];
    });
    points.push(new Vector3(positions[high][0], positions[high][1], 0.82));
    if (from > to) points.reverse();
    const curve = new CatmullRomCurve3(points);
    return { curve, tube: new TubeGeometry(curve, 46, 0.035, 8, false) };
  }, [from, to]);
  useEffect(() => () => tube.dispose(), [tube]);
  useFrame((_, delta) => {
    if (!packet.current || !beam.current) return;
    elapsed.current += Math.min(delta, 0.05);
    const t = Math.min(1, elapsed.current / 0.72);
    curve.getPointAt(t, packet.current.position);
    packet.current.scale.setScalar(1 - MathUtils.smoothstep(t, 0.83, 1));
    beam.current.opacity = 0.7 * Math.sin(Math.PI * Math.min(1, elapsed.current / 0.84));
  });
  return (
    <group>
      <mesh geometry={tube} raycast={() => undefined}>
        <meshBasicMaterial
          ref={beam}
          color={color}
          transparent
          opacity={0}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <group ref={packet} position={curve.points[0]}>
        <mesh raycast={() => undefined}>
          <sphereGeometry args={[0.083, 14, 10]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
        <sprite scale={[0.52, 0.52, 1]} raycast={() => undefined}>
          <spriteMaterial
            map={glow}
            color={color}
            transparent
            depthWrite={false}
            toneMapped={false}
          />
        </sprite>
      </group>
    </group>
  );
}

function DataConduit({
  points,
  color,
  highlighted,
  speed,
  offset,
  glowTex,
  dark,
}: {
  points: Position[];
  color: string;
  highlighted: boolean;
  speed: number;
  offset: number;
  glowTex: CanvasTexture;
  dark: boolean;
}) {
  const orbRef = useRef<Mesh>(null);
  const haloRef = useRef<MeshBasicMaterial>(null);

  const { curve, geometry } = useMemo(() => {
    const vectors = points.map((p) => new Vector3(...p));
    const c = new CatmullRomCurve3(vectors);
    return {
      curve: c,
      geometry: new TubeGeometry(c, 22, highlighted ? 0.026 : 0.017, 6, false),
    };
  }, [points, highlighted]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  const point = useMemo(() => new Vector3(), []);

  useFrame(({ clock }) => {
    const t = (((clock.elapsedTime * speed + offset) % 1) + 1) % 1;
    curve.getPointAt(t, point);
    if (orbRef.current) orbRef.current.position.copy(point);
    if (haloRef.current) {
      haloRef.current.opacity = highlighted ? 0.95 : 0.72;
    }
  });

  return (
    <group>
      <mesh geometry={geometry}>
        <meshBasicMaterial
          color={color}
          transparent
          opacity={highlighted ? 0.85 : 0.42}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={orbRef}>
        <sphereGeometry args={[highlighted ? 0.072 : 0.052, 12, 10]} />
        <meshBasicMaterial color={dark ? "#ffffff" : color} toneMapped={false} />
        <mesh>
          <planeGeometry args={[highlighted ? 0.42 : 0.3, highlighted ? 0.42 : 0.3]} />
          <meshBasicMaterial
            ref={haloRef}
            map={glowTex}
            color={color}
            transparent
            opacity={0.8}
            blending={dark ? AdditiveBlending : undefined}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </mesh>
    </group>
  );
}

export function ArchitectureScene({
  active,
  previousLayer,
  onSelect,
}: {
  active: number;
  previousLayer?: number;
  onSelect?: (index: number) => void;
}) {
  const { resolved } = useTheme();
  const dark = resolved === "dark";
  const palette = architecturePalette[resolved];
  const { accents } = palette;
  const rootRef = useRef<Group>(null);
  const { gl } = useThree();
  const { aim, orbit, dragged } = useSceneDrag(gl.domElement, 0.62, 0.44);

  const edgeGeo = useMemo(() => {
    const box = new BoxGeometry(SLAB_W, SLAB_H, SLAB_D);
    const edges = new EdgesGeometry(box);
    box.dispose();
    return edges;
  }, []);

  const glowTex = useMemo(() => createGlowTexture(dark ? "240,196,130" : "130,85,35"), [dark]);

  useEffect(
    () => () => {
      edgeGeo.dispose();
      glowTex.dispose();
    },
    [edgeGeo, glowTex],
  );

  useFrame((_, delta) => {
    const root = rootRef.current;
    if (!root) return;
    const dt = Math.min(delta, 0.05);
    const rx = 0.08 + orbit.current.y + aim.current.y * 0.1;
    const ry = -0.18 + orbit.current.x + aim.current.x * 0.16;
    root.rotation.x = MathUtils.damp(root.rotation.x, rx, 6, dt);
    root.rotation.y = MathUtils.damp(root.rotation.y, ry, 6, dt);
  });

  return (
    <group ref={rootRef} rotation={[0.08, -0.18, -0.02]} position={[-0.28, -0.04, 0]}>
      <gridHelper
        position={[0.28, -2.02, -0.2]}
        args={[7.8, 22, palette.gridMain, palette.gridSub]}
      />
      {conduitPaths.map(([from, to, pts], i) => {
        const highlighted = from === active || to === active;
        return (
          <DataConduit
            key={i}
            points={pts}
            color={highlighted ? accents[active] : palette.connection}
            highlighted={highlighted}
            speed={highlighted ? 0.52 : 0.28 + (i % 3) * 0.08}
            offset={i * 0.21}
            glowTex={glowTex}
            dark={dark}
          />
        );
      })}
      {previousLayer !== undefined && previousLayer !== active && (
        <RequestBeam
          key={`${previousLayer}-${active}`}
          from={previousLayer}
          to={active}
          color={dark ? "#ffe1a1" : "#a85518"}
          glow={glowTex}
        />
      )}
      {positions.map((position, i) => (
        <GlassLayer
          key={i}
          index={i}
          position={position}
          active={i === active}
          accent={accents[i]}
          theme={resolved}
          edgeGeo={edgeGeo}
          onSelect={(index) => {
            if (!dragged.current) onSelect?.(index);
          }}
        />
      ))}
    </group>
  );
}
