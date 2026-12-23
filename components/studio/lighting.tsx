import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import {
  Color,
  Vector3,
  DirectionalLight,
  Group,
  HemisphereLight,
  Light,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
} from "three";
import { lightingPresets, type LightingPreset } from "@/lib/studio";
import type { Kit, StudioHover } from "./set";

// Each row is [sRGB light color, intensity] in sunrise, daylight, golden-hour and midnight order.
const lights = {
  sky: [
    ["#e2e9eb", 1.42],
    ["#edf3f6", 1.88],
    ["#dce2e6", 1.18],
    ["#c6d5de", 0.85],
  ],
  key: [
    ["#ffe2b8", 3.6],
    ["#fff5e4", 3.45],
    ["#ffc384", 3.9],
    ["#fae9d2", 2.25],
  ],
  rim: [
    ["#c8dbe9", 1.25],
    ["#ddeaf2", 0.98],
    ["#a2bdd2", 1.6],
    ["#b6cce4", 1.78],
  ],
  wall: [
    ["#ffdca8", 1.75],
    ["#f6e3c6", 0.85],
    ["#efb170", 3.55],
    ["#eeb46b", 7.8],
  ],
  side: [
    ["#c5d5dd", 1.1],
    ["#d2e0e7", 0.5],
    ["#b6c0c9", 2],
    ["#a6bccb", 3.1],
  ],
  shelfUpper: [
    ["#ffd4a0", 1.2],
    ["#ffdfb3", 0.6],
    ["#fbc28d", 2.3],
    ["#ffc389", 3.8],
  ],
  shelfLower: [
    ["#ffd4a0", 1.1],
    ["#ffdfb3", 0.5],
    ["#fbc28d", 2.1],
    ["#ffc389", 3.3],
  ],
  tower: [
    ["#ecca99", 0.7],
    ["#dfc7a8", 0.3],
    ["#eda45e", 1.3],
    ["#e9ae67", 2.6],
  ],
  lamp: [
    ["#ffe0b8", 5.4],
    ["#ffe6c4", 4.8],
    ["#ffd097", 7],
    ["#ffd09b", 9.3],
  ],
} as const;

const environments = [
  {
    ground: "#aa9580",
    material: 0.73,
    shadow: 0.82,
    reflection: 0.43,
    led: 0.24,
    key: [-6, 6.4, 6.8],
  },
  {
    ground: "#b5a894",
    material: 1,
    shadow: 0.7,
    reflection: 0.53,
    led: 0.1,
    key: [-4.3, 8.4, 7.2],
  },
  {
    ground: "#8b725e",
    material: 0.36,
    shadow: 0.91,
    reflection: 0.47,
    led: 0.35,
    key: [3.7, 5.8, 6.8],
  },
  {
    ground: "#584d41",
    material: 0,
    shadow: 0.98,
    reflection: 0.3,
    led: 0.75,
    key: [-4.3, 8.4, 7.2],
  },
].map((environment) => ({
  ...environment,
  ground: new Color(environment.ground),
  key: new Vector3(...environment.key),
}));

const daylightMaterials = {
  wall: "#d8ccbc",
  column: "#b1aaa1",
  floor: "#bfb7a9",
  graphite: "#686d70",
  edge: "#a2a6a7",
  steel: "#c3c5c5",
  desk: "#d6ac81",
  shelf: "#af8c6b",
  rug: "#a3a099",
  accentLed: "#b8a17b",
  dimLed: "#8d7960",
  amber: "#dcb992",
  mark: "#85715b",
  print: "#eee5d8",
} satisfies Partial<Record<keyof Kit["materials"], string>>;

const duration = 720;

