"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { Euler, MathUtils, Vector3, type Group, type Mesh } from "three";

import { useTheme } from "./theme";

type Position = [number, number, number];
const positions: Position[] = [
  [-0.83, 1.34, 0],
  [-0.83, 0.5, 0],
  [-0.83, -0.34, 0],
  [-0.83, -1.18, 0],
  [1.13, 0.29, -0.26],
  [1.13, -1.18, -0.26],
];
const architecturePalette = {
  dark: {
    accents: ["#e7bd84", "#a5c8e0", "#dbc7a8", "#92d4c7", "#edc498", "#9fb5cb"],
    connection: "#75878d",
    base: "#30383b",
    surface: "#272e31",
    panel: "#283033",
    window: "#70878d",
    terminal: "#4a6171",
    server: "#66777c",
    metal: 0.28,
  },
  light: {
    accents: ["#78522d", "#3b6faa", "#806851", "#377d70", "#a06c39", "#58758d"],
    connection: "#6f7775",
    base: "#a5aaa7",
    surface: "#d0d4cf",
    panel: "#e1e8e3",
    window: "#8ea0a0",
    terminal: "#8aa3ae",
    server: "#acb9c7",
    metal: 0.12,
  },
};
const contacts: Position[] = positions.map(([x, y, z]) => [x - 0.81, y - 0.16, z + 0.26]);
const spineX = -1.8;
const branch: Position = [0.32, -0.5, 0.26];
const segments: Array<[Position, Position]> = [
  [
    [spineX, 1.18, 0.26],
    [spineX, -1.34, 0.26],
  ],
  [[spineX, -0.5, 0.26], branch],
  [branch, contacts[4]],
  [contacts[3], contacts[5]],
  ...contacts.slice(0, 4).map(([x, y, z]): [Position, Position] => [
    [spineX, y, z],
    [x, y, z],
  ]),
];

function routeToSpine(index: number) {
  const [, y, z] = contacts[index];
  if (index === 4) return [branch, [spineX, branch[1], branch[2]] as Position];
  if (index === 5) return [contacts[3], [spineX, contacts[3][1], contacts[3][2]] as Position];
  return [[spineX, y, z] as Position];
}

function Bar({ start, end, color }: { start: Position; end: Position; color: string }) {
  const a = new Vector3(...start);
  const b = new Vector3(...end);
  const diagonal = b.clone().sub(a);
  const rotation = new Euler(
    0,
    -Math.atan2(diagonal.z, Math.hypot(diagonal.x, diagonal.y)),
    Math.atan2(diagonal.y, diagonal.x),
    "ZYX",
  );
  return (
    <mesh position={a.clone().lerp(b, 0.5)} rotation={rotation}>
      <boxGeometry args={[a.distanceTo(b), 0.017, 0.017]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  );
}

function Block({
  size,
  at,
  color,
  metal = 0.43,
}: {
  size: Position;
  at: Position;
  color: string;
  metal?: number;
}) {
  return (
    <mesh position={at}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} metalness={metal} roughness={0.4} />
    </mesh>
  );
}

