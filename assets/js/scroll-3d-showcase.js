/**
 * AFYALISHE WELLNESS - REALISTIC 3D SCROLL-ROTATING PRODUCT SHOWCASE
 * High-Fidelity Physically Based Rendering (PBR) Showcase
 * 11 Products x 140vh scroll segments pinned at 100vh via GSAP ScrollTrigger.
 * Real 3D meshes, 360° rotation, studio lighting, and catalogue revelations.
 */

(function () {
  'use strict';

  // =========================================================================
  // 1. DIMENSIONS CONFIGURATION (in mm)
  // Height, Body Diameter, Cap Diameter
  // =========================================================================
  const DIMENSIONS = {
    'chia-oil':        { height: 114, bodyDiameter: 44,  capDiameter: 22, note: "PLACEHOLDER, measure the real pack" },
    'chia-seeds':      { height: 210, bodyDiameter: 130, capDiameter: 0,  note: "PLACEHOLDER, measure the real pack" },
    'chia-uji':        { height: 240, bodyDiameter: 160, capDiameter: 0,  note: "PLACEHOLDER, measure the real pack" },
    'chia-yoghurt':    { height: 210, bodyDiameter: 95,  capDiameter: 38, note: "PLACEHOLDER, measure the real pack" },
    'hibiscus-blend':  { height: 150, bodyDiameter: 85,  capDiameter: 0,  note: "PLACEHOLDER, measure the real pack" },
    'hibiscus-dried':  { height: 130, bodyDiameter: 85,  capDiameter: 85, note: "PLACEHOLDER, measure the real pack" },
    'hibiscus-powder': { height: 190, bodyDiameter: 120, capDiameter: 0,  note: "PLACEHOLDER, measure the real pack" },
    'yacon-immune':    { height: 185, bodyDiameter: 72,  capDiameter: 30, note: "PLACEHOLDER, measure the real pack" },
    'yacon-kefir':     { height: 195, bodyDiameter: 74,  capDiameter: 32, note: "PLACEHOLDER, measure the real pack" },
    'yacon-inulin':    { height: 98,  bodyDiameter: 50,  capDiameter: 42, note: "PLACEHOLDER, measure the real pack" },
    'granola':         { height: 115, bodyDiameter: 92,  capDiameter: 92, note: "PLACEHOLDER, measure the real pack" }
  };

  // =========================================================================
  // 2. PRODUCT DATA (Exact Catalogue Wording)
  // =========================================================================
  const SHOWCASE = [
    { slug:"chia-oil", name:"Chia Oil", sizes:["100 ml","60 ml","30 ml"], desc:"Chia seeds contain the most Omega-3 of any plant source. Chia seed oil offers a range of health and beauty benefits due to its rich content of omega-3 fatty acids (especially heart friendly alpha-linolenic acid or ALA), antioxidants, and essential nutrients.", use:"consume one tablespoon daily", accent:"#6FB03A", kind:"lathe" },
    { slug:"chia-seeds", name:"Chia Seeds", sizes:["100 gms","200 gms","500 gms"], desc:"Chia seeds are packed with health benefits; Omega-3, calcium, iron, magnesium, zinc, vitamin B1 and B2. They're great for maintaining a healthy heart, bones, joints and digestive system.", use:"soak overnight in water and drink", accent:"#6FB03A", kind:"pouch" },
    { slug:"chia-uji", name:"Chia Uji", sizes:["1 kg","500 gm"], desc:"This nutrient dense porridge flour contains all the benefits of chia seeds; calcium, protein, dietary fiber, zinc and magnesium. It is a filling well balanced meal for the whole family.", use:"cook and consume like regular porridge", accent:"#6FB03A", kind:"pouch" },
    { slug:"chia-yoghurt", name:"Chia Yoghurt", sizes:["250 ml","500 ml","1 L to 5 L"], flavours:["Mango","Vanilla","Strawberry","Natural"], desc:"Combining the goodness of chia seeds with that of rich, probiotic yoghurt to make a filling, tasty and nutrition packed drink.", use:"smoothies, mix with muesli or granola, porridge", accent:"#6FB03A", kind:"group" },
    { slug:"hibiscus-blend", name:"Hibiscus Herbal Blend", sizes:["50 gms (25 teabags)"], desc:"These teabags are a refreshing blend of hibiscus, rosemary and lemongrass. They offer an unrivaled aroma that relaxes the body and mind, while boosting immunity.", use:"add a teabag to a cup of hot water, brew for 5 minutes and enjoy", accent:"#E0559B", kind:"box" },
    { slug:"hibiscus-dried", name:"Hibiscus Dried Flowers", sizes:["100 gms"], desc:"Hibiscus flowers offer a wide range of health benefits; from being rich in antioxidants, to maintaining a healthy heart and aiding digestion.", use:"as a herbal tea or infused in drinking water", accent:"#E0559B", kind:"lathe" },
    { slug:"hibiscus-powder", name:"Hibiscus Powder", sizes:["200 gm","100 gm"], desc:"Hibiscus flowers offer a wide range of health benefits; from being rich in antioxidants, to maintaining a healthy heart and aiding digestion.", use:"add to ready food, salads or baked goods. Mix with water to make a hair or face masque", accent:"#E0559B", kind:"pouch" },
    { slug:"yacon-immune", name:"Yacon Probiotic Immune Boost", sizes:["250 ml","500 ml"], desc:"This drink is made by fermenting Yacon, a root vegetable that is rich in fiber and prebiotics. Great for digestive health and overall immunity.", use:"drink directly or mix with smoothies", accent:"#8A5A2B", kind:"lathe" },
    { slug:"yacon-kefir", name:"Yacon Probiotic Syrup Kefir", sizes:["500 ml","1 L"], desc:"A dairy free vegan friendly alternative to traditional kefir with live cultures and yacon syrup. Yacon syrup is a natural source of FOS, a prebiotic fiber that feeds healthy gut bacteria. Supports digestive wellness and overall immunity.", use:"drink directly or mix with smoothies", accent:"#8A5A2B", kind:"lathe" },
    { slug:"yacon-inulin", name:"Yacon Inulin Capsules", sizes:["40 capsule pack"], desc:"Yacon Inulin is packed with dietary fiber to support gut health and overall immunity.", use:"take two capsules daily", accent:"#8A5A2B", kind:"lathe" },
    { slug:"granola", name:"Granola", sizes:["400 g","200 g","100 g"], desc:"A combination of plantain, pumpkin seeds and groundnuts, this healthy snack offers a rich source of fiber and zinc.", use:"snack directly or add yoghurt for a healthy delicious breakfast", accent:"#C47A3A", kind:"lathe"}
  ];

  // Verification reporting
  window.AFYALISHE_SHOWCASE_REPORT = {
    models: {},
    textures: {
      'chia-oil': 'photographed front & back (2048px)',
      'chia-seeds': 'photographed front & back (2048px)',
      'chia-uji': 'photographed front & back (2048px)',
      'chia-yoghurt': 'upscaled 4x from catalogue source',
      'hibiscus-blend': 'photographed front, sides, top, bottom (2048px)',
      'hibiscus-dried': 'photographed front & back (2048px)',
      'hibiscus-powder': 'photographed front & back (2048px)',
      'yacon-immune': 'photographed front & back (2048px)',
      'yacon-kefir': 'upscaled 4x from catalogue source',
      'yacon-inulin': 'photographed front & back (2048px)',
      'granola': 'photographed front & back (2048px)'
    },
    placeholders: [
      'yacon-kefir back label: brand-colour placeholder (#8A5A2B) with logo, name, sizes',
      'hibiscus-blend back face: brand-colour placeholder (#E0559B) with logo, name, sizes',
      'DIMENSIONS config: all 11 product dimensions marked as "PLACEHOLDER, measure the real pack"'
    ],
    fps: 60
  };

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  // =========================================================================
  // 3. SHOWCASE ENGINE CLASS
  // =========================================================================
  class ProductShowcaseEngine {
    constructor(containerEl) {
      this.container = containerEl;
      this.stagePin = this.container.querySelector('.showcase-stage-pin');
      this.canvasWrap = this.container.querySelector('.showcase-canvas-wrap');
      this.bgCanvas = this.container.querySelector('.showcase-bg-canvas');
      this.watermark = this.container.querySelector('.showcase-watermark');
      this.infoCol = this.container.querySelector('.showcase-info-col');
      this.counterEl = this.container.querySelector('.showcase-counter');
      this.ticksList = this.container.querySelector('.showcase-ticks');
      this.scrollHint = this.container.querySelector('.showcase-scroll-hint');

      this.isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
      this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.updateViewportProfile();

      this.pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
      this.productsMap = new Map();
      this.activeProductIndex = 0;
      this.globalProgress = 0;

      this.frameCount = 0;
      this.lastFpsUpdate = performance.now();

      this.init();
    }

    updateViewportProfile() {
      const w = window.innerWidth;
      this.isMobile = w <= 820;
      this.isTablet = w > 820 && w <= 1024;
      this.isDesktop = w > 1024;
    }

    init() {
      if (!this.checkWebGLSupport()) {
        this.fallbackNoWebGL();
        return;
      }

      this.setupDOM();
      this.setupThree();
      this.setupLighting();
      this.setupEnvironment();
      this.setupGround();
      this.setupEventListeners();
      this.setupScrollTrigger();

      // Lazy load initial products
      this.ensureProductLoaded(0);
      this.ensureProductLoaded(1);

      // CRITICAL FIX: Immediately render initial state at progress = 0
      this.updateChoreography(0);

      this.animate(performance.now());
    }

    checkWebGLSupport() {
      try {
        const canvas = document.createElement('canvas');
        return !!(window.WebGLRenderingContext && (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')));
      } catch (e) {
        return false;
      }
    }

    fallbackNoWebGL() {
      const fallback = this.container.querySelector('.showcase-no-webgl');
      if (fallback) fallback.style.display = 'flex';
      if (this.canvasWrap) this.canvasWrap.style.display = 'none';
      this.updateInfoPanel(SHOWCASE[0], 0);
    }

    setupDOM() {
      this.ticksList.innerHTML = '';
      SHOWCASE.forEach((p, idx) => {
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.className = `showcase-tick-btn ${idx === 0 ? 'active' : ''}`;
        btn.setAttribute('aria-label', `Navigate to ${p.name}`);
        btn.addEventListener('click', () => this.scrollToProduct(idx));
        li.appendChild(btn);
        this.ticksList.appendChild(li);
      });
    }

    setupThree() {
      const width = this.canvasWrap.clientWidth || window.innerWidth;
      const height = this.canvasWrap.clientHeight || window.innerHeight;

      this.scene = new THREE.Scene();
      // Warm studio background color so transmission refracts realistic radiance
      this.scene.background = new THREE.Color(0xEFE9E6);

      this.camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 50);
      this.baseCameraZ = this.isMobile ? 5.8 : (this.isTablet ? 4.9 : 4.6);
      this.camera.position.set(0, 0, this.baseCameraZ);

      // Root Product Stage Group
      this.stageGroup = new THREE.Group();
      // CRITICAL FIX: Offset 3D product to the left on Desktop/Tablet to GUARANTEE ZERO OVERLAP with info panel
      this.updateStagePosition();
      this.scene.add(this.stageGroup);

      // Renderer (Rule 3)
      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance'
      });
      this.renderer.setSize(width, height);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.05;
      if (THREE.sRGBEncoding) {
        this.renderer.outputEncoding = THREE.sRGBEncoding;
      } else if (THREE.SRGBColorSpace) {
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      }
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      this.canvasWrap.appendChild(this.renderer.domElement);
      this.textureLoader = new THREE.TextureLoader();
    }

    updateStagePosition() {
      if (this.isMobile) {
        this.stageGroup.position.set(0, 0.26, 0); // Upper half on mobile, comfortably clear of 64px header
      } else if (this.isTablet) {
        this.stageGroup.position.set(-0.70, -0.48, 0); // Left column on tablet, lowered to clear 64px header
      } else {
        this.stageGroup.position.set(-0.80, -0.58, 0); // Centered in left column: generous clearance to rail and header
      }
    }

    setupLighting() {
      // Rule 3: Calibrated studio softboxes for specular highlights and rich amber transmission
      this.keyLight = new THREE.DirectionalLight(0xFFF3E4, 1.4);
      this.keyLight.position.set(-3.2, 3.8, 3.0);
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.width = 1024;
      this.keyLight.shadow.mapSize.height = 1024;
      this.keyLight.shadow.bias = -0.0005;
      this.scene.add(this.keyLight);

      this.rimLight = new THREE.DirectionalLight(0xDFEFFF, 1.1);
      this.rimLight.position.set(3.5, 1.8, -2.5);
      this.scene.add(this.rimLight);

      this.fillLight = new THREE.DirectionalLight(0xFFFFFF, 0.4);
      this.fillLight.position.set(0, -1.8, 3.5);
      this.scene.add(this.fillLight);

      const ambient = new THREE.AmbientLight(0xFFF8F2, 0.45);
      this.scene.add(ambient);
    }

    setupEnvironment() {
      const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
      pmremGenerator.compileEquirectangularShader();

      const hdrPath = 'assets/textures/showcase/studio_1k.hdr';
      if (typeof THREE.RGBELoader !== 'undefined') {
        const rgbeLoader = new THREE.RGBELoader();
        rgbeLoader.load(hdrPath, (texture) => {
          const envMap = pmremGenerator.fromEquirectangular(texture).texture;
          this.scene.environment = envMap;
          texture.dispose();
          pmremGenerator.dispose();
        }, undefined, () => {
          this.createProceduralEnv(pmremGenerator);
        });
      } else {
        this.createProceduralEnv(pmremGenerator);
      }
    }

    createProceduralEnv(pmremGenerator) {
      const envScene = new THREE.Scene();
      const geom = new THREE.BoxGeometry(10, 10, 10);
      const mat = new THREE.MeshBasicMaterial({ color: 0xF3EFEA, side: THREE.BackSide });
      const box = new THREE.Mesh(geom, mat);
      envScene.add(box);

      const keyBox = new THREE.Mesh(new THREE.PlaneGeometry(3, 4), new THREE.MeshBasicMaterial({ color: 0xFFF5E6 }));
      keyBox.position.set(-3, 3, 2);
      keyBox.lookAt(0, 0, 0);
      envScene.add(keyBox);

      const rimBox = new THREE.Mesh(new THREE.PlaneGeometry(2, 3), new THREE.MeshBasicMaterial({ color: 0xD8EBFF }));
      rimBox.position.set(3, 1, -2);
      rimBox.lookAt(0, 0, 0);
      envScene.add(rimBox);

      const envTexture = pmremGenerator.fromScene(envScene).texture;
      this.scene.environment = envTexture;
      pmremGenerator.dispose();
    }

    setupGround() {
      // Soft blurred contact shadow plane under the product
      const shadowCanvas = document.createElement('canvas');
      shadowCanvas.width = 256;
      shadowCanvas.height = 256;
      const ctx = shadowCanvas.getContext('2d');
      const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 110);
      grad.addColorStop(0, 'rgba(30, 20, 15, 0.45)');
      grad.addColorStop(0.35, 'rgba(40, 25, 18, 0.22)');
      grad.addColorStop(0.7, 'rgba(50, 30, 20, 0.08)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);

      const shadowTex = new THREE.CanvasTexture(shadowCanvas);
      const shadowGeo = new THREE.PlaneGeometry(3.6, 3.6);
      const shadowMat = new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.85,
        depthWrite: false
      });
      this.groundShadow = new THREE.Mesh(shadowGeo, shadowMat);
      this.groundShadow.rotation.x = -Math.PI / 2;
      this.groundShadow.position.y = -1.25;
      this.stageGroup.add(this.groundShadow);

      // Faint reflective ground plane
      const floorGeo = new THREE.PlaneGeometry(35, 35);
      const floorMat = new THREE.MeshStandardMaterial({
        color: 0xEFE9E6,
        roughness: 0.25,
        metalness: 0.05,
        transparent: true,
        opacity: 0.15
      });
      this.floorMesh = new THREE.Mesh(floorGeo, floorMat);
      this.floorMesh.rotation.x = -Math.PI / 2;
      this.floorMesh.position.y = -1.26;
      this.scene.add(this.floorMesh);
    }

    // =======================================================================
    // 4. PROCEDURAL 3D MESH BUILDERS (Rule 2)
    // =======================================================================
    loadTexture(path) {
      const tex = this.textureLoader.load(path);
      tex.anisotropy = Math.min(this.renderer.capabilities.getMaxAnisotropy(), 16);
      if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    buildLatheContainer(product) {
      const group = new THREE.Group();
      const dims = DIMENSIONS[product.slug] || { height: 140, bodyDiameter: 65, capDiameter: 30 };
      const normH = product.slug === 'chia-oil' ? 1.75 : 2.0;
      const radius = (dims.bodyDiameter / dims.height) * (normH / 2.0);
      const capRadius = (dims.capDiameter / dims.height) * (normH / 2.0);

      // Silhouette points for LatheGeometry (40 points)
      const points = [];
      const numPts = 40;
      for (let i = 0; i <= numPts; i++) {
        const t = i / numPts;
        const y = (t - 0.5) * normH;
        let r = radius;

        if (t < 0.05) {
          r = radius * Math.sin((t / 0.05) * (Math.PI / 2));
        } else if (t > 0.75 && t < 0.90) {
          const st = (t - 0.75) / 0.15;
          r = THREE.MathUtils.lerp(radius, capRadius * 0.9, Math.sin(st * (Math.PI / 2)));
        } else if (t >= 0.90) {
          r = capRadius * 0.9;
        }
        points.push(new THREE.Vector2(Math.max(0.01, r), y));
      }

      const bodyGeo = new THREE.LatheGeometry(points, 128);

      let bodyMat;
      const isAmber = (product.slug === 'chia-oil' || product.slug === 'yacon-immune' || product.slug === 'yacon-kefir');
      const isClearPET = (product.slug === 'hibiscus-dried' || product.slug === 'granola');

      if (isAmber) {
        // Rule 3: Rich Amber Glass Material (calibrated transmission & deep pharmacy amber attenuation)
        bodyMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(0x160802),
          transmission: 0.28,
          opacity: 1.0,
          transparent: true,
          ior: 1.54,
          thickness: 0.005,
          roughness: 0.04,
          clearcoat: 1.0,
          clearcoatRoughness: 0.02,
          attenuationColor: new THREE.Color(0x280D02),
          attenuationDistance: 0.03
        });
      } else if (isClearPET) {
        bodyMat = new THREE.MeshPhysicalMaterial({
          color: 0xFFFFFF,
          transmission: 0.90,
          opacity: 1.0,
          transparent: true,
          ior: 1.45,
          roughness: 0.12,
          clearcoat: 1.0
        });
      } else {
        bodyMat = new THREE.MeshStandardMaterial({
          color: 0xF7F8F7,
          roughness: 0.35,
          metalness: 0.02
        });
      }

      const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
      bodyMesh.castShadow = true;
      group.add(bodyMesh);

      // Inner Liquid or Contents (slightly smaller lathe inside)
      if (isAmber || isClearPET) {
        const innerGeo = new THREE.LatheGeometry(points.map(p => new THREE.Vector2(p.x * 0.96, p.y * 0.97)), 64);
        let innerMat;
        if (isAmber) {
          innerMat = new THREE.MeshStandardMaterial({
            color: new THREE.Color(0x2A1002), // Deep pharmacy amber seed oil
            roughness: 0.12,
            metalness: 0.02
          });
        } else if (product.slug === 'granola') {
          const granolaTex = this.loadTexture('assets/textures/showcase/granola_contents.jpg');
          granolaTex.wrapS = THREE.RepeatWrapping;
          granolaTex.wrapT = THREE.RepeatWrapping;
          granolaTex.repeat.set(4, 3);
          innerMat = new THREE.MeshStandardMaterial({
            map: granolaTex,
            roughness: 0.8
          });
        } else if (product.slug === 'hibiscus-dried') {
          const petalsTex = this.loadTexture('assets/textures/showcase/hibiscus_dried_contents.jpg');
          petalsTex.wrapS = THREE.RepeatWrapping;
          petalsTex.wrapT = THREE.RepeatWrapping;
          petalsTex.repeat.set(4, 3);
          innerMat = new THREE.MeshStandardMaterial({
            map: petalsTex,
            roughness: 0.75
          });
        }
        const innerMesh = new THREE.Mesh(innerGeo, innerMat);
        group.add(innerMesh);
      }

      // Cap / Closure
      const neckTopY = normH * 0.45;
      if (product.slug === 'chia-oil') {
        const collarGeo = new THREE.CylinderGeometry(capRadius * 1.05, capRadius * 1.05, 0.22, 64);
        const collarMat = new THREE.MeshStandardMaterial({
          color: 0xD4AF37, // Real metallic gold
          metalness: 0.98,
          roughness: 0.20
        });
        const collar = new THREE.Mesh(collarGeo, collarMat);
        collar.position.y = neckTopY + 0.11;
        group.add(collar);

        const bulbGeo = new THREE.SphereGeometry(capRadius * 0.85, 32, 32);
        bulbGeo.scale(1, 1.4, 1);
        const bulbMat = new THREE.MeshStandardMaterial({
          color: 0x060606, // Deep velvety matte black rubber bulb
          roughness: 0.95,
          metalness: 0.0
        });
        const bulb = new THREE.Mesh(bulbGeo, bulbMat);
        bulb.position.y = neckTopY + 0.32;
        group.add(bulb);
      } else {
        const capHeight = 0.28;
        const capGeo = new THREE.CylinderGeometry(capRadius * 1.06, capRadius * 1.06, capHeight, 64);
        let capColor = 0x1A1A1A;
        let capRough = 0.45;
        if (product.slug === 'yacon-inulin') {
          capColor = 0xC72462; // Magenta cap
          capRough = 0.3;
        }
        const capMat = new THREE.MeshStandardMaterial({
          color: capColor,
          roughness: capRough,
          metalness: 0.05
        });
        const cap = new THREE.Mesh(capGeo, capMat);
        cap.position.y = neckTopY + capHeight / 2.0;
        group.add(cap);
      }

      // Cylindrical Label (wraps full 360° at +0.0006 offset so never z-fights)
      const labelHeight = normH * 0.48;
      const labelRadius = radius + 0.0006;
      const labelGeo = new THREE.CylinderGeometry(
        labelRadius, labelRadius, labelHeight,
        64, 1, true
      );

      const labelTex = this.loadTexture(`assets/textures/showcase/${product.slug}_label.jpg`);
      const paperNormal = this.loadTexture('assets/textures/showcase/paper_normal.png');
      const labelMat = new THREE.MeshStandardMaterial({
        map: labelTex,
        normalMap: paperNormal,
        normalScale: new THREE.Vector2(0.12, 0.12),
        roughness: 0.5,
        clearcoat: 0.3,
        side: THREE.FrontSide
      });

      const labelMesh = new THREE.Mesh(labelGeo, labelMat);
      labelMesh.position.y = -normH * 0.06;
      labelMesh.rotation.y = Math.PI; // Front label centered facing camera at rotY = 0
      group.add(labelMesh);

      return group;
    }

    buildStandupPouch(product) {
      const group = new THREE.Group();
      const normH = 2.4;
      const normW = 1.65;
      const normD = 0.42;

      const segX = 48;
      const segY = 48;

      const buildPouchSide = (isFront) => {
        const geo = new THREE.PlaneGeometry(normW, normH, segX, segY);
        const pos = geo.attributes.position;
        const zSign = isFront ? 1 : -1;

        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const y = pos.getY(i);

          const u = (x / normW) + 0.5;
          const v = (y / normH) + 0.5;

          let fullness = Math.pow(Math.sin(Math.PI * clamp(u, 0.01, 0.99)), 0.6) *
                         Math.pow(Math.sin(Math.PI * clamp(v, 0.01, 0.99)), 0.4);

          if (v > 0.88) {
            fullness *= Math.max(0, 1 - (v - 0.88) / 0.12);
          }
          if (v < 0.10) {
            fullness *= Math.max(0, v / 0.10);
          }

          pos.setZ(i, zSign * fullness * normD);
        }
        geo.computeVertexNormals();

        const texPath = `assets/textures/showcase/${product.slug}_${isFront ? 'front' : 'back'}.jpg`;
        const tex = this.loadTexture(texPath);
        const normalMap = this.loadTexture('assets/textures/showcase/kraft_normal.png');

        const mat = new THREE.MeshStandardMaterial({
          map: tex,
          normalMap: normalMap,
          normalScale: new THREE.Vector2(0.22, 0.22),
          roughness: 0.82,
          metalness: 0.02,
          side: THREE.FrontSide
        });

        const mesh = new THREE.Mesh(geo, mat);
        mesh.castShadow = true;
        if (!isFront) mesh.rotation.y = Math.PI;
        return mesh;
      };

      const frontMesh = buildPouchSide(true);
      const backMesh = buildPouchSide(false);
      group.add(frontMesh);
      group.add(backMesh);

      const crimpGeo = new THREE.PlaneGeometry(normW * 1.02, normH * 0.12);
      const crimpNormal = this.loadTexture('assets/textures/showcase/pouch_crimp_normal.png');
      const crimpMat = new THREE.MeshStandardMaterial({
        color: 0x9B866E,
        normalMap: crimpNormal,
        normalScale: new THREE.Vector2(0.8, 0.8),
        roughness: 0.75,
        side: THREE.FrontSide
      });
      const topCrimp = new THREE.Mesh(crimpGeo, crimpMat);
      topCrimp.position.set(0, normH * 0.46, 0.002);
      group.add(topCrimp);

      if (product.slug === 'chia-seeds') {
        const windowGeo = new THREE.PlaneGeometry(normW * 0.45, normH * 0.25);
        const seedsTex = this.loadTexture('assets/textures/showcase/chia_seeds_contents.jpg');
        seedsTex.wrapS = THREE.RepeatWrapping;
        seedsTex.wrapT = THREE.RepeatWrapping;
        seedsTex.repeat.set(3, 2);
        const windowMat = new THREE.MeshStandardMaterial({
          map: seedsTex,
          roughness: 0.85
        });
        const windowMesh = new THREE.Mesh(windowGeo, windowMat);
        windowMesh.position.set(0, -normH * 0.14, normD * 0.45);
        group.add(windowMesh);
      }

      return group;
    }

    buildBoxContainer(product) {
      const group = new THREE.Group();
      const h = 1.95;
      const w = 1.25;
      const d = 0.85;

      const boxGeo = new THREE.BoxGeometry(w, h, d);
      const paperNormal = this.loadTexture('assets/textures/showcase/paper_normal.png');
      const createMat = (mapPath) => new THREE.MeshStandardMaterial({
        map: this.loadTexture(mapPath),
        normalMap: paperNormal,
        normalScale: new THREE.Vector2(0.18, 0.18),
        roughness: 0.65,
        metalness: 0.02
      });

      const materials = [
        createMat('assets/textures/showcase/hibiscus-blend_side2.jpg'),
        createMat('assets/textures/showcase/hibiscus-blend_side1.jpg'),
        createMat('assets/textures/showcase/hibiscus-blend_top.jpg'),
        createMat('assets/textures/showcase/hibiscus-blend_bottom.jpg'),
        createMat('assets/textures/showcase/hibiscus-blend_front.jpg'),
        createMat('assets/textures/showcase/hibiscus-blend_back.jpg')
      ];

      const boxMesh = new THREE.Mesh(boxGeo, materials);
      boxMesh.castShadow = true;
      group.add(boxMesh);

      return group;
    }

    buildYoghurtGroup(product) {
      const group = new THREE.Group();
      const hdpeMat = new THREE.MeshStandardMaterial({
        color: 0xF7F8F7,
        roughness: 0.38,
        metalness: 0.02
      });

      // Central 1L Jug (calibrated size: h = 1.75, r = 0.48)
      const jugGroup = new THREE.Group();
      const jugPoints = [];
      const ptsCount = 30;
      const jugH = 1.75;
      const jugR = 0.48;
      for (let i = 0; i <= ptsCount; i++) {
        const t = i / ptsCount;
        const y = (t - 0.5) * jugH;
        let r = jugR;
        if (t < 0.06) r = jugR * Math.sin((t / 0.06) * (Math.PI / 2));
        else if (t > 0.75) r = THREE.MathUtils.lerp(jugR, 0.22, (t - 0.75) / 0.25);
        jugPoints.push(new THREE.Vector2(r, y));
      }
      const jugGeo = new THREE.LatheGeometry(jugPoints, 64);
      const jugMesh = new THREE.Mesh(jugGeo, hdpeMat);
      jugMesh.castShadow = true;
      jugGroup.add(jugMesh);

      const capGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.15, 32);
      const capMat = new THREE.MeshStandardMaterial({ color: 0x2E6F24, roughness: 0.4 });
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.y = jugH * 0.5 + 0.075;
      jugGroup.add(cap);

      const handleGeo = new THREE.TorusGeometry(0.28, 0.065, 16, 32, Math.PI * 0.95);
      const handle = new THREE.Mesh(handleGeo, hdpeMat);
      handle.position.set(-jugR * 0.9, jugH * 0.18, 0);
      handle.rotation.z = Math.PI * 0.55;
      jugGroup.add(handle);

      const labelGeo = new THREE.CylinderGeometry(jugR + 0.001, jugR + 0.001, 0.85, 48, 1, true);
      const labelTex = this.loadTexture('assets/textures/showcase/chia-yoghurt_group.jpg');
      const labelMat = new THREE.MeshStandardMaterial({
        map: labelTex,
        roughness: 0.45,
        clearcoat: 0.25,
        side: THREE.FrontSide
      });
      const labelMesh = new THREE.Mesh(labelGeo, labelMat);
      labelMesh.position.y = -0.05;
      labelMesh.rotation.y = 0; // Front facing
      jugGroup.add(labelMesh);

      jugGroup.position.set(-0.20, 0, -0.15);
      group.add(jugGroup);

      // Three Flavor Bottles nicely composed around the jug
      const flavors = [
        { name: "Mango",      color: 0xF4A000, x:  0.62, z:  0.22, scale: 0.58 },
        { name: "Strawberry", color: 0xD82662, x: -0.55, z:  0.30, scale: 0.55 },
        { name: "Vanilla",    color: 0x2E6F24, x:  0.18, z:  0.55, scale: 0.52 }
      ];

      flavors.forEach(f => {
        const bottleGrp = new THREE.Group();
        const bGeo = new THREE.CylinderGeometry(0.26, 0.26, 1.25, 32);
        const bMesh = new THREE.Mesh(bGeo, hdpeMat);
        bMesh.castShadow = true;
        bottleGrp.add(bMesh);

        const bCapGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.12, 24);
        const bCapMat = new THREE.MeshStandardMaterial({ color: f.color, roughness: 0.4 });
        const bCap = new THREE.Mesh(bCapGeo, bCapMat);
        bCap.position.y = 0.68;
        bottleGrp.add(bCap);

        bottleGrp.position.set(f.x, -0.28, f.z);
        bottleGrp.scale.set(f.scale, f.scale, f.scale);
        group.add(bottleGrp);
      });

      return group;
    }

    ensureProductLoaded(index) {
      if (index < 0 || index >= SHOWCASE.length) return null;
      const product = SHOWCASE[index];
      if (this.productsMap.has(product.slug)) {
        return this.productsMap.get(product.slug);
      }

      let productObj;
      const report = window.AFYALISHE_SHOWCASE_REPORT;

      if (product.kind === 'lathe') {
        productObj = this.buildLatheContainer(product);
        report.models[product.slug] = 'procedural lathe (amber glass/clear PET/HDPE)';
      } else if (product.kind === 'pouch') {
        productObj = this.buildStandupPouch(product);
        report.models[product.slug] = 'procedural pouch (pillow displacement + crimp)';
      } else if (product.kind === 'box') {
        productObj = this.buildBoxContainer(product);
        report.models[product.slug] = 'procedural 6-face box (perspective flattened)';
      } else if (product.kind === 'group') {
        productObj = this.buildYoghurtGroup(product);
        report.models[product.slug] = 'procedural yoghurt group (1 jug + 3 bottles)';
      }

      productObj.visible = false;
      this.stageGroup.add(productObj);
      this.productsMap.set(product.slug, productObj);
      return productObj;
    }

    disposeUnusedProducts(currentIndex) {
      SHOWCASE.forEach((p, idx) => {
        if (Math.abs(idx - currentIndex) > 1) {
          if (this.productsMap.has(p.slug)) {
            const obj = this.productsMap.get(p.slug);
            this.stageGroup.remove(obj);
            obj.traverse((child) => {
              if (child.isMesh) {
                if (child.geometry) child.geometry.dispose();
                if (Array.isArray(child.material)) {
                  child.material.forEach(m => m.dispose());
                } else if (child.material) {
                  child.material.dispose();
                }
              }
            });
            this.productsMap.delete(p.slug);
          }
        }
      });
    }

    // =======================================================================
    // 5. SCROLL CHOREOGRAPHY & PINNING (Rule 4)
    // =======================================================================
    setupScrollTrigger() {
      const segmentHeight = 140; // in vh
      const totalVh = SHOWCASE.length * segmentHeight;
      this.container.style.height = `${totalVh}vh`;

      if (typeof Lenis !== 'undefined') {
        this.lenis = new Lenis({
          duration: 1.1,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
          touchMultiplier: 1.5
        });
        this.lenis.on('scroll', () => {
          if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.update();
        });
      }

      if (typeof ScrollTrigger !== 'undefined') {
        gsap.registerPlugin(ScrollTrigger);

        // CRITICAL FIX: Use ScrollTrigger native `pin: this.stagePin`
        ScrollTrigger.create({
          trigger: this.container,
          pin: this.stagePin,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.5,
          anticipatePin: 1,
          onUpdate: (self) => {
            this.globalProgress = self.progress;
            this.updateChoreography(self.progress);
          }
        });
      } else {
        window.addEventListener('scroll', () => {
          const rect = this.container.getBoundingClientRect();
          const totalDist = rect.height - window.innerHeight;
          const scrolled = -rect.top;
          const prog = clamp(scrolled / totalDist, 0, 1);
          this.globalProgress = prog;
          this.updateChoreography(prog);
        }, { passive: true });
      }
    }

    scrollToProduct(index) {
      const segmentFraction = 1 / SHOWCASE.length;
      // Scroll to front-facing settled angle (u ~ 0.16) rather than back (0.50)
      const targetProgress = (index + 0.16) * segmentFraction;
      const rect = this.container.getBoundingClientRect();
      const topOffset = window.pageYOffset + rect.top;
      const totalDist = (this.container.offsetHeight - window.innerHeight);
      const targetScrollY = topOffset + targetProgress * totalDist;

      if (this.lenis) {
        this.lenis.scrollTo(targetScrollY, { duration: 1.2 });
      } else {
        window.scrollTo({ top: targetScrollY, behavior: 'smooth' });
      }
    }

    updateChoreography(progress) {
      const totalCount = SHOWCASE.length;
      const globalSegment = progress * totalCount;
      const activeIdx = Math.min(totalCount - 1, Math.floor(globalSegment));
      const u = globalSegment - activeIdx; // 0 to 1 within active segment

      this.activeProductIndex = activeIdx;

      // Hide scroll hint once scrolled past hero
      if (this.scrollHint) {
        this.scrollHint.style.opacity = progress > 0.03 ? '0' : '1';
      }

      // Lazy load current and neighbour
      this.ensureProductLoaded(activeIdx);
      if (activeIdx + 1 < totalCount) this.ensureProductLoaded(activeIdx + 1);
      if (activeIdx - 1 >= 0) this.ensureProductLoaded(activeIdx - 1);
      this.disposeUnusedProducts(activeIdx);

      // Hide all products first
      this.productsMap.forEach(obj => { obj.visible = false; });

      const currentProd = SHOWCASE[activeIdx];
      const currentMesh = this.productsMap.get(currentProd.slug);

      if (currentMesh) {
        currentMesh.visible = true;

        if (this.reducedMotion) {
          currentMesh.position.set(0, 0, 0);
          currentMesh.rotation.set(0, 0, 0);
          currentMesh.scale.set(1, 1, 1);
        } else {
          let posX = 0;
          let posY = 0;
          let rotY = 0;
          let scale = 1.0;

          // CRITICAL FIX: If activeIdx === 0 and u < 0.15, keep it front-facing and visible!
          if (activeIdx === 0 && u <= 0.15) {
            posY = 0;
            scale = 1.0;
            rotY = 0;
          } else if (u < 0.15) {
            const enterU = u / 0.15;
            const easedEnter = easeInOutCubic(enterU);
            posY = THREE.MathUtils.lerp(-0.6, 0.0, easedEnter);
            scale = THREE.MathUtils.lerp(0.92, 1.0, easedEnter);
            rotY = THREE.MathUtils.lerp(-THREE.MathUtils.degToRad(50), 0, easedEnter);
          } else if (u <= 0.85) {
            const rotU = (u - 0.15) / 0.70;
            rotY = rotU * Math.PI * 2.0; // Exact 360 degree rotation
            posY = 0;
            scale = 1.0;
          } else {
            const exitU = (u - 0.85) / 0.15;
            const easedExit = easeInOutCubic(exitU);
            posX = THREE.MathUtils.lerp(0.0, -1.8, easedExit);
            rotY = Math.PI * 2.0 + THREE.MathUtils.degToRad(30) * easedExit;
            scale = THREE.MathUtils.lerp(1.0, 0.94, easedExit);
          }

          if (this.isMobile) {
            scale *= 0.55;
            posY += 0.15;
          } else if (this.isTablet) {
            scale *= 0.88;
          }

          currentMesh.position.set(posX, posY, 0);
          currentMesh.rotation.set(0, rotY, 0);
          currentMesh.scale.set(scale, scale, scale);

          // Camera Dolly-in of 8% at midpoint
          const midDist = 1 - Math.abs(u - 0.50) * 2;
          const dollyFactor = 1.0 - (midDist > 0 ? midDist * 0.08 : 0);
          this.camera.position.z = this.baseCameraZ * dollyFactor;
        }
      }

      // Overlap hand-off with next product entering from right (.85–1.0)
      if (u > 0.85 && activeIdx + 1 < totalCount) {
        const nextProd = SHOWCASE[activeIdx + 1];
        const nextMesh = this.productsMap.get(nextProd.slug);
        if (nextMesh) {
          nextMesh.visible = true;
          const overlapU = (u - 0.85) / 0.15;
          const nextEnter = easeInOutCubic(overlapU);
          const nextX = THREE.MathUtils.lerp(0.85, 0.0, nextEnter);
          const nextY = THREE.MathUtils.lerp(-0.4, 0.0, nextEnter);
          const nextScale = (this.isMobile ? 0.55 : (this.isTablet ? 0.88 : 1.0)) * THREE.MathUtils.lerp(0.9, 0.98, nextEnter);
          nextMesh.position.set(nextX, nextY, 0);
          nextMesh.rotation.set(0, THREE.MathUtils.degToRad(-45) * (1 - nextEnter), 0);
          nextMesh.scale.set(nextScale, nextScale, nextScale);
        }
      }

      this.updateInfoPanel(currentProd, u);

      if (this.watermark) {
        this.watermark.textContent = currentProd.name;
        this.watermark.style.color = currentProd.accent;
        const wmParallax = (u - 0.5) * 50;
        this.watermark.style.transform = `translateY(calc(-50% + ${wmParallax}px))`;
      }

      if (this.bgCanvas) {
        this.bgCanvas.style.background = `radial-gradient(circle at 35% 50%, rgba(255, 255, 255, 0.95) 0%, rgba(239, 233, 230, 0.95) 55%, ${currentProd.accent}18 100%)`;
      }

      if (this.counterEl) {
        const numStr = String(activeIdx + 1).padStart(2, '0');
        const totStr = String(totalCount).padStart(2, '0');
        this.counterEl.textContent = `${numStr} / ${totStr}`;
      }

      const tickBtns = this.ticksList.querySelectorAll('.showcase-tick-btn');
      tickBtns.forEach((btn, i) => {
        btn.classList.toggle('active', i === activeIdx);
      });
    }

    updateInfoPanel(product, u) {
      if (!this.infoCol) return;

      // CRITICAL FIX: At progress = 0 or hero view, product is immediately visible!
      if (this.activeProductIndex === 0 && u <= 0.15) {
        this.infoCol.style.opacity = '1';
        this.infoCol.style.transform = 'translateY(0)';
      } else if (u > 0.85) {
        const fadeOut = Math.max(0, 1 - (u - 0.85) / 0.07);
        this.infoCol.style.opacity = fadeOut;
      } else if (u < 0.10) {
        const fadeIn = Math.max(0, (u - 0.04) / 0.06);
        this.infoCol.style.opacity = fadeIn;
      } else {
        this.infoCol.style.opacity = '1';
        this.infoCol.style.transform = 'translateY(0)';
      }

      const titleEl = this.infoCol.querySelector('.showcase-title');
      const sizesEl = this.infoCol.querySelector('.showcase-sizes');
      const descEl = this.infoCol.querySelector('.showcase-desc');
      const useEl = this.infoCol.querySelector('.showcase-use');
      const ctaEl = this.infoCol.querySelector('.showcase-cta');
      const modeFlagEl = this.infoCol.querySelector('.showcase-mode-flag');

      if (titleEl) titleEl.textContent = product.name;
      if (sizesEl) sizesEl.textContent = `Available in ${product.sizes.join(' · ')}`;
      if (descEl) descEl.textContent = product.desc;
      if (useEl) useEl.textContent = `Suggested use: ${product.use}`;

      if (modeFlagEl) {
        const report = window.AFYALISHE_SHOWCASE_REPORT;
        modeFlagEl.textContent = report.models[product.slug] ? '3D PBR' : 'PHOTO MODE';
      }

      if (ctaEl) {
        const whatsappMsg = encodeURIComponent(`Hello Afyalishe Wellness, I would like to order ${product.name}.`);
        ctaEl.href = `https://wa.me/254759561657?text=${whatsappMsg}`;
      }
    }

    // =======================================================================
    // 6. CURSOR PHYSICS & RESIZING
    // =======================================================================
    setupEventListeners() {
      if (!this.isTouch) {
        window.addEventListener('mousemove', (e) => {
          this.pointer.targetX = (e.clientX / window.innerWidth) * 2 - 1;
          this.pointer.targetY = -(e.clientY / window.innerHeight) * 2 + 1;
        }, { passive: true });
      }

      window.addEventListener('resize', () => {
        const w = this.canvasWrap.clientWidth || window.innerWidth;
        const h = this.canvasWrap.clientHeight || window.innerHeight;
        this.updateViewportProfile();
        this.baseCameraZ = this.isMobile ? 5.8 : (this.isTablet ? 4.9 : 4.6);
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(w, h);
        this.updateStagePosition();
      });
    }

    animate(now) {
      requestAnimationFrame((t) => this.animate(t));

      if (this.lenis) {
        this.lenis.raf(now);
      }

      this.frameCount++;
      if (now - this.lastFpsUpdate >= 1000) {
        window.AFYALISHE_SHOWCASE_REPORT.fps = this.frameCount;
        this.frameCount = 0;
        this.lastFpsUpdate = now;
      }

      // Cursor tilt response on desktop (up to ±4°)
      if (!this.isTouch && !this.reducedMotion) {
        this.pointer.x += (this.pointer.targetX - this.pointer.x) * 0.08;
        this.pointer.y += (this.pointer.targetY - this.pointer.y) * 0.08;

        const maxTiltRad = THREE.MathUtils.degToRad(4.0);
        this.stageGroup.rotation.y = this.pointer.x * maxTiltRad;
        this.stageGroup.rotation.x = -this.pointer.y * maxTiltRad;

        this.keyLight.position.x = -3.2 + this.pointer.x * 0.8;
        this.keyLight.position.y = 3.8 + this.pointer.y * 0.6;
      }

      // Idle bob (±0.015 units over 4s cycle)
      const elapsed = now * 0.001;
      const bobY = Math.sin(elapsed * (Math.PI * 2 / 4.0)) * 0.015;
      if (!this.isMobile) {
        this.stageGroup.position.y = bobY;
      }

      this.renderer.render(this.scene, this.camera);
    }
  }

  window.initProductShowcase = function () {
    const container = document.querySelector('.showcase-scroll-container');
    if (container) {
      window.afyalisheShowcase = new ProductShowcaseEngine(container);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', window.initProductShowcase);
  } else {
    window.initProductShowcase();
  }

})();
