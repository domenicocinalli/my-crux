const {test,expect}=require('@playwright/test')
test.use({launchOptions:{channel:'chrome'}})
test('conferma solo dopo la scrittura',async({page})=>{
 await page.addInitScript(()=>{
  window.showSaveFilePicker=async()=>{
   if(window.cancelSave)throw new DOMException('Cancel','AbortError')
   return {name:'mycrux.json',createWritable:async()=>({
    write:async text=>{window.payload=JSON.parse(text)},
    close:()=>new Promise(resolve=>window.finish=resolve)
   })}
  }
 })
 await page.goto('http://127.0.0.1:5187')
 await page.click('#backup')
 await page.waitForFunction(()=>!!window.finish)
 await expect(page.locator('#exportStatus')).toBeEmpty()
 await page.evaluate(()=>window.finish())
 await expect(page.locator('#exportStatus')).toContainText('Diario esportato')
 await page.evaluate(()=>window.cancelSave=true)
 await page.click('#backup')
 await expect(page.locator('#exportStatus')).toContainText('annullata')
})
