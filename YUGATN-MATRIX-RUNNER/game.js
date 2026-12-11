'use strict';
(() => {
 const $=id=>document.getElementById(id),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 class Game {
 constructor(){
  this.canvas=$('game');this.ctx=this.canvas.getContext('2d');this.audio=new Runner.Audio();this.matrix=new Runner.MatrixEffect();this.save=Runner.Storage.load();this.items=new Runner.ItemSystem(this);this.telegramMobile=this.prepareLaunchMode();this.state='menu';this.levelIndex=0;this.time=0;this.last=0;this.acc=0;this.uiClock=0;this.W=1000;this.H=420;this.ground=345;
  this.reset(0);this.bind();this.resize();new ResizeObserver(()=>this.resize()).observe($('stage'));this.renderNav();this.renderLegend();this.updateUI();requestAnimationFrame(t=>this.frame(t));
 }
 reset(index){this.levelIndex=index;this.level=Runner.LEVELS[index];this.audio.level=this.level;this.audio.clock=0;this.distance=0;this.score=0;this.hp=4;this.shield=false;this.buffs={};this.matrixTime=0;this.matrix.clear();this.objects=[];this.particles=[];this.items.cursor=0;this.chunk=1.7;this.itemClock=1;this.coinClock=.7;this.portalClock=6;this.patternCursor=0;this.invuln=0;this.dashCD=0;this.dashTime=0;this.slideTime=0;this.shake=0;this.footClock=0;this.currentSpeed=this.level.speed;this.player={x:130,y:297,w:30,h:48,vy:0,jumps:0};this.updateUI();}
 resize(){const r=this.canvas.getBoundingClientRect(),w=this.canvas.offsetWidth||r.width,h=this.canvas.offsetHeight||r.height,dpr=Math.min(2,window.devicePixelRatio||1),pixelW=Math.round(w*dpr),pixelH=Math.round(h*dpr);if(this.canvas.width!==pixelW)this.canvas.width=pixelW;if(this.canvas.height!==pixelH)this.canvas.height=pixelH;this.W=Math.max(320,Math.round(w/Math.max(1,h)*this.H));this.matrix.resize(this.W,this.H);this.player.x=Math.min(150,this.W*.19);}
 isTelegramContext(){const ua=window.navigator?.userAgent||'',params=(window.location?.search||'')+(window.location?.hash||'');return !!window.Telegram?.WebApp||!!window.TelegramWebviewProxy||!!window.TelegramWebviewProxyProto||/Telegram/i.test(ua)||/tgWebApp(?:Data|Version|Platform)=/i.test(params);}
 isTelegramMobile(){const ua=window.navigator?.userAgent||'',touch=Number(window.navigator?.maxTouchPoints||0)>0&&window.innerWidth<900;return this.isTelegramContext()&&(/Android|iPhone|iPad|iPod|Mobile/i.test(ua)||touch);}
 prepareLaunchMode(){
  const mobile=this.isTelegramMobile();document.documentElement.classList.toggle('telegram-mobile',mobile);
  const ready=()=>{const tg=window.Telegram?.WebApp;if(!tg)return;try{tg.ready();if(mobile){tg.expand();tg.disableVerticalSwipes?.();}tg.setHeaderColor?.('#080c0b');tg.setBackgroundColor?.('#080c0b');}catch{/* Telegram theme APIs vary by client version. */}};
  if(window.Telegram?.WebApp)ready();else if(this.isTelegramContext()){try{const script=document.createElement('script');script.src='https://telegram.org/js/telegram-web-app.js?65';script.async=true;script.onload=ready;document.head?.appendChild(script);}catch{/* Standalone and older clients continue with standard web APIs. */}}
  return mobile;
 }
 isPortraitFallback(){return this.telegramMobile&&!!window.matchMedia?.('(max-width: 760px) and (orientation: portrait)').matches;}
 async enterLandscape(force=false){
  const mobile=this.telegramMobile;if(!force&&!mobile)return;const tg=window.Telegram?.WebApp;
  // Telegram's fullscreen API is preferred. Standard fullscreen/screen-lock are fallbacks.
  try{if(mobile&&tg?.requestFullscreen){if(!tg.isFullscreen)await tg.requestFullscreen();}else if(!document.fullscreenElement&&document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();}catch{/* Older Telegram clients and iOS may reject fullscreen. */}
  if(!mobile)return;
  try{if(window.screen?.orientation?.lock)await window.screen.orientation.lock('landscape');}catch{/* The CSS portrait fallback below still renders a landscape layout. */}
  const landscape=!!window.matchMedia?.('(orientation: landscape)').matches||window.innerWidth>window.innerHeight;
  if(landscape)try{tg?.lockOrientation?.();}catch{/* Safe to continue if this Telegram client lacks orientation locking. */}
 }
 active(key){return (this.buffs[key]||0)>0;}
 begin(){this.audio.init();this.enterLandscape();if(this.state==='paused'){this.state='playing';}else if(this.state==='levelEnd'){const bank=this.score;this.reset(this.levelIndex+1);this.score=bank;this.state='playing';}else if(this.state==='won'){this.reset(0);this.state='playing';}else{this.reset(this.levelIndex);this.state='playing';}this.acc=0;$('overlay').hidden=true;this.renderNav();}
 pause(){if(this.state==='playing'){this.state='paused';this.show('ПАУЗА','Система ждёт. Твой прогресс в безопасности.','ПРОДОЛЖИТЬ','ПРОТОКОЛ ПРИОСТАНОВЛЕН');}else if(this.state==='paused')this.begin();}
 show(title,text,button,tag){$('overlayTitle').textContent=title;$('overlayText').textContent=text;$('start').textContent=button+' ↗';$('overlayTag').textContent=tag;$('overlay').hidden=false;}
 action(action){if(this.state!=='playing')return;const p=this.player;
  if(action==='jump'){const max=this.active('triple')?3:2;if(p.jumps>=max)return;this.slideTime=0;p.y-=48-p.h;p.h=48;p.vy=this.matrixTime>0?-760:this.active('gravity')?-650:-600;p.jumps++;this.audio.sfx('jump');this.burst(p.x+15,p.y+p.h,'#d5ffd5',5);}
  if(action==='slide'&&p.y+p.h>=this.ground-2)this.slideTime=.68;
  if(action==='dash'&&this.dashCD<=0){this.dashTime=.22;this.dashCD=1.7;this.audio.sfx('dash');this.burst(p.x,p.y+20,this.level.color,12);}
 }
 bind(){
  window.addEventListener('resize',()=>this.resize());window.addEventListener('orientationchange',()=>this.resize());
  if(this.telegramMobile||Number(window.navigator?.maxTouchPoints||0)>0)$('overlayHint').textContent='ТАП — ПРЫЖОК · СВАЙП ВНИЗ — ПОДКАТ · КНОПКИ — РЫВОК';
  $('start').onclick=()=>this.begin();$('pause').onclick=()=>this.pause();$('restart').onclick=()=>{this.reset(this.levelIndex);this.state='playing';$('overlay').hidden=true;this.audio.init();this.enterLandscape();};
  $('sound').onclick=()=>{$('sound').textContent=this.audio.toggle()?'ЗВУК: ВКЛ':'ЗВУК: ВЫКЛ';};
  $('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await this.enterLandscape(true);}catch{/* Some mobile browsers do not implement fullscreen. */}};
  window.addEventListener('keydown',e=>{if(e.target?.closest?.('button,a,input'))return;const key=e.code;if(['Space','ArrowUp','ArrowDown','KeyW','KeyS','ShiftLeft','ShiftRight','KeyD','Escape','KeyP'].includes(key))e.preventDefault();if(e.repeat)return;if(key==='Escape'||key==='KeyP')this.pause();else if(['Space','ArrowUp','KeyW'].includes(key)){if(this.state==='playing')this.action('jump');else this.begin();}else if(['ArrowDown','KeyS'].includes(key))this.action('slide');else if(['ShiftLeft','ShiftRight','KeyD'].includes(key))this.action('dash');});
  document.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();this.action(b.dataset.action);}));
  let touch=null;this.canvas.addEventListener('pointerdown',e=>{e.preventDefault();touch={x:e.clientX,y:e.clientY};this.canvas.setPointerCapture(e.pointerId);});
  this.canvas.addEventListener('pointerup',e=>{if(!touch)return;const dx=e.clientX-touch.x,dy=e.clientY-touch.y;touch=null;const lx=this.isPortraitFallback()?dy:dx,ly=this.isPortraitFallback()?-dx:dy;if(Math.abs(lx)>45&&Math.abs(lx)>Math.abs(ly))this.action('dash');else this.action(ly>30?'slide':'jump');});this.canvas.addEventListener('pointercancel',()=>touch=null);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&this.state==='playing')this.pause();});window.addEventListener('blur',()=>{if(this.state==='playing')this.pause();});
 }
 renderNav(){const nav=$('levels');nav.replaceChildren();Runner.LEVELS.forEach((level,i)=>{const b=document.createElement('button');b.textContent=String(i+1).padStart(2,'0')+' / '+level.name.toUpperCase()+(i>this.save.unlocked?' ▪':'');b.disabled=i>this.save.unlocked;b.className=i===this.levelIndex?'active':'';b.onclick=()=>{this.reset(i);this.state='menu';this.show(level.name.toUpperCase(),'Сектор готов. Достигни финиша, чтобы открыть следующий.','НАЧАТЬ СЕКТОР','ВЫБОР СЕКТОРА');this.renderNav();};nav.append(b);});}
 renderLegend(){Object.values(Runner.ITEMS).forEach(item=>{const s=document.createElement('span'),b=document.createElement('b');b.textContent=item.icon;b.style.color=item.color;s.append(b,document.createTextNode(item.name));$('legend').append(s);});}
 updateUI(){if(!this.player)return;$('best').textContent=Math.floor(this.save.best).toString().padStart(6,'0');$('sector').textContent=String(this.levelIndex+1).padStart(2,'0');$('levelName').textContent=this.level.name.toUpperCase();$('score').textContent=Math.floor(this.score).toString().padStart(6,'0');$('health').textContent=Array.from({length:4},(_,i)=>i<this.hp?'▰':'▱').join(' ');$('distance').textContent=Math.min(this.level.length,Math.floor(this.distance))+' / '+this.level.length+' м';$('progress').style.width=clamp(this.distance/this.level.length*100,0,100)+'%';$('mode').textContent=this.matrixTime>0?'● МАТРИЦА / '+this.matrixTime.toFixed(1)+' С':'● РЕАЛЬНОСТЬ';$('dashLabel').textContent=this.dashCD>0?'РЫВОК / '+this.dashCD.toFixed(1)+' С':'РЫВОК ГОТОВ';const effects=[];if(this.shield)effects.push('◇ ЩИТ');Object.entries(this.buffs).forEach(([k,v])=>{if(v>0)effects.push(Runner.ITEMS[k].icon+' '+v.toFixed(0)+'с');});$('effects').replaceChildren(...effects.map(text=>{const span=document.createElement('span');span.textContent=text;return span;}));}
 burst(x,y,color,count){for(let i=0;i<count&&this.particles.length<140;i++)this.particles.push({x,y,vx:(Math.random()-.5)*230,vy:(Math.random()-.6)*200,life:.3+Math.random()*.4,color});}
 spawnPattern(){const patterns=this.level.patterns,pattern=patterns[this.patternCursor++%patterns.length];const speed=this.level.speed;
  pattern.forEach((type,i)=>{const drone=type==='drone',w=type==='agent'?48:drone?58:type==='tower'?36:type==='beam'?88:36,h=type==='agent'?82:drone?32:type==='tower'?90:type==='beam'?32:43,phase=Math.random()*Math.PI*2,baseY=type==='beam'?this.ground-68:drone?this.ground-70:this.ground-h-(type==='agent'?4:0);this.objects.push({kind:'obstacle',type,x:this.W+80+i*speed*1.15,y:baseY+(drone?Math.sin(this.time*3.2+phase)*4:0),baseY,w,h,phase});});this.chunk=(pattern.length-1)*1.15+2.1;
 }
 hit(o){if(this.matrixTime>0||this.invuln>0)return;if(this.dashTime>0){o.dead=true;this.burst(o.x,o.y,this.level.color,15);return;}o.dead=true;if(this.shield){this.shield=false;this.invuln=.6;this.audio.sfx('item');return;}this.hp--;this.invuln=1.3;this.shake=.25;this.audio.sfx('hit');this.burst(this.player.x,this.player.y,'#ff667a',18);if(this.hp<=0)this.finish(false);}
 finish(success){this.save.best=Math.max(this.save.best,Math.floor(this.score));if(success&&this.levelIndex<4)this.save.unlocked=Math.max(this.save.unlocked,this.levelIndex+1);Runner.Storage.save(this.save);this.renderNav();this.updateUI();if(!success){this.state='dead';this.show('СОЕДИНЕНИЕ ПОТЕРЯНО','Очки: '+Math.floor(this.score)+'. Подкатывайся под лучами и дронами; перепрыгивай препятствия или сбивай агентов рывком.','ЕЩЁ ПОПЫТКА','ЦЕЛОСТНОСТЬ 0%');}else{this.audio.sfx('win');this.state=this.levelIndex===4?'won':'levelEnd';this.show(this.state==='won'?'ТЫ ВНЕ СИСТЕМЫ.':'СЕКТОР ПРОЙДЕН',this.state==='won'?'Все пять секторов позади. Очки: '+Math.floor(this.score):'Следующий сектор: '+Runner.LEVELS[this.levelIndex+1].name+'. Прогресс сохранён.',this.state==='won'?'НОВЫЙ ЗАБЕГ':'СЛЕДУЮЩИЙ СЕКТОР','ПРОТОКОЛ ВЫПОЛНЕН');}}
 update(dt){
  this.time+=dt;const p=this.player;
  this.matrixTime=Math.max(0,this.matrixTime-dt);for(const key in this.buffs)this.buffs[key]=Math.max(0,this.buffs[key]-dt);this.invuln=Math.max(0,this.invuln-dt);this.dashCD=Math.max(0,this.dashCD-dt);this.dashTime=Math.max(0,this.dashTime-dt);this.slideTime=Math.max(0,this.slideTime-dt);this.shake=Math.max(0,this.shake-dt);
  // Fast baseline plus a mild within-sector ramp makes the run feel progressively more urgent.
  const ramp=1+Math.min(.22,this.distance/this.level.length*.22),speed=this.level.speed*ramp*(this.active('speed')?1.32:1)*(this.active('slow')?.60:1)*(this.dashTime>0?1.9:1),dx=speed*dt;this.currentSpeed=speed;this.distance+=dx/10;this.score+=dx/20*(this.active('multi')?2:1);
  const oldH=p.h;p.h=this.slideTime>0?24:48;p.y+=oldH-p.h;p.vy+=(this.matrixTime>0?1250:this.active('gravity')?1050:1800)*dt;p.y+=p.vy*dt;if(p.y+p.h>=this.ground){p.y=this.ground-p.h;p.vy=0;p.jumps=0;}
  // Tiny ground sparks, swept backward by velocity, sell the increased pace without clutter.
  this.footClock-=dt;if(this.footClock<=0&&p.y+p.h>=this.ground-1&&p.h>35&&this.particles.length<125){this.particles.push({x:p.x+4,y:this.ground-2,vx:-speed*(.25+Math.random()*.18),vy:-8-Math.random()*34,life:.12+Math.random()*.08,color:this.level.color});this.footClock=.065;}
  this.chunk-=dt;if(this.chunk<=0)this.spawnPattern();this.itemClock-=dt;if(this.itemClock<=0){this.items.spawn(this.W+60);this.itemClock=3.0;}
  this.coinClock-=dt;if(this.coinClock<=0){for(let i=0;i<4;i++)this.objects.push({kind:'coin',x:this.W+50+i*28,y:this.ground-85-Math.sin(i/3*Math.PI)*20,w:10,h:10});this.coinClock=2.5;}
  this.portalClock-=dt;if(this.portalClock<=0){this.objects.push({kind:'portal',x:this.W+120,y:this.ground-170,w:48,h:112});this.portalClock=13;}
  for(const o of this.objects){o.x-=dx;if(o.kind==='obstacle'&&o.type==='agent')o.y=this.ground-o.h-4+Math.sin(this.time*4+(o.phase||0))*4;if(o.kind==='obstacle'&&o.type==='drone')o.y=o.baseY+Math.sin(this.time*3.2+(o.phase||0))*4;if(this.active('magnet')&&(o.kind==='coin'||o.kind==='item')){const ax=p.x-o.x,ay=p.y+15-o.y;if(Math.hypot(ax,ay)<210){o.x+=ax*dt*7;o.y+=ay*dt*7;}}
   const collision=p.x<o.x+o.w&&p.x+p.w>o.x&&p.y<o.y+o.h&&p.y+p.h>o.y;
   if(collision&&!o.dead){if(o.kind==='obstacle')this.hit(o);else if(o.kind==='portal'){o.dead=true;this.matrixTime=8;this.matrix.update(1/30,true);this.audio.sfx('portal');this.burst(p.x,p.y,'#76ff95',25);}else{o.dead=true;this.items.collect(o);}}
   if(this.state!=='playing')break;
  }
  this.objects=this.objects.filter(o=>!o.dead&&o.x+o.w>-30);for(const s of this.particles){s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=200*dt;s.life-=dt;}this.particles=this.particles.filter(s=>s.life>0);
  this.matrix.update(dt,this.matrixTime>0);this.audio.update(dt,this.matrixTime>0);if(this.distance>=this.level.length&&this.state==='playing')this.finish(true);
 }
 frame(ms){const dt=Math.min((ms-(this.last||ms))/1000,.1);this.last=ms;if(this.state==='playing'){this.acc+=dt;let steps=0;while(this.acc>=1/60&&steps++<6&&this.state==='playing'){this.update(1/60);this.acc-=1/60;}}else this.acc=0;this.uiClock+=dt;if(this.uiClock>.09){this.updateUI();this.uiClock=0;}this.draw();requestAnimationFrame(t=>this.frame(t));}
 draw(){
  const c=this.ctx,W=this.W,H=this.H,t=this.time,level=this.level,green=this.matrixTime>0?'#6cff9a':level.color;c.setTransform(this.canvas.width/W,0,0,this.canvas.height/H,0,0);c.fillStyle=level.sky;c.fillRect(0,0,W,H);
  // Fine horizontal streaks and faster parallax reinforce acceleration without obscuring hazards.
  c.save();c.globalAlpha=.045+clamp(this.currentSpeed/520,0,1)*.105;c.strokeStyle=green;c.lineWidth=1;
  for(let i=0;i<17;i++){const y=22+(i*67)%286,x=W-((i*191+t*(this.currentSpeed*.72+80))%(W+130)),len=20+(i%5)*8+this.currentSpeed*.045;c.beginPath();c.moveTo(x,y);c.lineTo(x+len,y);c.stroke();}c.restore();
  // Procedural parallax: each theme has a distinct skyline and floor geometry.
  c.lineWidth=1;c.strokeStyle=level.color+'20';c.fillStyle=level.color+'06';const drift=(this.distance*4)%90;
  for(let i=-1;i<W/90+2;i++){const x=i*90-drift,h=40+((i+30)*37%140);c.beginPath();if(level.theme==='desert'){c.moveTo(x-50,345);c.lineTo(x+40,220-h*.3);c.lineTo(x+140,345);}else if(level.theme==='rift'){c.moveTo(x+40,100);c.lineTo(x,220);c.lineTo(x+70,300);c.lineTo(x+35,345);}else{c.rect(x,345-h-45,65,h+45);if(level.theme==='code'){for(let k=0;k<6;k++)c.rect(x+10,320-h+k*19,18,5);}else{c.rect(x+10,320-h,8,h);}}c.fill();c.stroke();}
  const haze=c.createLinearGradient(0,170,0,350);haze.addColorStop(0,level.color+'00');haze.addColorStop(1,level.color+'12');c.fillStyle=haze;c.fillRect(0,170,W,180);
  c.strokeStyle=level.color+'17';for(let y=105;y<345;y+=40){c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke();}
  this.matrix.drawBackground(c,t,level.bpm);
  c.save();if(this.shake)c.translate(Math.sin(t*130)*4,Math.cos(t*110)*3);const floorGlow=c.createLinearGradient(0,this.ground,0,H);floorGlow.addColorStop(0,green+'18');floorGlow.addColorStop(.3,green+'08');floorGlow.addColorStop(1,green+'00');c.fillStyle=floorGlow;c.fillRect(0,this.ground,W,H-this.ground);c.shadowColor=green;c.shadowBlur=12;c.strokeStyle=green;c.lineWidth=1.5;c.beginPath();c.moveTo(0,this.ground);c.lineTo(W,this.ground);c.stroke();c.shadowBlur=0;
  c.strokeStyle=green+'2c';for(let x=-80;x<W+80;x+=55){const v=x-(this.distance*15)%55;c.beginPath();c.moveTo(v,345);c.lineTo(v-45,420);c.stroke();}for(const y of [358,380,413]){c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke();}
  for(const o of this.objects){if(o.x>W+100)continue;c.save();if(o.kind==='obstacle'){if(o.type==='drone')this.drawDrone(c,o,t);else if(o.type==='agent')this.drawAgent(c,o,green,t);else{c.strokeStyle=green;c.fillStyle=this.matrixTime>0?'#063820':'#14221b';c.lineWidth=2;c.shadowColor=green;c.shadowBlur=9;c.fillRect(o.x,o.y,o.w,o.h);c.strokeRect(o.x,o.y,o.w,o.h);c.shadowBlur=0;c.strokeStyle=green+'60';for(let k=6;k<o.w;k+=12){c.beginPath();c.moveTo(o.x+k,o.y+4);c.lineTo(o.x+k-5,o.y+o.h-4);c.stroke();}if(o.type==='beam'){c.fillStyle='#ffb16c';c.fillRect(o.x,o.y+o.h-4,o.w,3);}}}
   else if(o.kind==='portal'){c.translate(o.x+o.w/2,o.y+o.h/2);c.shadowColor='#6cff9a';c.shadowBlur=20;c.strokeStyle='#6cff9a';c.lineWidth=3;c.beginPath();c.ellipse(0,0,23+Math.sin(t*4)*2,56,0,0,Math.PI*2);c.stroke();c.lineWidth=1;c.beginPath();c.ellipse(0,0,15,45,0,0,Math.PI*2);c.stroke();c.shadowBlur=0;c.fillStyle='#8affb8';c.font='11px monospace';c.textAlign='center';c.fillText('8s',0,4);}
   else if(o.kind==='coin'){c.translate(o.x+5,o.y+5);c.rotate(Math.PI/4);const pulse=1+Math.sin(t*8+o.x*.03)*.25;c.shadowColor=green;c.shadowBlur=14;c.fillStyle=green;c.fillRect(-3*pulse,-3*pulse,6*pulse,6*pulse);c.shadowBlur=0;}else{const item=Runner.ITEMS[o.type],pulse=1+Math.sin(t*7+o.x*.02)*.12;c.strokeStyle=item.color;c.fillStyle='#101c18';c.lineWidth=1.5;c.shadowColor=item.color;c.shadowBlur=12;c.beginPath();c.arc(o.x+13,o.y+13,15*pulse,0,Math.PI*2);c.fill();c.stroke();c.shadowBlur=0;c.fillStyle=item.color;c.font='bold 17px monospace';c.textAlign='center';c.fillText(item.icon,o.x+13,o.y+19);}c.restore();}
  for(const s of this.particles){c.globalAlpha=clamp(s.life*3,0,1);c.strokeStyle=s.color;c.lineWidth=2;c.beginPath();c.moveTo(s.x,s.y);c.lineTo(s.x-s.vx*.035,s.y-s.vy*.035);c.stroke();}c.globalAlpha=1;c.restore();
  // A faint additive rain touches the full scene; redraw the runner in front so the avatar stays crisp.
  this.matrix.drawOverlay(c);this.drawPlayer(c,green);
 }
 drawDrone(c,o,t){
  // Low-hovering sentry drone: bobbing flight, spinning rotors and a bright alert sensor make the collision lane readable.
  const spin=t*20+(o.phase||0),glow=.78+.22*Math.sin(t*10+(o.phase||0)),rotors=[[8,7],[o.w-8,7],[8,o.h-7],[o.w-8,o.h-7]];
  c.save();c.translate(o.x,o.y);c.lineCap='round';c.lineJoin='round';
  c.shadowColor='#ff805f';c.shadowBlur=9*glow;c.fillStyle='rgba(255,105,75,.12)';c.strokeStyle='rgba(255,143,109,.75)';c.lineWidth=1;
  c.beginPath();c.ellipse(o.w/2,o.h-1,17,2,0,0,Math.PI*2);c.fill();c.stroke();c.shadowBlur=0;
  c.strokeStyle='#a3b4aa';c.lineWidth=2;c.beginPath();rotors.forEach(([rx,ry])=>{c.moveTo(o.w/2,o.h/2);c.lineTo(rx,ry);});c.stroke();
  rotors.forEach(([rx,ry],i)=>{c.save();c.translate(rx,ry);c.rotate(spin*(i%2?1:-1));c.shadowColor='#ff8b68';c.shadowBlur=7*glow;c.fillStyle='#131a16';c.strokeStyle='#ff9a78';c.lineWidth=1.2;c.beginPath();c.ellipse(0,0,5.5,3.1,0,0,Math.PI*2);c.fill();c.stroke();c.beginPath();c.moveTo(-4,0);c.lineTo(4,0);c.moveTo(0,-2.2);c.lineTo(0,2.2);c.stroke();c.restore();});
  // Center armor body and warning eye remain bright even during the green Matrix effect.
  c.shadowColor='#ff805f';c.shadowBlur=10*glow;c.fillStyle='#101713';c.strokeStyle='#ff805f';c.lineWidth=1.5;c.beginPath();c.moveTo(o.w/2-10,10);c.lineTo(o.w/2+8,10);c.lineTo(o.w/2+11,14);c.lineTo(o.w/2+10,20);c.lineTo(o.w/2-9,20);c.lineTo(o.w/2-12,16);c.closePath();c.fill();c.stroke();
  c.shadowBlur=5;c.fillStyle='#ff5e51';c.beginPath();c.ellipse(o.w/2-6,15,2.4,2.2,0,0,Math.PI*2);c.fill();c.fillStyle='#ffd3bd';c.beginPath();c.arc(o.w/2+5,13.5,1.1,0,Math.PI*2);c.fill();
  c.shadowBlur=0;c.font='bold 6px monospace';c.textAlign='center';c.fillStyle='#ffae91';c.fillText('ДРОН',o.w/2,6);c.restore();
 }
 drawAgent(c,o,accent,t){
  // A distinct Matrix Agent hazard: dark suit, pale face, round shades and a subtle hover.
  c.save();c.translate(o.x,o.y);c.shadowColor=accent;c.shadowBlur=10;c.lineWidth=1.5;c.lineJoin='round';c.lineCap='round';
  c.fillStyle='rgba(94,255,145,.11)';c.strokeStyle=accent+'88';c.beginPath();c.ellipse(24,79,19,3,0,0,Math.PI*2);c.fill();c.stroke();
  c.fillStyle='#050807';c.strokeStyle='#d6e3da';c.beginPath();c.moveTo(14,56);c.lineTo(23,58);c.lineTo(21,76);c.lineTo(14,77);c.closePath();c.moveTo(25,58);c.lineTo(34,56);c.lineTo(35,77);c.lineTo(28,76);c.closePath();c.fill();c.stroke();
  c.fillStyle='#111613';c.beginPath();c.moveTo(12,31);c.lineTo(5,39);c.lineTo(8,68);c.lineTo(19,70);c.lineTo(24,59);c.lineTo(29,70);c.lineTo(40,68);c.lineTo(43,39);c.lineTo(36,31);c.closePath();c.fill();c.stroke();
  // White shirt and narrow tie create the classic suited silhouette.
  c.fillStyle='#d7e2db';c.strokeStyle='#d7e2db';c.beginPath();c.moveTo(17,30);c.lineTo(24,35);c.lineTo(31,30);c.lineTo(29,54);c.lineTo(24,60);c.lineTo(19,54);c.closePath();c.fill();
  c.fillStyle='#111613';c.beginPath();c.moveTo(22,34);c.lineTo(26,34);c.lineTo(27,51);c.lineTo(24,56);c.lineTo(21,51);c.closePath();c.fill();
  c.strokeStyle='#a8c8b2';c.lineWidth=1.1;c.beginPath();c.moveTo(17,31);c.lineTo(22,43);c.lineTo(24,35);c.moveTo(31,31);c.lineTo(26,43);c.moveTo(10,39);c.lineTo(5,51);c.lineTo(10,56);c.moveTo(38,39);c.lineTo(43,49);c.lineTo(39,54);c.stroke();
  // Face, dark hair and glossy round lenses; all assets are vector-drawn on the game canvas.
  c.fillStyle='#c4cbc6';c.strokeStyle='#e6f1ea';c.lineWidth=1.4;c.beginPath();c.ellipse(24,16,11,14,0,0,Math.PI*2);c.fill();c.stroke();
  c.fillStyle='#101311';c.beginPath();c.moveTo(13,14);c.lineTo(14,5);c.lineTo(20,2);c.lineTo(31,4);c.lineTo(35,12);c.lineTo(32,10);c.lineTo(16,10);c.closePath();c.fill();
  c.shadowBlur=0;c.fillStyle='#020504';c.strokeStyle=accent;c.lineWidth=1.4;c.beginPath();c.arc(19,16,4.3,0,Math.PI*2);c.arc(29,16,4.3,0,Math.PI*2);c.fill();c.stroke();
  c.beginPath();c.moveTo(23.3,16);c.lineTo(24.7,16);c.moveTo(14.7,14);c.lineTo(12,12);c.moveTo(33.3,14);c.lineTo(36,12);c.stroke();
  c.strokeStyle='#eaffef';c.lineWidth=.8;c.beginPath();c.moveTo(17,13.5);c.lineTo(18.5,13);c.moveTo(27,13.5);c.lineTo(28.5,13);c.stroke();
  c.font='bold 7px monospace';c.textAlign='center';c.fillStyle=accent;c.fillText('AGENT',24,-3);c.restore();
 }
 drawPlayer(c,color){
  const p=this.player,t=this.time;if(this.invuln>0&&Math.floor(t*18)%2)return;
  const actor=this.matrixTime>0?'#effff2':color;c.save();c.translate(p.x,p.y);c.strokeStyle=actor;c.fillStyle='#07140e';c.lineWidth=2.3;c.lineJoin='round';c.lineCap='round';c.shadowColor=actor;c.shadowBlur=5;
  // Afterimages and bright silhouette preserve an easy-to-track avatar at high speed.
  if(this.dashTime>0){c.fillStyle=actor+'28';for(let i=1;i<5;i++)c.fillRect(-i*15,4,p.w,p.h-4);}
  if(this.shield||this.matrixTime>0){c.strokeStyle=this.matrixTime>0?'#70ffae':'#6bcfff';c.lineWidth=1.5;c.beginPath();c.ellipse(15,p.h/2,29,p.h/2+13,0,0,Math.PI*2);c.stroke();c.strokeStyle=actor;c.lineWidth=2.3;}
  if(p.h<40){
   c.strokeRect(-4,3,40,19);c.fillStyle='#020605';c.strokeStyle=actor;c.lineWidth=1.2;c.beginPath();c.arc(24,11,3.2,0,Math.PI*2);c.arc(32,11,3.2,0,Math.PI*2);c.fill();c.stroke();c.beginPath();c.moveTo(27.2,11);c.lineTo(28.8,11);c.stroke();
  }else{
   c.fillStyle='#07140e';c.fillRect(7,0,19,18);c.strokeStyle=actor;c.lineWidth=2.3;c.strokeRect(7,0,19,18);
   // Round black lenses, fine neon rims, bridge and tiny reflections: the runner's signature shades.
   c.shadowBlur=0;c.fillStyle='#020605';c.strokeStyle=actor;c.lineWidth=1.25;c.beginPath();c.arc(12,8,4.2,0,Math.PI*2);c.arc(22,8,4.2,0,Math.PI*2);c.fill();c.stroke();
   c.beginPath();c.moveTo(16.2,8);c.lineTo(17.8,8);c.moveTo(8,7);c.lineTo(7,6);c.moveTo(26,7);c.lineTo(28,6);c.stroke();
   c.strokeStyle='#e6fff0';c.lineWidth=.8;c.beginPath();c.moveTo(10,5);c.lineTo(11.5,4.5);c.moveTo(20,5);c.lineTo(21.5,4.5);c.stroke();
   c.shadowColor=actor;c.shadowBlur=5;c.strokeStyle=actor;c.lineWidth=2.3;
   const run=p.jumps===0?Math.sin(t*24)*9:5,arm=Math.cos(t*24)*5;
   c.beginPath();c.moveTo(15,19);c.lineTo(15,32);c.moveTo(15,22);c.lineTo(4-arm*.35,27+arm*.35);c.moveTo(15,22);c.lineTo(26+arm*.35,27-arm*.35);
   c.moveTo(15,32);c.lineTo(8+run,45);c.lineTo(2+run,46);c.moveTo(15,32);c.lineTo(21-run,45);c.lineTo(28-run,46);c.stroke();
   c.fillStyle=actor;c.fillRect(12,22,6,5);
  }
  c.shadowBlur=0;c.restore();
 }
 }
 Runner.Game=Game;Runner.game=new Game();
})();
