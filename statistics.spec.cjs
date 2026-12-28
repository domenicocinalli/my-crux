const {test,expect}=require('@playwright/test')
test.use({launchOptions:{channel:'chrome'},viewport:{width:375,height:760}})
test('statistiche per anno e vie distinte',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('crux-v1',JSON.stringify([{name:'Arco',routes:[
  {grade:'6a',climbs:[{date:'2025-03-01',style:'Flash'},{date:'2026-03-02',style:'Ripetuta'}]},
  {grade:'6b',climbs:[{date:'2026-03-01',style:''}]},
  {grade:'7a',climbs:[]}
 ]}])))
 await page.goto('http://127.0.0.1:5187')
 await page.getByRole('heading',{name:'Il mio diario'}).click()
 await expect(page.locator('#metrics b')).toHaveText(['3','2','1','6a'])
 await expect(page.locator('.gradeLine')).toHaveCount(2)
 await page.selectOption('.report select','2025')
 await expect(page.locator('#metrics b')).toHaveText(['1','1','1','6a'])
 expect(await page.evaluate(()=>document.body.scrollWidth)).toBe(375)
 await page.click('#back')
 await expect(page.locator('#statistics')).toBeVisible()
})
