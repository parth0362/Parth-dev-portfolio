"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, type ReactNode } from "react";
import {
  CanvasTexture,
  ExtrudeGeometry,
  MathUtils,
  PMREMGenerator,
  Shape,
  Vector2,
  type Group,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { ArchitectureScene } from "./architecture-scene";
import { AboutGlobe } from "./about-globe";

import { useTheme } from "./theme";

type Scene = "education" | "contact" | "architecture" | "globe";

const lighting = {
  dark: {
    ambient: "#bdc9cb",
    key: "#ffe3b9",
    rim: "#a7c7dd",
    bounce: "#e5a968",
    fill: 1.35,
    rimPower: 2.55,
  },
  light: {
    ambient: "#dce8ec",
    key: "#fff2dc",
    rim: "#d4e3ec",
    bounce: "#ead1a9",
    fill: 1.8,
    rimPower: 1.5,
  },
};

function Metal({ color, roughness = 0.28 }: { color: string; roughness?: number }) {
  return <meshStandardMaterial color={color} metalness={0.68} roughness={roughness} />;
}

function Bevel({
  size,
  color,
  position,
  radius = 0.12,
}: {
  size: [number, number, number];
  position?: [number, number, number];
  color: string;
  radius?: number;
}) {
  const [x, y, z] = size;
  const geometry = useMemo(() => new RoundedBoxGeometry(x, y, z, 3, radius), [x, y, z, radius]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh position={position} geometry={geometry}>
      <Metal color={color} />
    </mesh>
  );
}

function Axis({
  children,
  rest = [0, 0, 0],
}: {
  children: ReactNode;
  rest?: [number, number, number];
}) {
  const group = useRef<Group>(null);
  const target = useRef(new Vector2());
  const { gl, invalidate } = useThree();
  useEffect(() => {
    const canvas = gl.domElement;
    const motion = matchMedia(
      "(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)",
    );
    function move(event: PointerEvent) {
      if (!motion.matches || event.pointerType !== "mouse") return;
      const bounds = canvas.getBoundingClientRect();
      target.current.set(
        ((event.clientX - bounds.left) / bounds.width - 0.5) * 2,
        ((event.clientY - bounds.top) / bounds.height - 0.5) * 2,
      );
      invalidate();
    }
    function settle() {
      target.current.set(0, 0);
      invalidate();
    }
    canvas.addEventListener("pointermove", move, { passive: true });
    canvas.addEventListener("pointerleave", settle);
    motion.addEventListener("change", settle);
    return () => {
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", settle);
      motion.removeEventListener("change", settle);
    };
  }, [gl, invalidate]);
  useFrame((_, delta) => {
    const node = group.current;
    if (!node) return;
    const x = rest[0] + target.current.y * 0.18;
    const y = rest[1] + target.current.x * 0.24;
    if (Math.abs(node.rotation.x - x) + Math.abs(node.rotation.y - y) < 0.001) return;
    node.rotation.x = MathUtils.damp(node.rotation.x, x, 9, Math.min(0.05, delta));
    node.rotation.y = MathUtils.damp(node.rotation.y, y, 9, Math.min(0.05, delta));
    invalidate();
  });
  return (
    <group ref={group} rotation={rest}>
      {children}
    </group>
  );
}

function billetShape() {
  const mark = new Shape();
  mark.moveTo(-1.04, 0.85);
  mark.lineTo(0.02, 0.85);
  mark.bezierCurveTo(0.96, 0.85, 0.96, -0.15, 0.02, -0.15);
  mark.lineTo(-0.78, -0.15);
  mark.lineTo(-0.78, -0.88);
  mark.lineTo(-1.04, -0.88);
  mark.lineTo(-1.04, 0.02);
  mark.quadraticCurveTo(-1.04, 0.11, -0.95, 0.11);
  mark.lineTo(0.02, 0.11);
  mark.bezierCurveTo(0.57, 0.11, 0.57, 0.59, 0.02, 0.59);
  mark.lineTo(-1.04, 0.59);
  mark.closePath();
  return new ExtrudeGeometry(mark, {
    depth: 0.26,
    bevelEnabled: true,
    bevelThickness: 0.048,
    bevelSize: 0.045,
    bevelSegments: 3,
    steps: 1,
    curveSegments: 18,
  });
}

function brushedFinish() {
  const canvas = document.createElement("canvas");
  canvas.width = 96;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    for (let row = 0; row < canvas.height; row++) {
      const value = Math.round(128 + 32 * Math.sin(row * 2.17) + 13 * Math.cos(row * 5.7));
      ctx.fillStyle = `rgb(${value} ${value} ${value})`;
      ctx.fillRect(0, row, canvas.width, 1);
    }
  }
  return new CanvasTexture(canvas);
}

