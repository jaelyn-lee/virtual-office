// Shared stage geometry and entry rules for rendering and server authority.
export const STAGE = Object.freeze({x:7,z:12,width:6,depth:1.8,height:.3,range:2,
  exit: Object.freeze({x:3.3,z:12}), yaw:Math.PI});
export function onStage(x,z) {
  return Math.abs(x-STAGE.x)<=STAGE.width/2 && Math.abs(z-STAGE.z)<=STAGE.depth/2;
}
export function nearStage(x,z) {
  return Math.hypot(Math.max(0,Math.abs(x-STAGE.x)-STAGE.width/2),
    Math.max(0,Math.abs(z-STAGE.z)-STAGE.depth/2))<=STAGE.range;
}
