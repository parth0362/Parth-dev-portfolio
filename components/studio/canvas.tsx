"use client";

import { OrbitControls } from "@react-three/drei/core/OrbitControls";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Suspense, useEffect, useLayoutEffect, useRef } from "react";
import {
  ACESFilmicToneMapping,
  CatmullRomCurve3,
  MathUtils,
  MOUSE,
  PCFShadowMap,
  Plane,
  PMREMGenerator,
  Raycaster,
  TOUCH,
  Vector2,
  Vector3,
} from "three";
import type { PointLight } from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { LightingPreset } from "@/lib/studio";
import { Workspace, type StudioHover } from "./set";
import type { MonitorView } from "./textures";

const homePosition = new Vector3(-2.9, 6.25, 16.4);
const homeTarget = new Vector3(0.37, 2.69, 0.49);
const initialCamera = { position: homePosition.toArray(), near: 0.1, far: 70, fov: 42 };
const studioShadows = { type: PCFShadowMap, autoUpdate: false, needsUpdate: true };

export type CameraView = MonitorView | "reset" | "left" | "right" | "monitors" | "desk";

const shots: Record<CameraView, [Vector3, Vector3]> = {
  reset: [homePosition, homeTarget],
  left: [new Vector3(-6.5, 6.55, 15.1), homeTarget],
  right: [new Vector3(8, 6.5, 14.6), homeTarget],
  monitors: [new Vector3(-1.3, 5.54, 10.48), new Vector3(0.68, 3.53, 0.28)],
  desk: [new Vector3(3.62, 6.06, 10.7), new Vector3(0.74, 2.67, 0.69)],
  work: [new Vector3(-3.05, 5.78, 10.8), new Vector3(-1.19, 3.38, 0.31)],
  stack: [new Vector3(0.39, 5.1, 10.3), new Vector3(0.69, 3.53, 0.28)],
  about: [new Vector3(4.55, 5.58, 11.25), new Vector3(2.16, 3.42, 0.31)],
};
type Pose = [Vector3, Vector3];

const arrival: Pose = [new Vector3(-4.5, 7.0, 18.4), new Vector3(0.18, 2.7, 0.51)];
const storyShots: Pose[] = [
  shots.reset,
  [new Vector3(-4.35, 6.7, 15.65), new Vector3(-0.26, 2.98, 0.44)],
  [new Vector3(-1.2, 6.2, 14.7), new Vector3(0.3, 3.08, 0.42)],
  [new Vector3(2.2, 5.86, 14.5), new Vector3(0.65, 3.09, 0.48)],
  [new Vector3(3.35, 6.05, 15.0), new Vector3(0.14, 2.89, 0.64)],
];
const cameraPath = new CatmullRomCurve3(storyShots.map(([position]) => position));
const targetPath = new CatmullRomCurve3(storyShots.map(([, target]) => target));
const mobileOverview: Pose = [new Vector3(-2.45, 6.75, 16.85), new Vector3(0.4, 2.59, 0.45)];

type CameraProps = {
  command: { id: number; view: CameraView | "auto" };
  reducedMotion: boolean;
  intro: boolean;
  skip: number;
  onIntroEnd: () => void;
  onMode: (mode: "auto" | "manual") => void;
  onChapter: (chapter: number) => void;
};

type CameraAction = (view: CameraView | "auto" | "intro" | "drag" | "skip") => void;

