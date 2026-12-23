import { useEffect, useRef } from "react";
import { MathUtils, Vector2 } from "three";

export function useSceneDrag(canvas: HTMLCanvasElement, maxYaw = Infinity, maxPitch = 0.85) {
  const aim = useRef(new Vector2());
  const orbit = useRef(new Vector2());
  const dragged = useRef(false);
  const pressed = useRef(false);

  useEffect(() => {
    let pointer: { id: number; x: number; y: number } | undefined;

    function down(event: PointerEvent) {
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
      dragged.current = false;
      pressed.current = true;
    }

    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      if (pointer?.id === event.pointerId) {
        const dx = event.clientX - pointer.x;
        const dy = event.clientY - pointer.y;
        if (!dragged.current && Math.hypot(dx, dy) < 6) return;
        if (!dragged.current) {
          dragged.current = true;
          canvas.setPointerCapture(event.pointerId);
        }
        orbit.current.x = MathUtils.clamp(orbit.current.x + dx * 0.008, -maxYaw, maxYaw);
        orbit.current.y = MathUtils.clamp(orbit.current.y + dy * 0.007, -maxPitch, maxPitch);
        pointer.x = event.clientX;
        pointer.y = event.clientY;
        return;
      }
      const bounds = canvas.getBoundingClientRect();
      aim.current.set(
        ((event.clientX - bounds.left) / Math.max(1, bounds.width)) * 2 - 1,
        ((event.clientY - bounds.top) / Math.max(1, bounds.height)) * 2 - 1,
      );
    }

    function release(event: PointerEvent) {
      if (pointer?.id !== event.pointerId) return;
      pressed.current = false;
      pointer = undefined;
    }

    function leave() {
      aim.current.set(0, 0);
    }

    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move, { passive: true });
    canvas.addEventListener("pointerleave", leave);
    canvas.addEventListener("lostpointercapture", release);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("lostpointercapture", release);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, [canvas, maxPitch, maxYaw]);

  return { aim, orbit, dragged, pressed };
}
