import GPUParticleSystem from './gpuParticle.js';

class PerformanceMonitor {
    constructor() {
        this.stats = new Stats();
        this.stats.showPanel(0); // 0: fps, 1: ms, 2: mb, 3+: custom
        document.body.appendChild(this.stats.dom);
        
        this.fpsHistory = [];
        this.frameTimeHistory = [];
        this.memoryHistory = [];
        this.maxHistoryLength = 300; // 保留300帧数据
        
        this.infoPanel = this.createInfoPanel();
        
        // 监听WebGL上下文丢失
        this.renderer = null;
    }
    
    setRenderer(renderer) {
        this.renderer = renderer;
        
        // 检查WebGL支持
        const extensions = renderer.extensions.get('EXT_disjoint_timer_query_webgl2');
        this.hasTimerQuery = !!extensions;
        
        // 性能条目观察
        if ('PerformanceObserver' in window) {
            this.performanceObserver = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    if (entry.entryType === 'measure') {
                        console.log(`${entry.name}: ${entry.duration.toFixed(2)}ms`);
                    }
                }
            });
            this.performanceObserver.observe({ entryTypes: ['measure'] });
        }
    }
    
    createInfoPanel() {
        const panel = document.createElement('div');
        panel.style.cssText = `
            position: fixed;
            top: 60px;
            right: 10px;
            background: rgba(0, 0, 0, 0.8);
            color: white;
            padding: 10px;
            border-radius: 5px;
            font-family: monospace;
            font-size: 12px;
            z-index: 1000;
            max-width: 300px;
        `;
        
        this.infoContent = document.createElement('div');
        panel.appendChild(this.infoContent);
        
        document.body.appendChild(panel);
        return panel;
    }
    
    beginFrame() {
        this.stats.begin();
        
        // 开始性能标记
        if (performance.mark) {
            performance.mark('frameStart');
        }
    }
    
    endFrame() {
        this.stats.end();
        
        // 结束性能标记并测量
        if (performance.mark && performance.measure) {
            performance.mark('frameEnd');
            performance.measure('frameDuration', 'frameStart', 'frameEnd');
        }
        
        this.updateInfo();
    }
    
    updateInfo() {
        const info = [];
        
        // FPS信息
        if (this.stats.dom.querySelector('.fps > .fpsText')) {
          const fps = this.stats.dom.querySelector('.fps > .fpsText').textContent;
          info.push(`FPS: ${fps}`);
        }
        
        // 帧时间
        if (this.stats.dom.querySelector('.ms > .msText')) {
          const frameTime = this.stats.dom.querySelector('.ms > .msText').textContent;
          info.push(`Frame: ${frameTime}`);
        }
        
        // 内存信息（如果可用）
        if (performance.memory) {
            const memory = performance.memory;
            const usedMB = (memory.usedJSHeapSize / 1048576).toFixed(2);
            const totalMB = (memory.totalJSHeapSize / 1048576).toFixed(2);
            info.push(`Memory: ${usedMB} / ${totalMB} MB`);
        }
        
        // Draw Call信息
        if (this.renderer && this.renderer.info) {
            const renderInfo = this.renderer.info;
            info.push(`Calls: ${renderInfo.render.calls}`);
            info.push(`Triangles: ${(renderInfo.render.triangles / 1000).toFixed(1)}k`);
            info.push(`Textures: ${renderInfo.memory.textures}`);
            info.push(`Geometries: ${renderInfo.memory.geometries}`);
        }
        
        // WebGL上下文信息
        if (this.renderer && this.renderer.getContext()) {
            const gl = this.renderer.getContext();
            const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
            if (debugInfo) {
                const renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
                info.push(`GPU: ${renderer.split('/')[0]}`);
            }
        }
        
        this.infoContent.innerHTML = info.join('<br>');
    }
    
    checkPerformance() {
      let currentFPS
      if (this.stats.dom.querySelector('.fps > .fpsText')) {

        currentFPS = parseInt(this.stats.dom.querySelector('.fps > .fpsText').textContent);
      }
        
        // 记录历史
        this.fpsHistory.push(currentFPS);
        if (this.fpsHistory.length > this.maxHistoryLength) {
            this.fpsHistory.shift();
        }
        
        // 性能警告
        if (currentFPS < 30) {
            console.warn(`低FPS警告: ${currentFPS}`);
            return 'low';
        } else if (currentFPS < 50) {
            console.info(`中等FPS: ${currentFPS}`);
            return 'medium';
        }
        
        return 'good';
    }
    
    getRecommendations() {
        const performanceLevel = this.checkPerformance();
        const recommendations = [];
        
        if (performanceLevel === 'low') {
            recommendations.push('🚨 性能警告：FPS低于30');
            recommendations.push('✅ 建议：减少Draw Call数量');
            recommendations.push('✅ 建议：降低阴影质量');
            recommendations.push('✅ 建议：使用InstancedMesh');
            recommendations.push('✅ 建议：降低模型细节LOD');
        } else if (performanceLevel === 'medium') {
            recommendations.push('⚠️ 性能提示：FPS低于50');
            recommendations.push('✅ 建议：检查不必要的渲染');
            recommendations.push('✅ 建议：合并几何体');
            recommendations.push('✅ 建议：压缩纹理');
        }
        
        return recommendations;
    }
    
    logRenderInfo() {
        if (!this.renderer) return;
        
        const info = this.renderer.info;
        console.group('Three.js渲染统计');
        console.log('Draw Calls:', info.render.calls);
        console.log('Triangles:', info.render.triangles);
        console.log('Points:', info.render.points);
        console.log('Lines:', info.render.lines);
        console.log('Textures in Memory:', info.memory.textures);
        console.log('Geometries in Memory:', info.memory.geometries);
        console.groupEnd();
    }
}

