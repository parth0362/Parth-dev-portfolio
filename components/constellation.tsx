"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import {
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  MathUtils,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
  type DirectionalLight,
  type Group,
  type Points,
  type MeshBasicMaterial,
  type MeshStandardMaterial,
  type PerspectiveCamera,
} from "three";
import { techBadge, techColor, techIcons } from "@/lib/tech-icons";
import { relatedTechnologies } from "@/lib/technology-relationships";
import { useTheme } from "./theme";
import type { ResolvedTheme } from "@/lib/theme";

export type ExplorerMotion = {
  x: number;
  y: number;
  dragX: number;
  dragY: number;
  dragging: boolean;
  invalidate: (() => void) | null;
};

type Props = {
  names: string[];
  selected: string;
  hovered: string | null;
  links: boolean;
  motion: RefObject<ExplorerMotion>;
  reduced: boolean;
  visible: boolean;
  rich: boolean;
  onInvalidate: (invalidate: (() => void) | null) => void;
  onHover: (name: string | null) => void;
  onSelect: (name: string) => void;
  onReady: () => void;
  onFailure: () => void;
};

const palette = {
  dark: { gold: "#c5965d", metal: "#555a5b", field: "#80634a", warm: "#ffd9a8", cool: "#b8c8cf" },
  light: { gold: "#a57440", metal: "#8a8175", field: "#987653", warm: "#fff2dc", cool: "#d4dce6" },
};
const up = new Vector3(0, 1, 0);

function easeColor(color: Color, target: Color, amount: number) {
  const distance =
    Math.abs(color.r - target.r) + Math.abs(color.g - target.g) + Math.abs(color.b - target.b);
  if (distance < 0.005) {
    color.copy(target);
    return false;
  }
  color.lerp(target, amount);
  return amount < 1;
}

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
      const monogram = name.includes(" ")
        ? name
            .split(" ")
            .map((part) => part[0])
            .join("")
        : name.slice(0, 2);
      ctx.font = "600 43px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(monogram.toUpperCase(), 64, 66);
    }
  }
  const texture = new CanvasTexture(element);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function createBadgeGeometry() {
  return {
    body: new CylinderGeometry(0.43, 0.43, 0.16, 36).rotateX(Math.PI / 2),
    face: new CylinderGeometry(0.355, 0.355, 0.035, 36).rotateX(Math.PI / 2),
    rim: new TorusGeometry(0.397, 0.022, 8, 36),
    logo: new PlaneGeometry(0.59, 0.59),
  };
}

