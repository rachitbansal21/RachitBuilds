(()=>{
 const body=document.body,home=document.querySelector('.launch'),preview=document.querySelector('.home-preview'),panels=[...document.querySelectorAll('#main-content > .section')];
 const header=document.querySelector('header');
 const syncHeader=()=>body.style.setProperty('--rb-header-size',header.getBoundingClientRect().height+'px');
 new ResizeObserver(syncHeader).observe(header);
 syncHeader();
 header.querySelector('.brand').addEventListener('click',e=>{
  e.preventDefault();
  if(body.dataset.page==='home'&&(!location.hash||location.hash==='#top')){
   window.scrollTo({top:0,behavior:'auto'});
  }else location.hash='top';
 });
 const links=[...document.querySelectorAll('header nav a[href^="#"]')];
 const title=document.title;
 const names={projects:'Projects',models:'3D models',experience:'Experience',about:'About me',contact:'Feedback',process:'Inside CandyBot','gears-lab':'Gear bench'};
 const parent={process:'projects','gears-lab':'models'};
 function openPage(initial){
  const id=location.hash.slice(1);
  if(id==='main-content')return;
  const target=document.getElementById(id);
  const page=id==='claw'?'projects':target?.closest('#main-content > .section')?.id||'home';
  body.dataset.page=page;
  home.hidden=page!=='home';
  preview.hidden=page!=='home';
  for(const panel of panels)panel.hidden=panel.id!==page;
  for(const a of links){
   if(a.hash==='#'+(parent[page]||page))a.setAttribute('aria-current','page');
   else a.removeAttribute('aria-current');
  }
  document.title=names[page]?names[page]+' — RachitBuilds':title;
  const current=page==='home'?home:document.getElementById(page);
  if(!initial&&!document.querySelector('dialog[open]')){
   const heading=current.querySelector('h1,h2');heading.tabIndex=-1;heading.focus({preventScroll:true});
  }
  if(target&&((current.contains(target)&&target!==current)||(page==='home'&&preview.contains(target))))target.scrollIntoView();
  else window.scrollTo(0,0);
  window.dispatchEvent(new Event('resize'));
 }
 window.addEventListener('hashchange',()=>openPage(false));
 openPage(true);
})();
