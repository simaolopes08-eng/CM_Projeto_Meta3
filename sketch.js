// ==========================================
// WHIPLASH: THE RHYTHM CHALLENGE (p5.js)
// ==========================================

let kick, snare, hihat, tom;
let fletcherSilhouette;
let font;

// ESTADOS: 0=MENU, 1=TUT1, 2=TUT2, 3=L1, 4=L2, 5=CONCERT, 6=CUTSCENE
let state = 0;

// FADE
let fadeAlpha = 255;
let fadingIn = true;
let fadingOut = false;
let pendingState = -1;

// CUTSCENE
let csText = "";
let csTimer = 0;
let csDur = 200;
let csNext = 0;

// PADS
let pads = [];
let padSize = 80;
let padHL = [0, 0, 0, 0];
const HL_DUR = 18;

// FLETCHER FEEDBACK
let fletcherMsg = "";
let fletcherTimer = 0;
let fletcherW, fletcherH;
let hitFeedbackText = "";
let hitFeedbackTimer = 0;
let hitFeedbackColor;

// TUTORIAL 1 (Listen & Repeat)
let t1Pat = [0, 1, 2, 1];
let t1Step = 0;
let t1Timer = 0;
let t1Showing = true;
let t1PlayerTurn = false;
let t1PlayerStep = 0;
let t1Errors = 0;
let t1Done = false;
const T1_INTERVAL = 750;

// TUTORIAL 2 (Tempo Introdução)
let t2Notes = [];
let t2Pat = [2, 2, 1, 0, 2, 2, 1, 3];
let t2Idx = 0;
let t2Idx2 = 0;
let t2SpawnTimer = 0;
let t2Demo = true;
let t2Player = false;
let t2Done = false;
let t2Misses = 0;
const T2_SPAWN = 750;
const T2_SPEED = 5.0;

// LEVEL 1 (Múltiplos Padrões Guardados)
let l1Patterns = [
  [0, 1, 2, 1],
  [0, 2, 1, 3, 2, 1],
  [0, 2, 1, 3, 0, 2, 1, 2]
];
let l1Pat;
let l1Step = 0;
let l1Timer = 0;
let l1Showing = true;
let l1PlayerTurn = false;
let l1PlayerStep = 0;
let l1Errors = 0;
let l1Lives = 3;
let l1Round = 0;
const L1_ROUNDS = 3;
let l1Done = false;
let l1Counting = true;
let l1Count = 0;
let l1CountTimer = 0;

// LEVEL 2 (Notas Descendentes)
let l2Notes = [];
let l2DemoPat = [2, 2, 1, 0, 2, 2, 1, 3];
const L2_PATTERN_SIZE = 16;
let l2Pat = new Array(L2_PATTERN_SIZE);
let l2DemoIdx = 0;
let l2PatIdx = 0;
let l2SpawnTimer = 0;
let l2Demo = true;
let l2Player = false;
let l2Done = false;
let l2Lives = 5;
let l2Score = 0;
let l2Streak = 0;
const L2_SPAWN_DEMO = 750;
const L2_SPAWN_PLAYER = 580;
const L2_SPEED_BASE = 5.0;

// FINAL CONCERT (Complexo / Infinito até ao limite)
let concertNotes = [];
let concertTimer = 0;
const CONCERT_DUR = 1800; // 30 segundos a 60fps
let concertOver = false;
let concertEndWait = 0;
let concertScore = 0;
let concertStreak = 0;
let concertBest = 0;
let concertLives = 4; // Erros máximos permitidos no concerto antes de falhar
let concertSpawnTimer = 0;
let concertSpawnInterval = 400; // Ritmo frenético
let beatFlash = 0;
let beatCount = 0;
const BEAT_FRAMES = 30;

function preload() {
  // Carregar os sons (Garante que os ficheiros estão na pasta root ou pasta /assets)
  soundFormats('wav', 'mp3');
  kick = loadSound('kick.wav');
  snare = loadSound('snare.wav');
  hihat = loadSound('hihat.wav');
  tom = loadSound('tom.wav');
  
  // Imagem do Fletcher
  fletcherSilhouette = loadImage('fletcher.png');
}

