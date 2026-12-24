const parts=['three-part-0.txt', 'three-part-1.txt', 'three-part-2.txt', 'three-part-3.txt'];
const code=(await Promise.all(parts.map(p=>fetch(new URL(p,import.meta.url)).then(r=>r.text())))).join('');
export const THREE=await import(URL.createObjectURL(new Blob([code],{type:'text/javascript'})));