function CameraRig({
  command,
  reducedMotion,
  intro,
  skip,
  onIntroEnd,
  onMode,
  onChapter,
  damping,
}: CameraProps & { damping: boolean }) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const compact = size.width < 720;
  const invalidate = useThree((state) => state.invalidate);
  const controls = useRef<OrbitControlsImpl>(null);
  const run = useRef<CameraAction | null>(null);
  const played = useRef(false);
  const manual = useRef(false);
  const pointer = useRef(new Vector2());
  const dampedPointer = useRef(new Vector2());
  const basePose = useRef<{ pos: Vector3; tgt: Vector3; active: boolean }>({
    pos: homePosition.clone(),
    tgt: homeTarget.clone(),
    active: false,
  });
  const scratchPos = useRef(new Vector3());
  const scratchTgt = useRef(new Vector3());

  useLayoutEffect(() => {
    // The imperative Three camera owns the projection used by React Three Fiber.
    // eslint-disable-next-line react-hooks/immutability
    camera.zoom =
      Math.min(1.55, (size.width / Math.max(1, size.height)) * (compact ? 0.88 : 0.853)) || 1;
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, compact, size.width, size.height, invalidate]);

  useLayoutEffect(() => {
    const orbit = controls.current;
    if (!orbit) return;
    const section = document.querySelector<HTMLElement>("[data-studio-story]");
    const stage = section?.querySelector(".studio");
    let driverTween: gsap.core.Tween | undefined;
    let transition: gsap.core.Tween | undefined;
    let authority: "auto" | "manual" | "intro" = manual.current ? "manual" : "auto";
    let chapter = -1;
    const motionQuery =
      "(min-width: 1000px) and (pointer: fine) and (prefers-reduced-motion: no-preference)";
    const automation = matchMedia(motionQuery);
    const overview = compact ? mobileOverview : shots.reset;
    const driver = { progress: 0 };
    const position = new Vector3();
    const target = new Vector3();
    const blendPosition = new Vector3();
    const blendTarget = new Vector3();

    function place(nextPosition: Vector3, nextTarget: Vector3) {
      basePose.current.pos.copy(nextPosition);
      basePose.current.tgt.copy(nextTarget);
      basePose.current.active = authority === "auto" && !reducedMotion && !compact;
      if (basePose.current.active) {
        scratchPos.current.set(
          nextPosition.x + dampedPointer.current.x * 0.62,
          nextPosition.y - dampedPointer.current.y * 0.34,
          nextPosition.z,
        );
        scratchTgt.current.set(
          nextTarget.x + dampedPointer.current.x * 0.24,
          nextTarget.y - dampedPointer.current.y * 0.14,
          nextTarget.z,
        );
        camera.position.copy(scratchPos.current);
        orbit!.target.copy(scratchTgt.current);
      } else {
        camera.position.copy(nextPosition);
        orbit!.target.copy(nextTarget);
      }
      orbit!.update();
      invalidate();
    }

    function sampleStory(): Pose {
      cameraPath.getPoint(driver.progress, position);
      targetPath.getPoint(driver.progress, target);
      const next = Math.min(4, Math.floor(driver.progress * 5));
      if (chapter !== next) {
        chapter = next;
        onChapter(next);
      }
      stage?.setAttribute("data-story-frame", String(Math.round(driver.progress * 100)));
      return [position, target];
    }

    function moveTo(getPose: () => Pose, duration: number, complete?: () => void) {
      transition?.kill();
      transition = undefined;
      const from = camera.position.clone();
      const fromTarget = orbit!.target.clone();
      // Clear the gesture's remaining momentum before the scripted camera takes over.
      orbit!.enableDamping = false;
      orbit!.update();
      camera.position.copy(from);
      orbit!.target.copy(fromTarget);
      orbit!.update();
      orbit!.enableDamping = damping;
      const tween = { mix: 0 };
      const render = () => {
        const [destination, aim] = getPose();
        place(
          blendPosition.lerpVectors(from, destination, tween.mix),
          blendTarget.lerpVectors(fromTarget, aim, tween.mix),
        );
      };
      if (reducedMotion || duration === 0) {
        tween.mix = 1;
        render();
        complete?.();
        return;
      }
      transition = gsap.to(tween, {
        mix: 1,
        duration,
        ease: "power3.inOut",
        onUpdate: render,
        onComplete: () => {
          transition = undefined;
          complete?.();
        },
      });
    }

    if (!manual.current) place(...overview);
    run.current = (view) => {
      if (view === "auto") {
        manual.current = false;
        authority = "auto";
        onMode("auto");
        onIntroEnd();
        moveTo(() => (automation.matches ? sampleStory() : overview), 0.52);
      } else if (view === "intro") {
        if (driver.progress > 0.025 || authority === "manual") {
          onIntroEnd();
          return;
        }
        authority = "intro";
        place(...arrival);
        moveTo(
          () => overview,
          1.07,
          () => {
            authority = "auto";
            onIntroEnd();
          },
        );
      } else if (view === "skip") {
        manual.current = false;
        authority = "auto";
        onIntroEnd();
        moveTo(() => (automation.matches ? sampleStory() : overview), 0);
      } else {
        manual.current = true;
        authority = "manual";
        onMode("manual");
        onIntroEnd();
        if (view === "drag") {
          transition?.kill();
          transition = undefined;
        } else moveTo(() => (view === "reset" ? overview : shots[view]), 0.52);
      }
    };

    const media = gsap.matchMedia();
    let sizeObserver: ResizeObserver | undefined;
    let raf = 0;
    if (section && stage) {
      gsap.registerPlugin(ScrollTrigger);
      media.add(motionQuery, () => {
        driverTween = gsap.to(driver, {
          progress: 1,
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: () => `top top+=${document.querySelector(".site-header")?.clientHeight ?? 75}`,
            end: () => `+=${Math.max(450, section.offsetHeight * 0.57)}`,
            scrub: 0.28,
            invalidateOnRefresh: true,
          },
          onUpdate() {
            if (authority === "manual") return;
            if (authority === "intro") {
              if (driver.progress < 0.025) return;
              authority = "auto";
              onIntroEnd();
              moveTo(sampleStory, 0.36);
              return;
            }
            if (!transition) place(...sampleStory());
          },
        });
        sizeObserver = new ResizeObserver(() => {
          cancelAnimationFrame(raf);
          raf = requestAnimationFrame(() => driverTween?.scrollTrigger?.refresh());
        });
        sizeObserver.observe(section);
        return () => {
          cancelAnimationFrame(raf);
          sizeObserver?.disconnect();
          driverTween?.scrollTrigger?.kill();
          driverTween?.kill();
          stage.removeAttribute("data-story-frame");
        };
      });
    }
    return () => {
      run.current = null;
      transition?.kill();
      media.revert();
    };
  }, [camera, compact, damping, invalidate, onChapter, onIntroEnd, onMode, reducedMotion]);

  useEffect(() => {
    if (reducedMotion || compact) return;
    const fine = matchMedia("(hover: hover) and (pointer: fine)");
    const onMove = (event: PointerEvent) => {
      if (!fine.matches || event.pointerType !== "mouse") return;
      pointer.current.set(
        MathUtils.clamp((event.clientX / Math.max(1, window.innerWidth)) * 2 - 1, -1, 1),
        MathUtils.clamp((event.clientY / Math.max(1, window.innerHeight)) * 2 - 1, -1, 1),
      );
      invalidate();
    };
    const onLeave = () => {
      pointer.current.set(0, 0);
      invalidate();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [compact, invalidate, reducedMotion]);

  useFrame((_, delta) => {
    if (reducedMotion || compact || manual.current || !controls.current || !basePose.current.active)
      return;
    const dt = Math.min(delta, 0.05);
    const prevX = dampedPointer.current.x;
    const prevY = dampedPointer.current.y;
    dampedPointer.current.x = MathUtils.damp(prevX, pointer.current.x, 4.2, dt);
    dampedPointer.current.y = MathUtils.damp(prevY, pointer.current.y, 4.2, dt);
    if (
      Math.abs(dampedPointer.current.x - prevX) < 0.0002 &&
      Math.abs(dampedPointer.current.y - prevY) < 0.0002
    )
      return;
    const { pos, tgt } = basePose.current;
    camera.position.set(
      pos.x + dampedPointer.current.x * 0.62,
      pos.y - dampedPointer.current.y * 0.34,
      pos.z,
    );
    controls.current.target.set(
      tgt.x + dampedPointer.current.x * 0.24,
      tgt.y - dampedPointer.current.y * 0.14,
      tgt.z,
    );
    controls.current.update();
  });

  useEffect(() => {
    if (intro && !played.current) {
      played.current = true;
      run.current?.("intro");
    }
  }, [intro]);
  useEffect(() => {
    if (command.id) run.current?.(command.view);
  }, [command]);
  useEffect(() => {
    if (skip) run.current?.("skip");
  }, [skip]);

  return (
    <OrbitControls
      ref={controls}
      target={homeTarget}
      makeDefault
      enablePan={false}
      enableZoom={false}
      enableDamping={damping}
      dampingFactor={0.06}
      rotateSpeed={0.42}
      minAzimuthAngle={-0.58}
      maxAzimuthAngle={0.77}
      minPolarAngle={1.06}
      maxPolarAngle={1.47}
      mouseButtons={{ LEFT: MOUSE.ROTATE, MIDDLE: undefined, RIGHT: undefined }}
      touches={{ ONE: TOUCH.ROTATE, TWO: undefined }}
      onStart={() => run.current?.("drag")}
    />
  );
}

export type StudioCanvasProps = CameraProps & {
  lite: boolean;
  low: boolean;
  performanceMode: boolean;
  preset: LightingPreset;
  visible: boolean;
  lamp: boolean;
  tower: boolean;
  typing: boolean;
  immersive: boolean;
  hovered?: StudioHover;
  focusedMonitor?: MonitorView;
  onLamp: () => void;
  onTower: () => void;
  onTyping: () => void;
  onMonitor: (view: MonitorView) => void;
  onHint: (hint: string, target: StudioHover) => void;
  onReady: () => void;
  onFailure: () => void;
};

function Ready({ onReady, onFailure }: Pick<StudioCanvasProps, "onReady" | "onFailure">) {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    const canvas = gl.domElement;
    const lost = (event: Event) => {
      event.preventDefault();
      onFailure();
    };
    canvas.addEventListener("webglcontextlost", lost);
    const frame = requestAnimationFrame(onReady);
    return () => {
      cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextlost", lost);
    };
  }, [gl, onReady, onFailure]);
  return null;
}

