/* Smart Safety Helmet — Procedural PBR & Silkscreen Textures */
(function (global) {
  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function configureTexture(canvas, opts) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    if (opts && opts.srgb) {
      tex.encoding = THREE.sRGBEncoding;
    }
    if (opts && opts.repeat) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(opts.repeat[0], opts.repeat[1]);
    }
    tex.needsUpdate = true;
    return tex;
  }

  function createHelmetShellTextures() {
    const size = 512;
    const bump = makeCanvas(size, size);
    const bctx = bump.getContext('2d');
    const rough = makeCanvas(size, size);
    const rctx = rough.getContext('2d');
    const color = makeCanvas(size, size);
    const cctx = color.getContext('2d');

    cctx.fillStyle = '#0d0f13';
    cctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#a0a0a0';
    rctx.fillRect(0, 0, size, size);

    // Ultra-fine satin matte polycarbonate micro-texture
    for (let i = 0; i < 18000; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const v = 124 + Math.floor(Math.random() * 8);
      bctx.fillStyle = `rgb(${v},${v},${v})`;
      bctx.fillRect(x, y, 1, 1);

      const rv = 148 + Math.floor(Math.random() * 24);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(x, y, 2, 2);

      const cv = 11 + Math.floor(Math.random() * 6);
      cctx.fillStyle = `rgb(${cv},${cv + 1},${cv + 3})`;
      cctx.fillRect(x, y, 2, 2);
    }

    // Subtle brushed satin micro-sheen streaks
    cctx.strokeStyle = 'rgba(255,255,255,0.015)';
    for (let y = 0; y < size; y += 3) {
      cctx.beginPath();
      cctx.moveTo(0, y);
      cctx.lineTo(size, y);
      cctx.stroke();
    }

    return {
      map: configureTexture(color, { srgb: true, repeat: [3, 3] }),
      bumpMap: configureTexture(bump, { repeat: [4, 4] }),
      roughnessMap: configureTexture(rough, { repeat: [4, 4] })
    };
  }

  function createBrushedMetalTexture() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, '#c8cfd8');
    g.addColorStop(0.5, '#9aa3ad');
    g.addColorStop(1, '#d5dbe2');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const a = 0.04 + Math.random() * 0.09;
      ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a * 0.8})`;
      ctx.fillRect(0, y, 256, 1);
    }
    return configureTexture(c, { srgb: true });
  }

  function createESP32Texture() {
    const c = makeCanvas(512, 768);
    const ctx = c.getContext('2d');

    // Matte black PCB
    ctx.fillStyle = '#121518';
    ctx.fillRect(0, 0, 512, 768);

    // Subtle copper ground traces
    ctx.strokeStyle = '#1d252b';
    ctx.lineWidth = 4;
    for (let i = 0; i < 18; i++) {
      const x = 90 + (i % 9) * 38;
      ctx.beginPath();
      ctx.moveTo(x, 60);
      ctx.lineTo(x, 700);
      ctx.stroke();
    }
    ctx.beginPath();
    for (let y = 120; y < 680; y += 44) {
      ctx.moveTo(30, y);
      ctx.lineTo(482, y);
    }
    ctx.stroke();

    // Mounting holes
    const holes = [[32, 32], [480, 32], [32, 736], [480, 736]];
    holes.forEach(([x, y]) => {
      ctx.fillStyle = '#c89b42';
      ctx.beginPath(); ctx.arc(x, y, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#08090b';
      ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
    });

    // Gold GPIO pads along both edges
    const leftPins = ['EN', 'VP', 'VN', '34', '35', '32', '33', '25', '26', '27', '14', '12', 'GND', '13', '3V3'];
    const rightPins = ['23', '22', 'TX', 'RX', '21', '19', '18', '05', '17', '16', '04', '02', '15', 'GND', '5V'];
    ctx.font = 'bold 18px monospace';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < leftPins.length; i++) {
      const y = 96 + i * 40;
      // Left pad
      ctx.fillStyle = '#d4af37';
      ctx.beginPath(); ctx.arc(28, y, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f1215';
      ctx.beginPath(); ctx.arc(28, y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#dce6ef';
      ctx.textAlign = 'left';
      ctx.fillText(leftPins[i], 48, y);

      // Right pad
      ctx.fillStyle = '#d4af37';
      ctx.beginPath(); ctx.arc(484, y, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f1215';
      ctx.beginPath(); ctx.arc(484, y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#dce6ef';
      ctx.textAlign = 'right';
      ctx.fillText(rightPins[i], 464, y);
    }

    // Silkscreen module outline & title
    ctx.strokeStyle = 'rgba(230,238,245,0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(102, 108, 308, 330);
    ctx.fillStyle = '#9aa8b8';
    ctx.textAlign = 'center';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('ESP32-WROOM-32', 256, 470);
    ctx.font = '18px monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('WiFi + BLE SoC', 256, 502);
    ctx.fillStyle = '#7e8c9c';
    ctx.font = '15px monospace';
    ctx.fillText('SMART HELMET CORE v2.4', 256, 535);

    // PCB antenna meander top area
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(130, 88);
    ctx.lineTo(130, 44); ctx.lineTo(165, 44); ctx.lineTo(165, 84);
    ctx.lineTo(200, 84); ctx.lineTo(200, 44); ctx.lineTo(235, 44);
    ctx.lineTo(235, 84); ctx.lineTo(270, 84); ctx.lineTo(270, 44);
    ctx.lineTo(305, 44); ctx.lineTo(305, 84); ctx.lineTo(340, 84);
    ctx.lineTo(340, 44); ctx.lineTo(380, 44); ctx.lineTo(380, 88);
    ctx.stroke();

    // Small SMD passive components
    for (let i = 0; i < 16; i++) {
      const sx = 128 + (i % 8) * 34;
      const sy = 576 + Math.floor(i / 8) * 28;
      ctx.fillStyle = '#9a8061';
      ctx.fillRect(sx, sy, 16, 10);
      ctx.fillStyle = '#d6dce2';
      ctx.fillRect(sx, sy, 3, 10);
      ctx.fillRect(sx + 13, sy, 3, 10);
    }

    // Silkscreen button labels
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('EN', 142, 690);
    ctx.fillText('BOOT', 370, 690);

    return configureTexture(c, { srgb: true });
  }

  function createGSMTexture() {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#144b96';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle PCB traces
    ctx.strokeStyle = '#1e5fb8';
    ctx.lineWidth = 4;
    for (let i = 0; i < 16; i++) {
      ctx.beginPath();
      ctx.moveTo(40 + i * 28, 20);
      ctx.lineTo(40 + i * 28, 492);
      ctx.stroke();
    }

    // Perimeter pads
    for (let i = 0; i < 10; i++) {
      const p = 76 + i * 40;
      ctx.fillStyle = '#d9b44a';
      ctx.beginPath(); ctx.arc(p, 28, 10, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(p, 484, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0c2b59';
      ctx.beginPath(); ctx.arc(p, 28, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(p, 484, 4, 0, Math.PI * 2); ctx.fill();
    }

    // Mounting holes
    [[34, 34], [478, 34], [34, 478], [478, 478]].forEach(([x, y]) => {
      ctx.fillStyle = '#d9b44a';
      ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0a1628';
      ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
    });

    ctx.fillStyle = '#eaf2ff';
    ctx.font = 'bold 28px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SIM800L GSM/GPRS', 256, 84);
    ctx.font = '18px monospace';
    ctx.fillStyle = '#b9d6ff';
    ctx.fillText('QUAD-BAND 850/900/1800/1900', 256, 434);
    return configureTexture(c, { srgb: true });
  }

  function createGSMLabelTexture() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#d0d7df';
    ctx.fillRect(0, 0, 256, 256);
    // Red/white badge matching the picture
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(28, 42, 200, 172);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(28, 42, 200, 42);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SIMCom', 128, 72);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 28px monospace';
    ctx.fillText('SIM800L', 128, 130);
    ctx.font = '14px monospace';
    ctx.fillStyle = '#475569';
    ctx.fillText('GSM / GPRS MODEM', 128, 162);
    // Tiny barcode
    ctx.fillStyle = '#0f172a';
    for (let x = 52; x < 204; x += 6) {
      ctx.fillRect(x, 178, (x % 12 === 0 ? 4 : 2), 24);
    }
    return configureTexture(c, { srgb: true });
  }

  function createGPSTexture() {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#1b5e3f';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#267852';
    ctx.lineWidth = 4;
    for (let i = 0; i < 14; i++) {
      ctx.beginPath(); ctx.moveTo(20, 40 + i * 32); ctx.lineTo(492, 40 + i * 32); ctx.stroke();
    }
    // Corner pads
    [[34, 34], [478, 34], [34, 478], [478, 478]].forEach(([x, y]) => {
      ctx.fillStyle = '#d4af37';
      ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0c1f16';
      ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
    });
    // Header pads bottom
    const pins = ['VCC', 'RX', 'TX', 'GND'];
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    pins.forEach((p, i) => {
      const x = 156 + i * 66;
      ctx.fillStyle = '#d4af37';
      ctx.beginPath(); ctx.arc(x, 466, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e5f9ee';
      ctx.fillText(p, x, 434);
    });
    ctx.fillStyle = '#e5f9ee';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('NEO-6M GPS', 256, 68);
    return configureTexture(c, { srgb: true });
  }

  function createCeramicAntennaTexture() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 20, 128, 128, 160);
    g.addColorStop(0, '#c8b39a');
    g.addColorStop(0.75, '#b69c82');
    g.addColorStop(1, '#9d846b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    // Silver chamfer corners
    ctx.fillStyle = '#ced5dc';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(28, 0); ctx.lineTo(0, 28); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(256, 256); ctx.lineTo(228, 256); ctx.lineTo(256, 228); ctx.closePath(); ctx.fill();
    // Subtle ceramic specks
    for (let i = 0; i < 2000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(60,40,20,0.06)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    return configureTexture(c, { srgb: true });
  }

  function createMPU6050Texture() {
    const c = makeCanvas(512, 384);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#15509e';
    ctx.fillRect(0, 0, 512, 384);
    ctx.strokeStyle = '#2468bf';
    ctx.lineWidth = 4;
    for (let i = 0; i < 10; i++) {
      ctx.beginPath(); ctx.moveTo(30, 50 + i * 32); ctx.lineTo(482, 50 + i * 32); ctx.stroke();
    }
    // Pin labels along left edge
    const pins = ['VCC', 'GND', 'SCL', 'SDA', 'XDA', 'XCL', 'AD0', 'INT'];
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'left';
    pins.forEach((p, i) => {
      const y = 42 + i * 42;
      ctx.fillStyle = '#d4af37';
      ctx.beginPath(); ctx.arc(34, y, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0d2e5c';
      ctx.beginPath(); ctx.arc(34, y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f1f5f9';
      ctx.fillText(p, 58, y + 7);
    });
    // X / Y arrows
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(340, 290); ctx.lineTo(440, 290); ctx.lineTo(422, 276);
    ctx.moveTo(440, 290); ctx.lineTo(422, 304);
    ctx.moveTo(340, 290); ctx.lineTo(340, 200); ctx.lineTo(326, 218);
    ctx.moveTo(340, 200); ctx.lineTo(354, 218);
    ctx.stroke();
    ctx.font = 'bold 24px sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('X', 452, 298);
    ctx.fillText('Y', 332, 188);
    ctx.textAlign = 'center';
    ctx.font = 'bold 30px monospace';
    ctx.fillText('GY-521 MPU6050', 292, 68);
    ctx.font = '18px monospace';
    ctx.fillStyle = '#bfdbfe';
    ctx.fillText('6-AXIS IMU', 292, 342);
    return configureTexture(c, { srgb: true });
  }

  function createUltrasonicPCBTexture() {
    const c = makeCanvas(512, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#1b2838';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#2d4158';
    ctx.lineWidth = 3;
    ctx.strokeRect(12, 12, 488, 232);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 28px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('HC-SR04', 256, 44);
    ctx.font = 'bold 22px monospace';
    ctx.fillText('T', 60, 136);
    ctx.fillText('R', 452, 136);
    const pins = ['VCC', 'TRIG', 'ECHO', 'GND'];
    pins.forEach((p, i) => {
      const x = 166 + i * 60;
      ctx.fillStyle = '#d4af37';
      ctx.beginPath(); ctx.arc(x, 222, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 16px monospace';
      ctx.fillText(p, x, 198);
    });
    return configureTexture(c, { srgb: true });
  }

  function createTransducerMeshTexture() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#14181f';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#687380';
    ctx.lineWidth = 2;
    for (let i = 0; i < 256; i += 10) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
    }
    const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 120);
    g.addColorStop(0, 'rgba(200,210,220,0.4)');
    g.addColorStop(0.55, 'rgba(40,50,65,0.2)');
    g.addColorStop(1, 'rgba(10,14,18,0.85)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return configureTexture(c, { srgb: true });
  }

  function createMQ3MeshTexture() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#6e7680';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 8) {
      for (let x = 0; x < 256; x += 8) {
        const checker = ((x + y) / 8) % 2 === 0;
        ctx.fillStyle = checker ? '#cbd2da' : '#373e47';
        ctx.fillRect(x, y, 7, 7);
        ctx.fillStyle = checker ? '#f1f5f9' : '#252b32';
        ctx.fillRect(x + 1, y + 1, 3, 3);
      }
    }
    return configureTexture(c, { srgb: true, repeat: [2, 2] });
  }

  function createBatteryTexture() {
    const c = makeCanvas(512, 256);
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#1e6de8');
    g.addColorStop(0.5, '#1554c7');
    g.addColorStop(1, '#0e3c96');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);

    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, 18, 512, 34);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Li-Ion RECHARGEABLE', 256, 98);
    ctx.font = 'bold 44px monospace';
    ctx.fillStyle = '#dbeafe';
    ctx.fillText('3.7V  2500mAh', 256, 156);
    ctx.font = '20px monospace';
    ctx.fillStyle = '#93c5fd';
    ctx.fillText('9.25Wh  •  PROTECTED PCM', 256, 202);
    return configureTexture(c, { srgb: true });
  }

  function createGlowSpriteTexture() {
    const c = makeCanvas(128, 128);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.22, 'rgba(255,255,255,0.85)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.22)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return configureTexture(c, { srgb: true });
  }

  function createFloorGridTexture() {
    const c = makeCanvas(1024, 1024);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0d1015';
    ctx.fillRect(0, 0, 1024, 1024);
    const g = ctx.createRadialGradient(512, 512, 40, 512, 512, 512);
    g.addColorStop(0, '#222731');
    g.addColorStop(0.45, '#151921');
    g.addColorStop(1, '#0b0e13');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle concentric studio radar rings
    ctx.strokeStyle = 'rgba(148,163,184,0.065)';
    ctx.lineWidth = 1.5;
    [130, 220, 320, 420].forEach(r => {
      ctx.beginPath(); ctx.arc(512, 512, r, 0, Math.PI * 2); ctx.stroke();
    });
    // Crosshair lines
    ctx.strokeStyle = 'rgba(56,189,248,0.055)';
    ctx.beginPath();
    ctx.moveTo(512, 40); ctx.lineTo(512, 984);
    ctx.moveTo(40, 512); ctx.lineTo(984, 512);
    ctx.stroke();

    return configureTexture(c, { srgb: true });
  }

  global.HelmetTextures = {
    createHelmetShellTextures,
    createBrushedMetalTexture,
    createESP32Texture,
    createGSMTexture,
    createGSMLabelTexture,
    createGPSTexture,
    createCeramicAntennaTexture,
    createMPU6050Texture,
    createUltrasonicPCBTexture,
    createTransducerMeshTexture,
    createMQ3MeshTexture,
    createBatteryTexture,
    createGlowSpriteTexture,
    createFloorGridTexture
  };
})(window);