function setup() {
  createCanvas(1280, 720);
  frameRate(60);
  textAlign(CENTER, CENTER);
  
  // Tenta usar Bebas Neue se estiver no teu projeto web, caso contrário usa Arial/Sans-Serif arrojado
  textFont('Helvetica', 32); 

  // Configurar dimensões da silhueta do Fletcher
  let maxW = width / 2.0;
  let sc = maxW / fletcherSilhouette.width;
  fletcherW = fletcherSilhouette.width * sc;
  fletcherH = fletcherSilhouette.height * sc;

  // Mapeamento espacial dos Pads (Layout semi-circular de bateria)
  pads[0] = createVector(width / 2 - 180, height / 2 + 100);
  pads[1] = createVector(width / 2 - 60, height / 2 + 30);
  pads[2] = createVector(width / 2 + 60, height / 2 + 30);
  pads[3] = createVector(width / 2 + 180, height / 2 + 100);

  fadeAlpha = 255;
  fadingIn = true;
}

function draw() {
  background(5);

  switch (state) {
    case 0: drawMenu(); break;
    case 1: drawT1(); break;
    case 2: drawT2(); break;
    case 3: drawL1(); break;
    case 4: drawL2(); break;
    case 5: drawConcert(); break;
    case 6: drawCutscene(); break;
  }

  handleFade();
  drawHitFeedback();
}

// ==========================================
// CLASSES (Convertido para sintaxe JS ES6)
// ==========================================
class Note {
  constructor(lane, speed) {
    this.lane = lane;
    this.speed = speed;
    this.x = pads[this.lane].x;
    this.y = 0; // Começa no topo do ecrã
    this.size = 32;
  }

  update() {
    this.y += this.speed;
  }

  display() {
    push();
    // Efeito visual de rasto ou linha guia para ajudar o jogador
    stroke(40, 35, 20);
    strokeWeight(1);
    line(this.x, 0, this.x, pads[this.lane].y);
    
    // Desenho da nota rítmica
    noStroke();
    fill(255, 200, 50);
    ellipse(this.x, this.y, this.size, this.size);
    fill(0);
    ellipse(this.x, this.y, this.size * 0.4, this.size * 0.4);
    pop;
  }
}

// ==========================================
// LOGICA DE INTERFACE VISUAL & MENUS
// ==========================================
function drawMenu() {
  let pulse = sin(frameCount * 0.05) * 5;
  fill(255, 200, 50);
  textSize(72 + pulse);
  text("WHIPLASH", width / 2, height / 2 - 120);

  fill(160);
  textSize(18);
  text("HOW FAR WOULD YOU GO?", width / 2, height / 2 - 68);

  drawBtn(width / 2, height / 2 + 30, 240, 62, "START");
}

function drawT1() {
  fill(255);
  textSize(26);
  text("TUTORIAL I - LISTEN AND REPEAT", width / 2, 55);

  fill(120);
  textSize(15);
  text("A = KICK   S = SNARE   D = HIHAT   F = TOM", width / 2, 90);

  if (t1Showing) {
    fill(255, 200, 50);
    textSize(30);
    text("LISTEN...", width / 2, 120);
  } else if (t1PlayerTurn && !t1Done) {
    fill(200);
    textSize(30);
    text("YOUR TURN  -  " + t1PlayerStep + " / " + t1Pat.length, width / 2, 120);
  }

  if (t1Showing && !t1Done) {
    if (millis() - t1Timer > T1_INTERVAL) {
      triggerPad(t1Pat[t1Step]);
      t1Step++;
      if (t1Step >= t1Pat.length) {
        t1Showing = false;
        t1PlayerTurn = true;
        t1Step = 0;
      }
      t1Timer = millis();
    }
  }

  for (let i = 0; i < 4; i++) drawPad(i);
  tickHL();

  if (t1PlayerTurn && !t1Done) drawProgressBar(t1PlayerStep, t1Pat.length);

  if (t1Done) {
    fill(255, 200, 50);
    textSize(22);
    text("GOOD. YOU'RE LEARNING.", width / 2, height - 130);
    drawBtn(width / 2, height - 75, 280, 58, "CONTINUE");
  }

  drawFletcher();
  drawBack();
}

