// mãos, botão de configurações, escalada, escorregador e picareta
const tela2 = document.createElement("canvas"), g2 = tela2.getContext("2d");
tela2.width = 600; tela2.height = 540;
const textura = new T.CanvasTexture(tela2);
const hud = new T.Mesh(new T.PlaneGeometry(1.85, 1.66),
  new T.MeshBasicMaterial({ map: textura, transparent: true, depthTest: false, fog: false }));
hud.position.z = -1; hud.renderOrder = 99; cam.add(hud); cena.add(cam);

// playground
const TX = 6, TZ = -4;
for (const x of [-1.2, 1.2]) for (const z of [-1.2, 1.2])
  peca(new T.CylinderGeometry(0.12, 0.12, 3.4), "#d9482b", TX + x, 1.7, TZ + z);
peca(new T.BoxGeometry(2.6, 0.15, 2.6), "#f2b134", TX, 2.45, TZ);
for (let y = 0.4; y < 2.5; y += 0.4)
  peca(new T.BoxGeometry(0.1, 0.1, 1.4), "#2b6fd9", TX - 1.3, y, TZ);
const rampa = peca(new T.BoxGeometry(3.9, 0.1, 1), "#2bb3d9", TX + 2.7, 1.25, TZ);
rampa.rotation.z = -Math.atan(2.5 / 3);

// picareta e pedras
const picareta = new T.Group();
peca(new T.BoxGeometry(0.08, 0.8, 0.08), "#8a5a2b", 0, 0, 0, picareta);
peca(new T.BoxGeometry(0.6, 0.1, 0.1), "#b8c0c8", 0, 0.4, 0, picareta);
picareta.position.set(2, 0.5, -2); cena.add(picareta);
const pedras = cena.children.filter(o => o.geometry?.type === "DodecahedronGeometry");
let tem = false, pontos = 0, golpe = 0;

let alt = 0, maos = [], detector, camVideo = document.createElement("video");
camVideo.playsInline = camVideo.muted = true;
let painel = false, mira = null, tempo = 0, travado = false, pinca = false, maoY = null, clique = null, n = 0;
let corMao = localStorage.getItem("cor") || "#1e90ff";

