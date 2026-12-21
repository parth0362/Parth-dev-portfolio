"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { CanvasTexture, Color, MathUtils, SRGBColorSpace, Vector3, type Group } from "three";
import { techBadge, techColor, techIcons } from "@/lib/tech-icons";

import { useTheme } from "./theme";
import type { ResolvedTheme } from "@/lib/theme";

const orbits = {
  dark: ["#dfb37d", "#91b8d1", "#8ecdc3", "#dbb897", "#bdbaa3", "#b4c6cf"],
  light: ["#865723", "#386787", "#347b6e", "#975c39", "#736650", "#4e6775"],
};

function logoTexture(name: string) {
  const element = document.createElement("canvas");
  element.width = element.height = 128;
  const ctx = element.getContext("2d");
  if (ctx) {
    ctx.fillStyle = techColor(name);
    const logo = techIcons[name];
    if (logo) {
      ctx.translate(16, 16);
      ctx.scale(4, 4);
      ctx.fill(new Path2D(logo.path));
    } else {
      ctx.font = "600 53px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(name.slice(0, 2).toUpperCase(), 64, 66);
    }
  }
  const texture = new CanvasTexture(element);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function Emblem({ name, radius }: { name: string; radius: number }) {
  const texture = useMemo(() => logoTexture(name), [name]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <>
      <mesh>
        <circleGeometry args={[radius, 36]} />
        <meshBasicMaterial color={techBadge(name) ?? "#192023"} />
      </mesh>
      <mesh position={[0, 0, 0.012]}>
        <ringGeometry args={[radius - 0.016, radius, 40]} />
        <meshBasicMaterial color="#636d70" />
      </mesh>
      <mesh position={[0, 0, 0.025]}>
        <planeGeometry args={[radius * 1.51, radius * 1.51]} />
        <meshBasicMaterial map={texture} transparent toneMapped={false} depthWrite={false} />
      </mesh>
    </>
  );
}

type Props = {
  names: string[];
  selected: number;
  group: number;
  reduced: boolean;
  visible: boolean;
  rich: boolean;
  onSelect: (index: number) => void;
  onReady: () => void;
  onFailure: () => void;
};

function Orbits({
  names,
  selected,
  group,
  reduced,
  onSelect,
  onReady,
  onFailure,
  resolved,
}: Omit<Props, "visible" | "rich"> & { resolved: ResolvedTheme }) {
  const tilt = useRef<Group>(null);
  const core = useRef<Group>(null);
  const { invalidate, gl } = useThree();
  const color = useMemo(
    () => new Color(orbits[resolved][group] ?? orbits[resolved][0]),
    [resolved, group],
  );
  const daylight = resolved === "light";
  const nodes = names
    .map((name, index) => ({ name, index }))
    .filter(({ index }) => index !== selected);

  useEffect(() => {
    const frame = requestAnimationFrame(onReady);
    const lost = (event: Event) => {
      event.preventDefault();
      onFailure();
    };
    gl.domElement.addEventListener("webglcontextlost", lost);
    return () => {
      cancelAnimationFrame(frame);
      gl.domElement.removeEventListener("webglcontextlost", lost);
    };
  }, [gl, onReady, onFailure]);

  useFrame((_, delta) => {
    if (!tilt.current || !core.current) return;
    const target = reduced
      ? 0
      : (selected - Math.min(names.length, 4) / 2) * 0.09 + (group % 2 ? -0.2 : 0.12);
    const rotation = tilt.current.rotation.z;
    tilt.current.rotation.z = MathUtils.damp(rotation, target, 9, delta);
    core.current.scale.lerp(activeScale, reduced ? 1 : 1 - Math.exp(-10 * delta));
    if (Math.abs(rotation - target) > 0.001 || core.current.scale.x < 0.999) invalidate();
  });

  return (
    <>
      <group ref={tilt}>
        {[1.65, 2.35, 3.05].map((radius, index) => (
          <mesh
            key={radius}
            rotation={[0.63 + index * 0.2, 0.16 - index * 0.3, 0.31 + index * 0.77]}
          >
            <torusGeometry args={[radius, 0.013, 6, 90]} />
            <meshBasicMaterial
              color={color}
              transparent
              opacity={(daylight ? 0.48 : 0.31) + index * 0.07}
            />
          </mesh>
        ))}
        {nodes.map(({ name, index }, node) => {
          const angle = (node / nodes.length) * Math.PI * 2 + 0.38;
          const radius = nodes.length < 3 ? 2.2 : 2.54;
          return (
            <group
              key={name}
              position={[
                Math.cos(angle) * radius,
                Math.sin(angle) * radius * 0.73,
                Math.sin(angle) * 0.25,
              ]}
              onClick={(event) => {
                event.stopPropagation();
                onSelect(index);
              }}
            >
              <Emblem name={name} radius={0.37} />
            </group>
          );
        })}
      </group>
      <group ref={core} key={names[selected]} scale={reduced ? 1 : 0.82} position={[0, 0, 0.62]}>
        <mesh rotation={[0.24, -0.32, 0.12]}>
          <icosahedronGeometry args={[1.25, 0]} />
          <meshStandardMaterial
            color={daylight ? "#b8b9b3" : "#42494b"}
            emissive={color}
            emissiveIntensity={daylight ? 0.04 : 0.16}
            metalness={0.56}
            roughness={daylight ? 0.6 : 0.35}
          />
        </mesh>
      </group>
    </>
  );
}

const activeScale = new Vector3(1, 1, 1);

export default function Constellation({ visible, rich, ...props }: Props) {
  const { resolved } = useTheme();
  return (
    <div className="stack-webgl" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0, 10], fov: 37, near: 0.1, far: 35 }}
        frameloop={visible ? "demand" : "never"}
        dpr={[1, rich ? 1.48 : 1.16]}
        gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      >
        <ambientLight intensity={resolved === "light" ? 1.8 : 1.55} />
        <directionalLight
          color={resolved === "light" ? "#fff3e1" : "#cedeea"}
          intensity={2.8}
          position={[-3, 4, 5]}
        />
        <Orbits {...props} resolved={resolved} />
      </Canvas>
    </div>
  );
}
