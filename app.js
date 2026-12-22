/* Smart Safety Helmet — Working Prototype Application Logic */
(function () {
  const STORAGE_CONTACTS = 'ssh_emergency_contacts_v1';
  const STORAGE_LOGS = 'ssh_event_logs_v1';

  const DEFAULT_CONTACTS = [
    { id: 'c1', name: 'Priya Sharma (Family)', relation: 'Primary', phone: '+919876543210', sms: true, call: true, primary: true },
    { id: 'c2', name: 'Arjun Verma (Brother)', relation: 'Emergency', phone: '+919811223344', sms: true, call: false, primary: false },
    { id: 'c3', name: 'Emergency Ambulance', relation: 'Medical', phone: '108', sms: true, call: true, primary: false }
  ];

  // Realistic simulated city loop route (Bengaluru MG Road / Cubbon area coordinates)
  const ROUTE_POINTS = [
    { lat: 12.9716, lng: 77.5946, name: 'MG Road Junction' },
    { lat: 12.9732, lng: 77.5985, name: 'Anil Kumble Circle' },
    { lat: 12.9756, lng: 77.6018, name: 'Brigade Cross Rd' },
    { lat: 12.9768, lng: 77.6062, name: 'Trinity Metro Ave' },
    { lat: 12.9741, lng: 77.6088, name: 'Ulsoor Rd Flyover' },
    { lat: 12.9704, lng: 77.6070, name: 'Richmond Circle' },
    { lat: 12.9688, lng: 77.6021, name: 'Residency Road' },
    { lat: 12.9698, lng: 77.5974, name: 'Cubbon Park Gate' }
  ];

  const state = {
    mode: 'riding', // riding | safe | alcohol | obstacle | crash_countdown | sos
    visorOpen: false,
    autoApproach: false,
    obstacleActive: true,
    obstacleDistance: 190,
    alcoholBac: 0.00,
    batteryPct: 86,
    gsmSignal: 24, // CSQ 0-31
    satellites: 9,
    speedKmh: 42,
    headingDeg: 64,
    altitudeM: 920,
    gpsRunning: true,
    useDeviceGps: false,
    routeT: 0,
    lat: ROUTE_POINTS[0].lat,
    lng: ROUTE_POINTS[0].lng,
    locationName: ROUTE_POINTS[0].name,
    trail: [],
    mpu: { ax: 0.04, ay: 0.98, az: -0.02, g: 1.0, tilt: 4 },
    mpuHistory: Array.from({ length: 70 }, () => ({ x: 0.02, y: 1.0, z: 0.0 })),
    crashCountdown: 0,
    crashTimer: null,
    sosActive: false,
    callActive: false,
    callSeconds: 0,
    callTimer: null,
    contacts: loadJSON(STORAGE_CONTACTS, DEFAULT_CONTACTS),
    logs: loadJSON(STORAGE_LOGS, [])
  };

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  function saveContacts() {
    try { localStorage.setItem(STORAGE_CONTACTS, JSON.stringify(state.contacts)); } catch {}
  }

  function saveLogs() {
    try { localStorage.setItem(STORAGE_LOGS, JSON.stringify(state.logs.slice(0, 40))); } catch {}
  }

  function $(id) { return document.getElementById(id); }

  const audio = new HelmetAudio();
  const helmet = new Helmet3D($('viewport'), {
    onSosClick: () => triggerSOS('3D Helmet Side SOS Button Pressed'),
    onSelectComponent: (id, info) => showSpecPopup(id, info)
  });

  // Ensure initial audio unlock on first gesture
  document.addEventListener('pointerdown', () => audio.ensureContext(), { once: true });

  // ---------- Logging & Terminal ----------
  function addLog(title, detail, level = 'info') {
    const entry = {
      time: new Date().toLocaleTimeString(),
      title,
      detail,
      level
    };
    state.logs.unshift(entry);
    state.logs = state.logs.slice(0, 40);
    saveLogs();
    renderLogs();
  }

  function renderLogs() {
    const list = $('logList');
    if (!list) return;
    if (state.logs.length === 0) {
      list.innerHTML = '<div class="metric-label">No emergency events yet. Trigger SOS, Alcohol, or Crash simulation to test.</div>';
      return;
    }
    list.innerHTML = state.logs.map((l) => `
      <div class="log-item ${l.level}">
        <div style="display:flex;justify-content:space-between;gap:6px;">
          <strong>${escapeHtml(l.title)}</strong>
          <span class="log-time">${escapeHtml(l.time)}</span>
        </div>
        <div style="color:#cbd5e1;margin-top:2px;">${escapeHtml(l.detail)}</div>
      </div>
    `).join('');
  }

  function termWrite(line, cls = '') {
    const term = $('gsmTerminal');
    if (!term) return;
    const span = document.createElement('div');
    if (cls) span.className = cls;
    span.textContent = line;
    term.appendChild(span);
    term.scrollTop = term.scrollHeight;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // ---------- OLED Screen & Top Status ----------
  function setOLED(main, sub, cls = '') {
    const m = $('oledMain');
    const s = $('oledSub');
    if (!m || !s) return;
    m.textContent = main;
    m.className = 'oled-main ' + cls;
    s.textContent = sub;
  }

  function updateStatusUI() {
    const pill = $('systemStatePill');
    const text = $('systemStateText');
    const ignBadge = $('ignitionBadge');
    const alcoholBadge = $('alcoholBadge');
    const distBadge = $('obstacleBadge');

    const bacHigh = state.alcoholBac >= 0.04;
    const obsWarn = state.obstacleActive && state.obstacleDistance < 70;

    let label = 'RIDING MODE';
    let cls = 'state-riding';
    if (state.sosActive || state.mode === 'sos') {
      label = 'SOS ACTIVE!';
      cls = 'state-alert';
    } else if (state.crashCountdown > 0) {
      label = `CRASH! ${state.crashCountdown}s`;
      cls = 'state-alert';
    } else if (bacHigh) {
      label = 'ALCOHOL ALERT';
      cls = 'state-alert';
    } else if (obsWarn) {
      label = 'OBSTACLE WARN';
      cls = 'state-warning';
    } else if (state.mode === 'safe') {
      label = 'SAFE MODE';
      cls = 'state-safe';
    }

    pill.className = 'status-pill ' + cls;
    text.textContent = label;

    $('tileGpsVal').textContent = `${state.satellites} SAT`;
    $('tileMpuVal').textContent = `${state.mpu.g.toFixed(1)} G`;
    $('tileAlcVal').textContent = `${state.alcoholBac.toFixed(2)}%`;
    $('tileObsVal').textContent = `${Math.round(state.obstacleDistance)} cm`;
    $('tileSosVal').textContent = state.sosActive ? 'SENT' : 'READY';
    $('tileLedVal').textContent = state.mode.toUpperCase();

    $('tileAlc').classList.toggle('alert', bacHigh);
    $('tileMpu').classList.toggle('alert', state.crashCountdown > 0 || state.sosActive);
    $('tileSos').classList.toggle('alert', state.sosActive);
    $('tileObs').classList.toggle('active', obsWarn);
    $('tileSafe').classList.toggle('safe', state.mode === 'safe' && !bacHigh && !state.sosActive);

    // Ignition interlock & badges
    if (bacHigh) {
      ignBadge.textContent = 'IGNITION LOCKED';
      ignBadge.className = 'badge red';
      alcoholBadge.textContent = 'DETECTED';
      alcoholBadge.className = 'badge red';
    } else {
      ignBadge.textContent = 'ENGINE UNLOCKED';
      ignBadge.className = 'badge green';
      alcoholBadge.textContent = 'SAFE';
      alcoholBadge.className = 'badge green';
    }

    if (state.obstacleDistance < 55) {
      distBadge.textContent = 'DANGER';
      distBadge.className = 'badge red';
    } else if (state.obstacleDistance < 120) {
      distBadge.textContent = 'CAUTION';
      distBadge.className = 'badge amber';
    } else {
      distBadge.textContent = 'CLEAR';
      distBadge.className = 'badge green';
    }

    const fill = $('obstacleMeter');
    if (fill) {
      const pct = Math.max(4, Math.min(100, (1 - (state.obstacleDistance - 15) / 285) * 100));
      fill.style.width = `${pct}%`;
      fill.style.background = state.obstacleDistance < 55
        ? 'linear-gradient(90deg,#ef4444,#f87171)'
        : state.obstacleDistance < 120
          ? 'linear-gradient(90deg,#f59e0b,#fbbf24)'
          : 'linear-gradient(90deg,#22c55e,#38bdf8)';
    }

    $('batteryTopVal').textContent = `${Math.round(state.batteryPct)}%`;
    $('gsmTopVal').textContent = `4G • ${state.gsmSignal}/31`;
  }

  // ---------- Emergency Contacts CRUD ----------
  function renderContacts() {
    const list = $('contactsList');
    if (!list) return;
    if (state.contacts.length === 0) {
      list.innerHTML = '<div class="metric-label">No emergency contacts saved. Add one below so SOS can notify them.</div>';
      return;
    }
    list.innerHTML = state.contacts.map((c) => `
      <div class="contact-card ${c.primary ? 'primary' : ''}">
        <div class="contact-avatar">${escapeHtml((c.name || '?')[0].toUpperCase())}</div>
        <div class="contact-info">
          <div class="contact-name">
            <span>${escapeHtml(c.name)}</span>
            ${c.primary ? '<span class="badge">PRIMARY</span>' : ''}
          </div>
          <div class="contact-phone">${escapeHtml(c.phone)} • ${c.sms ? 'SMS' : ''}${c.sms && c.call ? ' + ' : ''}${c.call ? 'CALL' : ''}</div>
        </div>
        <div class="contact-actions">
          <a class="btn sm" href="tel:${encodeURIComponent(c.phone)}" title="Call on phone">📞</a>
          <button class="btn sm" data-action="primary" data-id="${c.id}" title="Set Primary">★</button>
          <button class="btn sm" data-action="del" data-id="${c.id}" title="Remove">✕</button>
        </div>
      </div>
    `).join('');

    list.querySelectorAll('button[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        if (btn.dataset.action === 'primary') {
          state.contacts.forEach(c => { c.primary = c.id === id; });
          saveContacts();
          renderContacts();
          audio.playClick();
        } else if (btn.dataset.action === 'del') {
          state.contacts = state.contacts.filter(c => c.id !== id);
          if (state.contacts.length && !state.contacts.some(c => c.primary)) {
            state.contacts[0].primary = true;
          }
          saveContacts();
          renderContacts();
          audio.playClick();
        }
      });
    });

    $('contactCountBadge').textContent = `${state.contacts.length} SAVED`;
  }

  function addContact(e) {
    e.preventDefault();
    const name = $('cName').value.trim();
    const phone = $('cPhone').value.trim();
    const relation = $('cRelation').value.trim() || 'Emergency';
    const sms = $('cSms').checked;
    const call = $('cCall').checked;
    if (!name || !phone) return;
    state.contacts.push({
      id: 'c' + Date.now(),
      name: `${name} (${relation})`,
      relation,
      phone,
      sms,
      call,
      primary: state.contacts.length === 0
    });
    saveContacts();
    renderContacts();
    $('addContactForm').reset();
    $('cSms').checked = true;
    $('cCall').checked = true;
    audio.playSafeChime();
    addLog('Contact Added', `${name} (${phone}) saved to emergency list.`, 'safe');
  }

  // ---------- Accident Detection, SOS Dispatch & Simulated Call ----------
  function mapsLink() {
    return `https://maps.google.com/?q=${state.lat.toFixed(6)},${state.lng.toFixed(6)}`;
  }

  function simulateCrash() {
    if (state.crashCountdown > 0 || state.sosActive) return;
    openTab('safety');
    audio.playClick();

    // Realistic impact G-force spike & tumble in MPU6050 oscilloscope + 3D helmet!
    state.mpu.ax = 6.8;
    state.mpu.ay = -3.9;
    state.mpu.az = 4.2;
    state.mpu.g = 8.9;
    state.mpu.tilt = 68;
    for (let i = 0; i < 6; i++) {
      state.mpuHistory.push({ x: (i === 2 ? 7.8 : 4.2 - i * 0.5), y: -2.8 + i * 0.3, z: 3.6 - i * 0.4 });
      state.mpuHistory.shift();
    }

    helmet.triggerCrash(true);
    helmet.setLedMode('accident');
    state.crashCountdown = 10;
    $('crashModal').classList.add('open');
    $('crashCountdownNum').textContent = state.crashCountdown;
    setOLED('ACCIDENT!', `SOS in ${state.crashCountdown}s`, 'alert');
    audio.startAlarm();
    addLog('Crash Impact Detected', `MPU6050 peak 8.9G, tilt 68° at ${state.locationName}`, 'alert');
    updateStatusUI();

    clearInterval(state.crashTimer);
    state.crashTimer = setInterval(() => {
      state.crashCountdown -= 1;
      $('crashCountdownNum').textContent = Math.max(0, state.crashCountdown);
      setOLED('ACCIDENT!', `SOS in ${Math.max(0, state.crashCountdown)}s`, 'alert');
      if (state.crashCountdown <= 0) {
        clearInterval(state.crashTimer);
        $('crashModal').classList.remove('open');
        triggerSOS('Automatic Accident Detection (MPU6050 8.9G Impact)');
      }
      updateStatusUI();
    }, 1000);
  }

  function cancelCrash() {
    clearInterval(state.crashTimer);
    state.crashCountdown = 0;
    $('crashModal').classList.remove('open');
    helmet.triggerCrash(false);
    audio.stopAlarm();
    if (!state.sosActive) {
      helmet.setLedMode(state.mode === 'safe' ? 'safe' : 'riding');
      setOLED('ALERT CANCELLED', 'Rider confirmed safe', 'safe');
    }
    addLog('Accident Cancelled', 'Rider confirmed safe before SOS dispatch.', 'safe');
    audio.playSafeChime();
    updateStatusUI();
  }

  function triggerSOS(reason = 'Manual SOS Activated') {
    if (state.crashCountdown > 0) {
      clearInterval(state.crashTimer);
      state.crashCountdown = 0;
      $('crashModal').classList.remove('open');
    }
    openTab('sos');
    state.sosActive = true;
    state.mode = 'sos';
    helmet.setLedMode('sos');
    audio.startAlarm();
    setOLED('SOS Sending...', reason.slice(0, 22), 'alert');
    updateStatusUI();

    const targets = state.contacts.length ? state.contacts : DEFAULT_CONTACTS;
    const smsTargets = targets.filter(c => c.sms);
    const callTarget = targets.find(c => c.primary && c.call) || targets.find(c => c.call) || targets[0];
    const msg = `EMERGENCY SOS! ${reason}. Rider GPS: ${state.lat.toFixed(5)}, ${state.lng.toFixed(5)} (${state.locationName}). Live Map: ${mapsLink()}`;

    $('gsmTerminal').innerHTML = '';
    termWrite(`[ESP32] Trigger: ${reason}`, 'err');
    const steps = [
      [150, '> AT', 'cmd'],
      [350, 'OK', 'ok'],
      [550, `> AT+CSQ  (Signal: ${state.gsmSignal}/31)`, 'cmd'],
      [780, 'OK • Network Registered (4G/GSM)', 'ok'],
      [1000, '> AT+CMGF=1  (SMS Text Mode)', 'cmd'],
      [1200, 'OK', 'ok']
    ];

    let delay = 1400;
    smsTargets.forEach((c) => {
      steps.push([delay, `> AT+CMGS="${c.phone}" (${c.name})`, 'cmd']);
      steps.push([delay + 260, `  "${msg}"`, '']);
      steps.push([delay + 520, `+CMGS: OK → SMS Delivered to ${c.name}`, 'ok']);
      delay += 760;
    });

    if (callTarget) {
      steps.push([delay + 120, `> ATD${callTarget.phone}; (Dialing ${callTarget.name})`, 'cmd']);
      steps.push([delay + 450, 'CALL INITIATED — RINGING...', 'ok']);
    }

    steps.forEach(([ms, txt, cls]) => {
      setTimeout(() => {
        if (!state.sosActive && !txt.startsWith('[')) return;
        termWrite(txt, cls);
      }, ms);
    });

    setTimeout(() => {
      if (!state.sosActive) return;
      audio.stopAlarm();
      audio.playSmsSent();
      setOLED('SOS Sent!', `${smsTargets.length} SMS • Calling`, 'alert');
      $('smsPreviewText').textContent = msg;
      $('openMapsSms').href = mapsLink();
      $('openSmsApp').href = `sms:${smsTargets[0] ? encodeURIComponent(smsTargets[0].phone) : ''}?body=${encodeURIComponent(msg)}`;
      if (callTarget) startSimulatedCall(callTarget);
    }, delay + 180);

    addLog('SOS Dispatched', `${reason} • Notified ${smsTargets.length} SMS contact(s), calling ${callTarget ? callTarget.name : 'N/A'}.`, 'alert');
  }

  function startSimulatedCall(contact) {
    state.callActive = true;
    state.callSeconds = 0;
    $('callName').textContent = contact.name;
    $('callStatus').textContent = `Dialing ${contact.phone}...`;
    $('callToast').classList.add('open');
    audio.startRing();

    clearInterval(state.callTimer);
    setTimeout(() => {
      if (!state.callActive) return;
      audio.stopRing();
      audio.playSafeChime();
      $('callStatus').textContent = 'Connected • Sharing GPS Audio';
      state.callTimer = setInterval(() => {
        state.callSeconds += 1;
        const mm = String(Math.floor(state.callSeconds / 60)).padStart(2, '0');
        const ss = String(state.callSeconds % 60).padStart(2, '0');
        $('callStatus').textContent = `Connected • ${mm}:${ss}`;
      }, 1000);
    }, 3200);
  }

  function endCall() {
    state.callActive = false;
    clearInterval(state.callTimer);
    audio.stopRing();
    $('callToast').classList.remove('open');
    termWrite('ATH • Call ended by user.', 'cmd');
  }

  function resetAllAlerts() {
    clearInterval(state.crashTimer);
    state.crashCountdown = 0;
    state.sosActive = false;
    state.mode = 'safe';
    state.alcoholBac = 0.0;
    $('alcoholSlider').value = 0;
    $('alcoholReadout').textContent = '0.00% BAC (0 ppm)';
    helmet.setAlcohol(0);
    helmet.triggerCrash(false);
    helmet.setLedMode('safe');
    audio.stopAlarm();
    endCall();
    $('crashModal').classList.remove('open');
    setOLED('Safe Mode', 'All systems nominal', 'safe');
    audio.playSafeChime();
    addLog('System Reset', 'Alerts cleared. Helmet returned to Safe Mode.', 'safe');
    updateStatusUI();
  }

  // ---------- Live Vector GPS Map Canvas (100% offline!) ----------
  function drawGpsMap() {
    const canvas = $('gpsCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = '#09111b';
    ctx.fillRect(0, 0, w, h);

    // Subtle city blocks & parks
    ctx.fillStyle = '#0e1b29';
    for (let x = 14; x < w; x += 54) {
      for (let y = 14; y < h; y += 44) {
        ctx.fillRect(x, y, 36, 28);
      }
    }
    ctx.fillStyle = 'rgba(34, 197, 94, 0.10)';
    ctx.fillRect(18, 108, 72, 62);

    // Map lat/lng bounds to canvas
    const minLat = 12.9675, maxLat = 12.9782;
    const minLng = 77.5928, maxLng = 77.6105;
    const toXY = (lat, lng) => {
      if (state.useDeviceGps) {
        // Center real GPS on map with slight zoom
        const dx = (lng - state.lng) * 16000;
        const dy = -(lat - state.lat) * 16000;
        return [w / 2 + dx, h / 2 + dy];
      }
      return [
        20 + ((lng - minLng) / (maxLng - minLng)) * (w - 40),
        h - 20 - ((lat - minLat) / (maxLat - minLat)) * (h - 40)
      ];
    };

    // Road network lines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ROUTE_POINTS.forEach((p, idx) => {
      const [x, y] = toXY(p.lat, p.lng);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.stroke();

    // Live trail breadcrumb
    if (state.trail.length > 1) {
      ctx.strokeStyle = state.sosActive ? '#ef4444' : '#38bdf8';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      state.trail.forEach((pt, idx) => {
        const [x, y] = toXY(pt.lat, pt.lng);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }

    // Helmet live marker + heading cone
    const [mx, my] = toXY(state.lat, state.lng);
    const pulse = (performance.now() / 650) % 1;
    ctx.strokeStyle = state.sosActive ? `rgba(239,68,68,${1 - pulse})` : `rgba(56,189,248,${1 - pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(mx, my, 8 + pulse * (state.sosActive ? 26 : 16), 0, Math.PI * 2);
    ctx.stroke();

    // Heading cone
    const rad = ((state.headingDeg - 90) * Math.PI) / 180;
    ctx.fillStyle = state.sosActive ? 'rgba(239,68,68,0.28)' : 'rgba(56,189,248,0.22)';
    ctx.beginPath();
    ctx.moveTo(mx, my);
    ctx.arc(mx, my, 24, rad - 0.4, rad + 0.4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = state.sosActive ? '#ef4444' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(mx, my, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Update text telemetry
    $('gpsLat').textContent = state.lat.toFixed(6);
    $('gpsLng').textContent = state.lng.toFixed(6);
    $('gpsSpeed').textContent = `${Math.round(state.speedKmh)} km/h`;
    $('gpsHeading').textContent = `${Math.round(state.headingDeg)}°`;
    $('gpsStreet').textContent = state.locationName;
    $('openMapsBtn').href = mapsLink();
  }

  // ---------- MPU6050 Live Oscilloscope ----------
  function drawMpuChart() {
    const canvas = $('mpuCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#050a11';
    ctx.fillRect(0, 0, w, h);

    // Threshold lines
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.35)';
    ctx.setLineDash([4, 4]);
    const threshY = h / 2 - (4.5 / 8.5) * (h / 2 - 6);
    ctx.beginPath(); ctx.moveTo(0, threshY); ctx.lineTo(w, threshY); ctx.stroke();
    ctx.setLineDash([]);

    // Center 0G axis
    ctx.strokeStyle = 'rgba(148,163,184,0.16)';
    ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();

    const plot = (key, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      state.mpuHistory.forEach((pt, i) => {
        const x = (i / (state.mpuHistory.length - 1)) * w;
        const y = Math.max(4, Math.min(h - 4, h / 2 - (pt[key] / 8.5) * (h / 2 - 6)));
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    };
    plot('x', '#38bdf8');
    plot('y', '#22c55e');
    plot('z', '#f59e0b');

    $('mpuGVal').textContent = `${state.mpu.g.toFixed(2)} G`;
    $('mpuTiltVal').textContent = `${Math.round(state.mpu.tilt)}°`;
  }

  // ---------- Spec Popup ----------
  function showSpecPopup(id, info) {
    if (!info) return;
    $('specTitle').textContent = info.name;
    $('specRole').textContent = info.role;
    $('specPins').textContent = info.pins;
    $('specPopup').classList.add('visible');
    audio.playClick();
  }

  // ---------- Tabs & Controls Wiring ----------
  function openTab(name) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.toggle('active', p.id === `tab-${name}`));
    $('rightPanel').classList.remove('collapsed');
  }

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => { openTab(btn.dataset.tab); audio.playClick(); });
  });

  // Left rail tiles
  $('tileMpu').addEventListener('click', () => openTab('safety'));
  $('tileGps').addEventListener('click', () => openTab('gps'));
  $('tileSos').addEventListener('click', () => openTab('sos'));
  $('tileAlc').addEventListener('click', () => openTab('safety'));
  $('tileObs').addEventListener('click', () => openTab('safety'));
  $('tileSafe').addEventListener('click', () => { openTab('controls'); });

  // Top actions
  $('sosTopBtn').addEventListener('click', () => triggerSOS('Manual SOS Button (Top Bar)'));
  $('togglePanelBtn').addEventListener('click', () => {
    $('rightPanel').classList.toggle('collapsed');
    audio.playClick();
  });
  $('muteBtn').addEventListener('click', () => {
    audio.setMuted(!audio.muted);
    $('muteBtn').classList.toggle('active', !audio.muted);
    $('muteBtn').textContent = audio.muted ? '🔇 Muted' : '🔊 Audio';
  });
  $('specsModalBtn').addEventListener('click', () => $('firmwareModal').classList.add('open'));
  $('closeFirmwareModal').addEventListener('click', () => $('firmwareModal').classList.remove('open'));
  $('closeSpecPopup').addEventListener('click', () => {
    $('specPopup').classList.remove('visible');
    helmet.selectComponent(null);
  });

  // Bottom dock camera & view modes
  document.querySelectorAll('[data-cam]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-cam]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      helmet.setCameraPreset(btn.dataset.cam);
      audio.playClick();
    });
  });

  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-view]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const v = btn.dataset.view;
      helmet.setViewMode(v);
      $('labelsToggleBtn').classList.toggle('active', helmet.labelsVisible);
      if (v === 'interior') helmet.setCameraPreset('interior');
      if (v === 'exploded') helmet.setCameraPreset('exploded');
      if (v === 'exterior' || v === 'xray') helmet.setCameraPreset('hero');
      audio.playClick();
    });
  });

  $('labelsToggleBtn').addEventListener('click', () => {
    const next = !helmet.labelsVisible;
    helmet.setLabelsVisible(next);
    $('labelsToggleBtn').classList.toggle('active', next);
    audio.playClick();
  });

  // Safety & Sensor controls
  $('simCrashBtn').addEventListener('click', simulateCrash);
  $('cancelCrashBtn').addEventListener('click', cancelCrash);
  $('sendNowBtn').addEventListener('click', () => {
    clearInterval(state.crashTimer);
    state.crashCountdown = 0;
    $('crashModal').classList.remove('open');
    triggerSOS('Immediate SOS Confirmed by Rider');
  });

  $('alcoholSlider').addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    state.alcoholBac = val;
    const ppm = Math.round(val * 3400);
    $('alcoholReadout').textContent = `${val.toFixed(2)}% BAC (${ppm} ppm)`;
    helmet.setAlcohol(val);
    if (val >= 0.04 && !state.sosActive) {
      helmet.setLedMode('alcohol');
      setOLED('ALCOHOL!', `Lockout • ${val.toFixed(2)}% BAC`, 'alert');
      audio.playAlcoholAlert();
    } else if (!state.sosActive) {
      helmet.setLedMode(state.mode === 'safe' ? 'safe' : 'riding');
      setOLED(state.mode === 'safe' ? 'Safe Mode' : 'Ride Smart', 'Breath test clear', 'safe');
    }
    updateStatusUI();
  });

  $('testAlcoholBtn').addEventListener('click', () => {
    $('alcoholSlider').value = 0.09;
    $('alcoholSlider').dispatchEvent(new Event('input'));
    addLog('Alcohol Detected (MQ-3)', 'BAC 0.09% (306 ppm) — Ignition interlock engaged.', 'alert');
  });
  $('testSoberBtn').addEventListener('click', () => {
    $('alcoholSlider').value = 0.00;
    $('alcoholSlider').dispatchEvent(new Event('input'));
    audio.playSafeChime();
    addLog('Breath Test Clear', 'MQ-3 reading 0.00% BAC — Engine unlocked.', 'safe');
  });

  $('obstacleSlider').addEventListener('input', (e) => {
    state.obstacleDistance = parseFloat(e.target.value);
    $('obstacleReadout').textContent = `${Math.round(state.obstacleDistance)} cm`;
    helmet.setObstacle(state.obstacleDistance, state.obstacleActive);
    updateStatusUI();
  });

  $('obstacleActiveChk').addEventListener('change', (e) => {
    state.obstacleActive = e.target.checked;
    helmet.setObstacle(state.obstacleDistance, state.obstacleActive);
  });

  $('autoApproachBtn').addEventListener('click', () => {
    state.autoApproach = !state.autoApproach;
    state.obstacleActive = true;
    $('obstacleActiveChk').checked = true;
    $('autoApproachBtn').classList.toggle('active', state.autoApproach);
    $('autoApproachBtn').textContent = state.autoApproach ? 'Stop Sweep' : 'Auto Sweep';
    audio.playClick();
  });

  // GPS buttons
  $('gpsPlayBtn').addEventListener('click', () => {
    state.gpsRunning = !state.gpsRunning;
    $('gpsPlayBtn').textContent = state.gpsRunning ? '⏸ Pause Route' : '▶ Resume Route';
  });
  $('deviceGpsBtn').addEventListener('click', () => {
    if (!navigator.geolocation) {
      addLog('GPS Unavailable', 'Browser geolocation not supported.', 'warn');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        state.useDeviceGps = true;
        state.lat = pos.coords.latitude;
        state.lng = pos.coords.longitude;
        state.altitudeM = pos.coords.altitude || 0;
        state.locationName = 'Live Device GPS Fix';
        state.trail = [{ lat: state.lat, lng: state.lng }];
        addLog('Real GPS Locked', `Coords: ${state.lat.toFixed(5)}, ${state.lng.toFixed(5)}`, 'safe');
        audio.playSafeChime();
      },
      () => addLog('GPS Permission Denied', 'Continuing with realistic simulated route.', 'warn')
    );
  });
  $('copyCoordsBtn').addEventListener('click', () => {
    const txt = `${state.lat.toFixed(6)}, ${state.lng.toFixed(6)} (${mapsLink()})`;
    navigator.clipboard && navigator.clipboard.writeText(txt);
    setOLED('GPS Copied', `${state.lat.toFixed(4)},${state.lng.toFixed(4)}`, '');
    audio.playClick();
  });

  // SOS & Contacts buttons
  $('triggerSosPanelBtn').addEventListener('click', () => triggerSOS('Manual SOS Emergency Panel'));
  $('resetAlertBtn').addEventListener('click', resetAllAlerts);
  $('endCallBtn').addEventListener('click', endCall);
  $('addContactForm').addEventListener('submit', addContact);
  $('clearLogsBtn').addEventListener('click', () => {
    state.logs = [];
    saveLogs();
    renderLogs();
  });

  // Smart Indicator Controls
  document.querySelectorAll('[data-led]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-led]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const mode = btn.dataset.led;
      state.mode = mode === 'safe' ? 'safe' : 'riding';
      if (state.sosActive && mode !== 'sos') state.sosActive = false;
      helmet.setLedMode(mode);
      if (mode === 'safe') {
        setOLED('Safe Mode', 'Green LEDs active', 'safe');
        audio.playSafeChime();
      } else if (mode === 'riding') {
        setOLED('Ride Smart', 'All sensors online', '');
        audio.playClick();
      } else if (mode === 'turn-left' || mode === 'turn-right') {
        setOLED(mode === 'turn-left' ? '◀ Left Signal' : 'Right Signal ▶', 'Amber indicator flashing', 'warn');
        audio.playTurnTick(true);
      } else if (mode === 'brake') {
        setOLED('BRAKE LIGHT', 'Rear high-output LEDs', 'alert');
        audio.playClick();
      } else if (mode === 'alcohol') {
        setOLED('Alcohol Alert', 'Red warning strobe', 'alert');
        audio.playAlcoholAlert();
      } else if (mode === 'sos') {
        triggerSOS('Smart Indicator SOS Test');
      }
      updateStatusUI();
    });
  });

  $('toggleVisorBtn').addEventListener('click', () => {
    state.visorOpen = !state.visorOpen;
    helmet.setVisorOpen(state.visorOpen);
    $('toggleVisorBtn').textContent = state.visorOpen ? 'Close Visor' : 'Open Visor';
    $('toggleVisorBtn').classList.toggle('active', state.visorOpen);
    audio.playClick();
  });

  // ---------- Main Simulation Loop (10 Hz) ----------
  setInterval(() => {
    // 1. Update simulated GPS route
    if (state.gpsRunning && !state.useDeviceGps && !state.sosActive) {
      state.routeT = (state.routeT + 0.012) % ROUTE_POINTS.length;
      const i0 = Math.floor(state.routeT);
      const i1 = (i0 + 1) % ROUTE_POINTS.length;
      const f = state.routeT - i0;
      const p0 = ROUTE_POINTS[i0];
      const p1 = ROUTE_POINTS[i1];
      const newLat = p0.lat + (p1.lat - p0.lat) * f;
      const newLng = p0.lng + (p1.lng - p0.lng) * f;
      state.headingDeg = (Math.atan2(p1.lng - p0.lng, p1.lat - p0.lat) * 180 / Math.PI + 360) % 360;
      state.lat = newLat;
      state.lng = newLng;
      state.locationName = f < 0.5 ? p0.name : p1.name;
      state.speedKmh = state.alcoholBac >= 0.04 ? 0 : 38 + Math.sin(state.routeT * 1.9) * 11;
      state.trail.push({ lat: newLat, lng: newLng });
      if (state.trail.length > 55) state.trail.shift();
    }

    // 2. Ultrasonic auto-approach sweep
    if (state.autoApproach && state.obstacleActive) {
      state.obstacleDistance -= 6;
      if (state.obstacleDistance < 20) state.obstacleDistance = 240;
      $('obstacleSlider').value = state.obstacleDistance;
      $('obstacleReadout').textContent = `${Math.round(state.obstacleDistance)} cm`;
    }
    helmet.setObstacle(state.obstacleDistance, state.obstacleActive);
    audio.tickProximity(state.obstacleDistance, state.obstacleActive && !state.sosActive && state.crashCountdown === 0);

    // 3. MPU6050 live sensor jitter (or impact decay)
    if (state.crashCountdown > 0 || state.sosActive) {
      state.mpu.ax *= 0.88;
      state.mpu.ay = -0.35 + (Math.random() - 0.5) * 0.25;
      state.mpu.az = 0.85 + (Math.random() - 0.5) * 0.2;
      state.mpu.g = Math.hypot(state.mpu.ax, state.mpu.ay, state.mpu.az);
    } else {
      state.mpu.ax = (Math.random() - 0.5) * 0.14;
      state.mpu.ay = 0.99 + (Math.random() - 0.5) * 0.08;
      state.mpu.az = (Math.random() - 0.5) * 0.14;
      state.mpu.g = Math.hypot(state.mpu.ax, state.mpu.ay, state.mpu.az);
      state.mpu.tilt = 3 + Math.abs(Math.sin(performance.now() / 1600)) * 5;
    }
    state.mpuHistory.push({ x: state.mpu.ax, y: state.mpu.ay, z: state.mpu.az });
    if (state.mpuHistory.length > 70) state.mpuHistory.shift();

    drawGpsMap();
    drawMpuChart();
    updateStatusUI();
  }, 120);

  // Initial render
  helmet.setObstacle(state.obstacleDistance, state.obstacleActive);
  renderContacts();
  renderLogs();
  setOLED('Ride Smart', 'All sensors online', '');
  drawGpsMap();
  drawMpuChart();
  updateStatusUI();
  addLog('Prototype Booted', 'ESP32, NEO-6M GPS, SIM800L, MPU6050, MQ-3, HC-SR04 online.', 'safe');

  // Optional URL hash deep-links (#interior, #exploded, #xray, #gps, #sos)
  const h = (location.hash || '').replace('#', '');
  if (h === 'interior') {
    helmet.setViewMode('interior');
    helmet.setCameraPreset('interior', true);
    $('labelsToggleBtn').classList.add('active');
    document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === 'interior'));
    openTab('gps');
  } else if (h === 'exploded') {
    helmet.setViewMode('exploded');
    helmet.setCameraPreset('exploded', true);
    helmet.explodeLerp = 1.0;
    $('labelsToggleBtn').classList.add('active');
    document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === 'exploded'));
  } else if (h === 'xray') {
    helmet.setViewMode('xray');
    helmet.setLabelsVisible(true);
    helmet.shellOpacity = 0.24;
    $('labelsToggleBtn').classList.add('active');
    document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === 'xray'));
  } else if (h === 'gps' || h === 'sos' || h === 'contacts' || h === 'controls') {
    openTab(h);
  }
})();
