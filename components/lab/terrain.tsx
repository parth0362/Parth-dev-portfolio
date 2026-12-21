"use client";

import { Canvas } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { BufferAttribute, Color, PlaneGeometry } from "three";
import { useTheme } from "../theme";
import { heightField } from "./height-field";

export default function Terrain({
  strength,
  frequency,
  visible,
  wireframe,
  lite,
}: {
  strength: number;
  frequency: number;
  visible: boolean;
  wireframe: boolean;
  lite: boolean;
}) {
  const { resolved } = useTheme();
  const daylight = resolved === "light";
  return (
    <Canvas
      camera={{ position: [0, 3.4, 6.5], fov: 44, near: 0.1, far: 30 }}
      frameloop={visible ? "demand" : "never"}
      dpr={[1, lite ? 1 : 1.4]}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      fallback={null}
      style={{ touchAction: "pan-y" }}
    >
      <ambientLight intensity={daylight ? 1.42 : 1.04} color={daylight ? "#e0ede9" : "#a0adbf"} />
      <directionalLight
        position={[-3, 5, 4]}
        color={daylight ? "#fff2dc" : "#e1d5bd"}
        intensity={3.3}
      />
      <directionalLight
        position={[4, 0.2, -4]}
        color={daylight ? "#bfcdc6" : "#a9c5f1"}
        intensity={daylight ? 1.1 : 1.8}
      />
      <Surface
        strength={strength}
        frequency={frequency}
        wireframe={wireframe}
        lite={lite}
        daylight={daylight}
      />
    </Canvas>
  );
}

function Surface({
  strength,
  frequency,
  wireframe,
  lite,
  daylight,
}: {
  strength: number;
  frequency: number;
  wireframe: boolean;
  lite: boolean;
  daylight: boolean;
}) {
  const geometry = useMemo(() => {
    const mesh = new PlaneGeometry(6.7, 4.3, lite ? 48 : 96, lite ? 32 : 63);
    mesh.rotateX(-Math.PI / 2);
    const vertices = mesh.attributes.position;
    const colors = new Float32Array(vertices.count * 3);
    const low = new Color("#253338"),
      middle = new Color("#777f73"),
      high = new Color("#cdc5ac"),
      color = new Color();

    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i),
        z = vertices.getZ(i);
      const wave = heightField(x, z, frequency);
      vertices.setY(i, wave * strength - 0.22);
      const tone = Math.min(1, Math.max(0, 0.4 + wave * 0.54));
      if (tone < 0.61) color.lerpColors(low, middle, tone / 0.61);
      else color.lerpColors(middle, high, (tone - 0.61) / 0.39);
      color.toArray(colors, i * 3);
    }
    mesh.setAttribute("color", new BufferAttribute(colors, 3));
    mesh.computeVertexNormals();
    return mesh;
  }, [strength, frequency, lite]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <group rotation={[0, -0.2, 0]} position={[0, -0.13, 0]}>
      {!wireframe && (
        <mesh geometry={geometry}>
          <meshStandardMaterial
            vertexColors
            color={daylight ? "#f5ecd9" : "#ffffff"}
            roughness={daylight ? 0.76 : 0.47}
            metalness={daylight ? 0.08 : 0.38}
          />
        </mesh>
      )}
      <mesh geometry={geometry} position={[0, 0.006, 0]}>
        <meshBasicMaterial
          color={daylight ? "#7a552e" : "#e4b879"}
          wireframe
          transparent
          opacity={wireframe ? 0.47 : 0.11}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
