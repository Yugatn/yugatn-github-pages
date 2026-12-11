'use strict';
// One registry drives spawning, drawing, legend and effect durations.
Runner.ITEMS = {
 speed:{name:'Ускорение',icon:'»',color:'#ffe07a',duration:5},
 shield:{name:'Щит',icon:'◇',color:'#6bcfff',duration:0},
 magnet:{name:'Магнит',icon:'∩',color:'#ff9be0',duration:8},
 slow:{name:'Время',icon:'◷',color:'#b4a2ff',duration:5},
 heal:{name:'Здоровье',icon:'+',color:'#ff8393',duration:0},
 multi:{name:'Очки ×2',icon:'×2',color:'#ffe96d',duration:8},
 gravity:{name:'Гравитация',icon:'↑',color:'#8bffcf',duration:6},
 triple:{name:'Прыжок ×3',icon:'③',color:'#ddc8ff',duration:8}
};
Runner.ItemSystem = class {
 constructor(game){this.game=game;this.cursor=0;}
 spawn(x){const keys=Object.keys(Runner.ITEMS);const type=keys[this.cursor++%keys.length];this.game.objects.push({kind:'item',type,x,y:288,w:26,h:26});}
 collect(o){const g=this.game;if(o.kind==='coin'){g.score+=25*(g.active('multi')?2:1);g.audio.sfx('coin');return;}
 const data=Runner.ITEMS[o.type];if(o.type==='heal')g.hp=Math.min(4,g.hp+1);else if(o.type==='shield')g.shield=true;else g.buffs[o.type]=data.duration;
 g.score+=50;g.audio.sfx('item');g.burst(o.x,o.y,data.color,12);
 }
};
