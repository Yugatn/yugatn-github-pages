'use strict';
window.Runner = window.Runner || {};
// Patterns use seconds from the beginning of a chunk; safe gaps are independent of FPS.
Runner.LEVELS = [
 {name:'Неон',color:'#b0ff62',sky:'#07130e',length:900,speed:285,bpm:112,root:110,theme:'city',patterns:[['block'],['beam'],['agent'],['drone'],['block','block'],['tower']]},
 {name:'Пустыня данных',color:'#ffc47a',sky:'#171007',length:1100,speed:310,bpm:120,root:146.83,theme:'desert',patterns:[['block','beam'],['agent'],['tower'],['beam','block'],['drone'],['block','agent']]},
 {name:'Глубокий код',color:'#60dfff',sky:'#071119',length:1250,speed:335,bpm:128,root:130.81,theme:'code',patterns:[['tower','beam'],['beam','block'],['agent'],['drone','block'],['block','tower'],['agent','drone']]},
 {name:'Разлом',color:'#c3a0ff',sky:'#110c20',length:1400,speed:360,bpm:136,root:164.81,theme:'rift',patterns:[['tower','block','beam'],['agent'],['drone','block'],['beam','tower'],['block','agent','block']]},
 {name:'Источник',color:'#f1f7f0',sky:'#111715',length:1600,speed:385,bpm:144,root:196,theme:'source',patterns:[['beam','tower','block'],['agent','block'],['drone'],['tower','beam','tower'],['block','agent','beam'],['drone','agent']]}
];
Runner.Storage = {
 key:'yugatn.runner.v2',
 load(){try{const s=JSON.parse(localStorage.getItem(this.key))||{};return {unlocked:Math.max(0,Math.min(4,Number(s.unlocked)||0)),best:Math.max(0,Number(s.best)||0)};}catch{return {unlocked:0,best:0};}},
 save(data){try{localStorage.setItem(this.key,JSON.stringify(data));}catch{/* Private mode / disabled storage: game remains playable. */}}
};