function MetallicReflections() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const room = new RoomEnvironment();
    const generator = new PMREMGenerator(gl);
    const reflection = generator.fromScene(room, 0.04, 0.1, 40);
    room.dispose();
    generator.dispose();
    Object.assign(scene, { environment: reflection.texture, environmentIntensity: 0.9 });
    return () => {
      if (scene.environment === reflection.texture) Object.assign(scene, { environment: null });
      reflection.dispose();
    };
  }, [gl, scene]);
  return null;
}

function Signature() {
  const { resolved } = useTheme();
  const daylight = resolved === "light";
  const shape = useMemo(() => billetShape(), []);
  const grain = useMemo(() => brushedFinish(), []);
  const spinner = useRef<Group>(null);
  const ringA = useRef<Group>(null);
  const ringB = useRef<Group>(null);
  const pointer = useRef(new Vector2());
  const { gl } = useThree();

  useEffect(() => {
    const canvas = gl.domElement;
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const rect = canvas.getBoundingClientRect();
      pointer.current.set(
        MathUtils.clamp(((event.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2, -1, 1),
        MathUtils.clamp(((event.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2, -1, 1),
      );
    };
    const onLeave = () => pointer.current.set(0, 0);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [gl]);

  useEffect(
    () => () => {
      shape.dispose();
      grain.dispose();
    },
    [shape, grain],
  );

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    if (spinner.current) {
      const targetX = 0.08 + pointer.current.y * 0.34;
      const targetY = t * 0.42 + pointer.current.x * 0.55;
      spinner.current.rotation.x = MathUtils.damp(spinner.current.rotation.x, targetX, 5, dt);
      spinner.current.rotation.y = MathUtils.damp(spinner.current.rotation.y, targetY, 4.5, dt);
      spinner.current.position.y = Math.sin(t * 1.15) * 0.08;
    }
    if (ringA.current) {
      ringA.current.rotation.z = t * 0.22;
      ringA.current.rotation.x = 1.18 + pointer.current.y * 0.14;
    }
    if (ringB.current) {
      ringB.current.rotation.z = -t * 0.16;
      ringB.current.rotation.y = -0.32 + pointer.current.x * 0.2;
    }
  });

  const faceGold = daylight ? "#c99748" : "#dfb164";
  const rimGold = daylight ? "#e0b86f" : "#fae0a2";

  return (
    <group ref={spinner} rotation={[0.1, -0.28, -0.04]}>
      <group position={[0.12, 0, -0.14]} scale={1.34}>
        {([-0.82, 0.87] as const).map((x) => (
          <mesh key={x} geometry={shape} position={[x, 0, 0]}>
            <meshStandardMaterial
              attach="material-0"
              color={faceGold}
              emissive={daylight ? "#5c3b10" : "#6b4718"}
              emissiveIntensity={0.22}
              roughness={0.22}
              metalness={0.92}
              bumpMap={grain}
              bumpScale={0.012}
            />
            <meshStandardMaterial
              attach="material-1"
              color={rimGold}
              emissive={daylight ? "#4a300c" : "#805720"}
              emissiveIntensity={0.18}
              roughness={0.16}
              metalness={0.96}
            />
          </mesh>
        ))}
      </group>
      <group ref={ringA} rotation={[1.18, 0.3, 0]}>
        <mesh>
          <torusGeometry args={[2.52, 0.022, 12, 96]} />
          <meshStandardMaterial
            color={rimGold}
            metalness={0.9}
            roughness={0.2}
            emissive="#8a5e22"
            emissiveIntensity={0.18}
          />
        </mesh>
      </group>
      <group ref={ringB} position={[0, 0, -0.38]} rotation={[0.25, -0.32, 0]}>
        <mesh>
          <torusGeometry args={[2.12, 0.014, 10, 96]} />
          <meshStandardMaterial color={faceGold} metalness={0.85} roughness={0.32} />
        </mesh>
      </group>
    </group>
  );
}

function Diploma() {
  const { resolved } = useTheme();
  const daylight = resolved === "light";
  const cap = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!cap.current) return;
    const t = clock.elapsedTime;
    cap.current.position.y = 0.22 + Math.sin(t * 1.45) * 0.09;
    cap.current.rotation.y = 0.64 + Math.sin(t * 0.8) * 0.21;
    cap.current.rotation.z = Math.sin(t * 1.15) * 0.055;
  });
  return (
    <Axis rest={[0.35, -0.4, -0.26]}>
      <Bevel
        size={[2.64, 0.3, 1.83]}
        color={daylight ? "#a7a79e" : "#353a3b"}
        position={[0, -0.49, 0]}
      />
      <Bevel size={[2.58, 0.075, 1.77]} color="#d0b9ab" position={[0, -0.335, 0]} radius={0.023} />
      <group ref={cap} rotation={[0, 0.64, 0]} position={[0.15, 0.22, 0.03]}>
        <Bevel size={[1.95, 0.19, 1.95]} color="#c7a882" />
        <mesh position={[0, -0.26, 0]}>
          <cylinderGeometry args={[0.71, 0.55, 0.36, 34]} />
          <Metal color={daylight ? "#747a78" : "#62686a"} />
        </mesh>
        <mesh position={[0.76, -0.15, 0.72]}>
          <cylinderGeometry args={[0.035, 0.035, 0.55, 10]} />
          <meshStandardMaterial color="#dcc2a3" />
        </mesh>
        <mesh position={[0.76, -0.46, 0.72]}>
          <coneGeometry args={[0.1, 0.2, 12]} />
          <meshStandardMaterial color="#dcc2a3" />
        </mesh>
      </group>
    </Axis>
  );
}