function Badge({
  name,
  target,
  role,
  geometry,
  tone,
  daylight,
  reduced,
  motion,
  onHover,
  onSelect,
}: {
  name: string;
  target: Vector3;
  role: "center" | "hover" | "related" | "orbit";
  geometry: ReturnType<typeof createBadgeGeometry>;
  tone: (typeof palette)[ResolvedTheme];
  daylight: boolean;
  reduced: boolean;
  motion: Props["motion"];
  onHover: Props["onHover"];
  onSelect: Props["onSelect"];
}) {
  const badge = useRef<Group>(null);
  const rim = useRef<MeshStandardMaterial>(null);
  const body = useRef<MeshStandardMaterial>(null);
  const face = useRef<MeshStandardMaterial>(null);
  const logoTex = useMemo(() => logoTexture(name), [name]);
  const goal = useMemo(() => new Color(role === "orbit" ? tone.metal : tone.gold), [role, tone]);
  const finish = useMemo(() => new Color(tone.metal), [tone]);
  const inset = useMemo(
    () => new Color(techBadge(name) ?? (daylight ? "#48403b" : "#262320")),
    [daylight, name],
  );
  useEffect(() => () => logoTex.dispose(), [logoTex]);

  useFrame(({ camera, invalidate }, delta) => {
    const node = badge.current;
    if (!node || !rim.current) return;
    const scale =
      role === "center" ? 2.42 : role === "hover" ? 1.24 : role === "related" ? 1.06 : 0.9;
    const easing = reduced ? 1 : 1 - Math.exp(-8.5 * Math.min(delta, 0.05));
    node.position.lerp(target, easing);
    node.scale.setScalar(MathUtils.lerp(node.scale.x, scale, easing));
    node.lookAt(camera.position);
    if (!reduced) {
      node.rotateX(-motion.current.y * (role === "center" ? 0.18 : 0.11));
      node.rotateY(motion.current.x * (role === "center" ? 0.23 : 0.14));
    }
    const finishes = [
      easeColor(rim.current.color, goal, easing),
      body.current && easeColor(body.current.color, finish, easing),
      face.current && easeColor(face.current.color, inset, easing),
    ];
    if (
      node.position.distanceToSquared(target) > 0.00002 ||
      Math.abs(node.scale.x - scale) > 0.001 ||
      finishes.some(Boolean)
    )
      invalidate();
  });

  return (
    <group
      ref={badge}
      onPointerOver={(event) => {
        event.stopPropagation();
        if (event.pointerType !== "touch" && !motion.current.dragging) onHover(name);
      }}
      onPointerOut={() => onHover(null)}
      onClick={(event) => {
        event.stopPropagation();
        if (event.delta < 6) onSelect(name);
      }}
    >
      <mesh geometry={geometry.body}>
        <meshStandardMaterial ref={body} color="#665b51" metalness={0.78} roughness={0.28} />
      </mesh>
      <mesh geometry={geometry.face} position={[0, 0, 0.079]}>
        <meshStandardMaterial
          ref={face}
          color={techBadge(name) ?? "#302a26"}
          metalness={0.24}
          roughness={0.42}
        />
      </mesh>
      <mesh geometry={geometry.rim} position={[0, 0, 0.075]}>
        <meshStandardMaterial
          ref={rim}
          color="#c5965d"
          metalness={0.76}
          roughness={0.22}
          emissive={tone.gold}
          emissiveIntensity={
            role === "center" ? 0.55 : role === "hover" ? 0.42 : role === "related" ? 0.2 : 0.06
          }
        />
      </mesh>
      <mesh geometry={geometry.logo} position={[0, 0, 0.101]}>
        <meshBasicMaterial map={logoTex} transparent toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Pathway({
  from,
  to,
  color,
  bright,
  reduced,
}: {
  from: Vector3;
  to: Vector3;
  color: string;
  bright: boolean;
  reduced: boolean;
}) {
  const path = useRef<Group>(null);
  const pulse = useRef<Group>(null);
  const material = useRef<MeshBasicMaterial>(null);
  const tint = useMemo(() => new Color(color), [color]);
  const { center, length, rotation } = useMemo(() => {
    const direction = to.clone().sub(from);
    return {
      center: from.clone().lerp(to, 0.5),
      length: direction.length(),
      rotation: new Quaternion().setFromUnitVectors(up, direction.normalize()),
    };
  }, [from, to]);
  useFrame(({ clock, invalidate }, delta) => {
    if (!path.current) return;
    path.current.scale.y = reduced ? 1 : MathUtils.damp(path.current.scale.y, 1, 9, delta);
    const changing =
      material.current &&
      easeColor(material.current.color, tint, reduced ? 1 : 1 - Math.exp(-9 * delta));
    if (path.current.scale.y < 0.998 || changing) invalidate();
    if (pulse.current && !reduced) {
      const progress = (clock.elapsedTime * 0.55 + length * 0.17) % 1;
      pulse.current.position.y = (progress - 0.5) * length;
      pulse.current.scale.setScalar((bright ? 1.25 : 0.95) * Math.sin(Math.PI * progress));
      invalidate();
    }
  });

  return (
    <group position={center} quaternion={rotation} ref={path} scale={[1, reduced ? 1 : 0.08, 1]}>
      <mesh raycast={() => undefined}>
        <cylinderGeometry args={[0.009, 0.009, length, 5]} />
        <meshBasicMaterial
          ref={material}
          color="#ad8b60"
          transparent
          opacity={bright ? 0.85 : 0.54}
        />
      </mesh>
      {!reduced && (
        <group ref={pulse}>
          <mesh raycast={() => undefined}>
            <sphereGeometry args={[0.04, 10, 8]} />
            <meshBasicMaterial color="#ffe2aa" toneMapped={false} />
          </mesh>
          <mesh raycast={() => undefined}>
            <sphereGeometry args={[0.073, 10, 8]} />
            <meshBasicMaterial color={color} transparent opacity={0.25} depthWrite={false} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function Starfield({ color, reduced }: { color: string; reduced: boolean }) {
  const field = useRef<Points>(null);
  const geometry = useMemo(() => {
    const vertices = Array.from({ length: 96 }, (_, index) => {
      const angle = index * 2.39996;
      const radius = 0.8 + ((index * 17) % 97) / 26;
      return [
        Math.cos(angle) * radius,
        Math.sin(angle) * radius * 0.64,
        -1.7 - (index % 11) * 0.19,
      ];
    }).flat();
    return new BufferGeometry().setAttribute("position", new Float32BufferAttribute(vertices, 3));
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(({ clock }) => {
    if (field.current && !reduced)
      field.current.rotation.z = Math.sin(clock.elapsedTime * 0.19) * 0.09;
  });
  return (
    <points ref={field} geometry={geometry} raycast={() => undefined}>
      <pointsMaterial color={color} size={0.029} transparent opacity={0.48} depthWrite={false} />
    </points>
  );
}

function Orbits({
  names,
  selected,
  hovered,
  links,
  reduced,
  motion,
  onInvalidate,
  onHover,
  onSelect,
  onReady,
  onFailure,
  resolved,
}: Omit<Props, "visible" | "rich"> & { resolved: ResolvedTheme }) {
  const rig = useRef<Group>(null);
  const warm = useRef<DirectionalLight>(null);
  const cool = useRef<DirectionalLight>(null);
  const rings = useRef<(MeshStandardMaterial | null)[]>([]);
  const { invalidate, gl } = useThree();
  const tone = palette[resolved];
  const daylight = resolved === "light";
  const colors = useMemo(
    () => ({
      warm: new Color(tone.warm),
      cool: new Color(tone.cool),
      field: new Color(tone.field),
    }),
    [tone],
  );
  const geometry = useMemo(() => createBadgeGeometry(), []);
  useEffect(() => () => Object.values(geometry).forEach((item) => item.dispose()), [geometry]);

  const zoomPulse = useRef(0);
  const lastSelected = useRef(selected);
  const related = relatedTechnologies(hovered ?? selected);
  const layout = useMemo(() => {
    const orbit = names.filter((name) => name !== selected);
    const positions = new Map([[selected, new Vector3(0, 0, 0.65)]]);
    orbit.forEach((name, index) => {
      const angle = (index / Math.max(1, orbit.length)) * Math.PI * 2 + 0.24;
      const tierTilt = (index % 2 === 0 ? 1 : -1) * 0.48;
      positions.set(
        name,
        new Vector3(
          Math.cos(angle) * 2.84,
          Math.sin(angle) * 1.34 + tierTilt,
          Math.sin(angle) * 1.52 - 0.35,
        ),
      );
    });
    return positions;
  }, [names, selected]);

  useEffect(() => {
    if (lastSelected.current !== selected) {
      lastSelected.current = selected;
      zoomPulse.current = 1;
    }
    invalidate();
  }, [selected, invalidate]);

  useEffect(() => {
    onInvalidate(invalidate);
    const frame = requestAnimationFrame(onReady);
    const lost = (event: Event) => {
      event.preventDefault();
      onFailure();
    };
    gl.domElement.addEventListener("webglcontextlost", lost);
    return () => {
      onInvalidate(null);
      cancelAnimationFrame(frame);
      gl.domElement.removeEventListener("webglcontextlost", lost);
    };
  }, [gl, invalidate, onInvalidate, onReady, onFailure]);

  useFrame(({ camera, size }, delta) => {
    if (!rig.current) return;
    const dt = Math.min(delta, 0.05);
    const state = motion.current;
    // Zoom pulse toward the newly selected skill icon, then ease to a balanced close view
    zoomPulse.current = Math.max(0, zoomPulse.current - dt * 1.15);
    const focusZoom = Math.sin(zoomPulse.current * Math.PI) * 1.65;

    const rotation = rig.current.rotation;
    const aspect = size.width / Math.max(size.height, 1);
    const baseDepth = Math.max(8.2, 11.4 / aspect);
    const targetDepth = state.dragging ? baseDepth + 0.55 : baseDepth - 0.65 - focusZoom;
    const x = 0.18 + state.dragX - (reduced ? 0 : state.y * 0.12);
    const y = state.dragY + (reduced ? 0 : state.x * 0.16);
    const offsetX = reduced ? 0 : state.x * 0.22;
    const offsetY = reduced ? 0 : -state.y * 0.15;
    const move = (value: number, next: number, speed = 8.5) =>
      reduced || Math.abs(value - next) < 0.001 ? next : MathUtils.damp(value, next, speed, dt);
    rotation.x = move(rotation.x, x);
    rotation.y = move(rotation.y, y);
    const perspective = camera as PerspectiveCamera;
    camera.position.set(
      move(camera.position.x, offsetX),
      move(camera.position.y, offsetY),
      move(camera.position.z, targetDepth, 6.2),
    );
    perspective.lookAt(0, 0, state.dragging ? 0 : 0.35);
    const fade = reduced ? 1 : 1 - Math.exp(-9 * dt);
    const lights = [
      warm.current && easeColor(warm.current.color, colors.warm, fade),
      cool.current && easeColor(cool.current.color, colors.cool, fade),
      ...rings.current.map((ring) => ring && easeColor(ring.color, colors.field, fade)),
    ];
    if (
      Math.abs(rotation.x - x) +
        Math.abs(rotation.y - y) +
        Math.abs(camera.position.x - offsetX) +
        Math.abs(camera.position.y - offsetY) +
        Math.abs(camera.position.z - targetDepth) >
        0.0005 ||
      lights.some(Boolean) ||
      zoomPulse.current > 0
    )
      invalidate();
  });

  const origin = layout.get(hovered ?? selected)!;
  return (
    <>
      <ambientLight intensity={daylight ? 1.65 : 1.24} />
      <directionalLight ref={warm} intensity={3.15} position={[-3, 4, 5]} />
      <directionalLight ref={cool} intensity={1.23} position={[4, -2, 3]} />
      <Starfield color={tone.gold} reduced={reduced} />
      <group ref={rig} rotation={[0.18, 0, 0]}>
        {[0, 1, 2].map((ring) => (
          <mesh
            key={ring}
            position={[0, 0, -0.28 - ring * 0.07]}
            scale={[1, 0.52 + ring * 0.039, 1]}
            rotation={[0.19 + ring * 0.17, 0.09, 0.1 - ring * 0.08]}
            raycast={() => undefined}
          >
            <torusGeometry args={[2.53 + ring * 0.29, ring === 1 ? 0.017 : 0.009, 6, 88]} />
            <meshStandardMaterial
              color="#826c54"
              ref={(material) => {
                rings.current[ring] = material;
              }}
              metalness={0.42}
              roughness={0.44}
              transparent
              opacity={ring === 1 ? 0.87 : 0.53}
            />
          </mesh>
        ))}
        {links &&
          origin &&
          related.map((name) => {
            const target = layout.get(name);
            return (
              target && (
                <Pathway
                  key={(hovered ?? selected) + name}
                  from={origin}
                  to={target}
                  color={tone.gold}
                  bright={Boolean(hovered)}
                  reduced={reduced}
                />
              )
            );
          })}
        {names.map((name) => (
          <Badge
            key={name}
            name={name}
            target={layout.get(name)!}
            geometry={geometry}
            tone={tone}
            daylight={daylight}
            reduced={reduced}
            motion={motion}
            role={
              name === selected
                ? "center"
                : name === hovered
                  ? "hover"
                  : links && related.includes(name)
                    ? "related"
                    : "orbit"
            }
            onSelect={onSelect}
            onHover={onHover}
          />
        ))}
      </group>
    </>
  );
}

export default function Constellation({ visible, rich, ...props }: Props) {
  const { resolved } = useTheme();
  const liveLoop = visible && !props.reduced && rich;
  return (
    <div className="stack-webgl" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0, 8.1], fov: 41, near: 0.1, far: 35 }}
        frameloop={visible ? (liveLoop ? "always" : "demand") : "never"}
        dpr={[1, rich ? 1.45 : 1.12]}
        gl={{ alpha: true, antialias: rich, powerPreference: "low-power" }}
      >
        <Orbits {...props} resolved={resolved} />
      </Canvas>
    </div>
  );
}
