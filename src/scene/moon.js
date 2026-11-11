// The Moon: a textured sphere lit by the sun, placed between the camera's
// pulled-back position and the Earth so it reads as foreground in the CTA.
import * as THREE from "three";

export function createMoon({ texture }) {
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 1, metalness: 0, transparent: true, opacity: 0 });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.27, 64, 32), material);
  mesh.name = "moon";
  mesh.position.set(-1.7, 0.75, 7.2);
  mesh.rotation.y = 2.2;
  mesh.visible = false;
  return {
    mesh,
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