function StudioReflections() {
  const { gl, scene, invalidate } = useThree();
  useEffect(() => {
    const room = new RoomEnvironment();
    const generator = new PMREMGenerator(gl);
    const reflection = generator.fromScene(room, 0.04, 0.1, 70);
    room.dispose();
    generator.dispose();
    Object.assign(scene, { environment: reflection.texture });
    invalidate();
    return () => {
      if (scene.environment === reflection.texture) Object.assign(scene, { environment: null });
      reflection.dispose();
    };
  }, [gl, scene, invalidate]);
  return null;
}

function DeskPointerLight({ preset }: { preset: LightingPreset }) {
  const light = useRef<PointLight>(null);
  const pointer = useRef(new Vector2());
  const hovering = useRef(false);
  const ray = useRef(new Raycaster());
  const desktop = useRef(new Plane(new Vector3(0, 1, 0), -2.5));
  const hit = useRef(new Vector3());
  const canvas = useThree((state) => state.gl.domElement);
  const dark = preset === "midnight" || preset === "golden";

  useEffect(() => {
    const fine = matchMedia("(hover: hover) and (pointer: fine)");
    function move(event: PointerEvent) {
      hovering.current = fine.matches && event.pointerType === "mouse";
      if (!hovering.current) return;
      const bounds = canvas.getBoundingClientRect();
      pointer.current.set(
        ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
        1 - ((event.clientY - bounds.top) / bounds.height) * 2,
      );
    }
    function leave() {
      hovering.current = false;
    }
    canvas.addEventListener("pointermove", move, { passive: true });
    canvas.addEventListener("pointerleave", leave);
    canvas.addEventListener("pointercancel", leave);
    fine.addEventListener("change", leave);
    return () => {
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("pointercancel", leave);
      fine.removeEventListener("change", leave);
    };
  }, [canvas]);

  useFrame(({ camera }, delta) => {
    const lamp = light.current;
    if (!lamp) return;
    const dt = Math.min(delta, 0.05);
    let strength = 0;
    if (hovering.current) {
      ray.current.setFromCamera(pointer.current, camera);
      const point = ray.current.ray.intersectPlane(desktop.current, hit.current);
      if (point && point.x > -2.8 && point.x < 4.6 && point.z > -0.55 && point.z < 1.55) {
        lamp.position.x = MathUtils.damp(lamp.position.x, point.x, 10, dt);
        strength = dark ? 0.85 : 0.3;
      }
    }
    lamp.intensity = MathUtils.damp(lamp.intensity, strength, 10, dt);
  });

  return (
    <pointLight
      ref={light}
      position={[0.8, 3.2, 1.4]}
      color="#ffe0ba"
      intensity={0}
      distance={2.6}
    />
  );
}

