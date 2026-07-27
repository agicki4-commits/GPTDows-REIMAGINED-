/* Простейшая шина событий системы. */
const map = new Map();

export const bus = {
  on(evt, fn){
    if(!map.has(evt)) map.set(evt, new Set());
    map.get(evt).add(fn);
    return () => bus.off(evt, fn);
  },
  once(evt, fn){
    const off = bus.on(evt, (...a) => { off(); fn(...a); });
    return off;
  },
  off(evt, fn){ map.get(evt)?.delete(fn); },
  emit(evt, ...args){
    map.get(evt)?.forEach(fn => {
      try { fn(...args); }
      catch(err){ console.error(`[bus:${evt}]`, err); }
    });
  }
};
