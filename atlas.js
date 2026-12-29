(()=>{
 const boot=document.querySelector('.rb-boot');
 if(!boot)return;
 let seen=false;
 try{seen=sessionStorage.getItem('rb-atlas-intro')==='1';sessionStorage.setItem('rb-atlas-intro','1')}catch{}
 if(seen||!['','#top'].includes(location.hash)||matchMedia('(prefers-reduced-motion: reduce)').matches){boot.remove();return}
 boot.hidden=false;
 setTimeout(()=>{boot.classList.add('leaving');setTimeout(()=>boot.remove(),350)},1050);
})();
