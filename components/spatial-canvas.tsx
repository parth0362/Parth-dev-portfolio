"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, type ReactNode } from "react";
import { ExtrudeGeometry, MathUtils, Shape, type Group } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { ArchitectureScene } from "./architecture-scene";

import { useTheme } from "./theme";

type Scene = "education" | "contact" | "architecture";

const lighting = {
  dark: {
    ambient: "#d4b4ee",
    key: "#fff0dd",
    rim: "#ad99ff",
    bounce: "#d3bbf4",
    fill: 1.35,
    rimPower: 2.7,
  },
  light: {
    ambient: "#dce8f4",
    key: "#fff1da",
    rim: "#d0d9ee",
    bounce: "#e3d9ed",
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
  useFrame(({ pointer, invalidate }, delta) => {
    const node = group.current;
    if (!node) return;
    const x = rest[0] - pointer.y * 0.15,
      y = rest[1] + pointer.x * 0.2;
    const remaining = Math.abs(node.rotation.x - x) + Math.abs(node.rotation.y - y);
    if (remaining < 0.001) return;
    node.rotation.x = MathUtils.damp(node.rotation.x, x, 8, delta);
    node.rotation.y = MathUtils.damp(node.rotation.y, y, 8, delta);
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

function Signature() {
  const { resolved } = useTheme();
  const daylight = resolved === "light";
  const shape = useMemo(() => billetShape(), []);
  const pieces = useRef<Group>(null);
  const elapsed = useRef(0);
  useEffect(() => () => shape.dispose(), [shape]);
  useFrame(({ invalidate }, delta) => {
    if (!pieces.current || elapsed.current >= 0.8) return;
    elapsed.current = Math.min(0.8, elapsed.current + Math.min(delta, 0.045));
    const remaining = (1 - elapsed.current / 0.8) ** 3;
    const [left, right] = pieces.current.children;
    left.position.set(-0.82 - remaining * 0.24, remaining * 0.12, 0.09 + remaining * 0.11);
    right.position.set(0.87 + remaining * 0.28, -remaining * 0.15, 0.08 - remaining * 0.18);
    if (elapsed.current < 0.8) invalidate();
  });
  return (
    <Axis rest={[0.14, -0.35, -0.09]}>
      <group ref={pieces} position={[0.16, 0, 0.22]} scale={1.28}>
        <mesh geometry={shape} position={[-1.06, 0.12, 0.2]}>
          <Metal color={daylight ? "#bfc4d0" : "#d3b9ed"} roughness={daylight ? 0.48 : 0.31} />
        </mesh>
        <mesh geometry={shape} position={[1.15, -0.15, -0.1]}>
          <Metal color={daylight ? "#a8a2bd" : "#a8acd9"} roughness={daylight ? 0.47 : 0.32} />
        </mesh>
      </group>
      <mesh rotation={[1.19, 0.33, -0.18]}>
        <torusGeometry args={[2.45, 0.026, 10, 104]} />
        <Metal color="#ad9dbe" roughness={0.35} />
      </mesh>
      <mesh position={[0, 0, -0.82]} rotation={[0.2, -0.32, 0.09]}>
        <torusGeometry args={[2.08, 0.053, 12, 100]} />
        <Metal color="#695b78" roughness={0.43} />
      </mesh>
    </Axis>
  );
}

function Diploma() {
  const { resolved } = useTheme();
  const daylight = resolved === "light";
  return (
    <Axis rest={[0.35, -0.4, -0.26]}>
      <Bevel
        size={[2.64, 0.3, 1.83]}
        color={daylight ? "#a99dbb" : "#392952"}
        position={[0, -0.49, 0]}
      />
      <Bevel size={[2.58, 0.075, 1.77]} color="#d0b9ab" position={[0, -0.335, 0]} radius={0.023} />
      <group rotation={[0, 0.64, 0]} position={[0.15, 0.22, 0.03]}>
        <Bevel size={[1.95, 0.19, 1.95]} color="#b69ce2" />
        <mesh position={[0, -0.26, 0]}>
          <cylinderGeometry args={[0.71, 0.55, 0.36, 34]} />
          <Metal color={daylight ? "#777389" : "#65537d"} />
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
  onSelect,
  rich,
  onReady,
  onFailure,
}: {
  scene: Scene;
  active: number;
  onSelect?: (index: number) => void;
  rich: boolean;
  onReady: () => void;
  onFailure: () => void;
}) {
  const { resolved } = useTheme();
  const palette = lighting[resolved];
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, rich ? 1.48 : 1.15]}
      camera={{
        position: scene === "architecture" ? [0, 0.9, 8.1] : [0, 0.72, 8.4],
        fov: 37,
        near: 0.1,
        far: 35,
      }}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
    >
      <ambientLight color={palette.ambient} intensity={palette.fill} />
      <directionalLight color={palette.key} intensity={3.6} position={[-3, 4, 5]} />
      <directionalLight color={palette.rim} intensity={palette.rimPower} position={[4, -1, 1]} />
      <pointLight color={palette.bounce} intensity={12} position={[0, 2.3, 2.7]} />
      <Suspense fallback={null}>
        {scene === "contact" && <Signature />}
        {scene === "education" && <Diploma />}
        {scene === "architecture" && <ArchitectureScene active={active} onSelect={onSelect} />}
        <Lifecycle onReady={onReady} onFailure={onFailure} />
      </Suspense>
    </Canvas>
  );
}
