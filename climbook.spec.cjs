const {test,expect}=require('@playwright/test')
test.use({launchOptions:{channel:'chrome'},viewport:{width:375,height:760}})
test('importa solo vie nuove e conserva gli appunti',async({page})=>{
 const link='https://climbook.com/falesie/12/prova'
 const row=(id,grade)=>`<tr><td><a href="/vie/${id}/via">Via ${id}</a></td><td><span>${grade}</span><span>6c</span></td></tr>`
 await page.route('**/api/climbook/falesie/12/prova/vie',r=>r.fulfill({json:{
  html:`<h1>Prova</h1><a href="/aree/1/roma">Roma</a><table>${row(1,'5c')}${row(2,'6a')}${row(3,'6a/b')}</table>`
 }}))
 await page.addInitScript(()=>localStorage.setItem('crux-v1',JSON.stringify([{name:'Prova',place:'Roma',routes:[{name:'Via 1',grade:'5b',notes:'Piede alto'}]}])))
 await page.goto('http://127.0.0.1:5187')
 const preview=async url=>{
  await page.click('#importCrag')
  await page.fill('[name=link]',url)
  await page.click('footer .primary')
 }
 await preview(link)
 await expect(page.locator('#preview label')).toHaveCount(2)
 await expect(page.locator('footer .primary')).toHaveText('Importa 1 via')
 await page.selectOption('#preview select','6b')
 await page.click('footer .primary')
 await expect(page.locator('.entry')).toHaveCount(3)
 await expect(page.locator('.entry').first()).toContainText('Piede alto')
 await expect(page.locator('.entry strong')).toHaveText(['5b','6a','6b'])
 await page.reload()
 await preview(link+'/vie')
 await expect(page.locator('form p')).toContainText('già presenti')
})
