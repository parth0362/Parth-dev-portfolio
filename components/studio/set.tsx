import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import type { LightingPreset } from "@/lib/studio";
import {
  AdditiveBlending,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  Euler,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Matrix4,
  MathUtils,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  Shape,
  TubeGeometry,
  Vector3,
} from "three";
import type { BufferAttribute, Group, InstancedMesh, Points } from "three";
import { StudioLighting } from "./lighting";
import { Block, BlockInstances, Glow, Rod } from "./parts";
import type { Instance, Vec } from "./parts";
import {
  landscape,
  lightTexture,
  createMonitorTexture,
  paintMonitor,
  monogramTexture,
  randomSequence,
  surface,
  tileTexture,
} from "./textures";
import type { MonitorView } from "./textures";

export const destinations = {
  work: { title: "Projects", target: "#work" },
  stack: { title: "Technology stack", target: "#stack" },
  about: { title: "About me", target: "#about" },
};

function createMaterials() {
  const textures = {
    stone: surface("stone"),
    wood: surface("wood"),
    fabric: surface("fabric"),
    mesh: surface("mesh"),
    tiles: tileTexture(),
    glow: lightTexture(),
    screenGlow: lightTexture("236,192,132"),
    amber: lightTexture("255,171,92"),
    shadow: lightTexture("8,5,13", true),
    mark: monogramTexture(),
    print: landscape(),
  };
  function standard(
    color: string,
    options: ConstructorParameters<typeof MeshStandardMaterial>[0] = {},
  ) {
    return new MeshStandardMaterial({ color, roughness: 0.7, ...options });
  }
  function emission(color: string) {
    return new MeshBasicMaterial({ color, toneMapped: false });
  }
  const materials = {
    wall: standard("#777776", { map: textures.stone, bumpMap: textures.stone, bumpScale: 0.03 }),
    column: standard("#3a3f42", { map: textures.stone, bumpMap: textures.stone, bumpScale: 0.032 }),
    floor: standard("#6c6c68", {
      map: textures.tiles,
      bumpMap: textures.tiles,
      bumpScale: 0.014,
      roughness: 0.62,
    }),
    graphite: standard("#272b2e", { metalness: 0.42, roughness: 0.34 }),
    edge: standard("#4a5055", { metalness: 0.5, roughness: 0.28 }),
    dark: standard("#161a1d", { metalness: 0.28, roughness: 0.48 }),
    rubber: standard("#171a1a", { roughness: 0.94 }),
    steel: standard("#8a9194", { metalness: 0.78, roughness: 0.24 }),
    desk: standard("#8a5a36", {
      map: textures.wood,
      bumpMap: textures.wood,
      bumpScale: 0.028,
      roughness: 0.42,
      metalness: 0.06,
    }),
    shelf: standard("#604836", {
      map: textures.wood,
      bumpMap: textures.wood,
      bumpScale: 0.022,
      roughness: 0.5,
    }),
    rug: standard("#5e604e", {
      map: textures.fabric,
      bumpMap: textures.fabric,
      bumpScale: 0.034,
      roughness: 0.98,
    }),
    cloth: standard("#585b59", {
      map: textures.fabric,
      bumpMap: textures.fabric,
      bumpScale: 0.024,
      roughness: 0.88,
    }),
    mesh: standard("#626b6b", { map: textures.mesh, bumpMap: textures.mesh, bumpScale: 0.022 }),
    paper: standard("#ad9b87"),
    brass: standard("#b5894f", { metalness: 0.82, roughness: 0.24 }),
    pot: standard("#91816c", { map: textures.stone, bumpMap: textures.stone, bumpScale: 0.026 }),
    soil: standard("#3c3129", { map: textures.stone }),
    foliage: standard("#d1d3b0", { side: DoubleSide, roughness: 0.48, metalness: 0.05 }),
    stem: standard("#58632e"),
    assorted: standard("#fff"),
    accentLed: emission("#e8ba79"),
    dimLed: emission("#9e7246"),
    amber: emission("#ffd8ae"),
    print: new MeshBasicMaterial({ map: textures.print, color: "#d4c5b4" }),
    mark: new MeshBasicMaterial({
      map: textures.mark,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  };
  return { textures, materials };
}

export type Kit = ReturnType<typeof createMaterials>;
export type StudioHover = MonitorView | "lamp" | "tower" | "keyboard";

type Interactive = {
  preset: LightingPreset;
  lamp: boolean;
  tower: boolean;
  typing: boolean;
  immersive: boolean;
  hovered?: StudioHover;
  focusedMonitor?: MonitorView;
  onLamp: () => void;
  onTower: () => void;
  onTyping: () => void;
  onMonitor: (view: MonitorView) => void;
  onHint: (hint: string, target: StudioHover) => void;
};

function hit(action: () => void, label: string, target: StudioHover, hint: Interactive["onHint"]) {
  return {
    onPointerOver(event: ThreeEvent<PointerEvent>) {
      event.stopPropagation();
      if (event.pointerType === "mouse") hint(label, target);
    },
    onPointerOut() {
      hint("", target);
    },
    onClick(event: ThreeEvent<MouseEvent>) {
      if (event.delta > 6) return;
      event.stopPropagation();
      action();
    },
  };
}

function leafyGeometry(width: number, curl: number) {
  const positions = [];
  const indices = [];
  for (let row = 0; row <= 9; row++) {
    const t = row / 9;
    const edge = Math.pow(Math.sin(t * Math.PI), 0.88) * width;
    for (let column = 0; column < 5; column++) {
      const across = (column - 2) / 2;
      const lobes = 0.84 + 0.16 * Math.cos(row * 2.8);
      const x = across * edge * lobes;
      const y = t * (1 - t) * 0.75 - t * t * curl - Math.abs(across) * edge * 0.22;
      positions.push(x, y, t);
      if (row < 9 && column < 4) {
        const index = row * 5 + column;
        indices.push(index, index + 5, index + 1, index + 5, index + 6, index + 1);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function Plant({
  kit,
  position,
  scale = 1,
  variant = "upright",
  lite = false,
}: {
  kit: Kit;
  position: Vec;
  scale?: number;
  variant?: "upright" | "vines" | "grass";
  lite?: boolean;
}) {
  const { materials: m } = kit;
  const refs = useRef<InstancedMesh>(null);
  const grass = variant === "grass";
  const hanging = variant === "vines";
  const geometry = useMemo(
    () => leafyGeometry(grass ? 0.13 : hanging ? 0.16 : 0.23, hanging ? 0.24 : 0.32),
    [grass, hanging],
  );
  const data = useMemo(() => {
    const rand = randomSequence(hanging ? 104 : grass ? 50 : 13);
    const stems: { from: Vec; to: Vec }[] = [];
    const leaves: { position: Vec; rotation: Vec; scale: Vec; color: string }[] = [];
    const colors = grass
      ? ["#7b872d", "#4e6827", "#62782f"]
      : ["#657438", "#43582f", "#526738", "#75813e", "#374c36"];
    if (hanging) {
      for (let i = 0; i < (lite ? 5 : 8); i++) {
        const azimuth = i * 2.39;
        const x = Math.sin(azimuth) * 0.29,
          z = Math.cos(azimuth) * 0.28;
        const length = 4 + Math.floor(rand() * 8);
        let from: Vec = [x * 0.4, 0.37, z * 0.4];
        for (let j = 0; j < length; j++) {
          const t = j / length;
          const to: Vec = [
            x * (1.1 + t) + Math.sin(j * 0.67 + i) * 0.1,
            0.37 - j * 0.14,
            z * (1.25 + t) + 0.36 * t,
          ];
          stems.push({ from, to });
          from = to;
          const size = (0.27 + rand() * 0.28) * (1 - t * 0.29);
          leaves.push({
            position: to,
            rotation: [
              0.4 + rand() * 0.65,
              azimuth + (j % 2 ? 1.04 : -1.04),
              (rand() - 0.5) * 0.75,
            ],
            scale: [size, size, size],
            color: colors[(i + j) % colors.length],
          });
        }
      }
    } else {
      const count = lite ? 13 : grass ? 21 : 23;
      for (let i = 0; i < count; i++) {
        const azimuth = i * 2.39996;
        const height = 0.42 + rand() * 1.14;
        const reach = 0.11 + rand() * 0.45;
        const end: Vec = [Math.sin(azimuth) * reach, height, Math.cos(azimuth) * reach];
        stems.push({ from: [0, 0.25, 0], to: end });
        const size = 0.47 + rand() * 0.47;
        leaves.push({
          position: end,
          rotation: [
            grass ? -1 + rand() * 0.8 : -0.45 + rand() * 0.8,
            azimuth,
            (rand() - 0.5) * 0.8,
          ],
          scale: [size, size, size],
          color: colors[i % colors.length],
        });
      }
    }
    return { stems, leaves };
  }, [grass, hanging, lite]);

  useEffect(() => () => geometry.dispose(), [geometry]);
  useLayoutEffect(() => {
    const mesh = refs.current;
    if (!mesh) return;
    const matrix = new Matrix4();
    data.leaves.forEach((leaf, i) => {
      matrix.compose(
        new Vector3(...leaf.position),
        new Quaternion().setFromEuler(new Euler(...leaf.rotation)),
        new Vector3(...leaf.scale),
      );
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, new Color(leaf.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [data]);

  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.225, 0]} material={m.pot} castShadow receiveShadow>
        <cylinderGeometry args={[0.33, 0.245, 0.45, 24]} />
      </mesh>
      <mesh position={[0, 0.453, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.pot}>
        <torusGeometry args={[0.302, 0.026, 8, 28]} />
      </mesh>
      <mesh position={[0, 0.453, 0]} material={m.soil}>
        <cylinderGeometry args={[0.276, 0.276, 0.019, 24]} />
      </mesh>
      {data.stems
        .filter(
          ({ from, to }, index) =>
            index % (hanging ? 2 : 1) === 0 && from.some((component, i) => component !== to[i]),
        )
        .map(({ from, to }, i) => (
          <Rod
            key={i}
            from={from}
            to={to}
            radius={grass ? 0.008 : 0.012}
            material={m.stem}
            segments={5}
          />
        ))}
      <instancedMesh
        ref={refs}
        args={[geometry, m.foliage, data.leaves.length]}
        castShadow={!lite}
      />
    </group>
  );
}

const bookColors = ["#484d4c", "#c0a895", "#5f4843", "#354040", "#7c635e", "#a29688", "#42494b"];

function Books({ kit, position, count = 7 }: { kit: Kit; position: Vec; count?: number }) {
  const { materials: m } = kit;
  const items = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const height = 0.45 + ((i * 23) % 17) / 53;
        return {
          position: [i * 0.108, height * 0.5, 0] as Vec,
          size: [0.091, height, 0.38] as Vec,
          rotation: [0, 0, i === count - 1 ? -0.12 : 0] as Vec,
          color: bookColors[i % bookColors.length],
        };
      }),
    [count],
  );
  return (
    <group position={position}>
      <BlockInstances items={items} material={m.assorted} />
      <BlockInstances
        items={items.flatMap(({ position: [x, y], size }, i) =>
          [0, 1].map((line) => ({
            position: [x, y + size[1] * (0.32 - line * 0.12), 0.192] as Vec,
            size: [0.048 - (i % 3) * 0.007, 0.011, 0.008] as Vec,
            color: "#c6b09b",
          })),
        )}
        material={m.assorted}
        shadow={false}
      />
    </group>
  );
}

function Wall({ kit, lite }: { kit: Kit; lite: boolean }) {
  const { materials: m, textures: t } = kit;
  const slats = useMemo(
    () =>
      [0, 1].flatMap((set) =>
        Array.from({ length: 10 }, (_, i) => ({
          position: [(set ? 1.67 : -2.29) + i * 0.113, 2.99, -1.58] as Vec,
          size: [0.064, 5.69, 0.197] as Vec,
        })),
      ),
    [],
  );
  const shelfHeights = [0.94, 2.04, 3.15, 4.27, 5.39];
  return (
    <>
      <Block
        size={[8.52, 6.04, 0.39]}
        position={[1.37, 3.02, -1.93]}
        material={m.wall}
        radius={0.024}
      />
      <Block
        size={[0.36, 6.04, 0.62]}
        position={[5.64, 3.02, -1.91]}
        material={m.column}
        radius={0.028}
      />
      <Block
        size={[8.39, 0.26, 0.49]}
        position={[1.46, 5.99, -1.72]}
        material={m.column}
        radius={0.022}
      />
      <Block
        size={[8.11, 0.037, 0.035]}
        position={[1.47, 5.81, -1.467]}
        material={m.accentLed}
        shadow={false}
      />
      <Block
        size={[8.05, 0.046, 0.041]}
        position={[1.41, 0.15, -1.51]}
        material={m.dimLed}
        shadow={false}
      />
      <Glow texture={t.glow} position={[1.48, 5.51, -1.719]} size={[9.6, 1.55]} opacity={0.66} />
      <Glow texture={t.glow} position={[1.48, 0.26, -1.71]} size={[9.5, 1.25]} opacity={0.52} />
      <Glow texture={t.glow} position={[0.07, 4.65, -1.709]} size={[3.05, 2.64]} opacity={0.38} />
      <BlockInstances items={slats} material={m.graphite} />
      <BlockInstances
        items={Array.from({ length: 6 }, (_, i) => ({
          position: [-0.91 + i * 0.76, 3.03, -1.726] as Vec,
          size: [0.012, 5.44, 0.012] as Vec,
        }))}
        material={m.edge}
        shadow={false}
      />
      <Block
        size={[0.038, 5.51, 0.034]}
        position={[5.39, 2.99, -1.52]}
        material={m.dimLed}
        radius={0.009}
        shadow={false}
      />
      <BlockInstances
        items={Array.from({ length: 18 }, (_, i) => ({
          position: [5.72, 0.72 + i * 0.21, -1.32] as Vec,
          size: [0.24, 0.059, 0.23] as Vec,
        }))}
        material={m.graphite}
      />
      <Block
        size={[2.88, 6.16, 0.26]}
        position={[-4.06, 3.08, -1.72]}
        material={m.column}
        radius={0.025}
      />
      <Block
        size={[0.3, 6.15, 1.42]}
        position={[-5.48, 3.08, -1.02]}
        material={m.column}
        radius={0.032}
      />
      <Block
        size={[0.16, 5.92, 0.91]}
        position={[-2.75, 2.96, -1.28]}
        material={m.shelf}
        radius={0.016}
      />
      <Block
        size={[3.23, 0.44, 1.73]}
        position={[-4.11, 6.14, -0.99]}
        material={m.column}
        radius={0.036}
      />
      {shelfHeights.map((y, i) => (
        <group key={y}>
          <Block
            size={[2.64, 0.11, 1.12]}
            position={[-4.03, y, -1.12]}
            material={m.shelf}
            radius={0.015}
          />
          {i > 0 && (
            <>
              <Block
                size={[2.44, 0.024, 0.028]}
                position={[-4.05, y - 0.073, -0.671]}
                material={m.amber}
                shadow={false}
              />
              <Glow
                texture={t.amber}
                position={[-4.06, y - 0.35, -1.576]}
                size={[3.2, 1.4]}
                opacity={0.75}
              />
            </>
          )}
        </group>
      ))}
      <Block
        size={[2.62, 0.87, 1.03]}
        position={[-4.02, 0.44, -1.1]}
        material={m.graphite}
        radius={0.021}
      />
      {[-4.67, -3.36].map((x) => (
        <group key={x}>
          <Block
            size={[1.24, 0.76, 0.077]}
            position={[x, 0.44, -0.565]}
            material={m.column}
            radius={0.023}
          />
          <Block
            size={[0.2, 0.024, 0.039]}
            position={[x, 0.72, -0.505]}
            material={m.edge}
            radius={0.009}
          />
        </group>
      ))}
      <Books kit={kit} position={[-4.91, 2.1, -0.88]} count={7} />
      <Books kit={kit} position={[-4.09, 3.21, -0.91]} count={7} />
      <Books kit={kit} position={[-4.77, 4.33, -0.93]} count={4} />
      <Books kit={kit} position={[-3.41, 1, -0.92]} count={4} />
      <group position={[-3.78, 4.64, -0.93]}>
        <mesh material={m.brass} castShadow>
          <sphereGeometry args={[0.235, 24, 18]} />
        </mesh>
        <mesh rotation={[0.29, 0.37, -0.28]} material={m.steel}>
          <torusGeometry args={[0.274, 0.017, 8, 40]} />
        </mesh>
        <mesh position={[0, -0.266, 0]} material={m.brass}>
          <cylinderGeometry args={[0.044, 0.17, 0.106, 22]} />
        </mesh>
      </group>
      <Block
        size={[0.32, 0.36, 0.31]}
        position={[-3.46, 2.29, -0.92]}
        material={m.accentLed}
        radius={0.045}
        shadow={false}
      />
      <Glow texture={t.glow} position={[-3.46, 2.29, -0.755]} size={[0.91, 0.91]} opacity={0.48} />
      <Plant kit={kit} position={[-5.2, 5.87, -0.61]} scale={1.37} variant="vines" lite={lite} />
      <Plant kit={kit} position={[-3.38, 4.32, -0.98]} scale={0.68} variant="vines" lite={lite} />
      <mesh position={[0.05, 4.77, -1.481]} material={m.mark}>
        <planeGeometry args={[1.58, 1.26]} />
      </mesh>
      <group position={[4.1, 4.54, -1.482]}>
        <Block size={[1.64, 2.26, 0.17]} material={m.dark} radius={0.032} />
        <Block size={[1.55, 2.17, 0.049]} position={[0, 0, 0.1]} material={m.edge} radius={0.018} />
        <mesh position={[0, 0, 0.13]} material={m.print}>
          <planeGeometry args={[1.44, 2.06]} />
        </mesh>
      </group>
    </>
  );
}

function Platform({ kit }: { kit: Kit }) {
  const { materials: m, textures: t } = kit;
  return (
    <>
      <Glow
        texture={t.shadow}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.47, 0.76]}
        size={[15, 8.8]}
      />
      <Glow
        texture={t.glow}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0.25, -0.45, 3.38]}
        size={[14, 3.5]}
        opacity={0.76}
      />
      <Block
        size={[12.65, 0.37, 6.09]}
        position={[0.4, -0.25, 0.71]}
        material={m.column}
        radius={0.063}
      />
      <Block
        size={[12.57, 0.105, 6.01]}
        position={[0.4, -0.061, 0.71]}
        material={m.floor}
        radius={0.028}
      />
      <BlockInstances
        items={Array.from({ length: 6 }, (_, i) => ({
          position: [-4.81 + i * 2.06, -0.009, 0.71] as Vec,
          size: [0.012, 0.012, 5.91] as Vec,
        }))}
        material={m.graphite}
        shadow={false}
      />
      <Block
        size={[12.45, 0.022, 0.027]}
        position={[0.4, -0.282, 3.762]}
        material={m.edge}
        radius={0.006}
        shadow={false}
      />
      <Block
        size={[12.29, 0.02, 0.04]}
        position={[0.4, -0.416, 3.69]}
        material={m.accentLed}
        radius={0.008}
        shadow={false}
      />
      <Block
        size={[0.036, 0.02, 5.7]}
        position={[6.68, -0.416, 0.65]}
        material={m.accentLed}
        radius={0.007}
        shadow={false}
      />
      <Block
        size={[7.33, 0.036, 3.35]}
        position={[-0.35, 0.029, 1.55]}
        material={m.rug}
        radius={0.018}
      />
      <Glow
        texture={t.shadow}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[-0.62, 0.054, 1.84]}
        size={[3.72, 3.1]}
        opacity={0.82}
      />
      <Glow
        texture={t.shadow}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[2.54, 0.055, 0.74]}
        size={[4.6, 2.3]}
        opacity={0.53}
      />
    </>
  );
}

