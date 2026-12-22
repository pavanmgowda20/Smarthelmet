/* Smart Safety Helmet — Realistic 3D Digital Twin (Three.js r147) */
(function (global) {
  const COMPONENT_INFO = {
    esp32: {
      name: 'ESP32 Microcontroller',
      role: 'Central dual-core WiFi + BLE brain coordinating all sensors, LEDs, GSM, GPS, and buzzer alerts.',
      pins: 'I2C: GPIO21(SDA)/22(SCL) • GPS: 16/17 • GSM: 26/27 • MQ-3: GPIO34 • HC-SR04: 5/18 • Buzzer: 19 • LEDs: 23/25/32',
      offset: [0, 0.0, 0.0],
      explode: [0, -0.58, 0.0],
      labelAnchor: [0, -0.14, 0.0]
    },
    gps: {
      name: 'GPS Module (NEO-6M)',
      role: 'High-sensitivity ceramic patch receiver providing live real-time coordinates, speed, heading, and altitude for tracking & SOS links.',
      pins: 'VCC → 3.3V/5V  •  GND → GND  •  TX → ESP32 GPIO16  •  RX → ESP32 GPIO17',
      offset: [-0.46, 0.14, -0.56],
      explode: [-1.15, -0.2, -1.05],
      labelAnchor: [-0.46, -0.02, -0.56]
    },
    gsm: {
      name: 'GSM Module (SIM800L)',
      role: 'Quad-band cellular modem that sends emergency SMS alerts with Google Maps coordinates and dials emergency contacts.',
      pins: 'VCC → 4.0V Li-Ion  •  GND → GND  •  TX → ESP32 GPIO26  •  RX → ESP32 GPIO27',
      offset: [0.46, 0.12, -0.50],
      explode: [1.18, -0.2, -0.95],
      labelAnchor: [0.46, -0.02, -0.50]
    },
    mpu6050: {
      name: 'MPU6050 Sensor',
      role: '6-axis accelerometer & gyroscope continuously monitoring G-force impact spikes and sudden helmet tumble orientation.',
      pins: 'VCC → 3.3V  •  GND → GND  •  SDA → GPIO21  •  SCL → GPIO22  •  INT → GPIO4',
      offset: [-0.52, -0.02, 0.16],
      explode: [-1.25, -0.68, 0.16],
      labelAnchor: [-0.52, -0.14, 0.16]
    },
    mq3: {
      name: 'MQ-3 Alcohol Sensor',
      role: 'Electrochemical ethanol vapor sensor inside the chin airflow cavity triggering ignition lock & red alert LEDs above threshold.',
      pins: 'VCC → 5V  •  GND → GND  •  A0 → ESP32 GPIO34 (ADC)  •  D0 → GPIO35',
      offset: [0.54, -0.02, 0.24],
      explode: [1.26, -0.66, 0.28],
      labelAnchor: [0.54, -0.16, 0.24]
    },
    ultrasonic: {
      name: 'Ultrasonic Sensor (HC-SR04)',
      role: 'Dual 40kHz acoustic transducers measuring approaching obstacles in real time and ramping piezo buzzer urgency.',
      pins: 'VCC → 5V  •  GND → GND  •  TRIG → GPIO5  •  ECHO → GPIO18 (voltage divider)',
      offset: [0.22, -0.16, 0.72],
      explode: [0.68, -0.98, 1.32],
      labelAnchor: [0.22, -0.34, 0.72]
    },
    battery: {
      name: 'Battery (Rechargeable)',
      role: '3.7V 2500mAh Li-Ion protected pack powering ESP32, sensors, GSM bursts, GPS lock, and exterior smart LEDs.',
      pins: 'PCM Out → TP4056 / Boost 5V & Buck 4.0V  •  ADC Sense → GPIO33',
      offset: [-0.56, -0.18, 0.70],
      explode: [-1.22, -0.95, 1.05],
      labelAnchor: [-0.56, -0.36, 0.70]
    },
    buzzer: {
      name: 'Buzzer (Piezo Alarm)',
      role: 'High-dB acoustic alert driver producing proximity pips, alcohol warnings, safe chimes, and emergency SOS siren.',
      pins: '(+) → ESP32 GPIO19 via NPN transistor  •  (-) → GND',
      offset: [-0.02, -0.26, 1.08],
      explode: [-0.04, -1.25, 1.62],
      labelAnchor: [-0.02, -0.44, 1.08]
    }
  };

  /* Sculpted parametric full-face motorcycle helmet point evaluator */
  function evalHelmetPoint(u, v, scale) {
    // u: azimuth (-PI..PI), 0 = front (+Z), PI = rear (-Z), +PI/2 = right (+X)
    // v: 0 = crown top, 1 = bottom neck skirt
    const phi = v * Math.PI * 0.73; // 0 to ~131 deg
    const sinP = Math.sin(phi);
    const cosP = Math.cos(phi);

    const sinU = Math.sin(u);
    const cosU = Math.cos(u);
    const front = Math.max(0, cosU);
    const back = Math.max(0, -cosU);
    const side = Math.abs(sinU);

    // Base aerodynamic oval
    let rx = 1.06;
    let rz = 1.28;
    let ry = 1.18;

    // Taper slightly at bottom for snug realistic jaw/neck profile
    const neckTaper = Math.pow(Math.max(0, (v - 0.62) / 0.38), 1.6);
    rx *= (1 - 0.14 * neckTaper * (1 - 0.45 * front));
    rz *= (1 - 0.08 * neckTaper * back);

    // Forward-jutting aggressive chin bar
    const chinFactor = Math.pow(front, 2.2) * Math.exp(-Math.pow((v - 0.84) / 0.20, 2));
    const chinExtend = 0.28 * chinFactor;
    const chinDrop = 0.16 * Math.pow(front, 1.8) * Math.pow(Math.max(0, (v - 0.55) / 0.45), 1.25);

    // Slight lower cheek flare
    const cheekFlare = 0.08 * Math.pow(side, 2.2) * Math.exp(-Math.pow((v - 0.74) / 0.18, 2));

    // Crown subtle aero twin ridges & center spine
    const crownMask = Math.exp(-Math.pow((v - 0.28) / 0.24, 2));
    const ridgeSide = Math.exp(-Math.pow((Math.abs(u) - 0.58) / 0.16, 2)) * 0.055 * crownMask * (0.4 + 0.6 * back);
    const centerSpine = Math.exp(-Math.pow(u / 0.16, 2)) * 0.032 * Math.exp(-Math.pow((v - 0.26) / 0.28, 2));
    const rearSpine = Math.exp(-Math.pow((Math.abs(u) - Math.PI) / 0.20, 2)) * 0.045 * Math.exp(-Math.pow((v - 0.36) / 0.26, 2));

    // Aggressive rear spoiler ducktail lip
    const spoiler = 0.20 * Math.pow(back, 2.4) * Math.exp(-Math.pow((v - 0.58) / 0.11, 2));

    // Sculpted side crease indentation near lower-mid shell
    const sideCrease = -0.038 * Math.exp(-Math.pow((v - 0.66) / 0.055, 2)) * Math.pow(side, 1.5);

    // Neck base contour modulation (slightly higher above shoulders, lower at back & chin)
    const skirtLift = 0.08 * Math.pow(side, 2.2) * Math.pow(v, 3.0);

    const rBias = 1 + ridgeSide + centerSpine + rearSpine + cheekFlare + sideCrease;
    let x = rx * sinP * sinU * rBias;
    let z = rz * sinP * cosU * rBias + chinExtend - spoiler;
    let y = ry * cosP - chinDrop + skirtLift + 0.24;

    // Brow lip overhang just above visor opening
    const browMask = Math.exp(-Math.pow((v - 0.33) / 0.055, 2)) * Math.pow(front, 1.4);
    z += 0.065 * browMask;

    // Flatten bottom edge cleanly at chin tip
    if (v > 0.90) {
      const f = (v - 0.90) / 0.10;
      y -= 0.04 * f * front;
    }

    return new THREE.Vector3(x * scale, y * scale, z * scale);
  }

  function visorBounds(u) {
    const au = Math.abs(u);
    const t = Math.min(1, au / 0.94);
    const vTop = 0.365 + 0.055 * t * t;
    const vBot = 0.685 - 0.068 * Math.pow(t, 2.2);
    return { vTop, vBot };
  }

  function isInVisorAperture(u, v) {
    if (Math.abs(u) > 0.94) return false;
    const { vTop, vBot } = visorBounds(u);
    return v > vTop && v < vBot;
  }

  function buildShellGeometry(uSegs, vSegs, scale, skipVisor, vMax = 1.0) {
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let iv = 0; iv <= vSegs; iv++) {
      const v = (iv / vSegs) * vMax;
      for (let iu = 0; iu <= uSegs; iu++) {
        const u = -Math.PI + (iu / uSegs) * Math.PI * 2;
        const p = evalHelmetPoint(u, v, scale);
        positions.push(p.x, p.y, p.z);
        uvs.push(iu / uSegs, v);
      }
    }

    const row = uSegs + 1;
    for (let iv = 0; iv < vSegs; iv++) {
      const vMid = ((iv + 0.5) / vSegs) * vMax;
      for (let iu = 0; iu < uSegs; iu++) {
        const uMid = -Math.PI + ((iu + 0.5) / uSegs) * Math.PI * 2;
        if (skipVisor && isInVisorAperture(uMid, vMid)) continue;

        const a = iv * row + iu;
        const b = a + 1;
        const c = (iv + 1) * row + iu;
        const d = c + 1;
        indices.push(a, c, b);
        indices.push(b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  function buildVisorGeometry(uSegs, vSegs, scale) {
    const positions = [];
    const uvs = [];
    const indices = [];
    const uMin = -0.99;
    const uMax = 0.99;

    for (let iv = 0; iv <= vSegs; iv++) {
      const tv = iv / vSegs;
      for (let iu = 0; iu <= uSegs; iu++) {
        const tu = iu / uSegs;
        const u = uMin + tu * (uMax - uMin);
        const { vTop, vBot } = visorBounds(u);
        const v = (vTop - 0.015) + tv * ((vBot + 0.02) - (vTop - 0.015));
        const p = evalHelmetPoint(u, v, scale);
        const frontPush = 0.055 * Math.cos(u * 0.72);
        positions.push(p.x * 1.012, p.y, p.z + frontPush);
        uvs.push(tu, tv);
      }
    }

    const row = uSegs + 1;
    for (let iv = 0; iv < vSegs; iv++) {
      for (let iu = 0; iu < uSegs; iu++) {
        const a = iv * row + iu;
        const b = a + 1;
        const c = (iv + 1) * row + iu;
        const d = c + 1;
        indices.push(a, c, b);
        indices.push(b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  class Helmet3D {
    constructor(container, callbacks = {}) {
      this.container = container;
      this.callbacks = callbacks;
      this.clock = new THREE.Clock();

      this.viewMode = 'exterior'; // exterior | xray | interior | exploded
      this.visorOpen = false;
      this.ledMode = 'riding'; // riding | safe | alcohol | accident | turn-left | turn-right | brake | sos
      this.labelsVisible = false;
      this.selectedComponent = null;
      this.obstacleDistance = 180;
      this.obstacleActive = false;
      this.alcoholLevel = 0.0;
      this.crashActive = false;
      this.crashTime = 0;

      // Animation targets
      this.targetCamPos = null;
      this.targetControls = null;
      this.visorAngle = 0;
      this.explodeLerp = 0;
      this.shellOpacity = 1.0;

      this.componentGroups = {};
      this.componentHighlightRings = {};
      this.wirePulses = [];
      this.sonarRings = [];
      this.vaporParticles = null;
      this.ledMaterials = [];
      this.ledGlowSprites = [];
      this.rearDiodeMats = [];
      this.labelEls = {};

      this.raycaster = new THREE.Raycaster();
      this.pointer = new THREE.Vector2();

      this.initScene();
      this.buildStudioEnvironment();
      this.buildHelmet();
      this.buildInternalElectronics();
      this.buildWiringHarness();
      this.buildDynamicEffects();
      this.buildLabelsOverlay();
      this.bindEvents();

      this.setCameraPreset('hero', true);
      this.animate();
    }

    initScene() {
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color('#0f1218');
      this.scene.fog = new THREE.FogExp2('#0f1218', 0.06);

      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera = new THREE.PerspectiveCamera(35, w / h, 0.08, 80);
      this.camera.position.set(3.9, 1.38, 4.2);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setSize(w, h);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.02;
      this.container.appendChild(this.renderer.domElement);

      // Studio PBR Environment using RoomEnvironment
      if (THREE.RoomEnvironment) {
        const pmrem = new THREE.PMREMGenerator(this.renderer);
        this.scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
        pmrem.dispose();
      }

      this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.07;
      this.controls.minDistance = 1.75;
      this.controls.maxDistance = 12.5;
      this.controls.maxPolarAngle = Math.PI * 0.99; // Allow orbiting underneath to inspect internal cavity!
      this.controls.target.set(0.18, 0.34, 0.0);
    }

    buildStudioEnvironment() {
      // Lighting rig reminiscent of automotive studio product photography
      const hemi = new THREE.HemisphereLight('#c7dcf5', '#0f131a', 0.42);
      this.scene.add(hemi);

      const key = new THREE.DirectionalLight('#f8fafc', 1.85);
      key.position.set(4.5, 6.2, 4.2);
      key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048);
      key.shadow.camera.near = 1;
      key.shadow.camera.far = 20;
      const d = 3.6;
      key.shadow.camera.left = -d;
      key.shadow.camera.right = d;
      key.shadow.camera.top = d;
      key.shadow.camera.bottom = -d;
      key.shadow.bias = -0.0005;
      this.scene.add(key);

      // Cool rim light sculpting matte helmet aero curves
      const rim = new THREE.DirectionalLight('#60a5fa', 1.15);
      rim.position.set(-4.8, 3.8, -4.2);
      this.scene.add(rim);

      // Soft side fill
      const fill = new THREE.DirectionalLight('#94a3b8', 0.55);
      fill.position.set(-3.8, 1.5, 2.8);
      this.scene.add(fill);

      // Under-cavity inspection fill light (intensifies in interior/exploded mode!)
      this.cavityLight = new THREE.PointLight('#f1f5f9', 0.45, 5.5);
      this.cavityLight.position.set(0, -1.8, 0.35);
      this.scene.add(this.cavityLight);

      // Studio floor (fades smoothly when looking up into interior cavity)
      const floorTex = HelmetTextures.createFloorGridTexture();
      this.floorMat = new THREE.MeshStandardMaterial({
        map: floorTex,
        roughness: 0.42,
        metalness: 0.25,
        transparent: true,
        opacity: 1.0
      });
      const floor = new THREE.Mesh(new THREE.CircleGeometry(10, 72), this.floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -0.78;
      floor.receiveShadow = true;
      this.scene.add(floor);

      // Subtle reflective studio pedestal ring right under helmet
      this.pedestalRingMat = new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.38, 1.43, 64), this.pedestalRingMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = -0.775;
      this.scene.add(ring);

      // Master root group for crash/riding tilt motion
      this.helmetRoot = new THREE.Group();
      this.helmetRoot.position.y = 0.28;
      this.scene.add(this.helmetRoot);

      // Separate sub-groups for Exploded Animation
      this.shellGroup = new THREE.Group();
      this.linerGroup = new THREE.Group();
      this.visorPivot = new THREE.Group();
      this.electronicsGroup = new THREE.Group();

      this.helmetRoot.add(this.shellGroup);
      this.helmetRoot.add(this.linerGroup);
      this.shellGroup.add(this.visorPivot);
      this.helmetRoot.add(this.electronicsGroup);
    }

    buildHelmet() {
      const shellTex = HelmetTextures.createHelmetShellTextures();

      this.shellMat = new THREE.MeshPhysicalMaterial({
        map: shellTex.map,
        bumpMap: shellTex.bumpMap,
        bumpScale: 0.0012,
        roughnessMap: shellTex.roughnessMap,
        roughness: 0.56,
        metalness: 0.14,
        clearcoat: 0.18,
        clearcoatRoughness: 0.42,
        envMapIntensity: 0.42,
        side: THREE.DoubleSide,
        transparent: false,
        opacity: 1.0
      });

      const accentGlossMat = new THREE.MeshStandardMaterial({
        color: '#0b0d11',
        roughness: 0.28,
        metalness: 0.35,
        envMapIntensity: 0.45
      });

      const redAccentMat = new THREE.MeshStandardMaterial({
        color: '#b91c1c',
        roughness: 0.24,
        metalness: 0.48,
        envMapIntensity: 0.65,
        emissive: '#3b0707',
        emissiveIntensity: 0.35
      });

      const rubberMat = new THREE.MeshStandardMaterial({
        color: '#090b0e',
        roughness: 0.92,
        metalness: 0.04,
        envMapIntensity: 0.2
      });

      const epsMat = new THREE.MeshStandardMaterial({
        color: '#0b0d12',
        roughness: 0.96,
        metalness: 0.01,
        envMapIntensity: 0.12,
        side: THREE.DoubleSide
      });

      // 1. Main Outer Aerodynamic Shell (high-res smooth mesh)
      const outerGeo = buildShellGeometry(128, 64, 1.0, true, 1.0);
      this.outerShellMesh = new THREE.Mesh(outerGeo, this.shellMat);
      this.outerShellMesh.castShadow = true;
      this.outerShellMesh.receiveShadow = true;
      this.shellGroup.add(this.outerShellMesh);

      // Smooth sculpted rubber visor gasket framing the exact aperture edge (eliminates any stair-steps!)
      const framePts = [];
      for (let i = 0; i <= 28; i++) {
        const u = -0.955 + (i / 28) * 1.91;
        framePts.push(evalHelmetPoint(u, visorBounds(u).vTop, 1.008));
      }
      for (let i = 0; i <= 10; i++) {
        const t = i / 10;
        const b = visorBounds(0.955);
        framePts.push(evalHelmetPoint(0.955, b.vTop + t * (b.vBot - b.vTop), 1.008));
      }
      for (let i = 28; i >= 0; i--) {
        const u = -0.955 + (i / 28) * 1.91;
        framePts.push(evalHelmetPoint(u, visorBounds(u).vBot, 1.008));
      }
      for (let i = 10; i >= 0; i--) {
        const t = i / 10;
        const b = visorBounds(-0.955);
        framePts.push(evalHelmetPoint(-0.955, b.vTop + t * (b.vBot - b.vTop), 1.008));
      }
      const visorFrameMesh = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(framePts, true), 120, 0.042, 10, true),
        rubberMat
      );
      this.shellGroup.add(visorFrameMesh);

      // 2. Inner EPS Foam Liner Dome (deep matte black so visor looks sleek & authentic)
      const linerGeo = buildShellGeometry(56, 28, 0.90, true, 0.90);
      this.linerMesh = new THREE.Mesh(linerGeo, epsMat);
      this.linerMesh.receiveShadow = true;
      this.linerGroup.add(this.linerMesh);

      // Subtle dark rear/upper headliner cavity pad (shown inside cutaway/interior only)
      const trayGeo = new THREE.CylinderGeometry(0.76, 0.72, 0.06, 36);
      this.trayMat = new THREE.MeshStandardMaterial({
        color: '#080a0e',
        roughness: 0.94,
        metalness: 0.04,
        envMapIntensity: 0.08
      });
      this.trayMesh = new THREE.Mesh(trayGeo, this.trayMat);
      this.trayMesh.position.set(0, 0.62, -0.18);
      this.linerGroup.add(this.trayMesh);

      // Subtle lower chin foam liner tucked way forward so buzzer & ultrasonic stay 100% clear!
      const chinCurtain = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.16), epsMat);
      chinCurtain.position.set(0, -0.34, 1.32);
      this.linerGroup.add(chinCurtain);

      // Bottom rubber neck skirt gasket
      const skirtPts = [];
      for (let i = 0; i <= 72; i++) {
        const u = -Math.PI + (i / 72) * Math.PI * 2;
        skirtPts.push(evalHelmetPoint(u, 1.0, 1.004));
      }
      const skirtCurve = new THREE.CatmullRomCurve3(skirtPts, true);
      const skirtMesh = new THREE.Mesh(new THREE.TubeGeometry(skirtCurve, 84, 0.036, 12, true), rubberMat);
      skirtMesh.castShadow = true;
      this.shellGroup.add(skirtMesh);

      // Sculpted flush Top Air Intake Vents (curved low-profile scoops hugging the shell!)
      const makeVent = (u, v, width, len, height) => {
        const p = evalHelmetPoint(u, v, 0.996);
        const p2 = evalHelmetPoint(u, v - 0.05, 0.996);
        const g = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, len), accentGlossMat);
        body.castShadow = true;
        g.add(body);
        const slot = new THREE.Mesh(new THREE.BoxGeometry(width * 0.72, height * 0.5, 0.04), rubberMat);
        slot.position.set(0, height * 0.15, len * 0.46);
        g.add(slot);
        g.position.copy(p);
        g.lookAt(p2);
        this.shellGroup.add(g);
      };
      makeVent(-0.48, 0.23, 0.16, 0.34, 0.04);
      makeVent(0.48, 0.23, 0.16, 0.34, 0.04);
      makeVent(-0.62, 0.40, 0.14, 0.28, 0.036);
      makeVent(0.62, 0.40, 0.14, 0.28, 0.036);

      // Sleek flush Chin Bar Intake Vent (curved to hug front chin contour)
      const chinV = evalHelmetPoint(0, 0.85, 0.995);
      const chinVentCenter = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.075, 0.06), rubberMat);
      chinVentCenter.position.set(chinV.x, chinV.y, chinV.z - 0.01);
      chinVentCenter.rotation.x = 0.24;
      this.shellGroup.add(chinVentCenter);
      const chinFin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.018, 0.07), accentGlossMat);
      chinFin.position.set(chinV.x, chinV.y, chinV.z - 0.004);
      chinFin.rotation.x = 0.24;
      this.shellGroup.add(chinFin);

      [-0.46, 0.46].forEach((u) => {
        const sp = evalHelmetPoint(u, 0.84, 0.996);
        const sideIntake = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.055), rubberMat);
        sideIntake.position.set(sp.x, sp.y, sp.z - 0.01);
        sideIntake.rotation.set(0.18, u * 0.92, 0);
        this.shellGroup.add(sideIntake);
      });

      // Lower side tactical gloss accent trim & cheek pod (matches picture!)
      const leftPod = new THREE.Group();
      const podBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 0.065, 24), accentGlossMat);
      podBase.rotation.z = Math.PI / 2;
      leftPod.add(podBase);
      // Clickable tactile SOS Button right on the left lower jaw!
      this.sosBtnMat = new THREE.MeshStandardMaterial({
        color: '#ef4444',
        emissive: '#ef4444',
        emissiveIntensity: 0.9,
        roughness: 0.25
      });
      this.sosButtonMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.08, 20), this.sosBtnMat);
      this.sosButtonMesh.rotation.z = Math.PI / 2;
      this.sosButtonMesh.position.x = -0.015;
      this.sosButtonMesh.userData = { action: 'sos-button' };
      leftPod.add(this.sosButtonMesh);
      const podRing = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.01, 10, 24), this.sosBtnMat);
      podRing.rotation.y = Math.PI / 2;
      podRing.position.x = -0.036;
      leftPod.add(podRing);
      leftPod.position.set(-1.01, -0.36, 0.26);
      leftPod.rotation.y = -0.18;
      this.shellGroup.add(leftPod);

      // Chin strap & buckle tucked neatly under cheek skirt
      const strapMat = new THREE.MeshStandardMaterial({ color: '#101216', roughness: 0.94, envMapIntensity: 0.15 });
      const strapPts = [
        new THREE.Vector3(-0.62, -0.44, 0.20),
        new THREE.Vector3(-0.42, -0.78, 0.22),
        new THREE.Vector3(0, -0.84, 0.26),
        new THREE.Vector3(0.42, -0.78, 0.22),
        new THREE.Vector3(0.62, -0.44, 0.20)
      ];
      this.strapGroup = new THREE.Group();
      const strapGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(strapPts), 32, 0.028, 8, false);
      const strap = new THREE.Mesh(strapGeo, strapMat);
      strap.scale.set(1, 0.92, 1.15);
      this.strapGroup.add(strap);
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.07, 0.095), accentGlossMat);
      buckle.position.set(0.0, -0.83, 0.30);
      this.strapGroup.add(buckle);
      this.shellGroup.add(this.strapGroup);

      // 3. Visor Pivot Assembly + Clear Polycarbonate Shield + Red Accent Pivot Tabs
      this.visorPivot.position.set(0, 0.34, 0.22);

      const visorGeo = buildVisorGeometry(64, 24, 1.0);
      visorGeo.translate(0, -0.34, -0.22);
      this.visorMat = new THREE.MeshPhysicalMaterial({
        color: '#dbeafe',
        roughness: 0.03,
        metalness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        transparent: true,
        opacity: 0.28,
        reflectivity: 1.0,
        envMapIntensity: 1.1,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      this.visorMesh = new THREE.Mesh(visorGeo, this.visorMat);
      this.visorPivot.add(this.visorMesh);

      // Dark visor seal rim around top & bottom of visor
      const makeVisorTrim = (isTop) => {
        const pts = [];
        for (let i = 0; i <= 32; i++) {
          const u = -0.97 + (i / 32) * 1.94;
          const { vTop, vBot } = visorBounds(u);
          const vVal = isTop ? vTop - 0.01 : vBot + 0.015;
          const p = evalHelmetPoint(u, vVal, 1.0);
          const push = 0.055 * Math.cos(u * 0.72);
          pts.push(new THREE.Vector3(p.x * 1.012, p.y - 0.34, p.z + push - 0.22));
        }
        return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 44, 0.014, 8, false), accentGlossMat);
      };
      this.visorPivot.add(makeVisorTrim(true));
      this.visorPivot.add(makeVisorTrim(false));

      // Side metallic hinge discs + signature RED anodized accent wing tabs!
      const metalTex = HelmetTextures.createBrushedMetalTexture();
      const pivotMetalMat = new THREE.MeshStandardMaterial({
        map: metalTex,
        roughness: 0.25,
        metalness: 0.88
      });
      [-1, 1].forEach((dir) => {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.065, 28), accentGlossMat);
        disc.rotation.z = Math.PI / 2;
        disc.position.set(dir * 1.045, 0.04, 0.10);
        this.shellGroup.add(disc);

        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.075, 24), pivotMetalMat);
        cap.rotation.z = Math.PI / 2;
        cap.position.set(dir * 1.055, 0.04, 0.10);
        this.shellGroup.add(cap);

        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.012, 10, 28), pivotMetalMat);
        ring.rotation.y = Math.PI / 2;
        ring.position.set(dir * 1.08, 0.04, 0.10);
        this.shellGroup.add(ring);

        // Signature red wing tab behind visor pivot (exact match to photo!)
        const wingShape = new THREE.Shape();
        wingShape.moveTo(0, 0.09);
        wingShape.lineTo(0.24, 0.03);
        wingShape.lineTo(0.16, -0.09);
        wingShape.lineTo(0.0, -0.05);
        wingShape.closePath();
        const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
        const wing = new THREE.Mesh(wingGeo, redAccentMat);
        wing.position.set(dir * 1.03, 0.03, -0.03);
        wing.rotation.y = dir === 1 ? Math.PI * 0.48 : -Math.PI * 0.48;
        wing.rotation.z = dir === 1 ? -0.18 : 0.18;
        if (dir === -1) {
          wing.position.z = -0.02;
          wing.scale.x = -1;
          wing.rotation.y = Math.PI * 0.52;
        }
        this.shellGroup.add(wing);
      });

      // 4. Smart LED Indicator Strips (Side diagonal + Front vertical + Rear segmented bar)
      const glowTex = HelmetTextures.createGlowSpriteTexture();
      const makeLedMat = (hex) => new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 3.4,
        roughness: 0.15,
        metalness: 0.1
      });

      // Left & Right Diagonal Glowing Side LED Strips (rich neon cyan hugging lower-mid cheek!)
      this.sideLedLeftMat = makeLedMat('#00b4ff');
      this.sideLedRightMat = makeLedMat('#00b4ff');
      this.frontLedMat = makeLedMat('#00b4ff');

      [-1, 1].forEach((dir) => {
        const pts = [];
        for (let i = 0; i <= 14; i++) {
          const t = i / 14;
          const u = dir * (1.66 + t * 0.68);
          const v = 0.78 - t * 0.13;
          const p = evalHelmetPoint(u, v, 1.007);
          pts.push(p);
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const stripGeo = new THREE.TubeGeometry(curve, 24, 0.020, 10, false);
        const mat = dir === -1 ? this.sideLedLeftMat : this.sideLedRightMat;
        const mesh = new THREE.Mesh(stripGeo, mat);
        this.shellGroup.add(mesh);
        this.ledMaterials.push({ mat, side: dir === -1 ? 'left' : 'right' });

        // Soft glowing sprites along strip
        [0.14, 0.38, 0.62, 0.86].forEach((t) => {
          const spMat = new THREE.SpriteMaterial({
            map: glowTex,
            color: '#0ea5e9',
            transparent: true,
            opacity: 0.78,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          });
          const sp = new THREE.Sprite(spMat);
          sp.position.copy(curve.getPoint(t));
          sp.scale.set(0.46, 0.46, 1);
          this.shellGroup.add(sp);
          this.ledGlowSprites.push({ sprite: sp, mat: spMat, side: dir === -1 ? 'left' : 'right' });
        });
      });

      // Front Forehead Vertical Glowing LED Strip (exact match to bottom-left image!)
      const frontPts = [];
      for (let i = 0; i <= 10; i++) {
        const t = i / 10;
        const p = evalHelmetPoint(0, 0.14 + t * 0.175, 1.022);
        frontPts.push(p);
      }
      const frontCurve = new THREE.CatmullRomCurve3(frontPts);
      const frontStrip = new THREE.Mesh(new THREE.TubeGeometry(frontCurve, 16, 0.028, 10, false), this.frontLedMat);
      this.shellGroup.add(frontStrip);
      this.ledMaterials.push({ mat: this.frontLedMat, side: 'front' });
      [0.25, 0.55, 0.85].forEach((t) => {
        const spMat = new THREE.SpriteMaterial({
          map: glowTex,
          color: '#38bdf8',
          transparent: true,
          opacity: 0.58,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        const sp = new THREE.Sprite(spMat);
        sp.position.copy(frontCurve.getPoint(t));
        sp.scale.set(0.36, 0.36, 1);
        this.shellGroup.add(sp);
        this.ledGlowSprites.push({ sprite: sp, mat: spMat, side: 'front' });
      });

      // Rear Segmented 7-Diode Brake / Alert LED Bar (exact match to bottom-center image!)
      const rearHousing = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.125, 0.08), accentGlossMat);
      rearHousing.position.set(0, 0.24, -1.36);
      rearHousing.rotation.x = -0.22;
      this.shellGroup.add(rearHousing);

      for (let i = -3; i <= 3; i++) {
        const dMat = makeLedMat('#ef4444');
        const diode = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.052, 0.03), dMat);
        diode.position.set(i * 0.075, 0.24, -1.402);
        diode.rotation.x = -0.22;
        this.shellGroup.add(diode);
        this.rearDiodeMats.push(dMat);

        if (i % 2 === 0) {
          const spMat = new THREE.SpriteMaterial({
            map: glowTex,
            color: '#ef4444',
            transparent: true,
            opacity: 0.55,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          });
          const sp = new THREE.Sprite(spMat);
          sp.position.set(i * 0.075, 0.24, -1.425);
          sp.scale.set(0.36, 0.28, 1);
          this.shellGroup.add(sp);
          this.ledGlowSprites.push({ sprite: sp, mat: spMat, side: 'rear' });
        }
      }

      // Dynamic colored PointLights casting real LED illumination onto helmet & studio floor
      this.sideLightL = new THREE.PointLight('#38bdf8', 0.9, 3.0);
      this.sideLightL.position.set(-1.35, 0.18, -0.05);
      this.shellGroup.add(this.sideLightL);

      this.sideLightR = new THREE.PointLight('#38bdf8', 0.9, 3.0);
      this.sideLightR.position.set(1.35, 0.18, -0.05);
      this.shellGroup.add(this.sideLightR);

      this.rearLight = new THREE.PointLight('#ef4444', 0.85, 2.8);
      this.rearLight.position.set(0, 0.22, -1.65);
      this.shellGroup.add(this.rearLight);

      this.frontLight = new THREE.PointLight('#38bdf8', 0.5, 2.2);
      this.frontLight.position.set(0, 0.95, 1.15);
      this.shellGroup.add(this.frontLight);
    }

    registerComponent(id, group) {
      group.userData = { componentId: id };
      group.traverse((child) => {
        if (child.isMesh) {
          child.userData.componentId = id;
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
      const info = COMPONENT_INFO[id];
      group.position.set(...info.offset);

      // Subtle glowing selection halo ring around component (shown when clicked/selected)
      const ringMat = new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.285, 32), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -0.10;
      group.add(ring);
      this.componentHighlightRings[id] = ringMat;

      this.componentGroups[id] = group;
      this.electronicsGroup.add(group);
    }

    buildInternalElectronics() {
      const brushedTex = HelmetTextures.createBrushedMetalTexture();
      const metalShieldMat = new THREE.MeshStandardMaterial({
        map: brushedTex,
        roughness: 0.26,
        metalness: 0.88
      });
      const goldPinMat = new THREE.MeshStandardMaterial({
        color: '#eab308',
        roughness: 0.28,
        metalness: 0.92
      });
      const darkICMat = new THREE.MeshStandardMaterial({
        color: '#181c22',
        roughness: 0.5,
        metalness: 0.35
      });

      // Helper: PCB mounted facing DOWN (-Y) so bottom cutaway reveals full silkscreen & components!
      const makePCB = (w, d, h, topTex, edgeColor) => {
        const mats = [
          new THREE.MeshStandardMaterial({ color: edgeColor, roughness: 0.6 }),
          new THREE.MeshStandardMaterial({ color: edgeColor, roughness: 0.6 }),
          new THREE.MeshStandardMaterial({ color: edgeColor, roughness: 0.55 }), // +Y (top/hidden side)
          new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.38, metalness: 0.15 }), // -Y (visible cavity face!)
          new THREE.MeshStandardMaterial({ color: edgeColor, roughness: 0.6 }),
          new THREE.MeshStandardMaterial({ color: edgeColor, roughness: 0.6 })
        ];
        return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats);
      };

      // 1. ESP32 MICROCONTROLLER (Center Hub)
      const esp = new THREE.Group();
      esp.add(makePCB(0.46, 0.72, 0.035, HelmetTextures.createESP32Texture(), '#121518'));
      const espShield = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.055, 0.28), metalShieldMat);
      espShield.position.set(0, -0.042, -0.04);
      esp.add(espShield);
      // Micro USB port
      const usb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.10), metalShieldMat);
      usb.position.set(0, -0.035, 0.34);
      esp.add(usb);
      // Dual rows of gold pin headers
      for (let i = -5; i <= 5; i++) {
        [-0.20, 0.20].forEach((px) => {
          const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 6), goldPinMat);
          pin.position.set(px, -0.04, i * 0.052);
          esp.add(pin);
        });
      }
      // Status LEDs (power + active)
      this.espLedMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#38bdf8', emissiveIntensity: 3.5 });
      const espLed = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 10), this.espLedMat);
      espLed.position.set(-0.08, -0.025, 0.22);
      esp.add(espLed);
      this.registerComponent('esp32', esp);

      // 2. GPS MODULE (NEO-6M, rear-left)
      const gps = new THREE.Group();
      gps.add(makePCB(0.40, 0.40, 0.032, HelmetTextures.createGPSTexture(), '#165236'));
      // Ceramic tan patch antenna block facing downward
      const antGeo = new THREE.BoxGeometry(0.30, 0.075, 0.30);
      const antMat = new THREE.MeshStandardMaterial({
        map: HelmetTextures.createCeramicAntennaTexture(),
        roughness: 0.32,
        metalness: 0.08
      });
      const ant = new THREE.Mesh(antGeo, antMat);
      ant.position.set(0, -0.052, -0.015);
      gps.add(ant);
      // Gold center feed pin
      const feedPin = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 16), goldPinMat);
      feedPin.position.set(0, -0.092, -0.015);
      gps.add(feedPin);
      // Fix blink LED
      this.gpsLedMat = new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#22c55e', emissiveIntensity: 3.0 });
      const gpsLed = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 10), this.gpsLedMat);
      gpsLed.position.set(0.14, -0.025, 0.14);
      gps.add(gpsLed);
      this.registerComponent('gps', gps);

      // 3. GSM MODULE (SIM800L blue breakout, rear-right)
      const gsm = new THREE.Group();
      gsm.add(makePCB(0.44, 0.44, 0.032, HelmetTextures.createGSMTexture(), '#144b96'));
      const gsmShieldMats = [
        metalShieldMat, metalShieldMat, metalShieldMat,
        new THREE.MeshStandardMaterial({ map: HelmetTextures.createGSMLabelTexture(), roughness: 0.34, metalness: 0.45 }),
        metalShieldMat, metalShieldMat
      ];
      const gsmShield = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.052, 0.28), gsmShieldMats);
      gsmShield.position.set(0, -0.04, 0);
      gsm.add(gsmShield);
      // Corner brass/gold header pins
      for (let i = -3; i <= 3; i++) {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.055, 6), goldPinMat);
        pin.position.set(i * 0.048, -0.04, 0.185);
        gsm.add(pin);
      }
      this.gsmLedMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#f59e0b', emissiveIntensity: 3.0 });
      const gsmLed = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 10), this.gsmLedMat);
      gsmLed.position.set(-0.15, -0.025, -0.14);
      gsm.add(gsmLed);
      this.registerComponent('gsm', gsm);

      // 4. MPU6050 6-AXIS IMU SENSOR (Blue GY-521, left side)
      const mpu = new THREE.Group();
      mpu.add(makePCB(0.30, 0.24, 0.028, HelmetTextures.createMPU6050Texture(), '#15509e'));
      const qfn = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.022, 0.075), darkICMat);
      qfn.position.set(0.03, -0.024, 0);
      mpu.add(qfn);
      this.mpuLedMat = new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#22c55e', emissiveIntensity: 3.0 });
      const mpuLed = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 10), this.mpuLedMat);
      mpuLed.position.set(0.09, -0.022, 0.07);
      mpu.add(mpuLed);
      mpu.rotation.z = -0.18;
      this.registerComponent('mpu6050', mpu);

      // 5. MQ-3 ALCOHOL SENSOR (Distinctive orange/copper collar + silver steel mesh!)
      const mq3 = new THREE.Group();
      const mqBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.032, 0.34), new THREE.MeshStandardMaterial({ color: '#1b2028', roughness: 0.55 }));
      mq3.add(mqBase);
      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.118, 0.125, 0.095, 28),
        new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.32, metalness: 0.15 })
      );
      collar.position.set(0, -0.06, 0);
      mq3.add(collar);
      const meshMat = new THREE.MeshStandardMaterial({
        map: HelmetTextures.createMQ3MeshTexture(),
        roughness: 0.32,
        metalness: 0.78
      });
      const meshDome = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 0.135, 28), meshMat);
      meshDome.position.set(0, -0.16, 0);
      mq3.add(meshDome);
      const domeCap = new THREE.Mesh(new THREE.SphereGeometry(0.095, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.4), meshMat);
      domeCap.rotation.x = Math.PI;
      domeCap.position.set(0, -0.225, 0);
      mq3.add(domeCap);
      // Internal heater glow visible when alcohol detected
      this.mq3GlowMat = new THREE.MeshStandardMaterial({
        color: '#ef4444',
        emissive: '#ff3b30',
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.65
      });
      const heater = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.08, 16), this.mq3GlowMat);
      heater.position.set(0, -0.16, 0);
      mq3.add(heater);
      mq3.rotation.z = 0.18;
      this.registerComponent('mq3', mq3);

      // 6. ULTRASONIC SENSOR HC-SR04 (Dual chrome transducer barrels)
      const us = new THREE.Group();
      us.add(makePCB(0.46, 0.22, 0.030, HelmetTextures.createUltrasonicPCBTexture(), '#1b2838'));
      const meshFaceMat = new THREE.MeshStandardMaterial({
        map: HelmetTextures.createTransducerMeshTexture(),
        roughness: 0.45,
        metalness: 0.6
      });
      [-0.125, 0.125].forEach((tx) => {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.086, 0.14, 28), metalShieldMat);
        cyl.position.set(tx, -0.082, 0);
        us.add(cyl);
        const face = new THREE.Mesh(new THREE.CircleGeometry(0.072, 24), meshFaceMat);
        face.rotation.x = Math.PI / 2;
        face.position.set(tx, -0.153, 0);
        us.add(face);
        const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.008, 8, 28), metalShieldMat);
        bezel.rotation.x = Math.PI / 2;
        bezel.position.set(tx, -0.152, 0);
        us.add(bezel);
      });
      us.rotation.x = 0.22;
      this.registerComponent('ultrasonic', us);

      // 7. RECHARGEABLE BATTERY (Blue shrink-wrapped Li-Ion pack)
      const bat = new THREE.Group();
      const batTex = HelmetTextures.createBatteryTexture();
      const batMat = new THREE.MeshStandardMaterial({
        map: batTex,
        roughness: 0.28,
        metalness: 0.15
      });
      const batBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.56), batMat);
      bat.add(batBody);
      // Yellow Kapton protection tape collar
      const tape = new THREE.Mesh(new THREE.BoxGeometry(0.286, 0.166, 0.065), new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.35, transparent: true, opacity: 0.9 }));
      tape.position.z = -0.22;
      bat.add(tape);
      bat.rotation.set(0.18, 0.36, -0.24);
      this.registerComponent('battery', bat);

      // 8. PIEZO BUZZER (Round black cylinder with sound aperture)
      const buz = new THREE.Group();
      const buzBody = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.13, 32), darkICMat);
      buz.add(buzBody);
      const buzRim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.009, 10, 32), new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.4 }));
      buzRim.rotation.x = Math.PI / 2;
      buzRim.position.y = -0.065;
      buz.add(buzRim);
      // Central acoustic port showing brass piezo disc
      const port = new THREE.Mesh(new THREE.CircleGeometry(0.036, 20), goldPinMat);
      port.rotation.x = Math.PI / 2;
      port.position.y = -0.066;
      buz.add(port);
      this.buzPulseMat = new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0, side: THREE.DoubleSide });
      const buzRing = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.11, 28), this.buzPulseMat);
      buzRing.rotation.x = Math.PI / 2;
      buzRing.position.y = -0.072;
      buz.add(buzRing);
      buz.rotation.x = 0.28;
      this.registerComponent('buzzer', buz);
    }

    buildWiringHarness() {
      this.wiresGroup = new THREE.Group();
      this.electronicsGroup.add(this.wiresGroup);

      const wireDefs = [
        // Battery → ESP32 (Red + / Black -)
        { color: '#ef4444', pts: [[-0.42, -0.10, 0.44], [-0.30, -0.08, 0.26], [-0.16, -0.02, 0.16]] },
        { color: '#1f2937', pts: [[-0.46, -0.11, 0.46], [-0.34, -0.09, 0.28], [-0.18, -0.02, 0.12]] },
        // GPS → ESP32
        { color: '#f59e0b', pts: [[-0.38, 0.12, -0.36], [-0.26, 0.06, -0.26], [-0.14, -0.01, -0.18]] },
        { color: '#ef4444', pts: [[-0.42, 0.12, -0.36], [-0.29, 0.07, -0.24], [-0.16, -0.01, -0.22]] },
        // GSM → ESP32
        { color: '#38bdf8', pts: [[0.36, 0.10, -0.30], [0.24, 0.05, -0.22], [0.16, -0.01, -0.18]] },
        { color: '#ef4444', pts: [[0.40, 0.10, -0.30], [0.28, 0.06, -0.20], [0.18, -0.01, -0.22]] },
        // MPU6050 → ESP32 (I2C)
        { color: '#facc15', pts: [[-0.38, -0.02, 0.14], [-0.28, -0.03, 0.06], [-0.18, -0.01, 0.04]] },
        { color: '#22c55e', pts: [[-0.38, -0.02, 0.18], [-0.29, -0.03, 0.10], [-0.18, -0.01, 0.08]] },
        // MQ-3 → ESP32
        { color: '#fb923c', pts: [[0.40, -0.02, 0.22], [0.28, -0.02, 0.14], [0.18, -0.01, 0.08]] },
        { color: '#ef4444', pts: [[0.42, -0.02, 0.26], [0.30, -0.03, 0.16], [0.18, -0.01, 0.12]] },
        // Ultrasonic → ESP32
        { color: '#facc15', pts: [[0.18, -0.14, 0.60], [0.14, -0.08, 0.44], [0.09, -0.01, 0.30]] },
        { color: '#38bdf8', pts: [[0.24, -0.14, 0.60], [0.19, -0.08, 0.44], [0.14, -0.01, 0.30]] },
        // Buzzer → ESP32
        { color: '#ef4444', pts: [[-0.02, -0.22, 0.96], [-0.03, -0.12, 0.66], [-0.04, -0.01, 0.34]] },
        { color: '#fbbf24', pts: [[0.03, -0.22, 0.96], [0.02, -0.12, 0.66], [0.02, -0.01, 0.34]] }
      ];

      this.wireCurves = [];
      wireDefs.forEach((w) => {
        const curve = new THREE.CatmullRomCurve3(w.pts.map(p => new THREE.Vector3(...p)));
        const mat = new THREE.MeshStandardMaterial({ color: w.color, roughness: 0.42, metalness: 0.12 });
        const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.014, 8, false), mat);
        this.wiresGroup.add(tube);
        this.wireCurves.push({ curve, color: w.color });
      });

      // Glowing animated data pulses traveling along selected signal wires
      for (let i = 0; i < this.wireCurves.length; i += 2) {
        const wc = this.wireCurves[i];
        const pMat = new THREE.MeshBasicMaterial({ color: wc.color === '#1f2937' ? '#38bdf8' : wc.color });
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), pMat);
        this.wiresGroup.add(dot);
        this.wirePulses.push({ dot, curve: wc.curve, t: Math.random(), speed: 0.45 + Math.random() * 0.35 });
      }
    }

    buildDynamicEffects() {
      // 1. Ultrasonic 3D sonar wave rings in front of chin bar
      this.sonarGroup = new THREE.Group();
      this.sonarGroup.position.set(0, -0.24, 1.56);
      this.helmetRoot.add(this.sonarGroup);
      for (let i = 0; i < 4; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: '#38bdf8',
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide
        });
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.215, 36), mat);
        this.sonarGroup.add(ring);
        this.sonarRings.push({ mesh: ring, mat, phase: i * 0.25 });
      }

      // Translucent approaching obstacle plane (shown during ultrasonic test)
      this.obstacleMat = new THREE.MeshBasicMaterial({
        color: '#f59e0b',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      this.obstacleProxy = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.1), this.obstacleMat);
      this.obstacleProxy.position.set(0, -0.05, 3.0);
      this.scene.add(this.obstacleProxy);

      // 2. Alcohol vapor particle cloud entering MQ-3 sensor
      const pCount = 55;
      const pPos = new Float32Array(pCount * 3);
      for (let i = 0; i < pCount; i++) {
        pPos[i * 3] = (Math.random() - 0.5) * 0.6;
        pPos[i * 3 + 1] = (Math.random() - 0.5) * 0.5;
        pPos[i * 3 + 2] = (Math.random() - 0.5) * 0.6;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
      this.vaporMat = new THREE.PointsMaterial({
        color: '#f87171',
        size: 0.08,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      this.vaporParticles = new THREE.Points(pGeo, this.vaporMat);
      this.vaporParticles.position.set(0.54, -0.35, 0.26);
      this.electronicsGroup.add(this.vaporParticles);

      // 3. Crash / SOS shockwave ring on the studio floor
      this.shockwaveMat = new THREE.MeshBasicMaterial({
        color: '#ef4444',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide
      });
      this.shockwave = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.15, 64), this.shockwaveMat);
      this.shockwave.rotation.x = -Math.PI / 2;
      this.shockwave.position.y = -0.76;
      this.scene.add(this.shockwave);
    }

    buildLabelsOverlay() {
      const layer = document.getElementById('labels-layer');
      const svg = document.getElementById('labels-svg');
      if (!layer || !svg) return;

      Object.keys(COMPONENT_INFO).forEach((id) => {
        const info = COMPONENT_INFO[id];
        const el = document.createElement('button');
        el.type = 'button';
        el.className = 'comp-label';
        el.textContent = info.name;
        el.style.display = 'none';
        el.addEventListener('click', () => this.selectComponent(id));
        layer.appendChild(el);

        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('stroke', 'rgba(255,255,255,0.75)');
        line.setAttribute('stroke-width', '1.5');
        line.style.display = 'none';
        svg.appendChild(line);

        const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        dot.setAttribute('r', '3.5');
        dot.setAttribute('fill', '#38bdf8');
        dot.style.display = 'none';
        svg.appendChild(dot);

        this.labelEls[id] = { el, line, dot };
      });
    }

    bindEvents() {
      window.addEventListener('resize', () => this.onResize());
      this.renderer.domElement.addEventListener('pointerdown', (e) => {
        // Cancel camera preset lerp when user grabs scene
        this.downPos = { x: e.clientX, y: e.clientY };
        this.targetCamPos = null;
        this.targetControls = null;
      });
      this.renderer.domElement.addEventListener('pointerup', (e) => {
        if (!this.downPos) return;
        const dist = Math.hypot(e.clientX - this.downPos.x, e.clientY - this.downPos.y);
        if (dist < 6) {
          this.handleClick(e);
        }
      });
    }

    handleClick(event) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);

      // Check 3D SOS button click first
      const sosHit = this.raycaster.intersectObject(this.sosButtonMesh, false);
      if (sosHit.length > 0 && this.callbacks.onSosClick) {
        this.callbacks.onSosClick();
        return;
      }

      // Check internal component clicks when visible
      if (this.viewMode !== 'exterior') {
        const meshes = [];
        Object.values(this.componentGroups).forEach((g) => g.traverse(c => { if (c.isMesh) meshes.push(c); }));
        const hits = this.raycaster.intersectObjects(meshes, false);
        if (hits.length > 0 && hits[0].object.userData.componentId) {
          this.selectComponent(hits[0].object.userData.componentId);
        }
      }
    }

    selectComponent(id) {
      this.selectedComponent = id;
      Object.keys(this.componentHighlightRings).forEach((k) => {
        this.componentHighlightRings[k].opacity = k === id ? 0.92 : 0;
        if (this.labelEls[k]) this.labelEls[k].el.classList.toggle('selected', k === id);
      });
      if (id && this.callbacks.onSelectComponent) {
        this.callbacks.onSelectComponent(id, COMPONENT_INFO[id]);
      }
    }

    setViewMode(mode) {
      this.viewMode = mode;
      if (mode === 'interior' || mode === 'exploded') {
        this.setLabelsVisible(true);
      } else if (mode === 'exterior') {
        this.setLabelsVisible(false);
        this.selectComponent(null);
      }
    }

    setLabelsVisible(vis) {
      this.labelsVisible = Boolean(vis);
    }

    setVisorOpen(open) {
      this.visorOpen = Boolean(open);
    }

    setLedMode(mode) {
      this.ledMode = mode;
    }

    setObstacle(distanceCm, active) {
      this.obstacleDistance = distanceCm;
      this.obstacleActive = Boolean(active);
    }

    setAlcohol(bac) {
      this.alcoholLevel = bac;
    }

    triggerCrash(active) {
      this.crashActive = Boolean(active);
      if (active) {
        this.crashTime = 0;
      }
    }

    setCameraPreset(preset, instant = false) {
      const presets = {
        hero: { pos: [3.9, 1.38, 4.2], tgt: [0.18, 0.34, 0.0] },
        front: { pos: [0.0, 0.56, 4.6], tgt: [0.15, 0.36, 0.0] },
        rear: { pos: [0.0, 0.62, -4.6], tgt: [0.15, 0.36, 0.0] },
        side: { pos: [-4.6, 0.50, 0.25], tgt: [0.0, 0.34, 0.05] },
        interior: { pos: [0.18, -3.95, -0.45], tgt: [0.22, 0.12, 0.10] },
        exploded: { pos: [3.85, -1.75, 4.05], tgt: [0.18, -0.08, 0.18] }
      };
      const p = presets[preset] || presets.hero;
      if (instant) {
        this.camera.position.set(...p.pos);
        this.controls.target.set(...p.tgt);
        this.controls.update();
      } else {
        this.targetCamPos = new THREE.Vector3(...p.pos);
        this.targetControls = new THREE.Vector3(...p.tgt);
      }

      if (preset === 'interior' && this.viewMode !== 'interior') {
        this.setViewMode('interior');
      } else if (preset === 'exploded' && this.viewMode !== 'exploded') {
        this.setViewMode('exploded');
      }
    }

    onResize() {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    }

    updateLEDs(t) {
      const blinkFast = Math.sin(t * 22) > 0;
      const blinkMed = Math.sin(t * 9) > 0;
      const pulse = 0.55 + 0.45 * Math.sin(t * 5);

      let leftColor = '#00aaff';
      let rightColor = '#00aaff';
      let frontColor = '#00aaff';
      let rearColor = '#ff2222';
      let leftInt = 1.45;
      let rightInt = 1.45;
      let frontInt = 1.4;
      let rearInt = 1.6;
      let sosOn = false;

      if (this.ledMode === 'safe') {
        leftColor = rightColor = frontColor = '#22c55e';
        rearColor = '#22c55e';
        leftInt = rightInt = frontInt = 1.25 + pulse * 0.45;
        rearInt = 1.1;
      } else if (this.ledMode === 'turn-left') {
        leftColor = '#f59e0b';
        leftInt = blinkMed ? 2.2 : 0.1;
      } else if (this.ledMode === 'turn-right') {
        rightColor = '#f59e0b';
        rightInt = blinkMed ? 2.2 : 0.1;
      } else if (this.ledMode === 'brake') {
        rearColor = '#ff1818';
        rearInt = 2.8;
      } else if (this.ledMode === 'alcohol') {
        leftColor = rightColor = frontColor = '#ef4444';
        rearColor = '#ef4444';
        const val = 0.4 + 2.1 * (0.5 + 0.5 * Math.sin(t * 11));
        leftInt = rightInt = frontInt = rearInt = val;
        sosOn = true;
      } else if (this.ledMode === 'accident' || this.ledMode === 'sos' || this.crashActive) {
        leftColor = rightColor = frontColor = '#ef4444';
        rearColor = '#ff1a1a';
        leftInt = blinkFast ? 2.8 : 0.15;
        rightInt = blinkFast ? 0.15 : 2.8;
        frontInt = blinkFast ? 2.6 : 0.25;
        rearInt = blinkFast ? 3.0 : 0.25;
        sosOn = true;
      }

      this.sideLedLeftMat.color.set(leftColor);
      this.sideLedLeftMat.emissive.set(leftColor);
      this.sideLedLeftMat.emissiveIntensity = leftInt;

      this.sideLedRightMat.color.set(rightColor);
      this.sideLedRightMat.emissive.set(rightColor);
      this.sideLedRightMat.emissiveIntensity = rightInt;

      this.frontLedMat.color.set(frontColor);
      this.frontLedMat.emissive.set(frontColor);
      this.frontLedMat.emissiveIntensity = frontInt;

      this.rearDiodeMats.forEach((m, idx) => {
        m.color.set(rearColor);
        m.emissive.set(rearColor);
        const wave = sosOn ? (idx % 2 === (blinkFast ? 0 : 1) ? rearInt : 0.25) : rearInt;
        m.emissiveIntensity = wave;
      });

      this.ledGlowSprites.forEach(({ mat, side }) => {
        if (side === 'left') {
          mat.color.set(leftColor);
          mat.opacity = Math.min(0.82, leftInt * 0.42);
        } else if (side === 'right') {
          mat.color.set(rightColor);
          mat.opacity = Math.min(0.82, rightInt * 0.42);
        } else if (side === 'front') {
          mat.color.set(frontColor);
          mat.opacity = Math.min(0.76, frontInt * 0.38);
        } else {
          mat.color.set(rearColor);
          mat.opacity = Math.min(0.82, rearInt * 0.38);
        }
      });

      this.sideLightL.color.set(leftColor);
      this.sideLightL.intensity = leftInt * 0.85;
      this.sideLightR.color.set(rightColor);
      this.sideLightR.intensity = rightInt * 0.85;
      this.frontLight.color.set(frontColor);
      this.frontLight.intensity = frontInt * 0.55;
      this.rearLight.color.set(rearColor);
      this.rearLight.intensity = rearInt * 0.72;
      this.pedestalRingMat.color.set(sosOn ? '#ef4444' : leftColor);
      this.pedestalRingMat.opacity = sosOn ? (blinkFast ? 0.65 : 0.15) : 0.24;

      // Board tiny status LEDs
      this.espLedMat.emissiveIntensity = 1.5 + 2.5 * (Math.sin(t * 7) * 0.5 + 0.5);
      this.gpsLedMat.emissiveIntensity = Math.sin(t * 4.2) > 0.72 ? 4.2 : 0.2;
      this.gsmLedMat.emissiveIntensity = Math.sin(t * (sosOn ? 18 : 2.1)) > 0.65 ? 4.2 : 0.2;
      this.gsmLedMat.color.set(sosOn ? '#ef4444' : '#f59e0b');
      this.gsmLedMat.emissive.set(sosOn ? '#ef4444' : '#f59e0b');

      // MQ-3 heater glow reacts to alcohol level
      const alcNorm = Math.min(1, this.alcoholLevel / 0.12);
      this.mq3GlowMat.emissiveIntensity = 0.25 + alcNorm * 4.0;
      this.mq3GlowMat.opacity = 0.35 + alcNorm * 0.55;

      // Buzzer acoustic ring pulse
      if (sosOn || (this.obstacleActive && this.obstacleDistance < 120)) {
        const bp = (t * (sosOn ? 7 : 4)) % 1;
        this.buzPulseMat.opacity = (1 - bp) * 0.85;
      } else {
        this.buzPulseMat.opacity = 0;
      }

      // SOS button pulse
      this.sosBtnMat.emissiveIntensity = sosOn ? (blinkFast ? 4.2 : 0.4) : 1.0 + 0.4 * Math.sin(t * 3);
    }

    updateLabels() {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      const show = this.labelsVisible;

      // Arrange clean fanned-out label screen positions around the helmet cavity
      const slotMap = {
        gps: [-230, -185],
        gsm: [230, -175],
        mpu6050: [-270, -20],
        esp32: [275, -45],
        mq3: [278, 85],
        ultrasonic: [248, 200],
        battery: [-242, 145],
        buzzer: [-40, 240]
      };

      const cx = w * 0.5 - (window.innerWidth > 900 ? 60 : 0);
      const cy = h * 0.5;

      Object.keys(COMPONENT_INFO).forEach((id) => {
        const bundle = this.labelEls[id];
        if (!bundle) return;
        if (!show) {
          bundle.el.style.display = 'none';
          bundle.line.style.display = 'none';
          bundle.dot.style.display = 'none';
          return;
        }

        const worldPos = new THREE.Vector3();
        this.componentGroups[id].getWorldPosition(worldPos);
        worldPos.project(this.camera);

        if (worldPos.z > 1) {
          bundle.el.style.display = 'none';
          bundle.line.style.display = 'none';
          bundle.dot.style.display = 'none';
          return;
        }

        const sx = (worldPos.x * 0.5 + 0.5) * w;
        const sy = (-worldPos.y * 0.5 + 0.5) * h;

        // Place label offset outward from center so leaders don't overlap electronics
        const slot = slotMap[id];
        const lx = Math.max(92, Math.min(w - 92, sx + slot[0] * 0.42));
        const ly = Math.max(82, Math.min(h - 90, sy + slot[1] * 0.42));

        bundle.el.style.display = 'block';
        bundle.el.style.left = `${lx}px`;
        bundle.el.style.top = `${ly}px`;

        bundle.line.style.display = 'block';
        bundle.line.setAttribute('x1', sx);
        bundle.line.setAttribute('y1', sy);
        bundle.line.setAttribute('x2', lx);
        bundle.line.setAttribute('y2', ly);

        bundle.dot.style.display = 'block';
        bundle.dot.setAttribute('cx', sx);
        bundle.dot.setAttribute('cy', sy);
        bundle.dot.setAttribute('fill', this.selectedComponent === id ? '#f59e0b' : '#38bdf8');
      });
    }

    animate() {
      requestAnimationFrame(() => this.animate());
      const dt = Math.min(0.05, this.clock.getDelta());
      const t = this.clock.elapsedTime;

      // Smooth camera transition
      if (this.targetCamPos && this.targetControls) {
        this.camera.position.lerp(this.targetCamPos, 0.085);
        this.controls.target.lerp(this.targetControls, 0.085);
        if (this.camera.position.distanceTo(this.targetCamPos) < 0.03) {
          this.targetCamPos = null;
          this.targetControls = null;
        }
      }
      this.controls.update();

      // Red wing tab behind pivot
      // Note: make sure wing tab sits snugly against helmet shell with deep crimson finish
      // (already added in buildHelmet)
      // Update component tray visibility inside interior cavity mode
      const belowFloor = this.camera.position.y < -0.35;
      const targetFloorOp = (belowFloor || this.viewMode === 'interior') ? 0.04 : 1.0;
      this.floorMat.opacity += (targetFloorOp - this.floorMat.opacity) * 0.1;
      this.cavityLight.intensity = (belowFloor || this.viewMode !== 'exterior') ? 1.85 : 0.45;
      // Hide chin strap when looking up into the internal cavity so ALL 8 modules are unobstructed
      this.strapGroup.visible = !(belowFloor || this.viewMode === 'interior' || this.viewMode === 'exploded');
      // Hide flat electronics tray when viewing exterior visor so interior stays dark & sleek
      this.trayMesh.visible = this.viewMode === 'interior' || this.viewMode === 'exploded';

      // View mode transitions (Shell transparency + Exploded view separation)
      const targetShellOp = this.viewMode === 'xray' ? 0.24 : 1.0;
      this.shellOpacity += (targetShellOp - this.shellOpacity) * 0.12;
      this.shellMat.transparent = this.shellOpacity < 0.99;
      this.shellMat.opacity = this.shellOpacity;
      this.shellMat.depthWrite = this.shellOpacity > 0.65;
      this.linerMesh.visible = this.viewMode !== 'xray';
      this.trayMat.opacity = this.viewMode === 'xray' ? 0.35 : 1.0;
      this.trayMat.transparent = this.viewMode === 'xray';

      const targetExplode = this.viewMode === 'exploded' ? 1.0 : 0.0;
      this.explodeLerp += (targetExplode - this.explodeLerp) * 0.1;

      this.shellGroup.position.y = this.explodeLerp * 0.85;
      this.linerGroup.position.y = this.explodeLerp * 0.32;
      Object.keys(COMPONENT_INFO).forEach((id) => {
        const info = COMPONENT_INFO[id];
        const g = this.componentGroups[id];
        g.position.set(
          THREE.MathUtils.lerp(info.offset[0], info.explode[0], this.explodeLerp),
          THREE.MathUtils.lerp(info.offset[1], info.explode[1], this.explodeLerp),
          THREE.MathUtils.lerp(info.offset[2], info.explode[2], this.explodeLerp)
        );
      });
      this.wiresGroup.visible = this.explodeLerp < 0.45;

      // Smooth visor flip animation
      const targetVisor = this.visorOpen ? -0.92 : 0.0;
      this.visorAngle += (targetVisor - this.visorAngle) * 0.14;
      this.visorPivot.rotation.x = this.visorAngle;

      // Helmet subtle riding motion OR dramatic Crash Impact physics!
      if (this.crashActive) {
        this.crashTime += dt;
        const shake = Math.exp(-this.crashTime * 1.4) * 0.18;
        this.helmetRoot.rotation.z = THREE.MathUtils.lerp(this.helmetRoot.rotation.z, 0.46, 0.12) + Math.sin(t * 48) * shake;
        this.helmetRoot.rotation.x = THREE.MathUtils.lerp(this.helmetRoot.rotation.x, 0.22, 0.12) + Math.cos(t * 42) * shake;
        this.helmetRoot.position.y = 0.28 + Math.abs(Math.sin(this.crashTime * 9)) * Math.exp(-this.crashTime * 2.2) * 0.35;

        const sw = (t * 1.35) % 1;
        this.shockwave.scale.setScalar(1 + sw * 3.0);
        this.shockwaveMat.opacity = (1 - sw) * 0.72;
      } else {
        this.helmetRoot.rotation.z = THREE.MathUtils.lerp(this.helmetRoot.rotation.z, 0, 0.08);
        this.helmetRoot.rotation.x = THREE.MathUtils.lerp(this.helmetRoot.rotation.x, Math.sin(t * 1.4) * 0.012, 0.08);
        this.helmetRoot.position.y = THREE.MathUtils.lerp(this.helmetRoot.position.y, 0.28 + Math.sin(t * 1.8) * 0.016, 0.08);
        this.shockwaveMat.opacity = 0;
      }

      // Wire data flow pulses
      this.wirePulses.forEach((p) => {
        p.t = (p.t + dt * p.speed) % 1;
        p.dot.position.copy(p.curve.getPoint(p.t));
      });

      // Ultrasonic 3D sonar waves & approaching obstacle proxy (visible when active & <160cm)
      if (this.obstacleActive && this.obstacleDistance < 165) {
        const distNorm = Math.max(0, Math.min(1, (this.obstacleDistance - 15) / 220));
        const waveCol = this.obstacleDistance < 55 ? '#ef4444' : this.obstacleDistance < 110 ? '#f59e0b' : '#38bdf8';
        this.sonarRings.forEach((s) => {
          const ph = (t * (2.6 - distNorm * 1.3) + s.phase) % 1;
          s.mesh.position.z = ph * (1.2 + distNorm * 2.0);
          s.mesh.scale.setScalar(0.75 + ph * 2.4);
          s.mat.color.set(waveCol);
          s.mat.opacity = (1 - ph) * 0.65;
        });
        this.obstacleProxy.position.z = 1.95 + distNorm * 2.6;
        this.obstacleMat.color.set(waveCol);
        this.obstacleMat.opacity = 0.14 + (1 - distNorm) * 0.28;
      } else {
        this.sonarRings.forEach((s) => { s.mat.opacity = 0; });
        this.obstacleMat.opacity = 0;
      }

      // Alcohol vapor particles
      if (this.alcoholLevel > 0.03) {
        const pos = this.vaporParticles.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          let py = pos.getY(i) + dt * 0.45;
          if (py > 0.35) py = -0.4;
          pos.setY(i, py);
        }
        pos.needsUpdate = true;
        this.vaporMat.opacity = Math.min(0.85, (this.alcoholLevel / 0.14) * 0.8);
      } else {
        this.vaporMat.opacity = 0;
      }

      this.updateLEDs(t);
      this.updateLabels();
      this.renderer.render(this.scene, this.camera);
    }
  }

  global.Helmet3D = Helmet3D;
  global.HELMET_COMPONENT_INFO = COMPONENT_INFO;
})(window);
