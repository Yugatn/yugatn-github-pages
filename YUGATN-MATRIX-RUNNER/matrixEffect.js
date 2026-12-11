'use strict';
Runner.MatrixEffect = class {
 constructor(){
  this.canvas=document.createElement('canvas');this.width=0;this.height=0;this.canvas.width=1000;this.canvas.height=420;this.ctx=this.canvas.getContext('2d');
  this.columns=[];this.glyphs='0123456789アイウエオカキクケコサシスセソABCDEFGHIJKLMNOPQRSTUVWXYZ';this.acc=0;this.fade=0;this.resize(1000,420);
 }
 resize(width,height){
  const w=Math.max(320,Math.ceil(width)),h=Math.max(220,Math.ceil(height));if(w===this.width&&h===this.height)return;
  const previous=this.columns;this.width=w;this.height=h;this.canvas.width=w;this.canvas.height=h;
  const count=Math.ceil(w/14);this.columns=Array.from({length:count},(_,i)=>previous[i]||({y:(i*71)%(h+280)-120,speed:80+(i*37)%165}));this.acc=0;
 }
 clear(){this.ctx.clearRect(0,0,this.width,this.height);this.fade=0;}
 update(dt,active){
  // Activate instantly; dissolve gently after the exact 8-second gameplay buff ends.
  this.fade=active?1:Math.max(0,this.fade-dt/.7);if(!this.fade)return;
  this.acc+=dt;if(this.acc<1/30)return;const step=this.acc;this.acc=0;const c=this.ctx,span=this.height+40,rows=Math.ceil(this.height/17)+2;
  c.fillStyle='rgba(0,8,3,.19)';c.fillRect(0,0,this.width,this.height);c.font='13px monospace';
  this.columns.forEach((col,i)=>{
   col.y+=col.speed*step;if(col.y>this.height+200)col.y=-20;
   for(let j=0;j<rows;j++){
    const y=((col.y-j*17)%span+span)%span;
    c.fillStyle=j===0?'#e5ffe9':`rgba(30,255,105,${.12+(1-j/rows)*.56})`;
    const glyph=((Math.floor(col.y/17)+j*7+i*3)%this.glyphs.length+this.glyphs.length)%this.glyphs.length;c.fillText(this.glyphs[glyph],i*14,y);
   }
  });
 }
 drawBackground(c,time,bpm){
  if(!this.fade)return;c.save();c.globalAlpha=this.fade;
  // Render in the current logical canvas dimensions: no non-uniform stretch on portrait fallback.
  const shade=c.createLinearGradient(0,0,0,this.height);shade.addColorStop(0,'rgba(0,10,4,.60)');shade.addColorStop(.7,'rgba(0,22,8,.45)');shade.addColorStop(1,'rgba(0,8,3,.68)');c.fillStyle=shade;c.fillRect(0,0,this.width,this.height);
  c.globalAlpha=this.fade*.84;c.drawImage(this.canvas,0,0,this.width,this.height);this.drawWordmark(c,time,bpm);c.restore();
 }
 drawWordmark(c,time,bpm){
  const w=this.width,h=this.height,baseScale=h/420,pulse=.68+.22*Math.sin(time*bpm/60*Math.PI*2),letters=[...'Yugatn'];
  c.save();c.textAlign='left';c.textBaseline='alphabetic';c.font=`900 ${112*baseScale}px "Arial Black", Arial, sans-serif`;
  const baseWidths=letters.map(ch=>c.measureText(ch).width),baseGap=17*baseScale;
  const baseTotal=baseWidths.reduce((a,b)=>a+b,0)+baseGap*(letters.length-1),basePadding=35*baseScale;
  // Fit the complete wordmark, frame, and captions to the available canvas width. This prevents clipping on narrow phones.
  const fit=Math.min(1,Math.max(.25,(w-32*baseScale)/(baseTotal+2*basePadding))),scale=baseScale*fit,fontSize=112*scale,gap=17*scale;
  c.font=`900 ${fontSize}px "Arial Black", Arial, sans-serif`;
  const widths=letters.map(ch=>c.measureText(ch).width),total=widths.reduce((a,b)=>a+b,0)+gap*(letters.length-1);
  const start=(w-total)/2,baseline=h*.56,top=baseline-fontSize*.96,panelBottom=baseline+fontSize*.64,panelHeight=panelBottom-top;
  c.globalAlpha=this.fade*.84;c.fillStyle=`rgba(0,7,3,${.48*pulse})`;c.fillRect(start-35*scale,top,total+70*scale,panelHeight);
  // Technical corner brackets frame the Latin Y u g a t n wordmark without boxing it in.
  c.lineWidth=1.2*scale;c.strokeStyle=`rgba(131,255,177,${.40*pulse})`;c.beginPath();
  c.moveTo(start-22*scale,top+12*scale);c.lineTo(start-22*scale,top);c.lineTo(start+28*scale,top);
  c.moveTo(start+total-28*scale,top);c.lineTo(start+total+22*scale,top);c.lineTo(start+total+22*scale,top+12*scale);
  c.moveTo(start-22*scale,panelBottom-12*scale);c.lineTo(start-22*scale,panelBottom);c.lineTo(start+28*scale,panelBottom);
  c.moveTo(start+total-28*scale,panelBottom);c.lineTo(start+total+22*scale,panelBottom);c.lineTo(start+total+22*scale,panelBottom-12*scale);c.stroke();
  c.font=`bold ${10*scale}px monospace`;c.fillStyle=`rgba(170,255,193,${.76*pulse})`;c.fillText('Yugatn / DIGITAL ID',start-4*scale,top-9*scale);
  let x=start;c.font=`900 ${fontSize}px "Arial Black", Arial, sans-serif`;c.shadowColor='#26ff78';c.shadowBlur=26*scale;
  letters.forEach((ch,i)=>{c.fillStyle=`rgba(30,255,111,${.28*pulse})`;c.fillText(ch,x+2*scale,baseline+2*scale);x+=widths[i]+gap;});
  const ink=c.createLinearGradient(0,baseline-fontSize*.9,0,baseline+fontSize*.12);ink.addColorStop(0,`rgba(235,255,238,${.98*pulse})`);ink.addColorStop(.46,`rgba(132,255,171,${.98*pulse})`);ink.addColorStop(1,`rgba(47,225,115,${.90*pulse})`);
  x=start;c.shadowBlur=19*scale;c.fillStyle=ink;c.strokeStyle=`rgba(221,255,229,${.75*pulse})`;c.lineWidth=1.1*scale;
  letters.forEach((ch,i)=>{c.fillText(ch,x,baseline);c.strokeText(ch,x,baseline);x+=widths[i]+gap;});c.shadowBlur=0;
  const scanRange=Math.max(1,82*scale),scan=top+40*scale+((time*bpm/60*96)%scanRange);c.fillStyle=`rgba(202,255,216,${.22*pulse})`;c.fillRect(start-21*scale,scan,total+42*scale,1*scale);
  c.font=`bold ${9*scale}px monospace`;c.fillStyle=`rgba(134,255,175,${.66*pulse})`;c.fillText('MATRIX ACCESS  //  SYSTEM 01',start-4*scale,baseline+fontSize*.55);
  c.strokeStyle=`rgba(60,255,130,${.33*pulse})`;c.beginPath();c.moveTo(start-4*scale,baseline+fontSize*.63);c.lineTo(start+total+4*scale,baseline+fontSize*.63);c.stroke();c.restore();
 }
 drawOverlay(c){
  // Faint additive rain touches the full scene; the runner is re-drawn over it and stays crisp.
  if(!this.fade)return;c.save();c.globalCompositeOperation='screen';c.globalAlpha=this.fade*.17;c.drawImage(this.canvas,0,0,this.width,this.height);c.restore();
 }
};
