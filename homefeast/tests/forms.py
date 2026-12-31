from playwright.sync_api import sync_playwright
from pathlib import Path
import re
with sync_playwright() as w:
 b=w.chromium.launch(channel='chrome')
 p=b.new_page()
 p.set_default_timeout(5000)
 p.on("pageerror",lambda err: print("error",err))
 p.set_content(re.sub(r'<script.*?</script>|<link[^>]+>', '',Path('frontend/index.html').read_text())+''.join(f.read_text() for f in Path('frontend/views').glob('*.html')))
 for f in ['validation','ui']: p.add_script_tag(path='frontend/js/'+f+'.js')
 p.evaluate("""async()=>{window.bootstrap={Modal:{getOrCreateInstance:()=>({show(){},hide(){}})}};window.CategoryService={list:async()=>[]};window.Session={isAdmin:()=>false}; await UI.recipeForm(null); UI.formModal({title:'test',fields:[{name:'quantity',type:'number',step:'0.01'},{name:'password',type:'password'}]});window.count=0; document.addEventListener('submit',e=>{count++; e.preventDefault();e.stopImmediatePropagation()},true)}""")
 def test(form,vals,ok):
  for k,v in vals.items(): p.locator('#'+form+' '+k).fill(v)
  result=p.evaluate("id=>{count=0; document.getElementById(id).requestSubmit();return count}",form)
  print(form, list(vals),result,flush=True)
  assert result==ok
 test('registerForm',{'#regName':'   ','#regEmail':'abc@b.com','#regPassword':'12345678'},0)
 test('registerForm',{'#regName':'Test','#regPassword':'123'},0)
 test('registerForm',{'#regPassword':'12345678'},1)
 test('loginForm',{'#loginEmail':'abc@a','#loginPassword':'pass'},0)
 test('loginForm',{'#loginEmail':'a@b.com'},1)
 for q in ['-1','100000000','0.001','0','1.25','99999999']: test('pantryForm',{'#pantryName':'Milk','#pantryQty':q},q in ['0','1.25','99999999'])
 test('recipeForm',{'#rfTitle':'Soup','#rfInstructions':'Mix','#rfPrep':'1441'},0)
 test('recipeForm',{'#rfPrep':'1','#rfImage':'javascript:alert(1)'},0)
 test('recipeForm',{'#rfImage':'assets/test.jpeg','[data-f=quantity]':'1 cup'},0)
 test('recipeForm',{'[data-f=ingredient_name]':'Water'},1)
 test('formModalForm',{'[name=quantity]':'-1'},0)
 test('formModalForm',{'[name=quantity]':'2','[name=password]':'short'},0)
 test('formModalForm',{'[name=password]':''},1)
 test('profileForm',{'#profName':'Test','#profEmail':'bad'},0)
 test('profileForm',{'#profEmail':'a@b.com'},1)
 test('passwordForm',{'#pwCurrent':'test','#pwNew':'❤️'*20},0)
 test('passwordForm',{'#pwNew':'12345678'},1)
 b.close()
