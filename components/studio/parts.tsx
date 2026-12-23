import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import type { ThreeElements } from "@react-three/fiber";
import { BoxGeometry, Color, Euler, Matrix4, Quaternion, Vector3 } from "three";
import type { InstancedMesh, Material, Texture } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export type Vec = [number, number, number];

type BoxProps = {
  size: Vec;
  position?: Vec;
  rotation?: Vec;
  material: Material;
  radius?: number;
  shadow?: boolean;
};

export function Block({ size, position, rotation, material, radius = 0, shadow = true }: BoxProps) {
  const [x, y, z] = size;
  const geometry = useMemo(
    () => (radius ? new RoundedBoxGeometry(x, y, z, 2, radius) : new BoxGeometry(x, y, z)),
    [x, y, z, radius],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh
      position={position}
      rotation={rotation}
      geometry={geometry}
      material={material}
      castShadow={shadow}
      receiveShadow
    />
  );
}

export function Rod({
  from,
  to,
  radius,
  material,
  segments = 12,
}: {
  from: Vec;
  to: Vec;
  radius: number;
  material: Material;
  segments?: number;
}) {
  const start = new Vector3(...from);
  const end = new Vector3(...to);
  const axis = end.clone().sub(start);
  const rotation = new Quaternion().setFromUnitVectors(
    new Vector3(0, 1, 0),
    axis.clone().normalize(),
  );
  return (
    <mesh position={start.lerp(end, 0.5)} quaternion={rotation} material={material} castShadow>
      <cylinderGeometry args={[radius, radius, axis.length(), segments]} />
    </mesh>
  );
}

export type Instance = { position: Vec; size: Vec; rotation?: Vec; color?: string };

export function BlockInstances({
  items,
  material,
  shadow = true,
  meshRef,
}: {
  items: Instance[];
  material: Material;
  shadow?: boolean;
  meshRef?: React.RefObject<InstancedMesh | null>;
}) {
  const internalRef = useRef<InstancedMesh>(null);
  const ref = meshRef ?? internalRef;
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const matrix = new Matrix4();
    const quaternion = new Quaternion();
    for (const [index, item] of items.entries()) {
      quaternion.setFromEuler(new Euler(...(item.rotation ?? [0, 0, 0])));
      matrix.compose(new Vector3(...item.position), quaternion, new Vector3(...item.size));
      mesh.setMatrixAt(index, matrix);
      if (item.color) mesh.setColorAt(index, new Color(item.color));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items, ref]);
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, material, items.length]}
      castShadow={shadow}
      receiveShadow
    >
      <boxGeometry />
    </instancedMesh>
  );
}

export function Glow({
  texture,
  size,
  opacity = 1,
  ...props
}: ThreeElements["mesh"] & { texture: Texture; size: [number, number]; opacity?: number }) {
  return (
    <mesh {...props}>
      <planeGeometry args={size} />
      <meshBasicMaterial
        map={texture}
        transparent
        opacity={opacity}
        toneMapped={false}
        depthWrite={false}
      />
    </mesh>
  );
}