function drawT2() {
  fill(255);
  textSize(26);
  text("TUTORIAL II - TEMPO", width / 2, 55);

  fill(120);
  textSize(15);
  text("A = KICK   S = SNARE   D = HIHAT   F = TOM", width / 2, 90);

  if (t2Demo) {
    fill(255, 200, 50);
    textSize(30);
    text("WATCH. DON'T PLAY.", width / 2, 120);
  } else if (t2Player && !t2Done) {
    fill(200);
    textSize(30);
    text("YOUR TURN.", width / 2, 120);
  }

  if (t2Demo && millis() - t2SpawnTimer > T2_SPAWN && t2Idx < t2Pat.length) {
    t2Notes.push(new Note(t2Pat[t2Idx], T2_SPEED));
    t2Idx++;
    t2SpawnTimer = millis();
  }
  if (t2Player && millis() - t2SpawnTimer > T2_SPAWN && t2Idx2 < t2Pat.length) {
    t2Notes.push(new Note(t2Pat[t2Idx2], T2_SPEED));
    t2Idx2++;
    t2SpawnTimer = millis();
  }

  for (let i = t2Notes.length - 1; i >= 0; i--) {
    let n = t2Notes[i];
    n.update();
    n.display();
    
    if (t2Demo && n.y >= pads[n.lane].y) {
      triggerPad(n.lane);
      t2Notes.splice(i, 1);
    } else if (t2Player && n.y > pads[n.lane].y + 60) {
      t2Notes.splice(i, 1);
      t2Misses++;
      triggerHitFeedback("MISS", color(220, 50, 50));
      if (t2Misses >= 3) {
        showFletcher("FOCUS. NOT WHAT I ASKED!");
        t2Misses = 0;
      }
    }
  }

  if (t2Demo && t2Idx >= t2Pat.length && t2Notes.length === 0) {
    t2Demo = false;
    t2Player = true;
    t2SpawnTimer = millis();
  }
  if (t2Player && t2Idx2 >= t2Pat.length && t2Notes.length === 0) t2Done = true;

  for (let i = 0; i < 4; i++) drawPad(i);
  tickHL();

  if (t2Done) {
    fill(255, 200, 50);
    textSize(22);
    text("NOT BAD.", width / 2, height - 130);
    drawBtn(width / 2, height - 75, 280, 58, "CONTINUE");
  }

  drawFletcher();
  drawBack();
}

function drawL1() {
  fill(255);
  textSize(24);
  text("LEVEL I - NOT QUITE RIGHT", width / 2, 48);

  fill(255, 200, 50);
  textSize(15);
  text("ROUND " + (l1Round + 1) + " / " + L1_ROUNDS, width / 2, 78);

  drawLives(l1Lives, 3);

  fill(120);
  textSize(13);
  text("A = KICK   S = SNARE   D = HIHAT   F = TOM", width / 2, 128);

  if (l1Counting) {
    fill(255, 200, 50);
    textSize(80);
    text(l1Count + 1, width / 2, height / 2 - 100);
    if (millis() - l1CountTimer > 500) {
      l1Count++;
      l1CountTimer = millis();
      if (l1Count >= 4) {
        l1Counting = false;
        l1Showing = true;
        l1Step = 0;
        l1Timer = millis();
      }
    }
    return;
  }

  if (l1Showing) {
    fill(255, 200, 50);
    textSize(30);
    text("WATCH...", width / 2, 155);
  } else if (l1PlayerTurn && !l1Done) {
    fill(200);
    textSize(30);
    text("PLAY  -  " + l1PlayerStep + " / " + l1Pat.length, width / 2, 155);
  }

  if (l1Showing && !l1Done) {
    let interval = map(l1Round, 0, L1_ROUNDS - 1, 700, 510);
    if (millis() - l1Timer > interval) {
      triggerPad(l1Pat[l1Step]);
      l1Step++;
      if (l1Step >= l1Pat.length) {
        l1Showing = false;
        l1PlayerTurn = true;
        l1Step = 0;
      }
      l1Timer = millis();
    }
  }

  for (let i = 0; i < 4; i++) drawPad(i);
  tickHL();

  if (l1PlayerTurn && !l1Done) drawProgressBar(l1PlayerStep, l1Pat.length);

  if (l1Done) {
    fill(255, 200, 50);
    textSize(22);
    text("YOU HAVE TO BE BETTER! TO BE GREAT!", width / 2, height - 130);
    drawBtn(width / 2, height - 75, 280, 58, "NEXT LEVEL");
  }

  drawFletcher();
  drawBack();
}

