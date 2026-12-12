import * as THREE from 'three';
import type { TextureLibrary } from './HandPaintedTextures';
import type { SleeveStyleId } from '../core/Storage';

interface HandRig {
  handGroup: THREE.Group;
  armGroup: THREE.Group;
  currentPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  currentQuat: THREE.Quaternion;
  targetQuat: THREE.Quaternion;
  visible: boolean;
}

const SLEEVE_COLORS: Record<SleeveStyleId, number> = {
  linen: 0xe8d9bf,
  mustard: 0xd9a03b,
  forest: 0x4f6e44,
  terracotta: 0xb95f42,
};

function buildHandRigMeshes(
  textures: TextureLibrary,
  side: 'left' | 'right',
  sleeveMat: THREE.MeshStandardMaterial,
  cuffMat: THREE.MeshStandardMaterial
): {
  handGroup: THREE.Group;
  armGroup: THREE.Group;
} {
  const handGroup = new THREE.Group();
  const sign = side === 'right' ? 1 : -1;

  const skinMat = new THREE.MeshStandardMaterial({
    map: textures.skinTone,
    flatShading: true,
    roughness: 0.74,
    metalness: 0.02,
  });

  // Sculpted faceted low-poly palm + subtle wrist joint
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.024, 0.07), skinMat);
  palm.castShadow = true;
  handGroup.add(palm);

  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.028, 7), skinMat);
  wrist.rotation.x = Math.PI / 2;
  wrist.position.set(0, -0.002, 0.04);
  handGroup.add(wrist);

  // 4 curled fingers extending along -Z
  for (let i = 0; i < 4; i++) {
    const xOff = (-0.021 + i * 0.014) * sign;
    const fingerGroup = new THREE.Group();
    fingerGroup.position.set(xOff, -0.002, -0.035);

    const seg1 = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.0135, 0.033), skinMat);
    seg1.position.set(0, -0.005, -0.014);
    seg1.rotation.x = 0.36;
    fingerGroup.add(seg1);

    const seg2 = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.012, 0.023), skinMat);
    seg2.position.set(0, -0.019, -0.03);
    seg2.rotation.x = 0.98;
    fingerGroup.add(seg2);

    handGroup.add(fingerGroup);
  }

  // Sculpted opposing thumb
  const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.0155, 0.0155, 0.04), skinMat);
  thumb.position.set(-0.034 * sign, 0.003, -0.015);
  thumb.rotation.set(0.18, 0.42 * sign, -0.22 * sign);
  handGroup.add(thumb);

  // Unit-length arm group spanning y = -0.5 (wrist) to y = +0.5 (shoulder)
  // Lower third = bare forearm skin; upper two thirds = cozy rolled-up sweater/apron sleeve + ribbed cuff!
  const armGroup = new THREE.Group();

  const skinForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.023, 0.36, 7), skinMat);
  skinForearm.position.y = -0.32;
  skinForearm.castShadow = true;
  armGroup.add(skinForearm);

  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.035, 0.07, 8), cuffMat);
  cuff.position.y = -0.12;
  cuff.castShadow = true;
  armGroup.add(cuff);

  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.035, 0.62, 8), sleeveMat);
  sleeve.position.y = 0.21;
  sleeve.castShadow = true;
  armGroup.add(sleeve);

  return { handGroup, armGroup };
}

export class BaristaHands {
  public readonly group = new THREE.Group();
  private left: HandRig;
  private right: HandRig;
  private sleeveMat: THREE.MeshStandardMaterial;
  private cuffMat: THREE.MeshStandardMaterial;

  private readonly tmpDir = new THREE.Vector3();
  private readonly tmpMid = new THREE.Vector3();
  private readonly tmpShoulder = new THREE.Vector3();
  private readonly tmpWrist = new THREE.Vector3();
  private readonly tmpRight = new THREE.Vector3();
  private readonly tmpUp = new THREE.Vector3();
  private readonly tmpForward = new THREE.Vector3();
  private readonly yAxis = new THREE.Vector3(0, 1, 0);

