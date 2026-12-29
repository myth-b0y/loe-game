(()=>{
'use strict';
const R=window.SR,KEY='sr_mobile_v2',PREVIOUS=KEY+'_previous',DAMAGED=KEY+'_recovery';
const record=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const slotId=n=>['1','2','3',1,2,3].includes(n);
const warn=message=>{
  if(typeof document==='undefined'||!document.body)return;
  let note=document.getElementById('saveWarning');
  if(!note){
    note=document.createElement('button');note.id='saveWarning';note.setAttribute('role','alert');
    note.style.cssText='position:fixed;top:env(safe-area-inset-top,0px);left:5%;width:90%;background:#381622;color:#fff;padding:12px;border:1px solid #ff8975;z-index:2147483647';
    note.onclick=()=>note.remove();document.body.append(note);
  }
  note.textContent=message+' · TAP TO DISMISS';
};
function read(){
  const raw=localStorage.getItem(KEY);
  const data=raw===null?{slots:{},last:1}:JSON.parse(raw);
  if(!record(data)||!record(data.slots))throw Error('Invalid archive');
  return {raw,data};
}
function validate(s,id){
  if(!record(s)||!slotId(id)||!slotId(s.slot)||String(s.slot)!==String(id)||s.saveSchema>8)throw Error('Invalid slot');
  for(const k of ['crew','weapons','weaponMounts','drones','supports','tactical','actives','checkpoints','equippedDrones','equippedSupports']){
    if(k in s&&!Array.isArray(s[k]))throw Error('Invalid '+k);
  }
  if(s.crew?.some(c=>!record(c)))throw Error('Invalid crew');
  for(const k of ['records','systems','settings','rd','foundationRD','weaponInventory','weaponStock','supportStock','droneStock','tacticalStock']){
    if(k in s&&!record(s[k]))throw Error('Invalid '+k);
  }
  for(const k of ['salvage','cores','hull']){
    if(k in s&&(!Number.isFinite(s[k])||s[k]<0))throw Error('Invalid '+k);
  }
  if(s.hull!=null&&(!Number.isInteger(s.hull)||!R.HULLS[s.hull]))throw Error('Unknown hull');
}
function inspect(data){
  const slots={},locked=[];
  for(const id of Object.keys(data.slots)){
    try{
      // Migrations mutate their input. Keep the original envelope for writes.
      const s=JSON.parse(JSON.stringify(data.slots[id]));
      validate(s,id);
      const migrated=R.migrate(s);
      validate(migrated,id);slots[id]=migrated;
    }catch{locked.push(id)}
  }
  const last=slotId(data.last)&&Object.hasOwn(slots,data.last)?Number(data.last):Number(Object.keys(slots)[0]||1);
  return {slots,last,locked};
}
R.loadAll=()=>{
  try{return inspect(read().data)}
  catch{return {slots:{},last:1,locked:['1','2','3'],blocked:true}}
};
R.getSlot=n=>R.loadAll().slots[n]||null;
R.exportArchive=(key=KEY)=>{
  try{
    const raw=localStorage.getItem(key);if(raw===null)return warn('NO BACKUP AVAILABLE');
    const url=URL.createObjectURL(new Blob([raw],{type:'application/json'})),link=document.createElement('a');
    link.href=url;link.download=key+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
  }catch{warn('CANNOT READ BROWSER STORAGE')}
};
R.exportPrevious=()=>R.exportArchive(PREVIOUS);
function update(id,save,mode){
  try{
    const {raw,data}=read(),state=inspect(data);
    if(!slotId(id)||state.locked.includes(String(id)))throw Error('Protected slot');
    const exists=Object.hasOwn(data.slots,id);
    if(mode==='new'&&exists||mode==='replace'&&!exists)throw Error('Archive changed');
    if(mode==='delete'){
      delete data.slots[id];delete state.slots[id];
      if(Number(data.last)===Number(id))data.last=Number(Object.keys(state.slots)[0]||1);
    }else{
      validate(save,id);const next=R.migrate(save);validate(next,id);
      data.slots[id]=next;data.last=Number(id);
    }
    const encoded=JSON.stringify(data);
    if(encoded===raw)return true;
    // Never replace a good snapshot with a partially unreadable archive.
    if(raw!==null){
      if(!state.locked.length)localStorage.setItem(PREVIOUS,raw);
      else if(localStorage.getItem(DAMAGED)===null)localStorage.setItem(DAMAGED,raw);
    }
    localStorage.setItem(KEY,encoded);return true;
  }catch{
    warn('SAVE FAILED · ORIGINAL RECORDS KEPT · CHECK STORAGE AND NEW / LOAD');
    return false;
  }
}
R.save=(s,mode='save')=>update(s?.slot,s,mode);
R.deleteSlot=id=>update(id,null,'delete');
})();
