
const scene = new THREE.Scene();
const clock = new THREE.Clock();
const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);
const renderer = new THREE.WebGLRenderer();
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);
camera.position.z = 10;
camera.lookAt(0, 0, 0)

const light = new THREE.AmbientLight(0xffffff); // soft white light
scene.add(light);


class ObjectPool {
    constructor(objectFactory, initialSize = 100) {
        this.objectFactory = objectFactory;
        this.pool = [];
        this.active = new Set();
        
        // 预创建对象
        this.expand(initialSize);
    }
    
    expand(count) {
        for (let i = 0; i < count; i++) {
            this.pool.push(this.objectFactory());
        }
    }
    
    acquire() {
        if (this.pool.length === 0) {
            this.expand(50); // 按需扩展
        }
        
        const obj = this.pool.pop();
        this.active.add(obj);
        return obj;
    }
    
    release(obj) {
        this.active.delete(obj);
        this.pool.push(obj);
        
        // 重置对象状态
        if (obj.position) obj.position.set(0, 0, 0);
        if (obj.rotation) obj.rotation.set(0, 0, 0);
        if (obj.scale) obj.scale.set(1, 1, 1);
        if (obj.visible !== undefined) obj.visible = false;
    }
    
    releaseAll() {
        for (const obj of this.active) {
            this.pool.push(obj);
        }
        this.active.clear();
    }
    
    getActiveCount() {
        return this.active.size;
    }
    
    getTotalCount() {
        return this.pool.length + this.active.size;
    }
}

// 使用对象池的示例
class PooledParticleSystem {
    constructor(maxParticles = 1000) {
        this.pool = new ObjectPool(() => {
            const geometry = new THREE.SphereGeometry(0.05, 8, 8);
            const material = new THREE.MeshStandardMaterial({ color: 0x00aaff });
            return new THREE.Mesh(geometry, material);
        }, 100);
        
        this.maxParticles = maxParticles;
        this.spawnRate = 10; // 每秒生成粒子数
        this.lastSpawnTime = 0;
    }
    
    update(currentTime, scene) {
        // 生成新粒子
        if (currentTime - this.lastSpawnTime > 1 / this.spawnRate) {
            if (this.pool.getActiveCount() < this.maxParticles) {
                const particle = this.pool.acquire();
                
                // 初始化粒子
                particle.position.set(
                    (Math.random() - 0.5) * 10,
                    5,
                    (Math.random() - 0.5) * 10
                );
                particle.userData.velocity = new THREE.Vector3(
                    (Math.random() - 0.5) * 0.1,
                    -Math.random() * 0.5,
                    (Math.random() - 0.5) * 0.1
                );
                particle.userData.lifetime = 0;
                particle.userData.maxLifetime = 2 + Math.random() * 3;
                particle.visible = true;
                
                scene.add(particle);
                this.lastSpawnTime = currentTime;
            }
        }
        
        // 更新活跃粒子
        for (const particle of this.pool.active) {
            particle.userData.lifetime += 1/60; // 假设60FPS
            
            if (particle.userData.lifetime > particle.userData.maxLifetime) {
                // 回收粒子
                scene.remove(particle);
                this.pool.release(particle);
                continue;
            }
            
            // 更新位置
            particle.position.add(particle.userData.velocity);
            particle.userData.velocity.y -= 0.0001; // 重力
            
            // 大小和透明度变化
            const lifeRatio = particle.userData.lifetime / particle.userData.maxLifetime;
            particle.scale.setScalar(1 - lifeRatio * 0.5);
            
            if (particle.material.opacity !== undefined) {
                particle.material.opacity = 1 - lifeRatio;
                particle.material.transparent = true;
            }
        }
    }
}

const particle = new PooledParticleSystem()

function animate() {
  
  particle.update(clock.getElapsedTime(), scene)
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(animate);
