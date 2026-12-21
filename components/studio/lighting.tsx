import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import {
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Light,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
} from "three";
import { useTheme } from "../theme";
import type { Kit } from "./set";

const lights = {
  sky: { dark: ["#c6d1e6", 0.85], light: ["#e6efff", 1.75] },
  key: { dark: ["#fff0dc", 2.73], light: ["#fff3dc", 3.22] },
  rim: { dark: ["#afc1e7", 1.44], light: ["#cedceb", 0.86] },
  wall: { dark: ["#ae90e5", 13.5], light: ["#c8b4e4", 0.9] },
  side: { dark: ["#9a91d9", 6.5], light: ["#c8d7ee", 0.7] },
  shelfUpper: { dark: ["#ffbb74", 5.3], light: ["#ffdfb3", 0.8] },
  shelfLower: { dark: ["#ffc18b", 4.4], light: ["#ffdfb3", 0.65] },
  tower: { dark: ["#a25aff", 3.9], light: ["#8966c9", 0.42] },
  lamp: { dark: ["#ffd09b", 10], light: ["#ffe3bf", 5.5] },
} as const;

const daylightMaterials = {
  wall: "#d9ccbc",
  column: "#b3a9a3",
  floor: "#bcb4a8",
  graphite: "#65656b",
  edge: "#9e9ca7",
  steel: "#bdbec8",
  desk: "#d4aa80",
  shelf: "#ae8565",
  rug: "#a19a9a",
  violet: "#9984b3",
  dimViolet: "#82718f",
  amber: "#dcb992",
  mark: "#8983a2",
  print: "#f7e9d9",
} satisfies Partial<Record<keyof Kit["materials"], string>>;

const ground = { dark: new Color("#654c49"), light: new Color("#b0a28f") };
const duration = 720;

export function StudioLighting({
  kit,
  furniture,
  lite,
  performanceMode,
  reducedMotion,
  tower,
  lamp,
}: {
  kit: Kit;
  furniture: RefObject<Group | null>;
  lite: boolean;
  performanceMode: boolean;
  reducedMotion: boolean;
  tower: boolean;
  lamp: boolean;
}) {
  const { resolved } = useTheme();
  const rig = useRef<Group>(null);
  const { scene, invalidate } = useThree();
  const materials = useMemo(
    () =>
      Object.entries(daylightMaterials).map(([name, color]) => {
        const material = kit.materials[name as keyof typeof daylightMaterials];
        return { material, dark: material.color.clone(), light: new Color(color) };
      }),
    [kit],
  );
  const lighting = useMemo(
    () =>
      Object.entries(lights).map(([name, { dark, light }]) => ({
        name,
        from: new Color(dark[0]),
        to: new Color(light[0]),
        night: dark[1],
        day: light[1],
      })),
    [],
  );
  const transition = useRef({
    rendered: 0,
    from: 0,
    to: 0,
    start: 0,
    duration: 0,
    initialized: false,
  });
  const live = useRef<{
    sources: Array<{ light: Light; config: (typeof lighting)[number] }>;
    glows: MeshBasicMaterial[];
    sky: HemisphereLight;
    key: DirectionalLight;
  } | null>(null);

  const paint = useCallback(
    (amount: number) => {
      const nodes = live.current;
      if (!nodes) return;
      const { sources, glows, sky, key } = nodes;
      for (const { light, config } of sources) {
        const active = config.name === "tower" ? tower : config.name === "lamp" ? lamp : true;
        light.color.lerpColors(config.from, config.to, amount);
        const night = config.night + (lite && config.name === "sky" ? 0.17 : 0);
        light.intensity = active ? MathUtils.lerp(night, config.day, amount) : 0;
      }
      sky.groundColor.lerpColors(ground.dark, ground.light, amount);
      key.shadow.intensity = MathUtils.lerp(1, 0.74, amount);
      Object.assign(scene, { environmentIntensity: MathUtils.lerp(0.31, 0.51, amount) });
      for (const { material, dark, light } of materials) {
        material.color.lerpColors(dark, light, amount);
      }
      Object.assign(kit.materials.steel, { roughness: MathUtils.lerp(0.32, 0.47, amount) });
      for (const material of glows) {
        material.opacity = material.userData.studioOpacity * MathUtils.lerp(1, 0.16, amount);
      }
    },
    [kit.materials.steel, lamp, lite, materials, scene, tower],
  );

  useLayoutEffect(() => {
    const root = rig.current;
    if (!root) return;
    const glows: MeshBasicMaterial[] = [];
    furniture.current?.traverse((object) => {
      if (!(object instanceof Mesh) || !(object.material instanceof MeshBasicMaterial)) return;
      const material = object.material;
      if (material.map !== kit.textures.glow && material.map !== kit.textures.amber) return;
      material.userData.studioOpacity ??= material.opacity;
      glows.push(material);
    });
    live.current = {
      sources: lighting.map((config) => ({
        config,
        light: root.getObjectByName(config.name) as Light,
      })),
      glows,
      sky: root.getObjectByName("sky") as HemisphereLight,
      key: root.getObjectByName("key") as DirectionalLight,
    };
  }, [furniture, kit, lamp, tower, lighting]);

  useLayoutEffect(() => {
    const motion = transition.current;
    const next = resolved === "light" ? 1 : 0;
    if (!motion.initialized || reducedMotion || performanceMode) {
      motion.initialized = true;
      motion.rendered = motion.to = next;
      motion.duration = 0;
    } else if (motion.to !== next) {
      motion.from = motion.rendered;
      motion.to = next;
      motion.duration = lite ? 480 : duration;
      motion.start = performance.now();
    }
    paint(motion.rendered);
    invalidate();
  }, [resolved, reducedMotion, performanceMode, lite, invalidate, paint]);

  useFrame(() => {
    const motion = transition.current;
    if (!motion.duration) return;
    const progress = Math.min(1, (performance.now() - motion.start) / motion.duration);
    motion.rendered = MathUtils.lerp(motion.from, motion.to, MathUtils.smoothstep(progress, 0, 1));
    paint(motion.rendered);
    if (progress === 1) motion.duration = 0;
    else invalidate();
  });

  return (
    <group ref={rig}>
      <hemisphereLight name="sky" />
      <directionalLight
        name="key"
        position={[-4.3, 8.4, 7.2]}
        castShadow={!lite}
        shadow-mapSize={[2048, 2048]}
        shadow-radius={2.4}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={7}
        shadow-camera-bottom={-6}
        shadow-normalBias={0.025}
        shadow-bias={-0.0012}
      />
      <directionalLight name="rim" position={[7.2, 5.65, -0.5]} />
      <pointLight name="wall" position={[1.65, 5.55, -0.95]} distance={8} />
      <pointLight name="side" position={[5.15, 2.28, -0.82]} distance={6} />
      <pointLight name="shelfUpper" position={[-4.1, 3.92, -0.24]} distance={3.6} />
      <pointLight name="shelfLower" position={[-4.1, 1.84, -0.32]} distance={3.2} />
      <pointLight name="tower" position={[3.61, 0.83, 1.39]} distance={3} />
      <pointLight name="lamp" position={[2.89, 4.37, 0.06]} distance={3.15} />
    </group>
  );
}