export default function StudioCanvas({
  lite,
  low,
  performanceMode,
  preset,
  visible,
  lamp,
  tower,
  typing,
  immersive,
  hovered,
  focusedMonitor,
  onLamp,
  onTower,
  onTyping,
  onMonitor,
  onHint,
  onReady,
  onFailure,
  ...camera
}: StudioCanvasProps) {
  const cinematic = !lite && !performanceMode && !camera.reducedMotion;
  return (
    <Canvas
      camera={initialCamera}
      dpr={low ? [1, 1.18] : lite ? [1, 1.3] : [1, 1.53]}
      frameloop={visible ? (cinematic ? "always" : "demand") : "never"}
      shadows={lite ? false : studioShadows}
      gl={{
        alpha: true,
        antialias: true,
        toneMapping: ACESFilmicToneMapping,
        toneMappingExposure: 1.07,
        powerPreference: lite ? "low-power" : "default",
        preserveDrawingBuffer: false,
      }}
      style={{ touchAction: "pan-y" }}
    >
      <Suspense fallback={null}>
        {!lite && <StudioReflections />}
        <Workspace
          lite={lite}
          low={low}
          performanceMode={performanceMode}
          preset={preset}
          reducedMotion={camera.reducedMotion}
          lamp={lamp}
          tower={tower}
          typing={typing}
          immersive={immersive}
          hovered={hovered}
          focusedMonitor={focusedMonitor}
          onLamp={onLamp}
          onTower={onTower}
          onTyping={onTyping}
          onMonitor={onMonitor}
          onHint={onHint}
        />
        <CameraRig {...camera} damping={!camera.reducedMotion && !performanceMode} />
        {cinematic && <DeskPointerLight preset={preset} />}
        {cinematic && (
          <EffectComposer multisampling={0} depthBuffer>
            <Bloom
              mipmapBlur
              luminanceThreshold={1.08}
              luminanceSmoothing={0.12}
              intensity={preset === "midnight" || preset === "golden" ? 0.3 : 0.12}
            />
            <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          </EffectComposer>
        )}
        <Ready onReady={onReady} onFailure={onFailure} />
      </Suspense>
    </Canvas>
  );
}
