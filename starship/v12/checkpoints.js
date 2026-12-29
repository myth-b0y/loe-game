(()=>{
'use strict';
const R=window.SR,V=R?.V10,P=R?.V131;if(!R?.App||!R?.Game||!V||!P)throw new Error('V1.3.1 checkpoints requires runtime');
const AP=R.App.prototype,GP=R.Game.prototype;
const E=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};

const migrate130=R.migrate;
R.migrate=s=>P.normalizeCheckpoints(migrate130(s));

const prepStart130=V.startPrep;
V.startPrep=g=>{
 const p=g?._v110Prep;if(p?.v131&&p.remaining>0&&!g.cardState?.evolutionQueue.length){
   g.level=Math.max(1,p.targetLevel-p.remaining+1);
 }
 return prepStart130(g);
};

const start130=AP.startAtCheckpoint;
AP.startAtCheckpoint=function(w){
 this.s=R.migrate(this.s);w=P.normalizeCheckpointValue(w)||1;
 if(R.stationReadiness(this.s).some(issue=>issue.critical))return this.station('crew');
 if(!R.save(this.s))return;
 const g=new R.Game(this,this.s);R.game=g;g.startCheckpoint=w;g.wave=Math.max(0,w-1);g.count=999;g.sectorMap={};
 const target=P.standardLevelForWave(w),prep=Math.max(0,target-1);
 if(prep){
   g.paused=true;g.level=1;g.xp=0;if(Number.isFinite(g.next))g.next=P.nextXpForLevel(target,w);
   g._v110Prep={remaining:prep,total:prep,targetLevel:target,v131:true};
   setTimeout(()=>V.startPrep(g),80);
 }else{g.level=1;g.xp=0;g.count=3}
 return g;
};

// One native modal owns selection and confirmation, even with only wave 1.
AP.launch=function(){
 if(document.querySelector('.launchSheet')||!this.s||document.body.classList.contains('combat'))return;
 this.s=R.migrate(this.s);
 const issues=R.stationReadiness(this.s),critical=issues.find(x=>x.critical);
 if(critical){this.deny?.(critical.msg);return this.station(critical.tab)}
 const unarmed=issues.find(x=>x.unarmed),opener=document.querySelector('#v95StationFoot .launch');
 const sh=E('dialog','launchSheet v131LaunchSheet'),card=E('div','launchCard v131LaunchCard');
 sh.setAttribute('aria-labelledby','launchTitle');
 card.innerHTML='<small>LAUNCH CHECKPOINT</small><h2 id="launchTitle">SELECT START WAVE</h2>';
 const grid=E('div','checkpointGrid v131CheckpointGrid'),actions=E('div','v131LaunchActions');
 const cancel=E('button','btn quiet','CANCEL'),go=E('button','btn primary v131LaunchConfirm');
 let selected=1;
 const paint=()=>{
   for(const b of grid.children){
     const active=Number(b.dataset.wave)===selected;
     b.classList.toggle('primary',active);b.classList.toggle('v131Selected',active);
     b.setAttribute('aria-pressed',String(active));
   }
   go.textContent='▶ LAUNCH · '+selected;
 };
 for(const w of this.s.checkpoints){
   const b=E('button','btn','WAVE '+w);b.dataset.wave=String(w);
   b.onclick=()=>{selected=w;paint()};grid.append(b);
 }
 const close=()=>{sh.close();sh.remove();opener?.focus({preventScroll:true})};
 sh.oncancel=e=>{e.preventDefault();close()};cancel.onclick=close;
 if(unarmed){
   const label=E('label','launchOverride'),check=E('input');check.type='checkbox';
   label.append(check,'Launch without operational guns');card.append(label);
   go.disabled=true;check.onchange=()=>{go.disabled=!check.checked};
 }
 go.onclick=()=>{
   if(!sh.open||go.disabled||!this.s.checkpoints.includes(selected))return;
   const now=R.stationReadiness(this.s);
   close();
   if(now.some(x=>x.critical))return this.station('crew');
   if(!unarmed&&now.some(x=>x.unarmed))return this.launch();
   this.startAtCheckpoint(selected);
 };
 paint();actions.append(cancel,go);card.append(grid,actions);sh.append(card);document.body.append(sh);sh.showModal();
};

const enemyDie130=GP.enemyDie;
GP.enemyDie=function(e){
 const boss=!!e?.boss,out=enemyDie130.call(this,e);
 if(boss&&!this._v91DevSession&&this.s){
   P.normalizeCheckpoints(this.s);
   if((this.wave||0)%10===9&&!this.s.checkpoints.includes(this.wave+1))this.s.checkpoints.push(this.wave+1);
   P.normalizeCheckpoints(this.s);try{R.save(this.s)}catch{}
 }
 return out;
};
})();
