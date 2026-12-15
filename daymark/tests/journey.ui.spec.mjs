import {test, expect} from '@playwright/test'
for (const width of [390,1120]) {
  test((width === 390 ? '[AC-24]' : '[AC-25]')+' Daymark combined story at '+width, async ({page})=>{
    await page.setViewportSize({width,height:820})
    await page.goto('/')
    for(const [title,area] of [['Pick up coffee beans','Errands'],['Water the plants','Home'],['Send the first draft','Studio'],['Sketch three poster ideas','Studio']]){
      await page.getByLabel('Task',{exact:true}).fill(title)
      await page.getByLabel('Area').selectOption(area)
      await page.getByRole('button',{name:'Add task'}).click()
      await expect(page.getByText(title,{exact:true})).toBeVisible()
    }
    await page.getByRole('button',{name:'Complete Water the plants'}).click()
    await expect(page.locator('#count')).toHaveText('1 of 4 complete')
    await page.getByRole('button',{name:'Star Sketch three poster ideas'}).click()
    await expect(page.getByRole('button',{name:'Unstar Sketch three poster ideas'})).toBeVisible()
    await page.reload()
    await expect(page.locator('#count')).toHaveText('1 of 4 complete')
    await expect(page.locator('#tasks li')).toHaveCount(4)
    expect(await page.locator('html').evaluate(node => node.scrollWidth)).toBeLessThanOrEqual(width)
    await test.info().attach('Daily list', {body: await page.screenshot({fullPage:true}),contentType:'image/png'})
    await page.getByRole('button',{name:'Focus',exact:true}).click()
    await expect(page.locator('#tasks li')).toHaveCount(1)
    await expect(page.locator('#tasks li')).toHaveText(/Sketch three/)
  })
}