  constructor(scene: THREE.Scene, textures: TextureLibrary) {
    this.sleeveMat = new THREE.MeshStandardMaterial({
      map: textures.sleeveFabric,
      color: SLEEVE_COLORS.linen,
      flatShading: true,
      roughness: 0.9,
      metalness: 0.0,
    });
    this.cuffMat = new THREE.MeshStandardMaterial({
      map: textures.sleeveFabric,
      color: new THREE.Color(SLEEVE_COLORS.linen).multiplyScalar(0.88),
      flatShading: true,
      roughness: 0.92,
      metalness: 0.0,
    });

    const l = buildHandRigMeshes(textures, 'left', this.sleeveMat, this.cuffMat);
    const r = buildHandRigMeshes(textures, 'right', this.sleeveMat, this.cuffMat);

    this.left = {
      handGroup: l.handGroup,
      armGroup: l.armGroup,
      currentPos: new THREE.Vector3(-0.35, 0.7, 0.8),
      targetPos: new THREE.Vector3(-0.35, 0.7, 0.8),
      currentQuat: new THREE.Quaternion(),
      targetQuat: new THREE.Quaternion(),
      visible: false,
    };

    this.right = {
      handGroup: r.handGroup,
      armGroup: r.armGroup,
      currentPos: new THREE.Vector3(0.45, 0.7, 0.8),
      targetPos: new THREE.Vector3(0.45, 0.7, 0.8),
      currentQuat: new THREE.Quaternion(),
      targetQuat: new THREE.Quaternion(),
      visible: false,
    };

    this.group.add(l.handGroup, l.armGroup, r.handGroup, r.armGroup);
    scene.add(this.group);
    this.hideBoth();
  }

  public setSleeveStyle(style: SleeveStyleId): void {
    const col = SLEEVE_COLORS[style];
    this.sleeveMat.color.setHex(col);
    this.cuffMat.color.setHex(col).multiplyScalar(0.86);
  }

  public setLeftPose(pos: THREE.Vector3, rot: THREE.Euler, visible = true): void {
    const wasHidden = !this.left.visible;
    this.left.targetPos.copy(pos);
    this.left.targetQuat.setFromEuler(rot);
    this.left.visible = visible;
    if (wasHidden && visible) {
      this.left.currentPos.copy(pos);
      this.left.currentQuat.copy(this.left.targetQuat);
    }
  }

  public setRightPose(pos: THREE.Vector3, rot: THREE.Euler, visible = true): void {
    const wasHidden = !this.right.visible;
    this.right.targetPos.copy(pos);
    this.right.targetQuat.setFromEuler(rot);
    this.right.visible = visible;
    if (wasHidden && visible) {
      this.right.currentPos.copy(pos);
      this.right.currentQuat.copy(this.right.targetQuat);
    }
  }

  public hideBoth(): void {
    this.left.visible = false;
    this.right.visible = false;
  }

  private updateRig(rig: HandRig, side: -1 | 1, camera: THREE.Camera, smooth: number): void {
    rig.handGroup.visible = rig.visible;
    rig.armGroup.visible = rig.visible;
    if (!rig.visible) return;

    rig.currentPos.lerp(rig.targetPos, smooth);
    rig.currentQuat.slerp(rig.targetQuat, smooth);

    rig.handGroup.position.copy(rig.currentPos);
    rig.handGroup.quaternion.copy(rig.currentQuat);

    camera.updateMatrixWorld();
    this.tmpRight.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
    this.tmpUp.setFromMatrixColumn(camera.matrixWorld, 1).normalize();
    this.tmpForward.setFromMatrixColumn(camera.matrixWorld, 2).normalize();

    this.tmpShoulder
      .copy(camera.position)
      .addScaledVector(this.tmpRight, side * 0.56)
      .addScaledVector(this.tmpUp, -0.34)
      .addScaledVector(this.tmpForward, 0.28);

    this.tmpWrist.set(0, -0.004, 0.044).applyQuaternion(rig.currentQuat).add(rig.currentPos);

    this.tmpDir.subVectors(this.tmpShoulder, this.tmpWrist);
    const len = Math.max(0.05, this.tmpDir.length());
    this.tmpMid.addVectors(this.tmpWrist, this.tmpShoulder).multiplyScalar(0.5);

    rig.armGroup.position.copy(this.tmpMid);
    rig.armGroup.scale.set(1, len, 1);
    rig.armGroup.quaternion.setFromUnitVectors(this.yAxis, this.tmpDir.normalize());
  }

  public update(dt: number, camera: THREE.Camera): void {
    const smooth = 1 - Math.exp(-14 * dt);
    this.updateRig(this.left, -1, camera, smooth);
    this.updateRig(this.right, 1, camera, smooth);
  }
}
