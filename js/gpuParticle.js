
const scene = new THREE.Scene();
// const clock = new THREE.Clock();
// const camera = new THREE.PerspectiveCamera(
//   75,
//   window.innerWidth / window.innerHeight,
//   0.1,
//   1000
// );
// const renderer = new THREE.WebGLRenderer();
// renderer.setSize(window.innerWidth, window.innerHeight);
// document.body.appendChild(renderer.domElement);
// camera.position.z = 5;
// camera.lookAt(0, 0, 0)

// const light = new THREE.AmbientLight(0xffffff); // soft white light
// scene.add(light);


class GPUParticleSystem {
    constructor(count = 10000) {
        this.count = count;
        
        // 创建自定义几何体
        this.geometry = new THREE.BufferGeometry();
        
        // 位置属性
        const positions = new Float32Array(count * 3);
        const velocities = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        const sizes = new Float32Array(count);
        const alphas = new Float32Array(count);
        const angles = new Float32Array(count);
        
        for (let i = 0; i < count; i++) {
            // 初始位置
            positions[i * 3] = (Math.random() - 0.5) * 20;
            positions[i * 3 + 1] = (Math.random() - 0.5) * 20;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 20;
            
            // 初始速度
            velocities[i * 3] = (Math.random() - 0.5) * 0.02;
            velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.02;
            velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.02;
            
            // 颜色
            const hue = Math.random();
            const color = new THREE.Color().setHSL(hue, 0.8, 0.5);
            colors[i * 3] = color.r;
            colors[i * 3 + 1] = color.g;
            colors[i * 3 + 2] = color.b;
            
            // 大小和透明度
            sizes[i] = Math.random() * 0.1 + 0.02;
            alphas[i] = Math.random() * 0.5 + 10;
            angles[i] = Math.random() * Math.PI * 2;
        }
        
        // 设置几何体属性
        this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        this.geometry.setAttribute('velocity', new THREE.BufferAttribute(velocities, 3));
        this.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        this.geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
        this.geometry.setAttribute('alpha', new THREE.BufferAttribute(alphas, 1));
        this.geometry.setAttribute('angle', new THREE.BufferAttribute(angles, 1));
        
        // 创建着色器材质
        this.material = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0 },
                uScale: { value: 1.0 },
                uPointSize: { value: 2.0 }
            },
            vertexShader: `
                uniform float time;
                uniform float uPointSize;
                attribute vec3 velocity;
                attribute vec3 color;
                attribute float size;
                attribute float alpha;
                attribute float angle;
                
                varying vec3 vColor;
                varying float vAlpha;
                
                // 噪声函数（用于自然运动）
                float mod289(float x){return x - floor(x * (1.0 / 289.0)) * 289.0;}
                vec4 mod289(vec4 x){return x - floor(x * (1.0 / 289.0)) * 289.0;}
                vec4 perm(vec4 x){return mod289(((x * 34.0) + 1.0) * x);}
                
                float snoise(vec3 p){
                    vec3 a = floor(p);
                    vec3 d = p - a;
                    d = d * d * (3.0 - 2.0 * d);
                    
                    vec4 b = a.xxyy + vec4(0.0, 1.0, 0.0, 1.0);
                    vec4 k1 = perm(b.xyxy);
                    vec4 k2 = perm(k1.xyxy + b.zzww);
                    
                    vec4 c = k2 + a.zzzz;
                    vec4 k3 = perm(c);
                    vec4 k4 = perm(c + 1.0);
                    
                    vec4 o1 = fract(k3 * (1.0 / 41.0));
                    vec4 o2 = fract(k4 * (1.0 / 41.0));
                    
                    vec4 o3 = o2 * d.z + o1 * (1.0 - d.z);
                    vec2 o4 = o3.yw * d.x + o3.xz * (1.0 - d.x);
                    
                    return o4.y * d.y + o4.x * (1.0 - d.y);
                }
                
                void main() {
                    // 基于噪声的自然运动
                    vec3 noisePos = position + time * velocity * 0.5;
                    float noise = snoise(noisePos * 0.5 + time * 0.1) * 2.0;
                    
                    vec3 newPosition = position + velocity * time * 10.0;
                    newPosition += vec3(noise, noise * 0.5, noise * 0.3);
                    
                    // 边界处理
                    if (length(newPosition) > 10.0) {
                        newPosition = normalize(newPosition) * 10.0;
                    }
                    
                    // 旋转
                    float cosA = cos(angle + time * velocity.x);
                    float sinA = sin(angle + time * velocity.y);
                    newPosition.xy = vec2(
                        newPosition.x * cosA - newPosition.y * sinA,
                        newPosition.x * sinA + newPosition.y * cosA
                    );
                    
                    // 计算最终位置
                    vec4 mvPosition = modelViewMatrix * vec4(newPosition, 1.0);
                    gl_Position = projectionMatrix * mvPosition;
                    
                    // 点大小随距离变化
                    float pointSize = uPointSize * size;
                    pointSize *= (300.0 / -mvPosition.z); // 透视校正
                    gl_PointSize = pointSize;
                    
                    vColor = color;
                    vAlpha = alpha;
                }
            `,
            fragmentShader: `
                varying vec3 vColor;
                varying float vAlpha;
                
                void main() {
                    // 圆形点
                    vec2 coord = gl_PointCoord - vec2(0.5);
                    if (length(coord) > 0.5) {
                        discard;
                    }
                    
                    // 渐变效果
                    float gradient = 1.0 - length(coord) * 2.0;
                    
                    // 光晕效果
                    float halo = smoothstep(0.3, 0.5, length(coord));
                    
                    vec3 finalColor = vColor * gradient;
                    float finalAlpha = vAlpha * (0.3 + 0.7 * gradient) * halo;
                    
                    gl_FragColor = vec4(finalColor, finalAlpha);
                }
            `,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });
        
        this.points = new THREE.Points(this.geometry, this.material);
        scene.add(this.points);
    }
    
    update(time) {
        this.material.uniforms.time.value = time;
    }
}

// const particle = new GPUParticleSystem()

// function animate() {
  
//   particle.update(clock.getElapsedTime())
//   renderer.render(scene, camera);
// }
// renderer.setAnimationLoop(animate);

export default GPUParticleSystem;
