
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);
const renderer = new THREE.WebGLRenderer();
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);
camera.position.z = 15;
camera.lookAt(0, 0, 0)

const light = new THREE.AmbientLight(0xffffff); // soft white light
scene.add(light);


class OptimizedParticleSystem {
  constructor(count = 6000) {
    this.count = count;
    this.geometry = new THREE.SphereGeometry(0.05, 8, 8);
    this.material = new THREE.MeshStandardMaterial({ color: 0x00aaff });

    // 使用InstancedMesh
    this.mesh = new THREE.InstancedMesh(
      this.geometry,
      this.material,
      count
    );

    // 创建变换矩阵数组
    this.instanceMatrix = new THREE.Matrix4();
    this.positions = new Float32Array(count * 3);
    this.velocities = new Float32Array(count * 3);
    this.colors = new Float32Array(count * 3);

    this.initParticles();
    scene.add(this.mesh);
  }

  initParticles() {
    const color = new THREE.Color();

    for (let i = 0; i < this.count; i++) {
      // 随机位置
      const x = (Math.random() - 0.5) * 20;
      const y = (Math.random() - 0.5) * 20;
      const z = (Math.random() - 0.5) * 20;

      this.positions[i * 3] = x;
      this.positions[i * 3 + 1] = y;
      this.positions[i * 3 + 2] = z;

      // 随机速度
      this.velocities[i * 3] = (Math.random() - 0.5) * 0.02;
      this.velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.02;
      this.velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.02;

      // 随机颜色
      color.setHSL(Math.random(), 0.8, 0.5);
      this.colors[i * 3] = color.r;
      this.colors[i * 3 + 1] = color.g;
      this.colors[i * 3 + 2] = color.b;

      // 设置实例矩阵
      this.instanceMatrix.setPosition(x, y, z);
      this.mesh.setMatrixAt(i, this.instanceMatrix);
      this.mesh.setColorAt(i, color);
    }

    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) {
      this.mesh.instanceColor.needsUpdate = true;
    }
  }

  update() {
    for (let i = 0; i < this.count; i++) {
      // 更新位置
      this.positions[i * 3] += this.velocities[i * 3];
      this.positions[i * 3 + 1] += this.velocities[i * 3 + 1];
      this.positions[i * 3 + 2] += this.velocities[i * 3 + 2];

      // 边界检查
      for (let j = 0; j < 3; j++) {
        const idx = i * 3 + j;
        if (Math.abs(this.positions[idx]) > 10) {
          this.velocities[idx] *= -1;
        }
      }

      // 更新矩阵
      this.instanceMatrix.setPosition(
        this.positions[i * 3],
        this.positions[i * 3 + 1],
        this.positions[i * 3 + 2]
      );
      this.mesh.setMatrixAt(i, this.instanceMatrix);
    }

    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

const particle = new OptimizedParticleSystem()

function animate() {
  particle.update()
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(animate);