function drawL2() {
  fill(255);
  textSize(24);
  text("LEVEL II - TEMPO EXTRACTION", width / 2, 48);
  drawLives(l2Lives, 5);

  fill(200);
  textSize(13);
  push();
  textAlign(RIGHT, CENTER);
  text("SCORE: " + l2Score, width - 60, 40);
  pop();

  if (l2Demo) {
    fill(255, 200, 50);
    textSize(30);
    text("WATCH HIM PLAY.", width / 2, 155);
  } else if (l2Player && !l2Done) {
    fill(200);
    textSize(30);
    text("NOW YOU.", width / 2, 155);
  }

  let spd = l2Demo ? 5.0 : constrain(map(l2Score, 0, 1200, L2_SPEED_BASE, 8.0), 5.0, 8.5);

  if (l2Demo && millis() - l2SpawnTimer > L2_SPAWN_DEMO && l2DemoIdx < l2DemoPat.length) {
    l2Notes.push(new Note(l2DemoPat[l2DemoIdx], spd));
    l2DemoIdx++;
    l2SpawnTimer = millis();
  }
  if (l2Player && millis() - l2SpawnTimer > L2_SPAWN_PLAYER && l2PatIdx < l2Pat.length) {
    l2Notes.push(new Note(l2Pat[l2PatIdx], spd));
    l2PatIdx++;
    l2SpawnTimer = millis();
  }

  for (let i = l2Notes.length - 1; i >= 0; i--) {
    let n = l2Notes[i];
    n.update();
    n.display();

    if (l2Demo && n.y >= pads[n.lane].y) {
      triggerPad(n.lane);
      l2Notes.splice(i, 1);
    } else if (l2Player && n.y > pads[n.lane].y + 60) {
      l2Notes.splice(i, 1);
      l2Lives--;
      l2Streak = 0;
      triggerHitFeedback("MISS", color(220, 50, 50));
      showFletcher("MISS!");
      if (l2Lives <= 0) {
        reFailL2();
      }
    }
  }

  if (l2Demo && l2DemoIdx >= l2DemoPat.length && l2Notes.length === 0) {
    l2Demo = false;
    l2Player = true;
    l2SpawnTimer = millis();
  }
  if (l2Player && l2PatIdx >= l2Pat.length && l2Notes.length === 0) l2Done = true;

  for (let i = 0; i < 4; i++) drawPad(i);
  tickHL();

  if (l2Done) {
    fill(255, 200, 50);
    textSize(22);
    text("ALMOST GOOD ENOUGH.", width / 2, height - 130);
    drawBtn(width / 2, height - 75, 300, 58, "FINAL CONCERT");
  }

  drawFletcher();
  drawBack();
}

function reFailL2() {
  generateL2Pattern();
  l2Notes = [];
  l2PatIdx = 0;
  l2SpawnTimer = millis();
  l2Lives = 5;
  l2Score = max(0, l2Score - 150);
  l2Streak = 0;
  showFletcher("AGAIN.");
}

