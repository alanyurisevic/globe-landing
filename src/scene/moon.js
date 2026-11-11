// The Moon: a textured sphere lit by the sun, placed between the camera's
// pulled-back position and the Earth so it reads as foreground in the CTA.
import * as THREE from "three";

export function createMoon({ texture }) {
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 1, metalness: 0, transparent: true, opacity: 0 });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.27, 64, 32), material);
  mesh.name = "moon";
  mesh.rotation.y = 2.2;
  mesh.visible = false;
  // Camera-relative spot: in front of the Earth, toward the middle of the screen.
  const base = new THREE.Vector3(-1.7, 0.75, 7.2);
  return {
    mesh,
    /** side: +1 when the globe is framed right (Moon goes left of it), −1 when framed left. */
    place(camQuat, side = 1) {
      mesh.position.set(base.x * side, base.y, base.z).applyQuaternion(camQuat);
    },
    update(amount, time, still) {
      mesh.visible = amount > 0.01;
      material.opacity = Math.min(1, amount * 1.4);
      if (!still) mesh.rotation.y = 2.2 + time * 0.01;
    },
    dispose() {
      mesh.geometry.dispose();
      material.dispose();
    },
  };
}
