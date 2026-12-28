const {test,expect}=require('@playwright/test')
test.use({launchOptions:{channel:'chrome'}})
test('conferma solo dopo la scrittura',async({page})=>{
 await page.addInitScript(()=>{
  window.showSaveFilePicker=async options=>{
   window.filename=options.suggestedName
   if(window.cancelSave)throw new DOMException('Cancel','AbortError')
   return {name:'mycrux.json',createWritable:async()=>({
    write:async text=>{window.payload=JSON.parse(text)},
    close:()=>new Promise(resolve=>window.finish=resolve)
   })}
  }
 })
 await page.goto('http://127.0.0.1:5187')
 await page.click('#backup');await page.click('#jsonBackup')
 await page.waitForFunction(()=>!!window.finish)
 expect(await page.evaluate(()=>window.filename)).toBe('Il mio diario.json')
 await expect(page.locator('#exportStatus')).toBeEmpty()
 await page.evaluate(()=>window.finish())
 await expect(page.locator('#exportStatus')).toHaveText('✓ Diario esportato')
 await page.evaluate(()=>window.cancelSave=true)
 await page.click('#backup');await page.click('#jsonBackup')
 await expect(page.locator('#exportStatus')).toContainText('annullata')
})

test('unione con conflitto, duplicati e sostituzione',async({page})=>{
 const a={date:'2026-04-04',style:'',felt:'',notes:''}
 const diary=[{name:'Prova',place:'Roma',routes:[{name:'Via',grade:'6a',climbs:[a,a]}]}]
 await page.addInitScript(d=>localStorage.setItem('crux-v1',JSON.stringify(d)),diary)
 await page.goto('http://127.0.0.1:5187')
 const upload=async data=>{
  await page.click('#backup')
  await page.setInputFiles('.backupPanel input',{name:'Il mio diario.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))})
 }
 diary[0].routes[0].grade='6b'
 await upload(diary)
 await page.getByText('Unisci',{exact:true}).click()
 const finish=page.getByText('Conferma unione')
 await expect(finish).toBeDisabled()
 await page.selectOption('.review select','backup')
 await finish.click()
 await page.click('.row')
 await expect(page.locator('.row strong')).toHaveText('6b')
 await expect(page.locator('.history')).toHaveText('Storico (2)')
 await upload(diary)
 await page.getByText('Unisci',{exact:true}).click()
 await page.click('.row')
 await expect(page.locator('.history')).toHaveText('Storico (2)')
 await upload([{}])
 await expect(page.locator('.backupPanel p')).toContainText('non valido')
 await page.click('.dismiss')
 await upload([])
 page.once('dialog',d=>d.dismiss())
 await page.getByText('Sostituisci',{exact:true}).click()
 await expect(page.locator('.history')).toHaveText('Storico (2)')
 page.once('dialog',d=>d.accept())
 await page.getByText('Sostituisci',{exact:true}).click()
 await expect(page.locator('.empty')).toBeVisible()
})
