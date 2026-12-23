"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  CanvasTexture,
  CatmullRomCurve3,
  MathUtils,
  SRGBColorSpace,
  TubeGeometry,
  Vector2,
  Vector3,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
  type MeshStandardMaterial,
  type Sprite,
} from "three";
import { useTheme } from "../theme";

export type ApiStage = "idle" | "to-server" | "to-db" | "from-db" | "to-browser" | "done";

function createLabelTexture(label: string, sub: string, active: boolean, dark: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 80;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, 256, 80);
    ctx.fillStyle = dark ? "rgba(18, 22, 24, 0.88)" : "rgba(250, 247, 242, 0.92)";
    ctx.strokeStyle = active
      ? dark
        ? "#f0c482"
        : "#8c5b24"
      : dark
        ? "rgba(148, 163, 174, 0.45)"
        : "rgba(93, 115, 130, 0.4)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(6, 6, 244, 68, 12);
    ctx.fill();
    ctx.stroke();

    ctx.font = "700 22px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = active ? (dark ? "#f5d49f" : "#78522d") : dark ? "#ece6dc" : "#1f2529";
    ctx.fillText(label, 128, 36);

    ctx.font = "400 14px monospace";
    ctx.fillStyle = dark ? "#9eaab0" : "#5a656c";
    ctx.fillText(sub, 128, 58);
  }
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