export function StudioLighting({
  kit,
  furniture,
  preset,
  lite,
  performanceMode,
  reducedMotion,
  tower,
  lamp,
  hovered,
}: {
  kit: Kit;
  furniture: RefObject<Group | null>;
  preset: LightingPreset;
  lite: boolean;
  performanceMode: boolean;
  reducedMotion: boolean;
  tower: boolean;
  lamp: boolean;
  hovered?: StudioHover;
}) {
  const rig = useRef<Group>(null);
  const { gl, scene, invalidate } = useThree();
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
      Object.entries(lights).map(([name, values]) => ({
        name,
        values: values.map(([color, intensity]) => ({ color: new Color(color), intensity })),
      })),
    [],
  );
  const blend = useRef({
    rendered: [0, 0, 0, 1],
    from: [0, 0, 0, 1],
    to: -1,
    start: 0,
    duration: 0,
  });
  const live = useRef<{
    sources: Array<{ light: Light; config: (typeof lighting)[number] }>;
    glows: MeshBasicMaterial[];
    sky: HemisphereLight;
    key: DirectionalLight;
  } | null>(null);
  const accent = useRef({ lamp: 0, tower: 0 });

  const paint = useCallback(
    (settled: boolean) => {
      const nodes = live.current;
      if (!nodes) return;
      const { sources, glows, sky, key } = nodes;
      const weights = blend.current.rendered;
      const mix = (read: (index: number) => number) =>
        weights.reduce((sum, weight, index) => sum + weight * read(index), 0);
      const shade = (color: Color, read: (index: number) => Color) =>
        color.setRGB(
          mix((i) => read(i).r),
          mix((i) => read(i).g),
          mix((i) => read(i).b),
        );
      for (const { light, config } of sources) {
        const active = config.name === "tower" ? tower : config.name === "lamp" ? lamp : true;
        shade(light.color, (i) => config.values[i].color);
        const fill = lite && config.name === "sky" ? 0.17 : 0;
        light.intensity = active ? mix((i) => config.values[i].intensity) + fill : 0;
        if (config.name === "lamp") light.intensity += accent.current.lamp;
        if (config.name === "tower") light.intensity += accent.current.tower;
      }
      shade(sky.groundColor, (i) => environments[i].ground);
      key.shadow.intensity = mix((i) => environments[i].shadow);
      // Keep the existing shadow texture during the blend. Reproject it once when the light settles.
      if (settled && !key.position.equals(environments[blend.current.to].key)) {
        key.position.copy(environments[blend.current.to].key);
        key.shadow.needsUpdate = true;
        Object.assign(gl.shadowMap, { needsUpdate: true });
      }
      Object.assign(scene, { environmentIntensity: mix((i) => environments[i].reflection) });
      const daylight = mix((i) => environments[i].material);
      for (const { material, dark, light } of materials) {
        material.color.lerpColors(dark, light, daylight);
      }
      Object.assign(kit.materials.steel, { roughness: MathUtils.lerp(0.36, 0.48, daylight) });
      const emissive = mix((i) => environments[i].led);
      for (const material of glows) {
        material.opacity = material.userData.studioOpacity * emissive;
      }
    },
    [gl, kit.materials.steel, lamp, lite, materials, scene, tower],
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
    const motion = blend.current;
    const next = lightingPresets.indexOf(preset);
    if (motion.to < 0 || reducedMotion || performanceMode) {
      motion.to = next;
      motion.rendered = lightingPresets.map((_, i) => Number(i === next));
      motion.duration = 0;
    } else if (motion.to !== next) {
      motion.from = [...motion.rendered];
      motion.to = next;
      motion.duration = lite ? 480 : duration;
      motion.start = performance.now();
    }
    paint(!motion.duration);
    invalidate();
  }, [preset, reducedMotion, performanceMode, lite, invalidate, paint]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const previous = accent.current;
    const lampGlow = hovered === "lamp" ? 1.05 : 0;
    const towerGlow = hovered === "tower" ? 0.68 + Math.sin(clock.elapsedTime * 5) * 0.18 : 0;
    const moving =
      Math.abs(previous.lamp - lampGlow) + Math.abs(previous.tower - towerGlow) > 0.003;
    if (moving) {
      previous.lamp = MathUtils.damp(previous.lamp, lampGlow, 9, dt);
      previous.tower = MathUtils.damp(previous.tower, towerGlow, 9, dt);
    }
    const motion = blend.current;
    if (!motion.duration) {
      if (moving) {
        paint(true);
        invalidate();
      }
      return;
    }
    const progress = Math.min(1, (performance.now() - motion.start) / motion.duration);
    const eased = MathUtils.smoothstep(progress, 0, 1);
    motion.rendered.forEach((_, index) => {
      motion.rendered[index] = MathUtils.lerp(
        motion.from[index],
        Number(index === motion.to),
        eased,
      );
    });
    paint(progress === 1);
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
