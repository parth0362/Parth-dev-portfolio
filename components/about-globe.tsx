"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BackSide,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  Float32BufferAttribute,
  MathUtils,
  Quaternion,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
} from "three";
import { useTheme } from "./theme";
import { useSceneDrag } from "./use-scene-drag";

const RADIUS = 1.92;
const AHMEDABAD_LAT = 23.0225;
const AHMEDABAD_LNG = 72.5714;

function latLngToVec3(lat: number, lng: number, radius: number) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return new Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

function buildGraticuleGeometry(radius: number) {
  const vertices: number[] = [];
  const segments = 64;
  // Parallels (latitude lines)
  for (let lat = -75; lat <= 75; lat += 15) {
    if (lat === 0) continue; // Equator drawn separately in gold
    for (let i = 0; i < segments; i++) {
      const lng1 = -180 + (i / segments) * 360;
      const lng2 = -180 + ((i + 1) / segments) * 360;
      const a = latLngToVec3(lat, lng1, radius);
      const b = latLngToVec3(lat, lng2, radius);
      vertices.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }
  // Meridians (longitude lines)
  for (let lng = -180; lng < 180; lng += 15) {
    for (let i = 0; i < segments; i++) {
      const lat1 = -85 + (i / segments) * 170;
      const lat2 = -85 + ((i + 1) / segments) * 170;
      const a = latLngToVec3(lat1, lng, radius);
      const b = latLngToVec3(lat2, lng, radius);
      vertices.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  return geo;
}

function buildRingGeometry(lat: number, radius: number, segments = 96) {
  const vertices: number[] = [];
  for (let i = 0; i < segments; i++) {
    const lng1 = -180 + (i / segments) * 360;
    const lng2 = -180 + ((i + 1) / segments) * 360;
    const a = latLngToVec3(lat, lng1, radius);
    const b = latLngToVec3(lat, lng2, radius);
    vertices.push(a.x, a.y, a.z, b.x, b.y, b.z);
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  return geo;
}

function buildDotsGeometry(radius: number) {
  const vertices: number[] = [];
  // Lightweight dot lattice accenting landmass / Indian subcontinent region + global sparse points
  for (let lat = -60; lat <= 60; lat += 15) {
    for (let lng = -180; lng < 180; lng += 15) {
      const p = latLngToVec3(lat, lng, radius + 0.008);
      vertices.push(p.x, p.y, p.z);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  return geo;
}

function createMarkerLabelTexture(dark: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 420;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = dark ? "rgba(18, 22, 24, 0.86)" : "rgba(250, 247, 242, 0.92)";
    ctx.strokeStyle = dark ? "rgba(223, 177, 100, 0.8)" : "rgba(140, 91, 36, 0.72)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(10, 12, 400, 72, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = dark ? "#f0c482" : "#8c5b24";
    ctx.beginPath();
    ctx.arc(38, 48, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = "700 22px monospace";
    ctx.fillStyle = dark ? "#f5efe6" : "#1d2226";
    ctx.fillText("AHMEDABAD, IN", 62, 44);

    ctx.font = "400 16px monospace";
    ctx.fillStyle = dark ? "#dfb164" : "#78522d";
    ctx.fillText("23.02° N · 72.57° E", 62, 68);
  }
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

function createBeaconGlowTexture(rgb: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, `rgba(${rgb},0.85)`);
    g.addColorStop(0.6, `rgba(${rgb},0.25)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

const arcDestinations = [
  [51.51, -0.13],
  [1.35, 103.82],
  [35.68, 139.69],
  [-33.92, 18.42],
  [40.71, -74.01],
];

function GlobeArcs({ color, dark, glow }: { color: string; dark: boolean; glow: CanvasTexture }) {
  const pulses = useRef<(Group | null)[]>([]);
  const arcs = useMemo(
    () =>
      arcDestinations.map(([lat, lng]) => {
        const start = latLngToVec3(AHMEDABAD_LAT, AHMEDABAD_LNG, 1);
        const end = latLngToVec3(lat, lng, 1);
        const angle = start.angleTo(end);
        const vertices = Array.from({ length: 25 }, (_, index) => {
          const t = index / 24;
          const normal = start
            .clone()
            .multiplyScalar(Math.sin((1 - t) * angle))
            .addScaledVector(end, Math.sin(t * angle))
            .normalize();
          return normal.multiplyScalar(
            RADIUS + 0.025 + Math.sin(Math.PI * t) * (0.29 + angle * 0.13),
          );
        });
        const curve = new CatmullRomCurve3(vertices);
        return { curve, tube: new TubeGeometry(curve, 40, 0.011, 6, false) };
      }),
    [],
  );
  useEffect(() => () => arcs.forEach(({ tube }) => tube.dispose()), [arcs]);
  useFrame(({ clock }) => {
    arcs.forEach(({ curve }, index) => {
      const pulse = pulses.current[index];
      if (pulse) curve.getPointAt((clock.elapsedTime * 0.32 + index * 0.23) % 1, pulse.position);
    });
  });

  return arcs.map(({ tube }, index) => (
    <group key={index}>
      <mesh geometry={tube}>
        <meshBasicMaterial
          color={color}
          transparent
          opacity={dark ? 0.55 : 0.45}
          depthWrite={false}
        />
      </mesh>
      <group
        ref={(node) => {
          pulses.current[index] = node;
        }}
      >
        <mesh>
          <sphereGeometry args={[0.036, 10, 8]} />
          <meshBasicMaterial color={dark ? "#fff0d2" : color} />
        </mesh>
        <sprite scale={[0.25, 0.25, 1]}>
          <spriteMaterial
            map={glow}
            color={color}
            transparent
            depthWrite={false}
            blending={dark ? AdditiveBlending : undefined}
          />
        </sprite>
      </group>
    </group>
  ));
}

function AtmosphereRim({ dark }: { dark: boolean }) {
  const uniforms = useMemo(
    () => ({
      tint: { value: new Color(dark ? "#9ebed1" : "#698398") },
      strength: { value: dark ? 0.43 : 0.28 },
    }),
    [dark],
  );

  return (
    <mesh renderOrder={-1}>
      <sphereGeometry args={[RADIUS + 0.13, 40, 28]} />
      <shaderMaterial
        uniforms={uniforms}
        side={BackSide}
        transparent
        depthWrite={false}
        vertexShader={`
          varying vec3 surfaceNormal;
          varying vec3 viewDirection;
          void main() {
            vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
            surfaceNormal = normalize(normalMatrix * normal);
            viewDirection = -viewPosition.xyz;
            gl_Position = projectionMatrix * viewPosition;
          }
        `}
        fragmentShader={`
          varying vec3 surfaceNormal;
          varying vec3 viewDirection;
          uniform vec3 tint;
          uniform float strength;
          void main() {
            float facing = abs(dot(normalize(surfaceNormal), normalize(viewDirection)));
            gl_FragColor = vec4(tint, pow(1.0 - facing, 3.5) * strength);
            #include <colorspace_fragment>
          }
        `}
      />
    </mesh>
  );
}

export function AboutGlobe() {
  const { resolved } = useTheme();
  const dark = resolved === "dark";
  const groupRef = useRef<Group>(null);
  const pulseRef = useRef<Mesh>(null);
  const pulseMatRef = useRef<MeshBasicMaterial>(null);
  const pulse2Ref = useRef<Mesh>(null);
  const pulse2MatRef = useRef<MeshBasicMaterial>(null);
  const orbitRef = useRef<Mesh>(null);
  const { gl } = useThree();
  const { aim, orbit, pressed } = useSceneDrag(gl.domElement);

  const { graticule, equator, dots, markerPos, markerQuat, baseYaw, labelTex, glowTex } =
    useMemo(() => {
      const mPos = latLngToVec3(AHMEDABAD_LAT, AHMEDABAD_LNG, RADIUS);
      const normal = mPos.clone().normalize();
      const quat = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal);
      // Rotate globe around Y so Ahmedabad faces directly toward the viewer (+Z)
      const yaw = -Math.atan2(mPos.x, mPos.z);
      return {
        graticule: buildGraticuleGeometry(RADIUS),
        equator: buildRingGeometry(0, RADIUS + 0.006),
        dots: buildDotsGeometry(RADIUS),
        markerPos: mPos,
        markerQuat: quat,
        baseYaw: yaw,
        labelTex: createMarkerLabelTexture(dark),
        glowTex: createBeaconGlowTexture(dark ? "240,196,130" : "150,100,40"),
      };
    }, [dark]);

  useEffect(
    () => () => {
      graticule.dispose();
      equator.dispose();
      dots.dispose();
      labelTex.dispose();
      glowTex.dispose();
    },
    [graticule, equator, dots, labelTex, glowTex],
  );

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    if (groupRef.current) {
      // Gentle sway keeping Ahmedabad prominently facing forward, plus mouse tilt
      const targetY = baseYaw + Math.sin(t * 0.35) * 0.28 + orbit.current.x + aim.current.x * 0.28;
      const targetX = 0.24 + orbit.current.y + aim.current.y * 0.19;
      const speed = pressed.current ? 13 : 4.5;
      groupRef.current.rotation.y = MathUtils.damp(groupRef.current.rotation.y, targetY, speed, dt);
      groupRef.current.rotation.x = MathUtils.damp(groupRef.current.rotation.x, targetX, speed, dt);
    }
    if (orbitRef.current) {
      orbitRef.current.rotation.z = t * 0.22;
    }
    // Dual expanding beacon pulse rings at Ahmedabad
    const p1 = (t * 0.65) % 1;
    if (pulseRef.current && pulseMatRef.current) {
      pulseRef.current.scale.setScalar(0.8 + p1 * 3.2);
      pulseMatRef.current.opacity = (1 - p1) * 0.9;
    }
    const p2 = (t * 0.65 + 0.5) % 1;
    if (pulse2Ref.current && pulse2MatRef.current) {
      pulse2Ref.current.scale.setScalar(0.8 + p2 * 3.2);
      pulse2MatRef.current.opacity = (1 - p2) * 0.9;
    }
  });

  const gold = dark ? "#e7bd84" : "#966428";
  const line = dark ? "#5f727d" : "#7e8a91";

  return (
    <group>
      <AtmosphereRim dark={dark} />
      <group ref={groupRef} rotation={[0.24, baseYaw, 0]}>
        {/* Subtle translucent inner sphere core for depth */}
        <mesh>
          <sphereGeometry args={[RADIUS - 0.03, 32, 24]} />
          <meshBasicMaterial
            color={dark ? "#13191d" : "#e9e3d8"}
            transparent
            opacity={dark ? 0.62 : 0.42}
            depthWrite={false}
          />
        </mesh>

        {/* Clean latitude / longitude wireframe graticule */}
        <lineSegments geometry={graticule}>
          <lineBasicMaterial color={line} transparent opacity={dark ? 0.48 : 0.42} />
        </lineSegments>

        {/* Gold equator highlight */}
        <lineSegments geometry={equator}>
          <lineBasicMaterial color={gold} transparent opacity={dark ? 0.85 : 0.72} />
        </lineSegments>

        {/* Subtle intersection nodes */}
        <points geometry={dots}>
          <pointsMaterial
            color={gold}
            size={0.042}
            transparent
            opacity={dark ? 0.65 : 0.45}
            depthWrite={false}
            sizeAttenuation
          />
        </points>

        <GlobeArcs color={gold} dark={dark} glow={glowTex} />

        {/* Ahmedabad Marker */}
        <group position={markerPos} quaternion={markerQuat}>
          {/* Expanding pulse rings */}
          <mesh ref={pulseRef} position={[0, 0, 0.015]}>
            <ringGeometry args={[0.075, 0.102, 32]} />
            <meshBasicMaterial
              ref={pulseMatRef}
              color={gold}
              transparent
              opacity={0.85}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <mesh ref={pulse2Ref} position={[0, 0, 0.015]}>
            <ringGeometry args={[0.075, 0.102, 32]} />
            <meshBasicMaterial
              ref={pulse2MatRef}
              color={gold}
              transparent
              opacity={0.5}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          {/* Pin stalk */}
          <mesh position={[0, 0, 0.22]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.018, 0.032, 0.44, 12]} />
            <meshStandardMaterial color={gold} metalness={0.85} roughness={0.2} />
          </mesh>
          {/* Luminous beacon head */}
          <mesh position={[0, 0, 0.46]}>
            <sphereGeometry args={[0.088, 16, 12]} />
            <meshBasicMaterial color={dark ? "#fff0d2" : gold} toneMapped={false} />
          </mesh>
          {/* Additive glow halo */}
          <mesh position={[0, 0, 0.47]}>
            <planeGeometry args={[0.72, 0.72]} />
            <meshBasicMaterial
              map={glowTex}
              color={gold}
              transparent
              opacity={0.85}
              blending={dark ? AdditiveBlending : undefined}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          {/* Coordinate label card */}
          <sprite position={[0.08, 0.46, 0.52]} scale={[1.68, 0.384, 1]}>
            <spriteMaterial map={labelTex} transparent depthWrite={false} toneMapped={false} />
          </sprite>
        </group>
      </group>

      {/* Tilted orbital accent ring */}
      <mesh ref={orbitRef} rotation={[1.22, -0.35, 0]}>
        <torusGeometry args={[RADIUS + 0.38, 0.01, 8, 96]} />
        <meshBasicMaterial color={gold} transparent opacity={dark ? 0.36 : 0.28} />
      </mesh>
    </group>
  );
}