async function ligaMao() {
  try {
    camVideo.srcObject = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
    await camVideo.play();
    const v = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
    const m = await import(v + "/vision_bundle.mjs");
    detector = await m.HandLandmarker.createFromOptions(await m.FilesetResolver.forVisionTasks(v + "/wasm"), {
      baseOptions: { modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task", delegate: "GPU" },
      runningMode: "VIDEO", numHands: 2
    });
  } catch (e) { alert("Mãos não carregaram: " + e.message); }
}
document.getElementById("btn").addEventListener("click", ligaMao);
addEventListener("pointerdown", e => {
  if (e.target !== render.domElement) return;
  clique = { x: (e.clientX % (innerWidth / 2)) / (innerWidth / 2) * 600, y: e.clientY / innerHeight * 540 };
});

function botoes() {
  if (!painel) return [{ x: 220, y: 60, w: 160, h: 60, t: "⚙ Config", f: () => painel = true }];
  const lista = ["#1e90ff", "#ff3b5c", "#2ee66b", "#ffd60a", "#b45cff", "colorido"].map((c, i) => ({
    x: 120 + (i % 3) * 125, y: 140 + Math.floor(i / 3) * 90, w: 110, h: 75,
    t: c === "colorido" ? "Colorido" : "", c: c === "colorido" ? "#666" : c,
    f: () => { corMao = c; localStorage.setItem("cor", c); }
  }));
  lista.push({ x: 120, y: 330, w: 170, h: 65, t: "Recomeçar", f: () => { eu.x = eu.z = alt = 0; } });
  lista.push({ x: 310, y: 330, w: 170, h: 65, t: "Fechar", f: () => painel = false });
  return lista;
}
const dentro = (p, b) => p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h;

function age() {
  if (!tem && Math.hypot(eu.x - picareta.position.x, eu.z - picareta.position.z) < 2) {
    tem = true; cam.add(picareta);
    picareta.position.set(0.4, -0.4, -0.8); picareta.scale.setScalar(0.6);
    return;
  }
  if (!tem) return;
  golpe = 0.3;
  const p = pedras.find(p => p.visible && Math.hypot(eu.x - p.position.x, eu.z - p.position.z) < 2);
  if (!p) return;
  p.userData.vida = (p.userData.vida || 0) + 1;
  if (p.userData.vida < 3) return;
  p.visible = false; p.userData.vida = 0; pontos++;
  const o = obstaculos.find(o => o[0] === p.position.x && o[1] === p.position.z);
  o[2] = 0;
  setTimeout(() => { p.visible = true; o[2] = 1; }, 15000);
}

function interface2(agora, dt) {
  if (detector && camVideo.readyState > 1 && n++ % 2 === 0)
    maos = detector.detectForVideo(camVideo, agora).landmarks;
  g2.clearRect(0, 0, 600, 540);
  const cor = corMao === "colorido" ? `hsl(${agora / 10 % 360} 100% 60%)` : corMao;
  const lista = botoes();
  let alvo = null, ponta = null, fechada = false, y = null;
  if (painel) { g2.fillStyle = "#1c2430ee"; g2.fillRect(90, 110, 420, 310); }
  for (const b of lista) {
    g2.fillStyle = b.c || "#1c2430cc"; g2.fillRect(b.x, b.y, b.w, b.h);
    g2.fillStyle = "#fff"; g2.font = "26px system-ui"; g2.textAlign = "center";
    g2.fillText(b.t, b.x + b.w / 2, b.y + b.h / 2 + 9);
  }
  g2.lineCap = g2.lineJoin = "round";
  for (const m of maos) {
    const p = m.map(q => ({ x: q.x * 600, y: q.y * 540 }));
    g2.strokeStyle = cor; g2.lineWidth = 7; g2.shadowColor = cor; g2.shadowBlur = 12;
    g2.beginPath();
    for (const dedo of [[0,1,2,3,4],[0,5,6,7,8],[9,10,11,12],[13,14,15,16],[0,17,18,19,20],[5,9,13,17]])
      dedo.forEach((i, k) => k ? g2.lineTo(p[i].x, p[i].y) : g2.moveTo(p[i].x, p[i].y));
    g2.stroke();
    const tam = Math.hypot(p[0].x - p[9].x, p[0].y - p[9].y);
    if (Math.hypot(p[4].x - p[8].x, p[4].y - p[8].y) < tam * 0.3) { fechada = true; y = p[8].y; }
    const dx = p[8].x - p[5].x, dy = p[8].y - p[5].y, d = Math.hypot(dx, dy) || 1;
    for (let s = 0; s < 500 && !alvo; s += 8) {
      const q = { x: p[8].x + dx / d * s, y: p[8].y + dy / d * s };
            const b = lista.find(b => dentro(q, b));
      if (b) { alvo = b; ponta = q; }
    }
    g2.lineWidth = 3; g2.beginPath(); g2.moveTo(p[8].x, p[8].y);
    g2.lineTo(ponta ? ponta.x : p[8].x + dx / d * 250, ponta ? ponta.y : p[8].y + dy / d * 250);
    g2.stroke(); g2.shadowBlur = 0;
  }
  const chave = alvo && alvo.x + "," + alvo.y;
  if (chave !== mira) { mira = chave; tempo = 0; travado = false; }
  if (alvo && !travado) {
    tempo += dt;
    g2.strokeStyle = "#fff"; g2.lineWidth = 8; g2.beginPath();
    g2.arc(ponta.x, ponta.y, 28, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * tempo / 3); g2.stroke();
    if (tempo >= 3) { travado = true; alvo.f(); }
  }
  const apertou = fechada && !pinca;
  if (apertou && alvo) { travado = true; alvo.f(); }
  else if (apertou) age();
  if (clique) { const b = lista.find(b => dentro(clique, b)); b ? b.f() : age(); clique = null; }

  // escalar: pinça perto da torre e puxe a mão para baixo
  const perto = Math.hypot(eu.x - TX, eu.z - TZ) < 2.6;
  if (fechada && perto) {
    if (maoY !== null) alt = Math.max(0, Math.min(2.5, alt + (y - maoY) / 130));
    maoY = y;
  } else {
    maoY = null;
    let chao = 0;
    if (Math.abs(eu.x - TX) <= 1.3 && Math.abs(eu.z - TZ) <= 1.3 && alt >= 2.1) chao = 2.5;
    else if (eu.x > TX + 1.3 && eu.x < TX + 4.3 && Math.abs(eu.z - TZ) < 0.6) {
      const h = 2.5 * (1 - (eu.x - TX - 1.3) / 3);
      if (alt >= h - 0.5) { chao = h; eu.x += 2.5 * dt; }
    }
    alt = alt > chao ? Math.max(chao, alt - 4 * dt) : chao;
  }
  pinca = fechada;
  golpe = Math.max(0, golpe - dt);
  if (tem) picareta.rotation.x = -golpe * 4;
  g2.fillStyle = "#fff"; g2.font = "24px system-ui";
  g2.fillText("Pedras: " + pontos, 300, 480);
  textura.needsUpdate = true;
}

const desenha = render.render.bind(render);
render.render = (s, c) => { c.position.y += alt; desenha(s, c); c.position.y -= alt; };
const base = quadro;
let anterior = performance.now();
quadro = agora => {
  interface2(agora, Math.min((agora - anterior) / 1000, 0.1));
  anterior = agora;
  base(agora);
};
envia = () => {
  if (!peer?.id) return;
  const p = { id: peer.id, x: eu.x, y: cam.position.y + alt, z: eu.z, r: rumo, cor: eu.cor };
  conexoes.forEach(c => c.open && c.send(p));
};
