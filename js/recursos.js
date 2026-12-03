/* ============================================================
   MÁS LÍNEAS: una galería distinta por bloque.
   No usa módulos ni fetch: tiene que funcionar abriendo el archivo con file://.
   ============================================================ */
(function(){
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Deslizar con el dedo (o arrastrar con el mouse) sobre un elemento: llama a fn(-1|+1)
  function deslizar(el,fn){
    let x0=null,y0=0;
    el.addEventListener('pointerdown',e=>{ if(e.pointerType==='mouse'&&e.button!==0) return; x0=e.clientX; y0=e.clientY; });
    el.addEventListener('pointerup',e=>{
      if(x0===null) return;
      const dx=e.clientX-x0, dy=e.clientY-y0; x0=null;
      if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)) fn(dx<0?1:-1);
    });
    el.addEventListener('pointercancel',()=>{ x0=null; });
  }
  const mod=(i,n)=>(i%n+n)%n;
  const dos=n=>String(n).padStart(2,'0');

  /* ---------- 1 · COMPETENCIA: foto grande + miniaturas ---------- */
  document.querySelectorAll('[data-galeria="visor"]').forEach(v=>{
    const escena=v.querySelector('.visor-escena'), foto=escena.querySelector('img');
    const minis=[...v.querySelectorAll('.visor-tira button')], cuenta=v.querySelector('.visor-cuenta b');
    let act=0;
    function ir(i){
      i=mod(i,minis.length); if(i===act) return;
      const dir=i>act?1:-1; act=i;
      minis.forEach((m,k)=>{ m.classList.toggle('on',k===i); m.setAttribute('aria-pressed',k===i); });
      minis[i].scrollIntoView({block:'nearest',inline:'nearest',behavior:reduce?'auto':'smooth'});
      cuenta.textContent=dos(i+1);
      const src=minis[i].dataset.src, alt=minis[i].querySelector('img').alt;
      if(reduce){ foto.src=src; foto.alt=alt; return; }
      const pre=new Image(); pre.src=src;
      anime.remove(foto);
      anime({targets:foto,opacity:[1,0],translateX:[0,-40*dir],duration:220,easing:'easeInQuad',complete(){
        foto.src=src; foto.alt=alt;
        const entrar=()=>anime({targets:foto,opacity:[0,1],translateX:[60*dir,0],scale:[.96,1],duration:520,easing:'easeOutCubic'});
        pre.complete?entrar():(pre.onload=pre.onerror=entrar);
      }});
    }
    minis.forEach((m,k)=>m.addEventListener('click',()=>ir(k)));
    v.querySelector('.ant').addEventListener('click',()=>ir(act-1));
    v.querySelector('.sig').addEventListener('click',()=>ir(act+1));
    deslizar(escena,d=>ir(act+d));
    v.addEventListener('keydown',e=>{ if(e.key==='ArrowLeft') ir(act-1); if(e.key==='ArrowRight') ir(act+1); });
  });

  /* ---------- 2 · BASKET: lupa ----------
     Mouse: al pasar por encima se acerca donde apunta. Toque o clic: acerca / aleja;
     acercada, se mueve con el dedo. */
  document.querySelectorAll('[data-galeria="lupa"]').forEach(l=>{
    const img=l.querySelector('img');
    let tocando=false, x0=0, y0=0, ox=50, oy=50, movio=false;
    const origen=(x,y)=>{ ox=Math.max(0,Math.min(100,x)); oy=Math.max(0,Math.min(100,y)); img.style.transformOrigin=ox+'% '+oy+'%'; };
    const pos=e=>{ const r=l.getBoundingClientRect(); return [(e.clientX-r.left)/r.width*100,(e.clientY-r.top)/r.height*100]; };
    const zoom=(on,e)=>{ if(on&&e) origen(...pos(e)); l.classList.toggle('zoom',on); l.setAttribute('aria-pressed',on); };
    l.addEventListener('pointerenter',e=>{ if(e.pointerType==='mouse') zoom(true,e); });
    l.addEventListener('pointerleave',e=>{ if(e.pointerType==='mouse') zoom(false); });
    l.addEventListener('pointerdown',e=>{
      tocando=true; movio=false; x0=e.clientX; y0=e.clientY;
      if(e.pointerType!=='mouse'&&l.classList.contains('zoom')){ try{ l.setPointerCapture(e.pointerId); }catch(_){} }
    });
    l.addEventListener('pointermove',e=>{
      if(e.pointerType==='mouse'){ if(l.classList.contains('zoom')) origen(...pos(e)); return; }
      if(!tocando||!l.classList.contains('zoom')) return;
      const r=l.getBoundingClientRect();
      // con el dedo se arrastra la foto: mover a la derecha muestra lo que está a la izquierda
      origen(ox-(e.clientX-x0)/r.width*100*.7, oy-(e.clientY-y0)/r.height*100*.7);
      if(Math.abs(e.clientX-x0)+Math.abs(e.clientY-y0)>4) movio=true;
      x0=e.clientX; y0=e.clientY;
    });
    l.addEventListener('pointerup',e=>{
      tocando=false;
      if(e.pointerType==='mouse') return;   // con mouse la lupa sigue al puntero mientras está encima
      if(!movio) zoom(!l.classList.contains('zoom'),e);
    });
    l.addEventListener('pointercancel',()=>{ tocando=false; });
    l.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); origen(50,40); zoom(!l.classList.contains('zoom')); } if(e.key==='Escape') zoom(false); });
  });

  /* ---------- 3 · CALENTADORES: carrusel con scroll-snap ---------- */
  document.querySelectorAll('[data-galeria="carril"]').forEach(c=>{
    const carril=c.querySelector('.carril'), barra=c.querySelector('.carril-barra span');
    const ant=c.querySelector('.ant'), sig=c.querySelector('.sig');
    const paso=()=>carril.querySelector('figure').getBoundingClientRect().width+parseFloat(getComputedStyle(carril).columnGap||18);
    ant.addEventListener('click',()=>carril.scrollBy({left:-paso()}));
    sig.addEventListener('click',()=>carril.scrollBy({left:paso()}));
    function marcar(){
      const max=carril.scrollWidth-carril.clientWidth, p=max>0?carril.scrollLeft/max:0;
      const ancho=carril.clientWidth/carril.scrollWidth;
      barra.style.width=(ancho*100)+'%';
      barra.style.transform='translateX('+(p*(1/ancho-1)*100)+'%)';
      ant.disabled=carril.scrollLeft<4; sig.disabled=carril.scrollLeft>max-4;
    }
    carril.addEventListener('scroll',marcar,{passive:true});
    addEventListener('resize',marcar); marcar();
    // arrastrar con el mouse en escritorio (en táctil ya se desliza solo)
    let arrastre=null;
    carril.addEventListener('pointerdown',e=>{ if(e.pointerType!=='mouse') return; arrastre={x:e.clientX,s:carril.scrollLeft}; carril.style.scrollSnapType='none'; carril.style.scrollBehavior='auto'; });
    addEventListener('pointermove',e=>{ if(arrastre) carril.scrollLeft=arrastre.s-(e.clientX-arrastre.x); });
    addEventListener('pointerup',()=>{
      if(!arrastre) return; arrastre=null;
      carril.style.scrollSnapType=''; carril.style.scrollBehavior='';
    });
  });

  /* ---------- 4 · CAMISETAS POLOS: mosaico + pantalla completa ---------- */
  const pant=document.getElementById('masPantalla');
  document.querySelectorAll('[data-galeria="mosaico"]').forEach(m=>{
    if(!pant) return;
    const botones=[...m.querySelectorAll('button')];
    const foto=pant.querySelector('.pant-foto img'), cuenta=pant.querySelector('.pant-cuenta');
    let act=0, origen=null;
    function mostrar(i,dir){
      act=mod(i,botones.length);
      const im=botones[act].querySelector('img');
      foto.src=im.src; foto.alt=im.alt;
      cuenta.innerHTML='<b>'+dos(act+1)+'</b> / '+dos(botones.length);
      if(!reduce&&dir){ anime.remove(foto); anime({targets:foto,opacity:[0,1],translateX:[50*dir,0],duration:420,easing:'easeOutCubic'}); }
    }
    botones.forEach((b,k)=>b.addEventListener('click',()=>{
      origen=b; mostrar(k,0); pant.showModal();
      if(!reduce) anime({targets:foto,opacity:[0,1],scale:[.9,1],duration:450,easing:'easeOutCubic'});
    }));
    pant.querySelector('.ant').addEventListener('click',()=>mostrar(act-1,-1));
    pant.querySelector('.sig').addEventListener('click',()=>mostrar(act+1,1));
    pant.querySelector('.pant-x').addEventListener('click',()=>pant.close());
    pant.addEventListener('click',e=>{ if(e.target===pant||e.target.classList.contains('pant-foto')) pant.close(); });
    pant.addEventListener('keydown',e=>{ if(e.key==='ArrowLeft') mostrar(act-1,-1); if(e.key==='ArrowRight') mostrar(act+1,1); });
    pant.addEventListener('close',()=>{ if(origen) origen.focus({preventScroll:true}); });
    deslizar(pant.querySelector('.pant-foto'),d=>mostrar(act+d,d));
  });

  /* ---------- 5 · ZAPATILLAS: vitrina de producto ----------
     La zapatilla que sale se va hacia un lado y la nueva entra desde el otro,
     con un leve giro, como en el video de referencia. */
  document.querySelectorAll('[data-galeria="vitrina"]').forEach(v=>{
    const escena=v.querySelector('.vit-escena'), num=v.querySelector('.vit-num');
    const sel=[...v.querySelectorAll('.vit-selector button')], cuenta=v.querySelector('.vit-cuenta b');
    let act=0, foto=escena.querySelector('img');
    function ir(i){
      i=mod(i,sel.length); if(i===act) return;
      const dir=(i>act?1:-1); act=i;
      sel.forEach((b,k)=>{ b.classList.toggle('on',k===i); b.setAttribute('aria-pressed',k===i); });
      sel[i].scrollIntoView({block:'nearest',inline:'nearest',behavior:reduce?'auto':'smooth'});
      cuenta.textContent=dos(i+1); num.textContent=dos(i+1);
      const nueva=new Image(); nueva.src=sel[i].dataset.src; nueva.alt=sel[i].querySelector('img').alt; nueva.draggable=false;
      if(reduce){ foto.replaceWith(nueva); foto=nueva; return; }
      const vieja=foto; foto=nueva;
      anime.remove(vieja);
      anime({targets:vieja,translateX:[0,-55*dir+'%'],rotate:[0,-8*dir],opacity:[1,0],duration:520,easing:'easeInCubic',complete:()=>vieja.remove()});
      nueva.style.opacity=0; escena.append(nueva);
      const entrar=()=>anime({targets:nueva,translateX:[60*dir+'%',0],rotate:[10*dir,0],opacity:[0,1],duration:900,delay:180,easing:'easeOutElastic(1, .75)'});
      nueva.complete?entrar():(nueva.onload=nueva.onerror=entrar);
      anime({targets:num,translateY:[30,0],opacity:[0,1],duration:600,easing:'easeOutCubic'});
    }
    sel.forEach((b,k)=>b.addEventListener('click',()=>ir(k)));
    v.querySelector('.ant').addEventListener('click',()=>ir(act-1));
    v.querySelector('.sig').addEventListener('click',()=>ir(act+1));
    deslizar(escena,d=>ir(act+d));
    v.addEventListener('keydown',e=>{ if(e.key==='ArrowLeft') ir(act-1); if(e.key==='ArrowRight') ir(act+1); });
  });
})();