// ==========================================
// COMPONENTES MELHORADOS: CONCERTO INFELIZ/INFINITO
// ==========================================
function drawConcert() {
  // Feedback visual de pulso e iluminação de palco de Whiplash
  let glow = sin(frameCount * 0.04) * 25 + 25;
  noStroke();
  fill(glow * 0.4, glow * 0.1, 0, 40);
  rect(0, 0, width, height);

  beatCount++;
  if (beatCount >= BEAT_FRAMES) {
    beatCount = 0;
    beatFlash = 8;
  }
  if (beatFlash > 0) {
    fill(255, 180, 50, beatFlash * 4);
    rect(0, 0, width, height);
    beatFlash--;
  }

  fill(255, 200, 50, 180);
  textSize(16);
  text("THE FINAL CONCERT: INSANE TEMPO", width / 2, 35);

  if (!concertOver) {
    concertTimer++;
    
    // SPAWN DINAMICO DE NOTAS DO CONCERTO (Dificuldade Progressiva)
    if (millis() - concertSpawnTimer > concertSpawnInterval) {
      let rLane = floor(random(0, 4));
      let curSpeed = map(concertTimer, 0, CONCERT_DUR, 6.0, 9.5);
      concertNotes.push(new Note(rLane, curSpeed));
      
      // Encurta intervalo gradualmente
      concertSpawnInterval = max(240, 400 - (concertTimer * 0.1));
      concertSpawnTimer = millis();
    }

    // UPDATE E VERIFICAÇÃO DE NOTAS FALHADAS
    for (let i = concertNotes.length - 1; i >= 0; i--) {
      let n = concertNotes[i];
      n.update();
      n.display();

      if (n.y > pads[n.lane].y + 60) {
        concertNotes.splice(i, 1);
        concertLives--;
        concertStreak = 0;
        triggerHitFeedback("MISS", color(220, 50, 50));
        
        if (concertLives <= 0) {
          concertOver = true; // Falhou o concerto por completo!
        }
      }
    }

    // Barra de Tempo Restante
    let rem = CONCERT_DUR - concertTimer;
    let secs = Math.ceil(rem / 60);
    drawProgressBar(rem, CONCERT_DUR);

    fill(160);
    textSize(14);
    text(secs + "s restantes", width / 2, height - 30);

    // Scoreboard em tempo real
    fill(255, 200, 50);
    textSize(16);
    push();
    textAlign(RIGHT, CENTER);
    text("SCORE: " + concertScore, width - 60, 40);
    if (concertStreak >= 4) {
      fill(255, 100, 50);
      text("STREAK x" + concertStreak + "!", width - 60, 65);
    }
    pop();

    // Vidas no concerto
    drawLives(concertLives, 4);

    if (concertTimer >= CONCERT_DUR) concertOver = true;
  }

  for (let i = 0; i < 4; i++) drawPad(i);
  tickHL();

  if (concertOver) {
    drawConcertEndScreen();
  }
}

function drawConcertEndScreen() {
  concertEndWait++;
  let a = min(concertEndWait * 4, 240);
  fill(0, a);
  rect(0, 0, width, height);
  
  fill(255, 200, 50, a);
  textSize(52);
  if (concertLives <= 0) {
    text("NOT QUITE MY TEMPO!", width / 2, height / 2 - 50);
    textSize(20);
    fill(200, a);
    text("Destroçado pelo Fletcher. Foste expulso da banda.", width / 2, height / 2 + 10);
  } else {
    text("GOOD JOB. JO JONES STYLE.", width / 2, height / 2 - 50);
    textSize(20);
    fill(200, a);
    text("Sobreviveste ao concerto final com distinção rítmica.", width / 2, height / 2 + 10);
  }
  
  fill(140, a);
  textSize(16);
  text("PONTUAÇÃO OBTIDA: " + concertScore + "   BEST STREAK: " + concertBest, width / 2, height / 2 + 60);
  if (concertEndWait > 80) drawBtn(width / 2, height - 100, 200, 52, "MENU PRINCIPAL");
}

function drawCutscene() {
  csTimer++;
  fill(0, 210);
  rect(0, 0, width, height);

  let a = 255;
  if (csTimer < 35) a = map(csTimer, 0, 35, 0, 255);
  if (csTimer > csDur - 35) a = map(csTimer, csDur - 35, csDur, 255, 0);

  fill(255, 200, 50, a);
  textSize(36);
  text(csText, width / 2, height / 2);

  if (csTimer >= csDur) goToState(csNext);
}