function Module({
  index,
  color,
  palette,
}: {
  index: number;
  color: string;
  palette: typeof architecturePalette.dark;
}) {
  if (index === 0) {
    return (
      <group position={[0, 0.1, 0]} rotation={[-0.23, 0, 0]}>
        <mesh position={[0, 0.18, 0]}>
          <boxGeometry args={[1.14, 0.55, 0.05]} />
          <meshPhysicalMaterial
            color={palette.panel}
            roughness={0.35}
            metalness={0.2}
            transparent
            opacity={0.79}
          />
        </mesh>
        <Block size={[1.14, 0.041, 0.018]} at={[0, 0.445, 0.041]} color={color} />
        <Block size={[0.26, 0.31, 0.017]} at={[-0.34, 0.14, 0.041]} color={palette.window} />
        {[0.26, 0.16, 0.06].map((y) => (
          <Block key={y} size={[0.45, 0.024, 0.019]} at={[0.1, y, 0.041]} color={color} />
        ))}
      </group>
    );
  }
  if (index === 1 || index === 4) {
    return (
      <group position={[0, 0.12, 0]}>
        {[
          [-0.41, 0.05, 0.15],
          [0, 0.19, -0.08],
          [0.41, 0.05, 0.15],
        ].map(([x, y, z]) => (
          <mesh key={x} position={[x, y, z]} rotation={[0, Math.PI / 4, 0]}>
            <cylinderGeometry args={[0.137, 0.137, x === 0 ? 0.28 : 0.18, index === 1 ? 6 : 4]} />
            <meshStandardMaterial color={color} metalness={0.46} roughness={0.35} />
          </mesh>
        ))}
        <Block size={[0.92, 0.032, 0.035]} at={[0, 0.018, 0.15]} color={color} />
        <Block size={[0.032, 0.032, 0.32]} at={[0, 0.018, 0.035]} color={color} />
      </group>
    );
  }
  if (index === 3) {
    return (
      <group>
        {[-0.27, 0.27].map((x) =>
          [0.1, 0.205, 0.31].map((y) => (
            <mesh key={`${x}:${y}`} position={[x, y, 0]}>
              <cylinderGeometry args={[0.22, 0.22, 0.083, 24]} />
              <meshStandardMaterial
                color={y === 0.31 ? color : palette.terminal}
                metalness={0.57}
                roughness={0.35}
              />
            </mesh>
          )),
        )}
      </group>
    );
  }
  return (
    <group>
      {(index === 2 ? [-0.35, 0, 0.35] : [-0.31, 0.31]).map((x) => (
        <group key={x} position={[x, 0.1, 0]}>
          <Block
            size={index === 2 ? [0.26, 0.15, 0.46] : [0.45, 0.39, 0.41]}
            at={[0, 0.09, 0]}
            color={palette.server}
          />
          {[0.01, 0.09, 0.17].map((y) => (
            <Block key={y} size={[0.155, 0.019, 0.024]} at={[0, y, 0.237]} color={color} />
          ))}
        </group>
      ))}
    </group>
  );
}

export function ArchitectureScene({
  active,
  onSelect,
}: {
  active: number;
  onSelect?: (index: number) => void;
}) {
  const { resolved } = useTheme();
  const palette = architecturePalette[resolved];
  const { accents } = palette;
  const pulse = useRef<Mesh>(null);
  const modules = useRef<Array<Group | null>>([]);
  const invalidate = useThree((state) => state.invalidate);
  const previous = useRef(active);
  const route = useRef<Vector3[]>([]);
  const [arrival] = useState(() => contacts[active]);

  useEffect(() => {
    const from = previous.current;
    if (from !== active) {
      route.current = [
        ...routeToSpine(from),
        ...routeToSpine(active).reverse(),
        contacts[active],
      ].map((point) => new Vector3(...point));
      previous.current = active;
    }
    invalidate();
  }, [active, invalidate]);

  useFrame((_, delta) => {
    let moving = false;
    const packet = pulse.current;
    const waypoint = route.current[0];
    if (packet && waypoint) {
      const distance = packet.position.distanceTo(waypoint);
      const step = Math.min(delta, 0.045) * 10;
      if (distance <= step) {
        packet.position.copy(waypoint);
        route.current.shift();
      } else {
        packet.position.lerp(waypoint, step / distance);
      }
      moving = route.current.length > 0;
    }
    modules.current.forEach((module, i) => {
      if (!module) return;
      const z = positions[i][2] + (i === active ? 0.22 : 0);
      if (Math.abs(module.position.z - z) < 0.001) return;
      module.position.z = MathUtils.damp(module.position.z, z, 9, delta);
      moving = true;
    });
    if (moving) invalidate();
  });

  return (
    <group rotation={[0.11, -0.26, -0.07]} position={[0, -0.13, 0]}>
      <gridHelper position={[-0.07, -1.52, 0]} args={[5.2, 18, "#707b7d", "#555f5e"]} />
      {segments.map(([start, end], i) => (
        <Bar key={i} start={start} end={end} color={palette.connection} />
      ))}
      {positions.map((position, i) => (
        <group
          key={i}
          position={position}
          ref={(node) => {
            modules.current[i] = node;
          }}
          onClick={(event) => {
            event.stopPropagation();
            onSelect?.(i);
          }}
        >
          <Block
            at={[0, -0.175, 0]}
            size={[1.62, 0.148, 0.8]}
            color={i === active ? accents[i] : palette.base}
          />
          <Block
            at={[0, -0.083, 0]}
            size={[1.54, 0.06, 0.75]}
            color={palette.surface}
            metal={palette.metal}
          />
          <Block at={[-0.52, -0.171, 0.405]} size={[0.31, 0.028, 0.025]} color={accents[i]} />
          <Module index={i} color={accents[i]} palette={palette} />
        </group>
      ))}
      <mesh ref={pulse} position={arrival}>
        <sphereGeometry args={[0.065, 18, 12]} />
        <meshBasicMaterial color={accents[active]} toneMapped={false} />
      </mesh>
    </group>
  );
}
