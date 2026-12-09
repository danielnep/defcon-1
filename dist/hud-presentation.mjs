// Idempotent DOM writes. Simulation and radar cadence remain independent.
// Always verify the current element: pause/menu/profile transitions can modify it.
export function hudText(node,value){
 const text=String(value??'');
 if(node.textContent!==text){node.textContent=text;return true;}
 return false;
}
export function hudProperty(node,key,value){
 if(node[key]!==value){node[key]=value;return true;}
 return false;
}
export function hudDataset(node,key,value){
 return hudProperty(node.dataset,key,String(value));
}
const styles=new WeakMap();
export function hudStyle(node,key,value){
 const text=String(value),style=node.style,current=style[key];
 // CSSOM may normalize a gradient or round a percentage. Remember only the
 // last requested value and its actual normalized readback, not the element state.
 let cache=styles.get(node);
 const entry=cache?.[key];
 if(current===text||entry?.input===text&&entry.output===current)return false;
 style[key]=text;
 if(!cache){cache=Object.create(null);styles.set(node,cache);}
 cache[key]={input:text,output:style[key]};
 return true;
}
export function hudClass(node,key,enabled){
 if(node.classList.contains(key)!==!!enabled){node.classList.toggle(key,!!enabled);return true;}
 return false;
}