// ==========================================
// AUXILIARES DE RENDERIZAÇÃO E PADS
// ==========================================
function drawPad(i) {
  let x = pads[i].x;
  let y = pads[i].y;
  let active = padHL[i] > 0;
  let pulse = sin(frameCount * 0.07 + i * 0.9) * 3;

  noStroke();
  if (active) {
    fill(255, 200, 50, 70);
    ellipse(x, y, padSize + 40, padSize + 40);
  }

  noFill();
  stroke(active ? color(255, 210, 60) : color(80, 65, 30));
  strokeWeight(active ? 3.0 : 2.0);
  ellipse(x, y, padSize + pulse, padSize + pulse);

  let labels = ["A", "S", "D", "F"];
  fill(active ? color(255, 210, 60) : color(115, 90, 40));
  noStroke();
  textSize(22);
  text(labels[i], x, y);
}

function drawLives(lives, maxLives) {
  let startX = width / 2 - (maxLives - 1) * 20;
  for (let i = 0; i < maxLives; i++) {
    noStroke();
    fill(i < lives ? color(255, 200, 50) : color(45));
    ellipse(startX + i * 40, 106, 16, 16);
  }
}

function drawProgressBar(step, total) {
  let bw = 400, bh = 8;
  let bx = width / 2 - bw / 2, by = height - 60;
  noStroke();
  fill(30);
  rect(bx, by, bw, bh, 4);
  if (total > 0) {
    fill(255, 200, 50);
    rect(bx, by, bw * (step / total), bh, 4);
  }
}

function drawBtn(x, y, w, h, label) {
  let over = isBtn(x, y, w, h);
  noStroke();
  rectMode(CENTER);
  if (over) {
    fill(255, 200, 50, 40);
    rect(x, y, w + 14, h + 14, 12);
  }
  fill(over ? color(255, 200, 50) : color(22));
  stroke(over ? color(255, 200, 50) : color(90, 70, 25));
  strokeWeight(1.5);
  rect(x, y, w, h, 7);
  fill(over ? color(0) : color(225));
  noStroke();
  textSize(18);
  text(label, x, y);
  rectMode(CORNER);
}

function drawBack() {
  drawBtn(75, 38, 115, 38, "BACK");
}

function isBtn(x, y, w, h) {
  return mouseX > x - w / 2 && mouseX < x + w / 2 &&
         mouseY > y - h / 2 && mouseY < y + h / 2;
}

// ==========================================
// PRECISÃO REAIS (PERFECT, GOOD, MISS)
// ==========================================
function evaluateHit(lane) {
  let list = (state === 4) ? l2Notes : (state === 5 ? concertNotes : null);
  if (!list) return;

  let targetY = pads[lane].y;
  let hitDetected = false;

  for (let i = list.length - 1; i >= 0; i--) {
    let n = list[i];
    if (n.lane === lane) {
      let diff = abs(n.y - targetY);

      if (diff < 22) { // Muito perto -> PERFECT
        list.splice(i, 1);
        processScore(150, "PERFECT!", color(50, 255, 50));
        hitDetected = true;
        break;
      } else if (diff < 52) { // Dentro da margem aceitável -> GOOD
        list.splice(i, 1);
        processScore(80, "GOOD", color(255, 200, 50));
        hitDetected = true;
        break;
      }
    }
  }

  if (!hitDetected && state === 4) {
    l2Lives--;
    l2Streak = 0;
    triggerHitFeedback("MISS", color(220, 50, 50));
    if (l2Lives <= 0) reFailL2();
  } else if (!hitDetected && state === 5) {
    concertLives--;
    concertStreak = 0;
    triggerHitFeedback("MISS", color(220, 50, 50));
    if (concertLives <= 0) concertOver = true;
  }
}

function processScore(points, txt, clr) {
  if (state === 4) {
    l2Score += points + (l2Streak * 10);
    l2Streak++;
  } else if (state === 5) {
    concertScore += points + (concertStreak * 15);
    concertStreak++;
    if (concertStreak > concertBest) concertBest = concertStreak;
  }
  triggerHitFeedback(txt, clr);
}

function triggerHitFeedback(txt, clr) {
  hitFeedbackText = txt;
  hitFeedbackColor = clr;
  hitFeedbackTimer = 25;
}