// 使用示例
class OptimizedScene {
    constructor() {
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        
        this.renderer = new THREE.WebGLRenderer({ 
            antialias: true,
            powerPreference: "high-performance"
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        document.body.appendChild(this.renderer.domElement);

        this.camera.position.z = 5;
        this.camera.lookAt(new THREE.Vector3(0, 0, 0));

        this.light = new THREE.AmbientLight(0xffffff); // soft white light
        this.scene.add(this.light);

        // 初始化性能监控
        this.monitor = new PerformanceMonitor();
        this.monitor.setRenderer(this.renderer);
        
        // 应用优化设置
        this.applyOptimizationSettings();
        
        // 创建优化后的内容
        this.createOptimizedContent();
        
        this.animate();
    }
    
    applyOptimizationSettings() {
        // 1. 渲染器优化
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.outputEncoding = THREE.sRGBEncoding;
        
        // 2. 阴影优化
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.shadowMap.autoUpdate = false; // 手动控制阴影更新
        
        // 3. 预编译着色器
        this.renderer.compile(this.scene, this.camera);
    }
    
    createOptimizedContent() {
        // 使用前面提到的优化技术
        this.particleSystem = new GPUParticleSystem(10000);
        this.scene.add(this.particleSystem.points);
        
        // 使用合并几何体
        this.mergedGeometry = this.createMergedGeometry();
        this.scene.add(this.mergedGeometry);
        
        // 使用LOD（细节层次）
        this.setupLOD();
    }
    
    createMergedGeometry() {
        const geometries = [];
        // 创建多个几何体
        for (let i = 0; i < 100; i++) {
            const geometry = new THREE.BoxGeometry(0.5, 0.5, 0.5);
            geometry.translate(
                (Math.random() - 0.5) * 20,
                (Math.random() - 0.5) * 20,
                (Math.random() - 0.5) * 20
            );
            geometries.push(geometry);
        }
        
        // 合并为一个几何体
        const mergedGeometry = THREE.BufferGeometryUtils.mergeBufferGeometries(geometries);
        const material = new THREE.MeshStandardMaterial({ color: 0x00ff00 });
        
        return new THREE.Mesh(mergedGeometry, material);
    }
    
    setupLOD() {
        // 创建不同细节级别的模型
        const highDetail = new THREE.SphereGeometry(1, 32, 32);
        const mediumDetail = new THREE.SphereGeometry(1, 16, 16);
        const lowDetail = new THREE.SphereGeometry(1, 8, 8);
        
        const material = new THREE.MeshStandardMaterial({ color: 0xff0000 });
        
        const lod = new THREE.LOD();
        
        lod.addLevel(new THREE.Mesh(highDetail, material), 0);
        lod.addLevel(new THREE.Mesh(mediumDetail, material), 50);
        lod.addLevel(new THREE.Mesh(lowDetail, material), 100);
        
        this.scene.add(lod);
        this.lodObject = lod;
    }
    
    animate() {
        this.monitor.beginFrame();
        
        requestAnimationFrame(() => this.animate());
        
        const time = performance.now() * 0.001;
        
        // 更新内容
        if (this.particleSystem) {
            this.particleSystem.update(time);
        }
        
        if (this.lodObject && this.lodObject.position) {
            // 根据距离更新LOD
            const distance = this.lodObject.position.distanceTo(this.camera.position);
            this.lodObject.update(this.camera);
        }
        
        // 渲染
        this.renderer.render(this.scene, this.camera);
        
        this.monitor.endFrame();
        
        // 每60帧记录一次性能
        if (Math.floor(time * 60) % 60 === 0) {
            const recommendations = this.monitor.getRecommendations();
            if (recommendations.length > 0) {
                console.group('性能优化建议');
                recommendations.forEach(rec => console.log(rec));
                console.groupEnd();
            }
        }
    }
}

const s = new OptimizedScene()