let db
export async function loadDiary(key){
 db=await new Promise((resolve,reject)=>{
  const req=indexedDB.open('crux',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('journal')
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
 })
 const diary=await new Promise((resolve,reject)=>{
  const req=db.transaction('journal').objectStore('journal').get('data')
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
 })
 return diary??JSON.parse(localStorage.getItem(key)||'[]')
}
export function storeDiary(data){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('journal','readwrite')
  tx.oncomplete=resolve
  tx.onabort=()=>reject(tx.error)
  tx.objectStore('journal').put(data,'data')
 })
}