function Monitor({
  kit,
  position,
  rotation,
  width,
  height,
  view,
  actions,
  animateScreen,
  animateDetails,
}: {
  kit: Kit;
  position: Vec;
  rotation: number;
  width: number;
  height: number;
  view: MonitorView;
  actions: Interactive;
  animateScreen: boolean;
  animateDetails: boolean;
}) {
  const { materials: m, textures: t } = kit;
  const typing = view === "stack" && actions.typing;
  const resolved = actions.preset === "midnight" || actions.preset === "golden" ? "dark" : "light";
  const invalidate = useThree((state) => state.invalidate);
  const [screen] = useState(createMonitorTexture);
  const group = useRef<Group>(null);
  const wash = useRef<MeshBasicMaterial>(null);
  const backlight = useRef<MeshBasicMaterial>(null);
  const elapsed = useRef(view === "work" ? 1.2 : view === "stack" ? 3.8 : 0.4);
  const accum = useRef(0);
  useLayoutEffect(() => {
    paintMonitor(screen, view, typing, resolved, elapsed.current);
    invalidate();
  }, [screen, view, typing, resolved, invalidate]);
  useEffect(() => () => screen.dispose(), [screen]);
  useFrame((_, delta) => {
    const emphasized = actions.hovered === view || actions.focusedMonitor === view;
    const dt = Math.min(delta, 0.05);
    if (group.current && wash.current) {
      const depth = position[2] + (animateDetails && actions.hovered === view ? 0.055 : 0);
      const opacity =
        (resolved === "dark" ? 0.16 : 0.05) + (animateDetails && emphasized ? 0.09 : 0);
      group.current.position.z = MathUtils.damp(group.current.position.z, depth, 10, dt);
      wash.current.opacity = MathUtils.damp(wash.current.opacity, opacity, 10, dt);
      if (Math.abs(group.current.position.z - depth) > 0.001) invalidate();
    }
    if (!animateScreen) return;
    if (backlight.current) {
      const normal = resolved === "dark" ? 0.42 : 0.14;
      const boost = emphasized ? (resolved === "dark" ? 0.12 : 0.055) : 0;
      backlight.current.opacity = MathUtils.damp(backlight.current.opacity, normal + boost, 9, dt);
    }
    const clamped = Math.min(delta, 0.1);
    elapsed.current += clamped * (emphasized ? 1.3 : 1);
    accum.current += clamped;
    if (accum.current < 0.07) return;
    accum.current = 0;
    paintMonitor(screen, view, typing, resolved, elapsed.current);
  });
  return (
    <group
      ref={group}
      position={position}
      rotation={[0, rotation, 0]}
      {...hit(() => actions.onMonitor(view), destinations[view].title, view, actions.onHint)}
    >
      {/* Soft bias backlight behind monitor */}
      <mesh position={[0, 0, -0.18]}>
        <planeGeometry args={[width * 1.9, height * 1.9]} />
        <meshBasicMaterial
          ref={backlight}
          map={t.screenGlow}
          transparent
          opacity={resolved === "dark" ? 0.42 : 0.14}
          toneMapped={false}
          depthWrite={false}
        />
      </mesh>
      <Block
        size={[width, height, 0.15]}
        position={[0, 0, 0]}
        material={m.graphite}
        radius={0.049}
      />
      <Block
        size={[width - 0.04, height - 0.04, 0.035]}
        position={[0, 0, 0.081]}
        material={m.edge}
        radius={0.018}
      />
      <mesh position={[0, 0.015, 0.103]}>
        <planeGeometry args={[width - 0.11, height - 0.122]} />
        <meshBasicMaterial map={screen} toneMapped={false} />
      </mesh>
      {/* Subtle forward screen wash glow */}
      <mesh position={[0, 0.015, 0.115]} raycast={() => undefined}>
        <planeGeometry args={[width + 0.18, height + 0.18]} />
        <meshBasicMaterial
          ref={wash}
          map={t.screenGlow}
          transparent
          opacity={resolved === "dark" ? 0.16 : 0.05}
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <Block
        size={[0.055, 0.01, 0.008]}
        position={[width / 2 - 0.13, -height / 2 + 0.036, 0.107]}
        material={m.dimLed}
        shadow={false}
      />
      <Block
        size={[0.14, 0.53, 0.145]}
        position={[0, -height / 2 - 0.19, -0.073]}
        material={m.graphite}
        radius={0.021}
      />
      <Block
        size={[0.67, 0.056, 0.46]}
        position={[0, -height / 2 - 0.439, 0.031]}
        material={m.graphite}
        radius={0.02}
      />
      {view === "stack" && (
        <group position={[0, height / 2 + 0.038, 0.024]}>
          <Block size={[0.32, 0.115, 0.14]} material={m.dark} radius={0.032} />
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.07]} material={m.steel}>
            <cylinderGeometry args={[0.026, 0.026, 0.02, 14]} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function Keyboard({
  kit,
  actions,
  animated,
}: {
  kit: Kit;
  actions: Interactive;
  animated: boolean;
}) {
  const { materials: m } = kit;
  const keyboard = useRef<Group>(null);
  const mesh = useRef<InstancedMesh>(null);
  const matrix = useRef(new Matrix4());
  const press = useRef(0);
  const keys = useMemo(() => {
    const items: Instance[] = [];
    for (let row = 0; row < 5; row++) {
      const n = row === 4 ? 10 : 15;
      for (let i = 0; i < n; i++) {
        const space = row === 4 && i === 4;
        const x =
          row < 4 ? i * 0.11 - 0.77 : i < 4 ? i * 0.11 - 0.77 : i === 4 ? -0.09 : i * 0.11 - 0.22;
        items.push({
          position: [x, 0.07, row * 0.1 - 0.2],
          size: [space ? 0.54 : 0.093, 0.044, 0.083],
          color: i === 0 || i === 14 ? "#6e5e4d" : row === 0 ? "#71797c" : "#343b3e",
        });
      }
    }
    return items;
  }, []);
  useFrame(({ clock, invalidate }, delta) => {
    if (!mesh.current || !keyboard.current) return;
    const typing = animated && actions.typing;
    const pitch = animated && actions.hovered === "keyboard" ? -0.045 : 0;
    keyboard.current.rotation.x = MathUtils.damp(
      keyboard.current.rotation.x,
      pitch,
      10,
      Math.min(delta, 0.05),
    );
    if (Math.abs(keyboard.current.rotation.x - pitch) > 0.001) invalidate();
    if (!typing && press.current === 0) return;
    const amount = MathUtils.damp(press.current, typing ? 1 : 0, 12, Math.min(delta, 0.05));
    press.current = amount < 0.002 ? 0 : amount;
    const time = clock.elapsedTime * 3.4;
    for (const [
      index,
      {
        position: [x, y, z],
      },
    ] of keys.entries()) {
      const wave = Math.max(0, Math.sin(time - x * 9 - z * 17)) ** 12;
      mesh.current.getMatrixAt(index, matrix.current);
      matrix.current.setPosition(x, y - wave * press.current * 0.021, z);
      mesh.current.setMatrixAt(index, matrix.current);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    if (typing || press.current) invalidate();
  });
  return (
    <group
      ref={keyboard}
      position={[0.55, 2.496, 1.024]}
      rotation={[0, -0.057, 0]}
      {...hit(
        actions.onTyping,
        actions.immersive
          ? "Keyboard · open developer terminal"
          : "Keyboard · toggle coding activity",
        "keyboard",
        actions.onHint,
      )}
    >
      <Block
        size={[1.89, 0.086, 0.59]}
        position={[0, 0.008, 0]}
        material={m.graphite}
        radius={0.035}
      />
      <Block
        size={[1.7, 0.02, 0.48]}
        position={[0, 0.053, 0]}
        material={actions.typing ? m.accentLed : m.dimLed}
        radius={0.012}
        shadow={false}
      />
      <BlockInstances items={keys} material={m.assorted} shadow={false} meshRef={mesh} />
    </group>
  );
}

function Lamp({ kit, actions }: { kit: Kit; actions: Interactive }) {
  const { materials: m, textures: t } = kit;
  const joints: Vec[] = [
    [0, 0.06, 0],
    [-0.07, 1.31, -0.12],
    [-0.99, 2.12, -0.18],
  ];
  return (
    <group
      position={[4.05, 2.47, 0.04]}
      {...hit(
        actions.onLamp,
        actions.lamp ? "Turn desk lamp off" : "Turn desk lamp on",
        "lamp",
        actions.onHint,
      )}
    >
      <mesh position={[0, 0.02, 0]} material={m.graphite} castShadow>
        <cylinderGeometry args={[0.26, 0.29, 0.058, 26]} />
      </mesh>
      <Rod from={joints[0]} to={joints[1]} radius={0.035} material={m.steel} />
      <Rod
        from={[0.076, 0.06, 0.012]}
        to={[0.006, 1.285, -0.09]}
        radius={0.025}
        material={m.graphite}
      />
      <Rod from={joints[1]} to={joints[2]} radius={0.032} material={m.steel} />
      <Rod
        from={[-0.05, 1.235, -0.12]}
        to={[-0.95, 2.045, -0.17]}
        radius={0.023}
        material={m.graphite}
      />
      {joints.slice(1).map((point, i) => (
        <mesh key={i} position={point} material={m.edge}>
          <sphereGeometry args={[0.074, 14, 10]} />
        </mesh>
      ))}
      <group position={[-1.21, 2.08, -0.13]} rotation={[0.15, 0, -0.38]}>
        <mesh position={[0, 0.004, 0]} material={m.graphite} castShadow>
          <sphereGeometry args={[0.41, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>

        <mesh position={[0, -0.008, 0]} material={actions.lamp ? m.amber : m.paper}>
          <cylinderGeometry args={[0.401, 0.388, 0.034, 28]} />
        </mesh>
        {actions.lamp && (
          <Glow
            texture={t.amber}
            position={[0, -0.024, 0.045]}
            rotation={[-Math.PI / 2, 0, 0]}
            size={[1.33, 1.33]}
            opacity={0.38}
          />
        )}
      </group>
    </group>
  );
}

function Tower({ kit, actions, animated }: { kit: Kit; actions: Interactive; animated: boolean }) {
  const { materials: m, textures: t } = kit;
  const fans = useRef<(Group | null)[]>([]);
  const speed = useRef(0);
  useFrame(({ invalidate }, delta) => {
    if (!animated) {
      speed.current = 0;
      return;
    }
    const dt = Math.min(delta, 0.05);
    speed.current = MathUtils.damp(speed.current, actions.tower ? 9 : 0, 3, dt);
    if (speed.current < 0.01 && !actions.tower) {
      speed.current = 0;
      return;
    }
    fans.current.forEach((fan, index) => {
      if (fan) fan.rotation.z += speed.current * dt * (1 + index * 0.13);
    });
    invalidate();
  });
  return (
    <group
      position={[3.38, 1.02, 0.76]}
      {...hit(
        actions.onTower,
        actions.tower ? "Turn tower lighting off" : "Turn tower lighting on",
        "tower",
        actions.onHint,
      )}
    >
      <Block size={[0.93, 1.9, 0.96]} material={m.dark} radius={0.052} />
      <Block size={[0.81, 1.79, 0.072]} position={[0, 0, 0.48]} material={m.edge} radius={0.031} />
      <Block size={[0.73, 1.69, 0.034]} position={[0, 0, 0.525]} material={m.dark} radius={0.025} />
      <Block
        size={[0.032, 1.65, 0.8]}
        position={[0.469, 0, 0]}
        material={m.graphite}
        radius={0.019}
      />
      <Block
        size={[0.015, 0.113, 0.5]}
        position={[0.493, 0.5, 0.07]}
        material={actions.tower ? m.dimLed : m.dark}
        radius={0.008}
      />
      {[-0.49, 0, 0.49].map((y, index) => (
        <group key={y} position={[0, y, 0.554]}>
          <mesh material={m.graphite} rotation={fanRotation}>
            <cylinderGeometry args={[0.215, 0.215, 0.035, 24]} />
          </mesh>
          <mesh position={[0, 0, 0.031]} material={actions.tower ? m.accentLed : m.edge}>
            <torusGeometry args={[0.194, 0.013, 9, 32]} />
          </mesh>
          <mesh position={[0, 0, 0.032]} material={m.steel}>
            <sphereGeometry args={[0.05, 12, 8]} />
          </mesh>
          <group
            ref={(fan) => {
              fans.current[index] = fan;
            }}
          >
            {Array.from({ length: 7 }, (_, i) => (
              <group key={i} rotation={[0, 0, (i * Math.PI * 2) / 7]}>
                <Block
                  size={[0.054, 0.117, 0.015]}
                  position={[0.023, 0.101, 0.03]}
                  rotation={[0, 0, -0.3]}
                  material={m.edge}
                  radius={0.012}
                  shadow={false}
                />
              </group>
            ))}
          </group>
          {actions.tower && (
            <Glow texture={t.glow} size={[0.63, 0.63]} position={[0, 0, 0.055]} opacity={0.43} />
          )}
        </group>
      ))}
      <Block
        size={[0.13, 0.021, 0.098]}
        position={[0.28, 0.934, 0.24]}
        material={actions.tower ? m.accentLed : m.edge}
        radius={0.009}
        shadow={false}
      />
    </group>
  );
}

const fanRotation = new Euler(Math.PI / 2, 0, 0);

function MugSteam({ kit }: { kit: Kit }) {
  const wisps = useRef<(Group | null)[]>([]);
  const materials = useRef<(MeshBasicMaterial | null)[]>([]);
  useFrame(({ clock }) => {
    wisps.current.forEach((wisp, index) => {
      const material = materials.current[index];
      if (!wisp || !material) return;
      const phase = (clock.elapsedTime * 0.39 + index / 4) % 1;
      wisp.position.set(
        Math.sin(phase * 4 + index) * (0.028 + phase * 0.05),
        0.29 + phase * 0.47,
        0,
      );
      wisp.rotation.z = 0.3 * Math.sin(phase * 4 + index);
      wisp.scale.setScalar(0.65 + phase * 0.9);
      material.opacity = Math.sin(Math.PI * phase) * 0.22;
    });
  });
  return Array.from({ length: 4 }, (_, index) => (
    <group
      key={index}
      ref={(node) => {
        wisps.current[index] = node;
      }}
    >
      <mesh raycast={() => undefined}>
        <planeGeometry args={[0.14, 0.34]} />
        <meshBasicMaterial
          ref={(material) => {
            materials.current[index] = material;
          }}
          map={kit.textures.glow}
          color="#c6d1dc"
          transparent
          opacity={0}
          depthWrite={false}
          side={DoubleSide}
        />
      </mesh>
    </group>
  ));
}

function chairPanel(width: number, height: number, depth: number, inset = false) {
  const shape = new Shape();
  const x = width / 2;
  const y = height / 2;
  shape.moveTo(-x * 0.72, -y);
  shape.bezierCurveTo(-x * 1.01, -y * 0.9, -x * 0.9, -y * 0.25, -x * 0.98, y * 0.53);
  shape.bezierCurveTo(-x * 1.06, y * 0.88, -x * 0.72, y, -x * 0.42, y);
  shape.lineTo(x * 0.42, y);
  shape.bezierCurveTo(x * 0.72, y, x * 1.06, y * 0.88, x * 0.98, y * 0.53);
  shape.bezierCurveTo(x * 0.9, -y * 0.25, x * 1.01, -y * 0.9, x * 0.72, -y);
  shape.quadraticCurveTo(0, -y * 1.11, -x * 0.72, -y);
  const bevel = inset ? 0.025 : 0.075;
  return new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 15,
  });
}

function Chair({ kit }: { kit: Kit }) {
  const { materials: m } = kit;
  const geometry = useMemo(
    () => ({
      back: chairPanel(1.49, 1.72, 0.12),
      inner: chairPanel(1.28, 1.53, 0.065, true),
      seat: chairPanel(1.39, 1.19, 0.135),
      head: chairPanel(0.91, 0.43, 0.09, true),
    }),
    [],
  );
  useEffect(() => () => Object.values(geometry).forEach((item) => item.dispose()), [geometry]);
  return (
    <group position={[-0.91, 0.07, 1.97]} rotation={[0, 0.31, 0]} scale={1.13}>
      <mesh position={[0, 0.56, 0]} material={m.steel} castShadow>
        <cylinderGeometry args={[0.104, 0.133, 0.78, 18]} />
      </mesh>
      <mesh position={[0, 0.47, 0]} material={m.dark}>
        <cylinderGeometry args={[0.14, 0.157, 0.41, 18]} />
      </mesh>
      {Array.from({ length: 5 }, (_, i) => (
        <group key={i} rotation={[0, (i * Math.PI * 2) / 5, 0]}>
          <Block
            size={[0.17, 0.13, 0.91]}
            position={[0, 0.23, 0.46]}
            rotation={[0.08, 0, 0]}
            material={m.graphite}
            radius={0.045}
          />
          <Rod from={[0, 0.233, 0.89]} to={[0, 0.134, 0.89]} radius={0.043} material={m.steel} />
          {[-0.07, 0.07].map((x) => (
            <mesh
              key={x}
              position={[x, 0.106, 0.9]}
              material={m.rubber}
              rotation={[0, 0, Math.PI / 2]}
              castShadow
            >
              <cylinderGeometry args={[0.102, 0.102, 0.073, 16]} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh
        position={[0, 1.1, -0.15]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={geometry.seat}
        material={m.cloth}
        castShadow
        receiveShadow
      />
      <Block
        size={[1.25, 0.21, 0.93]}
        position={[0, 0.99, -0.12]}
        material={m.graphite}
        radius={0.085}
      />
      <group position={[0, 2.0, 0.59]} rotation={[0.18, 0, 0]}>
        <mesh geometry={geometry.back} material={m.edge} castShadow receiveShadow />
        <mesh
          position={[0, 0, 0.132]}
          geometry={geometry.inner}
          material={m.mesh}
          castShadow
          receiveShadow
        />
        <Rod
          from={[-0.44, -0.61, 0.19]}
          to={[0, -0.26, 0.235]}
          radius={0.059}
          material={m.graphite}
        />
        <Rod
          from={[0.44, -0.61, 0.19]}
          to={[0, -0.26, 0.235]}
          radius={0.059}
          material={m.graphite}
        />
        <Block
          size={[0.23, 0.98, 0.14]}
          position={[0, -0.16, 0.215]}
          rotation={[0.11, 0, 0]}
          material={m.graphite}
          radius={0.054}
        />
        <Block
          size={[0.45, 0.2, 0.112]}
          position={[0, -0.47, 0.25]}
          material={m.edge}
          radius={0.047}
        />
        <Rod from={[-0.25, 0.7, 0.12]} to={[-0.24, 1.12, 0.11]} radius={0.045} material={m.edge} />
        <Rod from={[0.25, 0.7, 0.12]} to={[0.24, 1.12, 0.11]} radius={0.045} material={m.edge} />
        <mesh
          position={[0, 1.14, 0.08]}
          rotation={[-0.13, 0, 0]}
          geometry={geometry.head}
          material={m.cloth}
          castShadow
        />
      </group>
      {[-1, 1].map((side) => (
        <group key={side}>
          <Rod
            from={[side * 0.56, 1.015, 0.16]}
            to={[side * 0.88, 1.36, 0.06]}
            radius={0.057}
            material={m.graphite}
          />
          <Block
            size={[0.147, 0.29, 0.17]}
            position={[side * 0.89, 1.41, 0.06]}
            material={m.edge}
            radius={0.038}
          />
          <Block
            size={[0.24, 0.099, 0.65]}
            position={[side * 0.89, 1.581, -0.076]}
            material={m.cloth}
            radius={0.045}
          />
        </group>
      ))}
    </group>
  );
}

function NearfieldSpeaker({
  kit,
  position,
  rotation,
}: {
  kit: Kit;
  position: Vec;
  rotation: number;
}) {
  const { materials: m } = kit;
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <Block
        size={[0.39, 0.66, 0.32]}
        position={[0, 0.34, 0]}
        material={m.graphite}
        radius={0.045}
      />
      <Block
        size={[0.34, 0.58, 0.018]}
        position={[0, 0.34, 0.163]}
        material={m.edge}
        radius={0.04}
      />
      {[
        { y: 0.25, r: 0.122 },
        { y: 0.49, r: 0.066 },
      ].map(({ y, r }) => (
        <group key={y} position={[0, y, 0.177]}>
          <mesh material={m.rubber}>
            <circleGeometry args={[r, 26]} />
          </mesh>
          <mesh position={[0, 0, 0.012]} material={m.steel}>
            <torusGeometry args={[r * 0.83, 0.012, 8, 25]} />
          </mesh>
          <mesh position={[0, 0, 0.022]} scale={[1, 1, 0.47]} material={m.graphite}>
            <sphereGeometry args={[r * 0.53, 14, 10]} />
          </mesh>
        </group>
      ))}
      <Block
        size={[0.016, 0.012, 0.01]}
        position={[-0.11, 0.11, 0.178]}
        material={m.dimLed}
        shadow={false}
      />
    </group>
  );
}

function DeskCables({ kit }: { kit: Kit }) {
  const geometry = useMemo(
    () =>
      [-1.32, 0.66, 2.63].map(
        (x) =>
          new TubeGeometry(
            new CatmullRomCurve3([
              new Vector3(x, 3.19, -0.11),
              new Vector3(x + 0.04, 2.77, -0.23),
              new Vector3(x + 0.2, 2.5, -0.39),
              new Vector3(1.86, 2.47, -0.42),
            ]),
            17,
            0.015,
            5,
            false,
          ),
      ),
    [],
  );
  useEffect(() => () => geometry.forEach((mesh) => mesh.dispose()), [geometry]);
  return geometry.map((mesh) => (
    <mesh key={mesh.uuid} geometry={mesh} material={kit.materials.rubber} />
  ));
}

function Desk({
  kit,
  actions,
  lite,
  animateScreens,
  animateDetails,
}: {
  kit: Kit;
  actions: Interactive;
  lite: boolean;
  animateScreens: boolean;
  animateDetails: boolean;
}) {
  const { materials: m, textures: t } = kit;
  return (
    <>
      <Block
        size={[7.4, 0.205, 2.04]}
        position={[0.89, 2.38, 0.48]}
        material={m.desk}
        radius={0.045}
      />
      <Block
        size={[7.13, 0.08, 0.21]}
        position={[0.89, 2.234, 0.23]}
        material={m.graphite}
        radius={0.02}
      />
      {[-2.31, 4.09].map((x) => (
        <group key={x}>
          <Block
            size={[0.22, 2.22, 0.25]}
            position={[x, 1.14, 0.44]}
            material={m.graphite}
            radius={0.025}
          />
          <Block
            size={[0.34, 0.115, 1.73]}
            position={[x, 0.086, 0.52]}
            material={m.graphite}
            radius={0.028}
          />
          <Block
            size={[0.21, 0.029, 0.27]}
            position={[x, 0.025, 1.21]}
            material={m.rubber}
            radius={0.008}
          />
        </group>
      ))}
      <Glow
        texture={t.amber}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[2.72, 2.487, 0.49]}
        size={[2.9, 1.7]}
        opacity={actions.lamp ? 0.29 : 0}
      />
      <Monitor
        kit={kit}
        actions={actions}
        view="work"
        position={[-1.32, 3.69, 0.18]}
        rotation={0.2}
        width={1.78}
        height={1.5}
        animateScreen={animateScreens}
        animateDetails={animateDetails}
      />
      <Monitor
        kit={kit}
        actions={actions}
        view="stack"
        position={[0.66, 3.76, 0.11]}
        rotation={-0.035}
        width={2.22}
        height={1.68}
        animateScreen={animateScreens}
        animateDetails={animateDetails}
      />
      <Monitor
        kit={kit}
        actions={actions}
        view="about"
        position={[2.63, 3.65, 0.16]}
        rotation={-0.27}
        width={1.7}
        height={1.42}
        animateScreen={animateScreens}
        animateDetails={animateDetails}
      />
      <Block
        size={[2.99, 0.025, 0.81]}
        position={[0.93, 2.489, 0.99]}
        material={m.rug}
        radius={0.012}
      />
      <NearfieldSpeaker kit={kit} position={[-2.3, 2.486, 0.28]} rotation={0.19} />
      <NearfieldSpeaker kit={kit} position={[3.56, 2.486, 0.12]} rotation={-0.16} />
      {!lite && <DeskCables kit={kit} />}
      <Keyboard kit={kit} actions={actions} animated={animateDetails} />
      <mesh position={[1.89, 2.546, 1.01]} scale={[0.15, 0.08, 0.219]} material={m.dark} castShadow>
        <sphereGeometry args={[1, 22, 15, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <Block
        size={[0.027, 0.015, 0.065]}
        position={[1.89, 2.621, 0.977]}
        material={m.edge}
        radius={0.006}
      />
      <Block
        size={[0.012, 0.009, 0.117]}
        position={[1.89, 2.616, 1.03]}
        material={m.edge}
        radius={0.002}
        shadow={false}
      />
      <Block
        size={[0.079, 0.015, 0.035]}
        position={[2.01, 2.565, 1.04]}
        material={m.graphite}
        radius={0.006}
        shadow={false}
      />
      <Lamp kit={kit} actions={actions} />
      <Tower kit={kit} actions={actions} animated={animateDetails} />
      <group position={[2.59, 2.49, 0.97]}>
        {animateScreens && <MugSteam kit={kit} />}
        <mesh position={[0, 0.15, 0]} material={m.graphite} castShadow>
          <cylinderGeometry args={[0.128, 0.111, 0.3, 20, 1, true]} />
        </mesh>
        <mesh position={[0, 0.248, 0]} material={m.rubber}>
          <cylinderGeometry args={[0.116, 0.116, 0.012, 18]} />
        </mesh>
        <mesh position={[0.12, 0.17, 0]} material={m.graphite}>
          <torusGeometry args={[0.079, 0.018, 10, 21]} />
        </mesh>
      </group>
      <group position={[3.32, 2.51, 0.59]}>
        <Block
          size={[0.36, 0.05, 0.25]}
          position={[0, 0.026, 0]}
          material={m.graphite}
          radius={0.022}
        />
        <Rod from={[0, 0.04, -0.047]} to={[0, 0.63, -0.047]} radius={0.024} material={m.steel} />
        <mesh position={[0, 0.427, 0.035]} material={m.graphite}>
          <torusGeometry args={[0.239, 0.041, 10, 24, Math.PI * 1.16]} />
        </mesh>
        {[-0.222, 0.222].map((x) => (
          <mesh
            key={x}
            position={[x, 0.344, 0.035]}
            scale={[0.57, 1, 1.05]}
            material={m.rubber}
            castShadow
          >
            <sphereGeometry args={[0.126, 16, 13]} />
          </mesh>
        ))}
      </group>
      <Plant kit={kit} position={[4.28, 2.49, 0.54]} scale={0.62} variant="grass" lite={lite} />
      <Plant kit={kit} position={[5.32, 0.01, 1.75]} scale={1.37} lite={lite} />
      <Block
        size={[0.24, 0.34, 0.22]}
        material={m.amber}
        position={[-0.48, 2.675, 0.65]}
        radius={0.092}
        shadow={false}
      />
      <Glow texture={t.amber} size={[0.87, 0.87]} position={[-0.48, 2.675, 0.78]} opacity={0.43} />
      <Block
        size={[0.61, 0.055, 0.35]}
        material={m.paper}
        position={[-1.83, 2.49, 0.9]}
        radius={0.012}
      />
      <Block
        size={[0.63, 0.02, 0.36]}
        material={m.dark}
        position={[-1.83, 2.529, 0.9]}
        radius={0.009}
      />
    </>
  );
}

function StudioDust({
  lite,
  preset,
  reducedMotion,
}: {
  lite: boolean;
  preset: LightingPreset;
  reducedMotion: boolean;
}) {
  const pointsRef = useRef<Points>(null);
  const count = lite ? 36 : 92;
  const dark = preset === "midnight" || preset === "golden";

  const { geometry, speeds, seeds } = useMemo(() => {
    const rand = randomSequence(719);
    const positions = new Float32Array(count * 3);
    const s = new Float32Array(count);
    const ph = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * 11.5;
      positions[i * 3 + 1] = 0.6 + rand() * 5.6;
      positions[i * 3 + 2] = -0.8 + rand() * 5.2;
      s[i] = 0.08 + rand() * 0.16;
      ph[i] = rand() * Math.PI * 2;
    }
    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(positions, 3));
    return { geometry: geo, speeds: s, seeds: ph };
  }, [count]);

  const sprite = useMemo(() => lightTexture("255,222,175"), []);

  useEffect(
    () => () => {
      geometry.dispose();
      sprite.dispose();
    },
    [geometry, sprite],
  );

  useFrame(({ clock }, delta) => {
    if (reducedMotion || !pointsRef.current) return;
    const attr = pointsRef.current.geometry.getAttribute("position") as BufferAttribute;
    const array = attr.array as Float32Array;
    const t = clock.elapsedTime;
    const step = Math.min(delta, 0.06);
    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      array[idx] += Math.sin(t * 0.35 + seeds[i]) * step * 0.08;
      array[idx + 1] += speeds[i] * step;
      array[idx + 2] += Math.cos(t * 0.28 + seeds[i] * 1.3) * step * 0.06;
      if (array[idx + 1] > 6.3) array[idx + 1] = 0.55;
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} geometry={geometry} raycast={() => undefined}>
      <pointsMaterial
        map={sprite}
        color={dark ? "#f5d4a0" : "#c79f68"}
        size={lite ? 0.16 : 0.14}
        transparent
        opacity={dark ? 0.62 : 0.3}
        depthWrite={false}
        blending={dark ? AdditiveBlending : undefined}
        sizeAttenuation
      />
    </points>
  );
}

export function Workspace({
  lite,
  low,
  performanceMode,
  reducedMotion,
  ...actions
}: Interactive & {
  lite: boolean;
  low: boolean;
  performanceMode: boolean;
  reducedMotion: boolean;
}) {
  const [kit] = useState(createMaterials);
  const furniture = useRef<Group>(null);
  const animateScreens = !reducedMotion && !performanceMode && !lite;
  const animateDetails = !reducedMotion && !performanceMode && !low;

  useEffect(() => {
    return () => {
      Object.values(kit.materials).forEach((item) => item.dispose());
      Object.values(kit.textures).forEach((item) => item.dispose());
    };
  }, [kit]);

  return (
    <>
      <group ref={furniture}>
        <Platform kit={kit} />
        <Wall kit={kit} lite={lite} />
        <Desk
          kit={kit}
          actions={actions}
          lite={lite}
          animateScreens={animateScreens}
          animateDetails={animateDetails}
        />
        <Chair kit={kit} />
        {!performanceMode && (
          <StudioDust lite={lite} preset={actions.preset} reducedMotion={reducedMotion} />
        )}
        {actions.typing && (
          <mesh position={[0.54, 2.574, 1.32]}>
            <boxGeometry args={[0.59, 0.018, 0.026]} />
            <primitive object={kit.materials.accentLed} attach="material" />
          </mesh>
        )}
      </group>
      <StudioLighting
        kit={kit}
        furniture={furniture}
        preset={actions.preset}
        lite={lite}
        performanceMode={performanceMode}
        reducedMotion={reducedMotion}
        tower={actions.tower}
        lamp={actions.lamp}
        hovered={animateDetails ? actions.hovered : undefined}
      />
    </>
  );
}