function drawHitFeedback() {
  if (hitFeedbackTimer <= 0) return;
  hitFeedbackTimer--;
  push();
  fill(hitFeedbackColor);
  textSize(34);
  text(hitFeedbackText, width / 2, height / 2 - 40);
  pop();
}

function generateL2Pattern() {
  for (let i = 0; i < l2Pat.length; i++) {
    let next;
    let beat = i % 4;
    if (beat === 0) next = random(1) < 0.6 ? 0 : 2;
    else if (beat === 1) next = 2;
    else if (beat === 2) next = 1;
    else next = random(1) < 0.5 ? 2 : (random(1) < 0.8 ? 0 : 3);
    
    l2Pat[i] = next;
  }
}

// Fletcher Overlays
function showFletcher(msg) { fletcherMsg = msg; fletcherTimer = 70; }
function clearFletcher() { fletcherMsg = ""; fletcherTimer = 0; }

function drawFletcher() {
  if (fletcherTimer <= 0) return;
  fletcherTimer--;
  let a = fletcherTimer > 12 ? 255 : map(fletcherTimer, 0, 12, 0, 255);
  
  fill(130, 10, 10, (85 * a) / 255);
  rect(0, 0, width, height);

  fill(255, a);
  textSize(54);
  text(fletcherMsg, width / 2, height / 2);

  push();
  translate(width - fletcherW / 2 + 50, height - fletcherH / 2);
  tint(255, a * 0.8);
  imageMode(CENTER);
  image(fletcherSilhouette, 0, 0, fletcherW, fletcherH);
  pop();
}

function tickHL() { for (let i = 0; i < 4; i++) { if (padHL[i] > 0) padHL[i]--; } }
function clearHL() { padHL = [0, 0, 0, 0]; }

function triggerPad(i) {
  padHL[i] = HL_DUR;
  if (i === 0 && kick.isLoaded()) kick.play();
  if (i === 1 && snare.isLoaded()) snare.play();
  if (i === 2 && hihat.isLoaded()) hihat.play();
  if (i === 3 && tom.isLoaded()) tom.play();
}

function handleFade() {
  if (fadingIn) {
    fadeAlpha -= 15;
    if (fadeAlpha <= 0) { fadeAlpha = 0; fadingIn = false; }
  }
  if (fadingOut) {
    fadeAlpha += 15;
    if (fadeAlpha >= 255) {
      state = pendingState;
      resetState(state);
      fadingOut = false;
      fadingIn = true;
      fadeAlpha = 255;
    }
  }
  if (fadeAlpha > 0) {
    fill(0, fadeAlpha);
    rect(0, 0, width, height);
  }
}

function goToState(s) {
  if (fadingOut) return;
  pendingState = s;
  fadingOut = true;
}

function resetState(s) {
  if (s === 1) { t1Step = 0; t1Timer = millis(); t1Showing = true; t1PlayerTurn = false; t1PlayerStep = 0; t1Errors = 0; t1Done = false; clearHL(); clearFletcher(); }
  if (s === 2) { t2Notes = []; t2Idx = 0; t2Idx2 = 0; t2SpawnTimer = millis(); t2Demo = true; t2Player = false; t2Done = false; t2Misses = 0; clearHL(); clearFletcher(); }
  if (s === 3) { l1Pat = l1Patterns[0]; l1Step = 0; l1Timer = millis(); l1Showing = true; l1PlayerTurn = false; l1PlayerStep = 0; l1Errors = 0; l1Lives = 3; l1Round = 0; l1Done = false; l1Counting = true; l1Count = 0; l1CountTimer = millis(); clearHL(); clearFletcher(); }
  if (s === 4) { generateL2Pattern(); l2Notes = []; l2DemoIdx = 0; l2PatIdx = 0; l2SpawnTimer = millis(); l2Demo = true; l2Player = false; l2Done = false; l2Lives = 5; l2Score = 0; l2Streak = 0; clearHL(); clearFletcher(); }
  if (s === 5) { concertNotes = []; concertTimer = 0; concertOver = false; concertEndWait = 0; concertScore = 0; concertStreak = 0; concertBest = 0; concertLives = 4; concertSpawnTimer = millis(); clearHL(); clearFletcher(); }
}