function Lifecycle({ onReady, onFailure }: { onReady: () => void; onFailure: () => void }) {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    const canvas = gl.domElement;
    const lost = (event: Event) => {
      event.preventDefault();
      onFailure();
    };
    const frame = requestAnimationFrame(onReady);
    canvas.addEventListener("webglcontextlost", lost);
    return () => {
      cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextlost", lost);
    };
  }, [gl, onReady, onFailure]);
  return null;
}

export default function SpatialCanvas({
  scene,
  active,
  previousLayer,
  onSelect,
  rich,
  onReady,
  onFailure,
}: {
  scene: Scene;
  active: number;
  previousLayer?: number;
  onSelect?: (index: number) => void;
  rich: boolean;
  onReady: () => void;
  onFailure: () => void;
}) {
  const { resolved } = useTheme();
  const palette = lighting[resolved];
  return (
    <Canvas
      frameloop="always"
      dpr={[1, rich ? 1.48 : 1.15]}
      camera={{
        position:
          scene === "architecture"
            ? [0, 0.55, 7.1]
            : scene === "globe"
              ? [0, 0.25, 6.7]
              : [0, 0.72, 8.4],
        fov: scene === "architecture" ? 42 : scene === "globe" ? 40 : 37,
        near: 0.1,
        far: 35,
      }}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
    >
      <ambientLight
        color={palette.ambient}
        intensity={scene === "architecture" ? palette.fill * 1.35 : palette.fill}
      />
      <directionalLight
        color={palette.key}
        intensity={scene === "architecture" ? 4.2 : 3.6}
        position={[-3, 4, 5]}
      />
      <directionalLight
        color={palette.rim}
        intensity={scene === "architecture" ? 3.2 : palette.rimPower}
        position={[4, -1, 1]}
      />
      <pointLight
        color={palette.bounce}
        intensity={scene === "architecture" ? 16 : 12}
        position={[0, 2.3, 2.7]}
      />
      <Suspense fallback={null}>
        {scene === "contact" && <MetallicReflections />}
        {scene === "contact" && <Signature />}
        {scene === "education" && <Diploma />}
        {scene === "architecture" && (
          <ArchitectureScene active={active} previousLayer={previousLayer} onSelect={onSelect} />
        )}
        {scene === "globe" && <AboutGlobe />}
        <Lifecycle onReady={onReady} onFailure={onFailure} />
      </Suspense>
    </Canvas>
  );
}