function createGlowTexture(rgb: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.28, `rgba(${rgb},0.9)`);
    g.addColorStop(0.62, `rgba(${rgb},0.28)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

function PacketSceneContent({
  stage,
  legDuration,
  methodColor,
  dark,
}: {
  stage: ApiStage;
  legDuration: number;
  methodColor: string;
  dark: boolean;
}) {
  const packetRef = useRef<Mesh>(null);
  const browserMat = useRef<MeshStandardMaterial>(null);
  const serverMat = useRef<MeshStandardMaterial>(null);
  const dbMat = useRef<MeshStandardMaterial>(null);
  const sceneGroup = useRef<Group>(null);
  const start = useRef(0);
  const lastStage = useRef<ApiStage>("idle");
  const trail = useRef<(Sprite | null)[]>([]);
  const leds = useRef<(MeshBasicMaterial | null)[]>([]);
  const heartbeat = useRef<Sprite>(null);
  const pointer = useRef(new Vector2());
  const gl = useThree((state) => state.gl);

  const gold = dark ? "#f0c482" : "#8c5b24";
  const steel = dark ? "#3f4c54" : "#cbd5dc";
  const conduitColor = dark ? "#687c88" : "#8fa1ac";

  const { leftCurve, rightCurve, leftGeo, rightGeo, glowTex } = useMemo(() => {
    const lc = new CatmullRomCurve3([
      new Vector3(-2.4, 0.08, 0),
      new Vector3(-1.35, 0.48, 0.15),
      new Vector3(-0.35, 0.08, 0),
    ]);
    const rc = new CatmullRomCurve3([
      new Vector3(0.35, 0.08, 0),
      new Vector3(1.35, 0.48, 0.15),
      new Vector3(2.4, 0.08, 0),
    ]);
    return {
      leftCurve: lc,
      rightCurve: rc,
      leftGeo: new TubeGeometry(lc, 24, 0.025, 8, false),
      rightGeo: new TubeGeometry(rc, 24, 0.025, 8, false),
      glowTex: createGlowTexture(dark ? "240,196,130" : "140,91,36"),
    };
  }, [dark]);

  const browserActive = stage === "to-server" || stage === "to-browser" || stage === "done";
  const serverActive = stage === "to-server" || stage === "to-db" || stage === "from-db";
  const dbActive = stage === "to-db" || stage === "from-db";

  const labels = useMemo(
    () => ({
      browser: createLabelTexture("BROWSER", "Client UI", browserActive, dark),
      server: createLabelTexture("SERVER", "REST API", serverActive, dark),
      db: createLabelTexture("DATABASE", "Sample Store", dbActive, dark),
    }),
    [browserActive, serverActive, dbActive, dark],
  );

  useEffect(
    () => () => {
      leftGeo.dispose();
      rightGeo.dispose();
      glowTex.dispose();
    },
    [leftGeo, rightGeo, glowTex],
  );

  useEffect(
    () => () => {
      labels.browser.dispose();
      labels.server.dispose();
      labels.db.dispose();
    },
    [labels],
  );

  const tmpPos = useMemo(() => new Vector3(), []);

  useEffect(() => {
    const canvas = gl.domElement;
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const rect = canvas.getBoundingClientRect();
      pointer.current.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        ((event.clientY - rect.top) / rect.height) * 2 - 1,
      );
    };
    const leave = () => pointer.current.set(0, 0);
    canvas.addEventListener("pointermove", move, { passive: true });
    canvas.addEventListener("pointerleave", leave);
    return () => {
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
    };
  }, [gl]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    if (lastStage.current !== stage) {
      lastStage.current = stage;
      start.current = clock.elapsedTime;
    }

    if (sceneGroup.current) {
      const targetYaw = Math.sin(clock.elapsedTime * 0.4) * 0.05 + pointer.current.x * 0.15;
      sceneGroup.current.rotation.y = MathUtils.damp(
        sceneGroup.current.rotation.y,
        targetYaw,
        7,
        dt,
      );
      sceneGroup.current.rotation.x = MathUtils.damp(
        sceneGroup.current.rotation.x,
        pointer.current.y * 0.09,
        7,
        dt,
      );
    }

    const progress = (clock.elapsedTime - start.current) * (1000 / legDuration);
    const t = MathUtils.smoothstep(progress, 0, 0.94);
    const traveling = stage !== "idle" && stage !== "done";
    const curve = stage === "to-db" || stage === "from-db" ? rightCurve : leftCurve;
    const returning = stage === "from-db" || stage === "to-browser";
    trail.current.forEach((particle, index) => {
      if (!particle) return;
      const distance = t - (index + 1) * 0.085;
      particle.visible = traveling && distance > 0;
      if (particle.visible)
        curve.getPointAt(returning ? 1 - distance : distance, particle.position);
    });

    const beat = (clock.elapsedTime % 2.65) / 2.65;
    const pulse =
      Math.exp(-((beat - 0.19) ** 2) / 0.0013) + 0.55 * Math.exp(-((beat - 0.31) ** 2) / 0.002);
    leds.current.forEach((led, index) => {
      if (led)
        led.opacity =
          0.37 +
          (serverActive ? 0.32 : 0) +
          0.3 * (0.5 + 0.5 * Math.sin(clock.elapsedTime * 5.5 + index * 1.7));
    });
    if (heartbeat.current) {
      heartbeat.current.visible = stage === "idle";
      heartbeat.current.scale.set(1.45 + pulse * 0.18, 0.78 + pulse * 0.22, 1);
      heartbeat.current.material.opacity = 0.13 + pulse * 0.24;
    }

    const packet = packetRef.current;
    if (packet) {
      if (!traveling) {
        packet.visible = stage === "done";
        if (stage === "done") {
          packet.position.set(-2.4, 0.1 + Math.sin(clock.elapsedTime * 3) * 0.06, 0.18);
        }
      } else {
        packet.visible = true;
        curve.getPointAt(returning ? 1 - t : t, tmpPos);
        packet.position.copy(tmpPos);
      }
    }

    if (browserMat.current) {
      browserMat.current.emissiveIntensity = MathUtils.damp(
        browserMat.current.emissiveIntensity,
        browserActive ? 0.52 : 0.08,
        8,
        dt,
      );
    }
    if (serverMat.current) {
      serverMat.current.emissiveIntensity = MathUtils.damp(
        serverMat.current.emissiveIntensity,
        serverActive ? 0.58 : 0.08,
        8,
        dt,
      );
    }
    if (dbMat.current) {
      dbMat.current.emissiveIntensity = MathUtils.damp(
        dbMat.current.emissiveIntensity,
        dbActive ? 0.58 : 0.08,
        8,
        dt,
      );
    }
  });

  return (
    <group ref={sceneGroup} position={[0, -0.15, 0]}>
      <gridHelper
        position={[0, -0.95, 0]}
        args={[9.5, 22, dark ? "#3f4c54" : "#b8c3ca", dark ? "#232b30" : "#dde3e7"]}
      />

      {/* Conduits */}
      <mesh geometry={leftGeo}>
        <meshBasicMaterial color={conduitColor} transparent opacity={0.62} />
      </mesh>
      <mesh geometry={rightGeo}>
        <meshBasicMaterial color={conduitColor} transparent opacity={0.62} />
      </mesh>

      {/* Browser Node */}
      <group position={[-2.75, 0.05, 0]}>
        <mesh>
          <boxGeometry args={[1.25, 0.88, 0.14]} />
          <meshStandardMaterial
            ref={browserMat}
            color={steel}
            emissive={gold}
            emissiveIntensity={0.08}
            metalness={0.5}
            roughness={0.3}
          />
        </mesh>
        <mesh position={[0, 0, 0.08]}>
          <planeGeometry args={[1.08, 0.7]} />
          <meshBasicMaterial color={dark ? "#172128" : "#eef3f6"} />
        </mesh>
        <mesh position={[0, 0.22, 0.09]}>
          <planeGeometry args={[0.92, 0.09]} />
          <meshBasicMaterial color={gold} toneMapped={false} />
        </mesh>
        <mesh position={[0, -0.58, 0]}>
          <boxGeometry args={[0.24, 0.28, 0.12]} />
          <meshStandardMaterial color={steel} metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.74, 0]}>
          <boxGeometry args={[0.72, 0.08, 0.36]} />
          <meshStandardMaterial color={steel} metalness={0.6} roughness={0.3} />
        </mesh>
        <sprite position={[0, 1.05, 0]} scale={[1.85, 0.58, 1]}>
          <spriteMaterial map={labels.browser} transparent depthWrite={false} toneMapped={false} />
        </sprite>
      </group>

      {/* Server Node */}
      <group position={[0, 0.05, 0]}>
        <mesh>
          <boxGeometry args={[1.0, 1.38, 0.78]} />
          <meshStandardMaterial
            ref={serverMat}
            color={steel}
            emissive={gold}
            emissiveIntensity={0.08}
            metalness={0.68}
            roughness={0.28}
          />
        </mesh>
        {[-0.36, 0, 0.36].map((y, index) => (
          <mesh key={y} position={[0, y, 0.4]}>
            <boxGeometry args={[0.68, 0.08, 0.03]} />
            <meshBasicMaterial
              ref={(node) => {
                leds.current[index] = node;
              }}
              color={gold}
              transparent
              toneMapped={false}
            />
          </mesh>
        ))}
        <sprite ref={heartbeat} position={[0, 0, 0.44]}>
          <spriteMaterial
            map={glowTex}
            color={gold}
            transparent
            depthWrite={false}
            blending={dark ? AdditiveBlending : undefined}
          />
        </sprite>
        <sprite position={[0, 1.25, 0]} scale={[1.85, 0.58, 1]}>
          <spriteMaterial map={labels.server} transparent depthWrite={false} toneMapped={false} />
        </sprite>
      </group>

      {/* Database Node */}
      <group position={[2.75, 0.05, 0]}>
        {[-0.38, 0.04, 0.46].map((y, idx) => (
          <mesh key={y} position={[0, y, 0]}>
            <cylinderGeometry args={[0.56, 0.56, 0.28, 32]} />
            <meshStandardMaterial
              ref={idx === 1 ? dbMat : undefined}
              color={steel}
              emissive={gold}
              emissiveIntensity={dbActive ? 0.45 : 0.08}
              metalness={0.64}
              roughness={0.3}
            />
          </mesh>
        ))}
        {[-0.23, 0.19].map((y) => (
          <mesh key={y} position={[0, y, 0]}>
            <cylinderGeometry args={[0.58, 0.58, 0.035, 32]} />
            <meshBasicMaterial color={dbActive ? gold : conduitColor} toneMapped={false} />
          </mesh>
        ))}
        <sprite position={[0, 1.15, 0]} scale={[1.85, 0.58, 1]}>
          <spriteMaterial map={labels.db} transparent depthWrite={false} toneMapped={false} />
        </sprite>
      </group>

      {/* Animated Glowing Data Packet */}
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <sprite
          key={index}
          ref={(node) => {
            trail.current[index] = node;
          }}
          visible={false}
          scale={[0.31 - index * 0.038, 0.31 - index * 0.038, 1]}
        >
          <spriteMaterial
            map={glowTex}
            color={methodColor}
            transparent
            opacity={0.83 - index * 0.11}
            depthWrite={false}
            blending={dark ? AdditiveBlending : undefined}
          />
        </sprite>
      ))}
      <mesh ref={packetRef} visible={false}>
        <sphereGeometry args={[0.14, 18, 14]} />
        <meshBasicMaterial color={dark ? "#fff5df" : methodColor} toneMapped={false} />
        <mesh>
          <planeGeometry args={[0.92, 0.92]} />
          <meshBasicMaterial
            map={glowTex}
            color={methodColor}
            transparent
            opacity={0.95}
            blending={dark ? AdditiveBlending : undefined}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </mesh>
    </group>
  );
}

function ContextLoss({ onFailure }: { onFailure: () => void }) {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    const canvas = gl.domElement;
    const lost = (event: Event) => {
      event.preventDefault();
      onFailure();
    };
    canvas.addEventListener("webglcontextlost", lost);
    return () => canvas.removeEventListener("webglcontextlost", lost);
  }, [gl, onFailure]);
  return null;
}

export default function ApiPacketScene({
  stage,
  legDuration,
  methodColor,
  visible,
  rich,
  onFailure,
}: {
  stage: ApiStage;
  legDuration: number;
  methodColor: string;
  visible: boolean;
  rich: boolean;
  onFailure: () => void;
}) {
  const { resolved } = useTheme();
  const dark = resolved === "dark";

  return (
    <Canvas
      frameloop={visible ? "always" : "never"}
      dpr={[1, rich ? 1.45 : 1.12]}
      camera={{ position: [0, 1.25, 6.9], fov: 40, near: 0.1, far: 30 }}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
    >
      <ambientLight intensity={dark ? 1.15 : 1.65} color={dark ? "#d4dfe6" : "#ffffff"} />
      <directionalLight position={[-4, 5, 5]} intensity={2.8} color="#ffe7c2" />
      <directionalLight position={[4, 2, 3]} intensity={1.7} color="#a9c9df" />
      <PacketSceneContent
        stage={stage}
        legDuration={legDuration}
        methodColor={methodColor}
        dark={dark}
      />
      <ContextLoss onFailure={onFailure} />
    </Canvas>
  );
}