function showCutscene(txt, dur, next) {
  csText = txt; csTimer = 0; csDur = dur; csNext = next; goToState(6);
}

// ==========================================
// RASTREIO DE INPUTS (RATO E TECLADO)
// ==========================================
function mousePressed() {
  if (fadingIn || fadingOut) return;

  if (state >= 1 && state <= 5 && isBtn(75, 38, 115, 38)) { goToState(0); return; }
  if (state === 0 && isBtn(width / 2, height / 2 + 30, 240, 62)) { goToState(1); return; }
  if (state === 1 && t1Done && isBtn(width / 2, height - 75, 280, 58)) { showCutscene("LISTEN CAREFULLY.\nTIMING IS EVERYTHING.", 170, 2); return; }
  if (state === 2 && t2Done && isBtn(width / 2, height - 75, 280, 58)) { showCutscene("GOOD.\nNOW KEEP UP.", 160, 3); return; }
  if (state === 3 && l1Done && isBtn(width / 2, height - 75, 280, 58)) { showCutscene("NOT QUITE RIGHT.\nFASTER.", 160, 4); return; }
  if (state === 4 && l2Done && isBtn(width / 2, height - 75, 300, 58)) { showCutscene("TONIGHT.\nYOU PLAY ALONE.", 200, 5); return; }
  if (state === 5 && concertOver && concertEndWait > 80 && isBtn(width / 2, height - 80, 200, 52)) { goToState(0); return; }
}

function keyPressed() {
  if (fadingIn || fadingOut) return;

  if (state === 0 && (key === ' ' || key === 'Enter')) { goToState(1); return; }

  let inp = keyToInput();
  if (inp === -1) return;

  // Lógica de Acerto Manual nos Modos de Notas Descendentes
  if (state === 4 || state === 5) {
    triggerPad(inp);
    evaluateHit(inp);
    return;
  }

  // TUTORIAL 1: Sequência Fixa
  if (state === 1 && t1PlayerTurn && !t1Done) {
    triggerPad(inp);
    if (inp === t1Pat[t1PlayerStep]) {
      t1PlayerStep++;
      if (t1PlayerStep >= t1Pat.length) { t1Done = true; t1PlayerTurn = false; }
    } else {
      t1PlayerStep = 0; t1Errors++; showFletcher("WRONG.");
      if (t1Errors >= 2) { t1Errors = 0; t1Showing = true; t1PlayerTurn = false; t1Step = 0; t1Timer = millis(); }
    }
  }

  // LEVEL 1: Escutatório de Padrões Clássico
  if (state === 3 && l1PlayerTurn && !l1Done) {
    triggerPad(inp);
    if (inp === l1Pat[l1PlayerStep]) {
      l1PlayerStep++;
      if (l1PlayerStep >= l1Pat.length) {
        l1Round++;
        if (l1Round < l1Patterns.length) l1Pat = l1Patterns[l1Round];
        if (l1Round >= L1_ROUNDS) { l1Done = true; l1PlayerTurn = false; }
        else {
          l1PlayerStep = 0; l1PlayerTurn = false; l1Showing = false; l1Counting = true; l1Count = 0; l1CountTimer = millis(); l1Step = 0; l1Timer = millis();
        }
      }
    } else {
      l1PlayerStep = 0; l1Lives--;
      let msgs = ["NOT MY TEMPO.", "ARE YOU RUSHING OR DRAGGING?", "AGAIN!"];
      showFletcher(random(msgs));
      if (l1Lives <= 0) { l1Lives = 3; l1Round = 0; l1Showing = true; l1PlayerTurn = false; l1Step = 0; l1Timer = millis(); }
    }
  }
}

function keyToInput() {
  if (key === 'a' || key === 'A') return 0;
  if (key === 's' || key === 'S') return 1;
  if (key === 'd' || key === 'D') return 2;
  if (key === 'f' || key === 'F') return 3;
  return -1;
}