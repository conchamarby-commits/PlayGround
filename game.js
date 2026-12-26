(() => {
  const canvas = document.querySelector('#game');
  const ctx = canvas.getContext('2d');
  const $ = (selector) => document.querySelector(selector);
  const ui = {
    overlay: $('#game-overlay'), title: $('#overlay-title'), copy: $('#overlay-copy'), start: $('#start-button'),
    timer: $('#timer'), playerHp: $('#player-hp'), enemyHp: $('#enemy-hp'), playerHpText: $('#player-hp-text'), enemyHpText: $('#enemy-hp-text'),
    energy: $('#energy-fill'), energyLabel: $('#energy-label'), status: $('#fight-status'), statusText: $('#status-text'),
    combo: $('#combo-readout'), comboNumber: $('#combo-number'), flash: $('#impact-flash'), sound: $('#sound-toggle'),
  };
  const W = canvas.width, H = canvas.height, floor = 410;
  const keys = new Set(), touch = { left: false, right: false, attack: false, special: false };
  let player, enemy, energy = 0, seconds = 60, combo = 0, comboAge = 0, running = false, lastTime = 0;
  let shake = 0, particles = [], audioEnabled = true, audioContext = null, result = '';

  function reset() {
    player = { x: 268, hp: 100, max: 100, face: 1, attack: 0, cooldown: 0, hurt: 0, walk: 0, invuln: 0 };
    enemy = { x: 692, hp: 100, max: 100, face: -1, attack: 0, cooldown: 1.1, hurt: 0, walk: 0, invuln: 0 };
    energy = 0; seconds = 60; combo = 0; comboAge = 0; shake = 0; particles = []; result = '';
    updateUI();
  }
  function updateUI() {
    ui.playerHp.style.width = `${Math.max(0, player.hp)}%`;
    ui.enemyHp.style.width = `${Math.max(0, enemy.hp)}%`;
    ui.playerHpText.textContent = Math.ceil(Math.max(0, player.hp));
    ui.enemyHpText.textContent = Math.ceil(Math.max(0, enemy.hp));
    ui.energy.style.width = `${energy}%`; ui.energyLabel.textContent = `${Math.floor(energy)}%`;
    ui.timer.innerHTML = `${Math.max(0, Math.ceil(seconds)).toString().padStart(2, '0')}<span>.${Math.floor((seconds % 1) * 100).toString().padStart(2, '0')}</span>`;
    ui.comboNumber.textContent = combo;
    ui.combo.classList.toggle('show', combo > 1 && comboAge < 1.7);
  }
  function setStatus(text, active = false) { ui.statusText.textContent = text; ui.status.classList.toggle('active', active); }
  function startGame() {
    reset(); running = true; lastTime = performance.now();
    ui.overlay.classList.add('hidden'); setStatus('CURSE DETECTED · EXORCISE!', true);
  }
  function endGame(won) {
    if (!running) return;
    running = false; result = won ? 'win' : 'lose';
    ui.title.innerHTML = won ? 'WARD <em>SECURED.</em>' : 'THE CURSE <em>REMAINS.</em>';
    ui.copy.textContent = won ? 'The veil is clear. Tokyo owes you one. Ready for another round?' : 'The curse overwhelmed the ward. Catch your breath, then step back in.';
    ui.start.querySelector('span').textContent = 'FIGHT AGAIN';
    ui.overlay.classList.remove('hidden');
    setStatus(won ? 'EXORCISM COMPLETE' : 'EXORCIST DOWN', false);
  }
  function sound(freq = 180, duration = .07, wave = 'sawtooth') {
    if (!audioEnabled) return;
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audioContext.state === 'suspended') audioContext.resume();
      const osc = audioContext.createOscillator(), gain = audioContext.createGain();
      osc.type = wave; osc.frequency.setValueAtTime(freq, audioContext.currentTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(35, freq * .48), audioContext.currentTime + duration);
      gain.gain.setValueAtTime(.035, audioContext.currentTime); gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + duration);
      osc.connect(gain); gain.connect(audioContext.destination); osc.start(); osc.stop(audioContext.currentTime + duration);
    } catch { /* Audio is optional; the game still plays without it. */ }
  }
  function burst(x, y, color, count = 12, force = 1) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2, speed = (1 + Math.random() * 4) * force;
      particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 1, life: .25 + Math.random() * .42, max: .67, color, size: 2 + Math.random() * 4 });
    }
  }
  function hit(attacker, target, damage, color, special = false) {
    const inRange = Math.abs(target.x - attacker.x) < (special ? 150 : 112);
    if (!inRange || target.invuln > 0) {
      if (!inRange) burst(attacker.x + attacker.face * 53, floor - 95, '#e8a7ff', 5, .5);
      return false;
    }
    target.hp = Math.max(0, target.hp - damage); target.hurt = .2; target.invuln = .12;
    target.x = Math.max(76, Math.min(W - 76, target.x + attacker.face * (special ? 36 : 20)));
    attacker.attack = special ? .38 : .25; shake = special ? 12 : 6;
    burst(target.x - attacker.face * 20, floor - 100, color, special ? 25 : 13, special ? 1.5 : 1);
    ui.flash.classList.remove('flash'); void ui.flash.offsetWidth; ui.flash.classList.add('flash');
    sound(special ? 360 : 220, special ? .14 : .08, special ? 'square' : 'sawtooth');
    if (attacker === player) {
      combo++; comboAge = 0; energy = Math.min(100, energy + (special ? 5 : 14));
      if (combo >= 3 && combo % 3 === 0) setStatus(`${combo} HIT COMBO · KEEP PRESSING`, true);
    }
    updateUI();
    return true;
  }
  function playerAction(special = false) {
    if (!running || player.cooldown > 0) return;
    if (special) {
      if (energy < 40) { setStatus('NEED 40% CURSED ENERGY', true); sound(110, .05, 'sine'); return; }
      energy -= 40; player.cooldown = .72; player.attack = .32;
      if (hit(player, enemy, 22, '#c7a2ff', true)) setStatus('BLACK FLASH · CRITICAL HIT', true);
      else { burst(player.x + player.face * 90, floor - 96, '#c7a2ff', 15, 1.2); setStatus('BLACK FLASH · MISSED', true); }
      updateUI(); return;
    }
    player.cooldown = .34;
    if (hit(player, enemy, 10, '#ffa07f')) setStatus('DIVERGENT FIST · DIRECT HIT', true);
    else { player.attack = .16; sound(135, .035, 'sine'); }
  }
  function update(dt) {
    if (!running) return;
    seconds -= dt;
    if (seconds <= 0) { seconds = 0; endGame(player.hp >= enemy.hp); return; }
    player.cooldown = Math.max(0, player.cooldown - dt); player.attack = Math.max(0, player.attack - dt); player.hurt = Math.max(0, player.hurt - dt); player.invuln = Math.max(0, player.invuln - dt);
    enemy.cooldown = Math.max(0, enemy.cooldown - dt); enemy.attack = Math.max(0, enemy.attack - dt); enemy.hurt = Math.max(0, enemy.hurt - dt); enemy.invuln = Math.max(0, enemy.invuln - dt);
    comboAge += dt; if (comboAge > 1.7 && combo) { combo = 0; updateUI(); }
    const left = keys.has('a') || keys.has('arrowleft') || touch.left;
    const right = keys.has('d') || keys.has('arrowright') || touch.right;
    if (left !== right) { player.x += (right ? 1 : -1) * 205 * dt; player.walk += dt * 12; }
    player.x = Math.max(65, Math.min(W - 65, player.x));
    player.face = player.x < enemy.x ? 1 : -1; enemy.face = enemy.x < player.x ? 1 : -1;
    if (keys.has('j') || touch.attack) playerAction(false);
    if (keys.has('k') || touch.special) playerAction(true);
    const gap = Math.abs(enemy.x - player.x);
    if (gap > 90) { enemy.x += enemy.face * 80 * dt; enemy.walk += dt * 8; }
    else if (enemy.cooldown <= 0 && enemy.hurt <= 0) {
      enemy.cooldown = .95 + Math.random() * .55;
      enemy.attack = .27;
      if (Math.random() < .83) {
        player.hp = Math.max(0, player.hp - 8); player.hurt = .2; player.invuln = .25;
        player.x = Math.max(65, Math.min(W - 65, player.x + enemy.face * 15));
        shake = 7; burst(player.x + enemy.face * 18, floor - 96, '#d987cf', 11, .8);
        ui.flash.classList.remove('flash'); void ui.flash.offsetWidth; ui.flash.classList.add('flash'); sound(125, .1);
        setStatus('CURSE STRIKE · WATCH YOUR RANGE', true);
      }
    }
    particles = particles.filter(p => p.life > 0);
    for (const p of particles) { p.x += p.vx * 60 * dt; p.y += p.vy * 60 * dt; p.vy += 8 * dt; p.life -= dt; }
    shake = Math.max(0, shake - 30 * dt);
    updateUI();
    if (player.hp <= 0) endGame(false); else if (enemy.hp <= 0) endGame(true);
  }
  function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
  function drawBackground(time) {
    const sky = ctx.createLinearGradient(0,0,0,H); sky.addColorStop(0,'#26202c'); sky.addColorStop(.56,'#47313a'); sky.addColorStop(1,'#17171d'); ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#ff777544';ctx.beginPath();ctx.arc(756,102,51,0,Math.PI*2);ctx.fill();ctx.fillStyle='#f58a8245';ctx.beginPath();ctx.arc(756,102,34,0,Math.PI*2);ctx.fill();
    // Layered city silhouettes and lit windows.
    for(let layer=0;layer<3;layer++){
      const step=layer===0?135:layer===1?184:240, base=layer===0?334:layer===1?300:266;
      for(let x=-step+(layer*29);x<W+step;x+=step){const seed=Math.abs(Math.sin(x*12.7+layer*42));const bw=step*(.62+seed*.28), bh=74+seed*(layer===0?80:150), by=base-bh;
        rect(x,by,bw,bh,layer===0?'#302832':layer===1?'#292630':'#22222a');rect(x+5,by+5,bw-10,2,'#64505a55');
        for(let wy=by+15;wy<base-9;wy+=17)for(let wx=x+10;wx<x+bw-8;wx+=18){if(Math.sin(wx*3.1+wy*1.7+layer)>-.27)rect(wx,wy,5,7,layer===0?'#e98c6148':'#d99b6a35');}
        if(seed>.72){rect(x+bw*.47,by-17,2,17,'#4e414c');rect(x+bw*.47-13,by-15,28,8,'#e45c6255');}
      }
    }
    // Veil strands drift across the skyline.
    ctx.globalAlpha=.22;ctx.strokeStyle='#e87588';ctx.lineWidth=1;
    for(let i=0;i<5;i++){const y=144+i*29+Math.sin(time*.0007+i)*8;ctx.beginPath();ctx.moveTo(0,y);ctx.bezierCurveTo(250,y-26,610,y+24,W,y-8);ctx.stroke();}ctx.globalAlpha=1;
    // Distant storefront signs.
    rect(38,245,105,42,'#321f2a');rect(45,252,91,28,'#b7465977');ctx.fillStyle='#ffe0cd';ctx.font='700 11px sans-serif';ctx.fillText('渋谷',66,271);
    rect(804,224,112,47,'#28202d');rect(812,231,96,31,'#69508a55');ctx.fillStyle='#ead6ff';ctx.font='700 9px sans-serif';ctx.fillText('呪術高専',830,251);
    // Street and wet reflections.
    rect(0,344,W,156,'#202027');ctx.fillStyle='#353039';ctx.beginPath();ctx.moveTo(0,344);ctx.lineTo(W,344);ctx.lineTo(W,364);ctx.lineTo(0,364);ctx.fill();
    rect(0,365,W,2,'#b38b8350');
    for(let i=0;i<38;i++){const x=(i*173+Math.sin(time*.001+i)*18)%W,y=377+(i*37)%112;rect(x,y,22+(i%5)*8,1,i%3===0?'#db77732b':'#c3a2aa1a');}
    // Rain streaks.
    ctx.strokeStyle='#ded0dc1a';ctx.lineWidth=1;for(let i=0;i<48;i++){const x=(i*83+time*.045)%W,y=(i*61+time*.13)%H;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-3,y+10);ctx.stroke();}
  }
  function drawShadow(x,scale=1){ctx.fillStyle='#07070b66';ctx.beginPath();ctx.ellipse(x,floor+1,36*scale,8*scale,0,0,Math.PI*2);ctx.fill();}
  function drawPlayer(f,time) {
    const moving=f===player&&(keys.has('a')||keys.has('d')||keys.has('arrowleft')||keys.has('arrowright')||touch.left||touch.right);
    const bob=moving?Math.sin(f.walk)*3:Math.sin(time*.004+(f===player?0:1))*1.5;
    const hurt=f.hurt>0, attacking=f.attack>0, x=f.x, y=floor+bob;
    ctx.save();ctx.translate(x,y);ctx.scale(f.face,1);
    if(f.invuln>0&&Math.floor(time/45)%2===0)ctx.globalAlpha=.55;
    drawShadow(0);
    // Attack slash trail.
    if(attacking){ctx.globalAlpha=.35+Math.random()*.15;ctx.strokeStyle=f===player?'#ff9b86':'#d58ae6';ctx.lineWidth=f===player?12:10;ctx.beginPath();ctx.arc(29,-104,39,-.9,.8);ctx.stroke();ctx.globalAlpha=1;}
    if(f===player){
      // Yuji: dark uniform, bright collar, swept pink hair.
      ctx.fillStyle='#15151d';ctx.beginPath();ctx.moveTo(-14,-79);ctx.lineTo(15,-79);ctx.lineTo(24,-37);ctx.lineTo(18,-12);ctx.lineTo(2,-12);ctx.lineTo(0,-39);ctx.lineTo(-8,-11);ctx.lineTo(-24,-11);ctx.lineTo(-22,-45);ctx.fill();
      ctx.fillStyle='#26344a';ctx.beginPath();ctx.moveTo(-18,-45);ctx.lineTo(19,-45);ctx.lineTo(23,-12);ctx.lineTo(8,-12);ctx.lineTo(0,-34);ctx.lineTo(-8,-12);ctx.lineTo(-24,-12);ctx.fill();
      ctx.fillStyle='#e5a984';ctx.fillRect(-6,-105,18,25);ctx.fillStyle='#f0bd9b';ctx.beginPath();ctx.ellipse(2,-112,17,20,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#e5b8ab';ctx.beginPath();ctx.moveTo(-13,-122);ctx.lineTo(-19,-135);ctx.lineTo(-5,-130);ctx.lineTo(-4,-145);ctx.lineTo(4,-132);ctx.lineTo(14,-141);ctx.lineTo(13,-128);ctx.lineTo(21,-133);ctx.lineTo(16,-116);ctx.closePath();ctx.fill();
      ctx.fillStyle='#24212a';ctx.beginPath();ctx.moveTo(-17,-98);ctx.lineTo(-8,-92);ctx.lineTo(-15,-74);ctx.lineTo(-24,-78);ctx.fill();
      // Raised fists alternate during attacks.
      ctx.strokeStyle='#15151d';ctx.lineWidth=11;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(13,-75);ctx.lineTo(attacking?43:24,attacking?-98:-50);ctx.stroke();ctx.fillStyle='#f0bd9b';ctx.beginPath();ctx.arc(attacking?46:25,attacking?-101:-48,7,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#13131a';ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(-13,-74);ctx.lineTo(-24,-48);ctx.stroke();ctx.fillStyle='#e7ae8d';ctx.beginPath();ctx.arc(-25,-45,6,0,Math.PI*2);ctx.fill();
      rect(-13,-79,21,6,'#ef5f64');
    } else {
      // A hunched veil curse, all jagged silhouette and glowing eyes.
      ctx.fillStyle='#281e32';ctx.beginPath();ctx.moveTo(-21,-16);ctx.lineTo(-25,-57);ctx.lineTo(-36,-73);ctx.lineTo(-23,-70);ctx.lineTo(-32,-102);ctx.lineTo(-13,-91);ctx.lineTo(-4,-125);ctx.lineTo(6,-105);ctx.lineTo(23,-116);ctx.lineTo(19,-89);ctx.lineTo(34,-101);ctx.lineTo(27,-67);ctx.lineTo(23,-30);ctx.lineTo(13,-14);ctx.closePath();ctx.fill();
      ctx.fillStyle='#784166';ctx.beginPath();ctx.moveTo(-17,-80);ctx.quadraticCurveTo(-15,-112,4,-111);ctx.quadraticCurveTo(27,-109,20,-79);ctx.lineTo(12,-56);ctx.lineTo(-14,-57);ctx.closePath();ctx.fill();
      ctx.fillStyle='#e6a1e2';ctx.beginPath();ctx.ellipse(4,-93,15,16,.2,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#201522';ctx.beginPath();ctx.moveTo(-9,-94);ctx.lineTo(-2,-97);ctx.lineTo(-3,-93);ctx.lineTo(-10,-91);ctx.fill();ctx.beginPath();ctx.moveTo(8,-96);ctx.lineTo(15,-94);ctx.lineTo(12,-91);ctx.lineTo(7,-92);ctx.fill();
      ctx.fillStyle='#251829';ctx.beginPath();ctx.moveTo(-10,-76);ctx.quadraticCurveTo(3,-67,16,-78);ctx.lineTo(12,-72);ctx.lineTo(-5,-70);ctx.fill();
      ctx.strokeStyle='#281e32';ctx.lineWidth=12;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-19,-67);ctx.lineTo(attacking?-45: -31,-45);ctx.stroke();ctx.beginPath();ctx.moveTo(17,-67);ctx.lineTo(28,-49);ctx.stroke();
      ctx.fillStyle='#3a2a3a';ctx.beginPath();ctx.moveTo(-24,-27);ctx.lineTo(-13,-27);ctx.lineTo(-18,-10);ctx.lineTo(-30,-10);ctx.fill();ctx.beginPath();ctx.moveTo(8,-27);ctx.lineTo(22,-28);ctx.lineTo(25,-10);ctx.lineTo(11,-10);ctx.fill();
    }
    ctx.restore();
  }
  function draw(time) {
    ctx.clearRect(0,0,W,H);ctx.save();
    if(shake>0)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
    drawBackground(time);
    // Low mist pools near the ground.
    const mist=ctx.createLinearGradient(0,320,0,420);mist.addColorStop(0,'#c785a000');mist.addColorStop(1,'#b980a019');ctx.fillStyle=mist;ctx.fillRect(0,320,W,100);
    if(player&&enemy){drawPlayer(player,time);drawPlayer(enemy,time);}
    for(const p of particles){ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,p.size,p.size);}ctx.globalAlpha=1;
    ctx.restore();
  }
  function frame(time) {
    const dt=Math.min(.04,(time-lastTime)/1000||0);lastTime=time;
    update(dt);draw(time);requestAnimationFrame(frame);
  }
  function clearTouch(){Object.keys(touch).forEach(key=>touch[key]=false);document.querySelectorAll('.mobile-controls button').forEach(button=>button.classList.remove('pressed'));}
  document.addEventListener('keydown',event=>{
    const key=event.key.toLowerCase();
    if(['arrowleft','arrowright','arrowup','arrowdown',' '].includes(key))event.preventDefault();
    keys.add(key);
    if(key==='j'&&!event.repeat)playerAction(false);
    if(key==='k'&&!event.repeat)playerAction(true);
    if(key==='enter'&&!running)startGame();
  });
  document.addEventListener('keyup',event=>keys.delete(event.key.toLowerCase()));
  window.addEventListener('blur',()=>{keys.clear();clearTouch();});
  document.querySelectorAll('[data-control]').forEach(button=>{
    const control=button.dataset.control;
    button.addEventListener('pointerdown',event=>{event.preventDefault();button.setPointerCapture(event.pointerId);button.classList.add('pressed');if(control==='attack')playerAction(false);else if(control==='special')playerAction(true);else touch[control]=true;});
    const release=()=>{button.classList.remove('pressed');if(control==='left'||control==='right')touch[control]=false;};
    button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);button.addEventListener('lostpointercapture',release);
  });
  ui.start.addEventListener('click',startGame);
  $('#restart-button').addEventListener('click',()=>{if(running)startGame();else {ui.start.querySelector('span').textContent='ENTER THE WARD';ui.title.innerHTML='EXORCISE<br><em>THE VEIL CURSE.</em>';ui.copy.textContent="Step into the ward. Land your strikes, build cursed energy, and finish the curse before time runs out.";reset();ui.overlay.classList.remove('hidden');setStatus('AWAITING EXORCIST');}});
  ui.sound.addEventListener('click',()=>{audioEnabled=!audioEnabled;ui.sound.querySelector('.sound-label').textContent=audioEnabled?'SOUND ON':'SOUND OFF';ui.sound.querySelector('.sound-icon').textContent=audioEnabled?'♪':'×';});
  reset();draw(0);requestAnimationFrame(frame);
})();
