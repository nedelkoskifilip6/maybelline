import { waitForHeroAssets } from './hero-startup';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { BeautyUniverse } from './particles';
import { shades, products, constellations } from './content';
import type { Category, Product } from './content';

gsap.registerPlugin(ScrollTrigger);
const stableGoogleViewport = document.documentElement.classList.contains('stable-google-viewport');
const googleScrollSurface = stableGoogleViewport && document.documentElement.classList.contains('google-contained-scroll') ? document.getElementById('google-scroll-surface') : null;
if (googleScrollSurface) ScrollTrigger.defaults({ scroller: googleScrollSurface, pinType: 'fixed' });
const viewportResizeEvent = stableGoogleViewport ? 'stableviewportchange' : 'resize';
const refreshStableViewport = () => ScrollTrigger.refresh();
if (stableGoogleViewport) {
  ScrollTrigger.config({ autoRefreshEvents: 'visibilitychange,DOMContentLoaded,load' });
  window.addEventListener('stableviewportchange', refreshStableViewport);
}
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).get('motion')==='reduce';
document.body.classList.toggle('reduced-motion', reduced);
const select = <T extends Element = HTMLElement>(query: string) => document.querySelector<T>(query)!;
const selectAll = <T extends Element = HTMLElement>(query: string) => Array.from(document.querySelectorAll<T>(query));
// Keep the opening transparent; add contrast as the first light chapter meets the header.
const header=select('.site-header');
const updateHeader=(trigger:ScrollTrigger)=>header.classList.toggle('is-scrolled',trigger.scroll()>=trigger.start);
const headerTrigger=ScrollTrigger.create({
  trigger:'.manifesto',
  start:()=>`top ${window.innerWidth<=760?88:112}px`,
  end:'max',
  onUpdate:updateHeader,
  onRefresh:updateHeader,
});
const canvas = select<HTMLCanvasElement>('#beauty-universe');
let particleEngine: BeautyUniverse | undefined;
let particleProgress=0,engineDisposed=false;
let selectedCategory:Category='blush';
const universe={
  setProgress:(value:number)=>{particleProgress=value;particleEngine?.setProgress(value);},
  setOrigin:(x:number,y:number)=>particleEngine?.setOrigin(x,y),
  setDustScale:(scale:number)=>particleEngine?.setDustScale(scale),
  resize:()=>particleEngine?.resize(),
  setPointer:(x:number,y:number)=>particleEngine?.setPointer(x,y),
  setCategory:(value:Category)=>{selectedCategory=value;particleEngine?.setCategory(value);},
  destroy:()=>{engineDisposed=true;particleEngine?.destroy();},
};
const staticFallback=()=>{
  document.body.classList.add('no-webgl');
  const fallback=document.createElement('div');fallback.className='starfield-fallback';fallback.setAttribute('aria-hidden','true');
  fallback.style.opacity=String(Math.max(0,(particleProgress-.25)/.6));
  select('.cinema-stage').append(fallback);
};
// Keep the editorial interface responsive while the heavier graphics module loads.
window.setTimeout(()=>{
  void import('./particles').then(({BeautyUniverse:Engine})=>{
    if(engineDisposed)return;
    particleEngine=new Engine(canvas,{reducedMotion:reduced});
    if(canvas.hidden)staticFallback();
    alignEmitter();particleEngine.setProgress(particleProgress);particleEngine.setCategory(selectedCategory);
  }).catch(staticFallback);
},100);
const mm = gsap.matchMedia();
let category: Category = 'blush';
let emitterX=.712,emitterY=.410;
let emitterCenterX=.5,emitterCenterY=.5;
const positionEmitter=(scale=1)=>universe.setOrigin(emitterCenterX+(emitterX-emitterCenterX)*scale,emitterCenterY+(emitterY-emitterCenterY)*scale);
const alignEmitter = () => {
  // Register the dust to the selected image's actual dimensions and CSS crop.
  const rect = select('.cinema-stage').getBoundingClientRect();
  const image = select<HTMLImageElement>('.hero-image');
  const mobile=window.matchMedia('(max-width:760px)').matches;
  const imageWidth=image.naturalWidth || (mobile?1024:1672);
  const imageHeight=image.naturalHeight || (mobile?1536:941);
  const [positionX,positionY]=getComputedStyle(image).objectPosition.split(' ').map(value=>parseFloat(value)/100);
  const boxWidth=image.offsetWidth,boxHeight=image.offsetHeight;
  const scale = Math.max(boxWidth/imageWidth,boxHeight/imageHeight);
  const excess = imageWidth*scale-boxWidth;
  const extraHeight=imageHeight*scale-boxHeight;
  emitterCenterX=(image.offsetLeft+boxWidth/2)/rect.width;
  emitterCenterY=(image.offsetTop+boxHeight/2)/rect.height;
  emitterX=(image.offsetLeft+imageWidth*scale*(mobile?.592:.712)-excess*positionX)/rect.width;
  emitterY=(image.offsetTop+imageHeight*scale*(mobile?.217:.410)-extraHeight*positionY)/rect.height;
  positionEmitter(Number(gsap.getProperty('.hero-image','scale'))||1);
  // Original bristle widths: mobile218px, desktop245px in the1672px-wide plate.
  // Match the cloud to the rendered brush, including the existing mobile image crop.
  const dustScale=mobile ? (218*scale)/(rect.width*(245/1672)) : 1;
  universe.setDustScale(dustScale);
  universe.resize();
};
alignEmitter();
select<HTMLImageElement>('.hero-image').addEventListener('load',alignEmitter);
window.addEventListener(viewportResizeEvent, alignEmitter, {passive:true});
select('.cinema-stage').addEventListener('pointermove', (event) => {
  const e = event as PointerEvent;
  universe.setPointer((e.clientX / innerWidth - .5) * 2, (.5 - e.clientY / innerHeight) * 2);
});
select('.cinema-stage').addEventListener('pointerleave', () => universe.setPointer(0,0));

// Match the two line widths through font size, keeping the word spacing natural.
const transitionCaption=select('.transition-caption');
const [captionLead,captionSupport]=selectAll<HTMLElement>('.caption-line');
const fitTransitionCaption=()=>{
  transitionCaption.style.setProperty('--caption-secondary-scale','1');
  const leadWidth=captionLead.getBoundingClientRect().width;
  const supportWidth=captionSupport.getBoundingClientRect().width;
  if(leadWidth>0&&supportWidth>0){
    transitionCaption.style.setProperty('--caption-secondary-scale',String(leadWidth/supportWidth));
  }
};
fitTransitionCaption();
void document.fonts.ready.then(fitTransitionCaption);

// Fit the mobile campaign label without moving the support line or its arrow.
const heroTaglines=select('.hero-taglines');
const fitHeroTaglines=()=>{
  heroTaglines.style.setProperty('--hero-boundaries-scale','1');
  const leadWidth=select('.hero-tagline').getBoundingClientRect().width;
  const labelWidth=select('.hero-mobile-boundaries').getBoundingClientRect().width;
  if(leadWidth>0&&labelWidth>0){
    heroTaglines.style.setProperty('--hero-boundaries-scale',String(leadWidth/labelWidth));
  }
};

// Keep the title and action clear of the constellation panel.
const universeCopy=select('.universe-copy');
const universeTitle=select('.universe-copy h2');
const universeAction=select('.universe-copy .pill');
const universeControls=select('.universe-controls');
const desktopHeadingScale=()=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--desktop-heading-scale'))||1;
const fitUniverseHeading=()=>{
  universeCopy.style.removeProperty('top');
  universeTitle.style.removeProperty('font-size');
  if(!window.matchMedia('(max-width:760px)').matches){
    const gap=universeControls.getBoundingClientRect().top-universeAction.getBoundingClientRect().bottom;
    const titleHeight=universeTitle.getBoundingClientRect().height;
    if(gap<24&&titleHeight>0){
      const fontSize=parseFloat(getComputedStyle(universeTitle).fontSize);
      const fittedSize=fontSize*(titleHeight-(24-gap+2))/titleHeight;
      universeTitle.style.fontSize=`${Math.max(48,fittedSize)}px`;
    }
    universeTitle.style.fontSize=`${parseFloat(getComputedStyle(universeTitle).fontSize)*desktopHeadingScale()*.81}px`;
  }

  const stageBounds=select('.cinema-stage').getBoundingClientRect();
  const copyBounds=universeCopy.getBoundingClientRect();
  const centerGap=stageBounds.top+(stageBounds.height-copyBounds.height)/2-copyBounds.top;
  const controlGap=universeControls.getBoundingClientRect().top-universeAction.getBoundingClientRect().bottom;
  const shift=Math.max(0,Math.min(48,centerGap,controlGap-24));
  const desktopOffset=window.matchMedia('(min-width:761px)').matches
    ? Math.max(0,Math.min(24,controlGap-shift-24))
    : 0;
  const initialTop=parseFloat(getComputedStyle(universeCopy).top);
  universeCopy.style.top=`${initialTop+shift+desktopOffset}px`;
};
fitUniverseHeading();
void document.fonts.ready.then(fitUniverseHeading);
window.addEventListener(viewportResizeEvent,fitUniverseHeading,{passive:true});

// Keep the two mobile attitude lines equally wide without stretching the words.
const heroEyebrow=select('.hero-eyebrow');
const [eyebrowLead,eyebrowSupport]=selectAll<HTMLElement>('.hero-eyebrow-line');
const fitHeroEyebrow=()=>{
  if(!heroEyebrow || !eyebrowLead || !eyebrowSupport)return;
  heroEyebrow.style.removeProperty('--hero-eyebrow-scale');
  if(!window.matchMedia('(max-width:760px)').matches)return;
  heroEyebrow.style.setProperty('--hero-eyebrow-scale','1');
  const leadWidth=eyebrowLead.getBoundingClientRect().width;
  const supportWidth=eyebrowSupport.getBoundingClientRect().width;
  if(leadWidth>0&&supportWidth>0){
    heroEyebrow.style.setProperty('--hero-eyebrow-scale',String(leadWidth/supportWidth));
  }
};

const mobileHeroQuery=window.matchMedia('(max-width:760px)');
const syncParticles=(progress:number)=>{
  universe.setProgress(progress);
  select('.cinema-progress>span').style.height=`${progress*100}%`;
  const fallback=document.querySelector<HTMLElement>('.starfield-fallback');
  if(fallback)fallback.style.opacity=String(Math.max(0,(progress-.25)/.6));
};
const timeline = gsap.timeline({scrollTrigger:{trigger:'.cinema',start:'top top',end:'bottom bottom',scrub:reduced ? true : .65}});
// The visual plate is a disclosed concept still. This morph is procedural;
// authentic footage tracking must be registered only after a film is supplied.
timeline.to('.hero-copy', {autoAlpha:0,y:reduced ? 0 : -45,duration:.17,ease:'none'},.02)
  .to('.hero-bottom',{autoAlpha:0,duration:.12,ease:'none'},.03)
  .to('.hero-image',{scale:reduced ? 1 : 1.16,autoAlpha:0,duration:.5,ease:'none'},.08)
  .to('.cinema-stage',{'--hero-fade-opacity':0,duration:.5,ease:'none'},.08)
  .to('.cinema-atmosphere',{opacity:1,duration:.45,ease:'none'},.12)
  .to('.transition-caption',{autoAlpha:1,duration:.1,ease:'none'},.23)
  .to('.transition-caption',{autoAlpha:0,y:reduced ? 0 : -25,duration:.13,ease:'none'},.4)
  .to('.universe-copy',{autoAlpha:1,pointerEvents:'auto',duration:.18,ease:'none'},.59)
  .to('.universe-controls',{autoAlpha:1,pointerEvents:'auto',duration:.13,ease:'none'},.81)
  .to({},{duration:.06},.94);
// Hold the mobile red longer, while preserving the original desktop timing.
// One shared color keeps the lower fade and exposed band identical in both directions.
const mixHeroEdgeColor=gsap.utils.interpolate('#1f020b','#0a1423');
const pageRoot=document.documentElement;
const themeColor=select<HTMLMetaElement>('meta[name="theme-color"]');
const originalThemeColor=themeColor.content;
const setThemeColor=(color:string)=>{if(themeColor.content!==color)themeColor.content=color;};
// Solid equivalent of the translucent navigation over the site's light canvas.
const menuChromeColor='#242326';
const setChromeColor=(color:string)=>{
  if(pageRoot.style.getPropertyValue('--cinema-chrome-color')!==color)pageRoot.style.setProperty('--cinema-chrome-color',color);
  setThemeColor(color);
};
const updateHeroEdgeColor=()=>{
  const mobile=mobileHeroQuery.matches;
  const blend=gsap.utils.clamp(0,1,(timeline.progress()-(mobile?.27:.12))/(mobile?.36:.45));
  const color=mixHeroEdgeColor(mobile?blend*blend:blend);
  select('.cinema').style.setProperty('--hero-edge-color',color);
  if(mobile && pageRoot.classList.contains('hero-chrome') && !pageRoot.classList.contains('menu-chrome')){
    setChromeColor(color);
  }
};
const syncHeroChrome=(trigger:ScrollTrigger)=>{
  // The cinema is the first section; keep its tint during top-edge overscroll.
  const active=mobileHeroQuery.matches && trigger.scroll()<trigger.end;
  const menuActive=mobileHeroQuery.matches && header.classList.contains('is-scrolled');
  pageRoot.classList.toggle('hero-chrome',active);
  pageRoot.classList.toggle('menu-chrome',menuActive);
  if(menuActive){
    setChromeColor(menuChromeColor);
  }else if(active){
    const color=getComputedStyle(select('.cinema')).getPropertyValue('--hero-edge-color').trim() || '#1f020b';
    setChromeColor(color);
  }else{
    pageRoot.style.removeProperty('--cinema-chrome-color');
    setThemeColor(originalThemeColor);
  }
};
const heroChromeTrigger=stableGoogleViewport ? ScrollTrigger.create({
  trigger:'.cinema',start:'top top',end:'bottom top',
  onUpdate:trigger=>{
    const active=mobileHeroQuery.matches && trigger.scroll()<trigger.end;
    if(pageRoot.classList.contains('hero-chrome')!==active)syncHeroChrome(trigger);
  },
  onRefresh:syncHeroChrome,
}) : null;
const refreshHeroChrome=()=>{if(heroChromeTrigger)syncHeroChrome(heroChromeTrigger);};
// The header already decides when its dark background appears; mirror that
// state for the browser inset without adding work to the particle animation.
const headerChromeObserver=stableGoogleViewport ? new MutationObserver(refreshHeroChrome) : null;
headerChromeObserver?.observe(header,{attributes:true,attributeFilter:['class']});
timeline.eventCallback('onUpdate',()=>{
  updateHeroEdgeColor();
  positionEmitter(Number(gsap.getProperty('.hero-image','scale'))||1);
  syncParticles(timeline.progress());
});
if(stableGoogleViewport)mobileHeroQuery.addEventListener('change',refreshHeroChrome);
mobileHeroQuery.addEventListener('change',updateHeroEdgeColor);
mobileHeroQuery.addEventListener('change',fitHeroTaglines);
mobileHeroQuery.addEventListener('change',fitHeroEyebrow);
updateHeroEdgeColor();
refreshHeroChrome();
universe.setCategory('blush');

// Hash destinations inside a sticky scene resolve to meaningful timeline beats.
let focusTimer = 0;
const scrollToSection = (hash: string, immediate = false, focusDestination = true) => {
  const instant = reduced || immediate;
  const trigger = timeline.scrollTrigger;
  if ((hash === '#experience' || hash === '#constellations') && trigger) {
    const ratio = hash === '#experience' ? .79 : .97;
    (googleScrollSurface ?? window).scrollTo({top:trigger.start+(trigger.end-trigger.start)*ratio,behavior:instant?'instant':'smooth'});
  } else {
    document.querySelector(hash)?.scrollIntoView({behavior:instant?'instant':'smooth',block:'start'});
  }
  clearTimeout(focusTimer);
  if(!focusDestination)return;
  focusTimer = window.setTimeout(()=>{
    const destination=document.querySelector<HTMLElement>(hash);
    if(destination){destination.setAttribute('tabindex','-1');destination.focus({preventScroll:true});}
  },instant?0:850);
};
document.addEventListener('click',e=>{
  const anchor=(e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
  if(!anchor) return;
  const hash=anchor.getAttribute('href');
  if(!hash||hash==='#') return;
  if(document.querySelector(hash)) {
    e.preventDefault();
    closeDialog(select<HTMLDialogElement>('.menu-dialog'));
    scrollToSection(hash);
    history.replaceState(null,'',hash);
  }
});
selectAll<HTMLButtonElement>('[data-category]').forEach(button=>button.addEventListener('click',()=>{
  category=button.dataset.category as Category;
  selectAll('[data-category]').forEach(tab=>tab.setAttribute('aria-pressed',String(tab===button)));
  universe.setCategory(category);
  const info=constellations[category];
  select('#constellation-text').textContent=info.text;
  const link=select<HTMLAnchorElement>('#constellation-link');
  link.textContent=info.label;link.href=info.anchor;
  fitUniverseHeading();
}));
select('#constellation-link').addEventListener('click',()=>{
  const filter=category==='complexion'?'face':category;
  if(filter!=='blush') setFilter(filter);
});

// Native dialogs provide focus management, Escape support and background inertness.
const openDialog=(dialog:HTMLDialogElement)=>{
  dialog.showModal();
  document.documentElement.style.overflow='hidden';
};
function closeDialog(dialog:HTMLDialogElement){if(dialog.open) dialog.close();}
selectAll<HTMLDialogElement>('dialog').forEach(dialog=>{
  dialog.querySelector('.dialog-close')?.addEventListener('click',()=>closeDialog(dialog));
  dialog.addEventListener('close',()=>{
    document.documentElement.style.overflow='';
  });
  dialog.addEventListener('click',e=>{if(e.target===dialog&&dialog!==select('.menu-dialog'))closeDialog(dialog);});
});
select('.menu-trigger').addEventListener('click',()=>openDialog(select('.menu-dialog')));
const infoDialog=select<HTMLDialogElement>('#info-dialog');
const showInfo=(html:string)=>{select('#info-content').innerHTML=html;openDialog(infoDialog);};
const productionContent=`<p class="eyebrow">The cinematic production</p><h2 id="info-title">THE NEXT<br>BEAUTY MOMENT.</h2><p>This opening currently uses an original AI-generated editorial still. The powder-to-stars sequence is a live, scroll-driven WebGL particle transformation. It is not a finished beauty film or tracked footage.</p><p>To complete the film: an appropriately licensed close-up of a soft brush sweeping rose blush onto a model’s cheek, with clearly visible airborne powder; a selected release frame; a clean powder plate or matte; and separate landscape and portrait framing.</p><p>The emission point and particle timeline are ready for registration to those supplied assets. Inspected stock footage without a visible powder release was excluded.</p><p class="info-small">No still image is presented as moving commercial footage.</p>`;
selectAll('[data-open-production]').forEach(button=>button.addEventListener('click',()=>showInfo(productionContent)));
select('.credits-trigger').addEventListener('click',()=>showInfo(`<p class="eyebrow">Credits & concept</p><h2 id="info-title">BEAUTY BEYOND<br>REALITY.</h2><p>Independent portfolio concept inspired by Maybelline New York. Not affiliated with or endorsed by Maybelline or L’Oréal. Campaign lines are original concept copy.</p><p>Original editorial portraits and texture studies were created with ImageGen. They are AI-generated concept imagery, not official brand campaigns or product-matched shade demonstrations. The Hero is a still; the final filmed sequence requires licensed footage and prepared VFX plates.</p><p>Product photography: <a href="https://www.pexels.com/photo/a-bottle-of-lip-gloss-with-a-pink-background-27462662/" target="_blank" rel="noopener noreferrer">Madalina Enache / Pexels</a>, under the <a href="https://www.pexels.com/license/" target="_blank" rel="noopener noreferrer">Pexels License</a>; <a href="https://unsplash.com/photos/maybelline-affinitone-foundation-tube-on-white-background-UCVtMBXGvq8" target="_blank" rel="noopener noreferrer">Andrey Ilkevich / Unsplash</a>, under the <a href="https://unsplash.com/license" target="_blank" rel="noopener noreferrer">Unsplash License</a>. Both photographs were resized and are cropped in the layout.</p><p>Product and shade information links to Maybelline’s official pages. Swatch colors and pigment compositions are illustrative art. Regional stock, pricing and availability are not asserted.</p><p class="info-small">Typography: Barlow Condensed and DM Sans, distributed under the SIL Open Font License.</p>`));

const shadeStage=select('#shade-stage');
const swatches=select('#shade-swatches');

// Fit the wider heading face within the existing text areas.
const fittedTitles = [select('.shade-large-name'), select('.finale-copy h2')];
const fitDisplayTitles = () => {
  const headingScale = desktopHeadingScale();
  fittedTitles.forEach(title => {
    title.style.removeProperty('font-size');

    const range = document.createRange();
    range.selectNodeContents(title);
    const textWidth = range.getBoundingClientRect().width;
    const availableWidth = title.parentElement!.clientWidth - 1;
    if (textWidth > availableWidth && availableWidth > 0) {
      const fontSize = parseFloat(getComputedStyle(title).fontSize);
      title.style.fontSize = `${fontSize * availableWidth / textWidth}px`;
    }
    if (headingScale !== 1) {
      const titleScale = title.matches('.finale-copy h2') ? .9 : 1;
      title.style.fontSize = `${parseFloat(getComputedStyle(title).fontSize) * headingScale * titleScale}px`;
    }
  });
};
fitDisplayTitles();
void document.fonts.ready.then(fitDisplayTitles);
window.addEventListener(viewportResizeEvent, fitDisplayTitles, { passive: true });

shades.forEach((shade,index)=>{
  const button=document.createElement('button');button.type='button';button.className='shade-swatch';
  button.style.setProperty('--swatch',shade.color);button.title=shade.name;
  button.setAttribute('aria-label',shade.name);button.setAttribute('aria-pressed',String(index===0));
  button.addEventListener('click',()=>{
    selectAll('.shade-swatch').forEach(s=>s.setAttribute('aria-pressed',String(s===button)));
    shadeStage.style.setProperty('--shade',shade.color);shadeStage.style.setProperty('--shade-soft',shade.background);
    select('#shade-name').textContent=shade.name;
    select('#shade-number').textContent='Cheek Heat shade';
    select('.shade-large-name').textContent=shade.name.toUpperCase();
    fitDisplayTitles();
    if(!reduced) gsap.fromTo('.shade-pigment',{rotation:-26,scale:.94},{rotation:-20,scale:1,duration:.7,ease:'power2.out',overwrite:true});
  });swatches.append(button);
});
select('#shade-number').textContent='Cheek Heat shade';
select<HTMLAnchorElement>('.shade-footnote a').href='https://www.maybelline.com/face-makeup/blush-and-bronzer/cheek-heat-gel-cream-blush-face-makeup?variant=Rose+Flush';

const productTemplate=(product:Product)=>`<article class="product-item" style="--product-bg:${product.background};--product-pigment:${product.pigment}"><div class="product-visual" data-study="${product.category}"><span class="product-type">${product.type}</span>${product.image?`<img src="${product.image}" alt="${product.imageAlt}" loading="lazy" width="1000" height="1400" />${product.study?'<span class="product-study-label">Original texture study · Not a packshot</span>':''}`:`<div class="product-pigment" aria-hidden="true"></div><span class="product-study-label">Original pigment study · Not a packshot</span>`}</div><div class="product-info"><div><h3>${product.name}</h3><p>${product.description}</p></div><button type="button" data-product="${product.id}" aria-label="Explore ${product.name}">Explore</button></div></article>`;
function setFilter(filter:string){
  selectAll<HTMLButtonElement>('[data-filter]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.filter===filter)));
  const list=filter==='all'?products:products.filter(p=>p.category===filter);
  select('#product-editorial').innerHTML=list.map(productTemplate).join('');
}
setFilter('all');
selectAll<HTMLButtonElement>('[data-filter]').forEach(button=>button.addEventListener('click',()=>setFilter(button.dataset.filter!)));
selectAll<HTMLAnchorElement>('[data-filter-link]').forEach(anchor=>anchor.addEventListener('click',()=>setFilter(anchor.dataset.filterLink!)));
select('#product-editorial').addEventListener('click',e=>{
  const button=(e.target as Element).closest<HTMLButtonElement>('[data-product]');
  const product=products.find(p=>p.id===button?.dataset.product);if(!product)return;
  showInfo(`<p class="eyebrow">The makeup edit · ${product.type}</p><h2 id="info-title">${product.name.toUpperCase()}</h2><p>${product.detail}</p><p><a href="${product.href}" target="_blank" rel="noopener noreferrer">${product.sourceLabel}</a></p>${product.credit?`<p class="info-small">${product.credit}</p>`:''}`);
});
selectAll<HTMLButtonElement>('[data-gallery]').forEach(button=>button.addEventListener('click',()=>{
  const dialog=select<HTMLDialogElement>('.gallery-dialog');const image=dialog.querySelector('img')!;
  image.src=button.dataset.gallery!;image.alt=button.querySelector('img')!.alt;
  dialog.querySelector('p')!.textContent=button.dataset.caption!;openDialog(dialog);
}));

if(!reduced){
  mm.add('(min-width: 761px)',()=>{
    gsap.fromTo('.blush-portrait img',{scale:1.12,yPercent:-4},{scale:1,yPercent:4,ease:'none',scrollTrigger:{trigger:'.blush-section',start:'top bottom',end:'bottom top',scrub:true}});
    gsap.fromTo('.eye-image-wrap img',{scale:1.12},{scale:1,ease:'none',scrollTrigger:{trigger:'.eye-campaign',start:'top bottom',end:'bottom top',scrub:true}});
    gsap.fromTo('.gallery-portrait',{y:65},{y:-30,ease:'none',scrollTrigger:{trigger:'.gallery-section',start:'top bottom',end:'bottom top',scrub:true}});
  });
  gsap.fromTo('.portrait-wipe',{xPercent:-100},{xPercent:100,duration:1.2,ease:'power2.inOut',scrollTrigger:{trigger:'.blush-section',start:'top 75%',once:true}});
  selectAll('.manifesto h2,.blush-story h2,.section-heading h2,.collection-heading h2,.gallery-title h2').forEach(heading=>{
    gsap.from(heading,{y:35,autoAlpha:0,duration:.85,ease:'power2.out',scrollTrigger:{trigger:heading,start:'top 92%',once:true}});
  });
}

// Finale: the same deterministic dust points brighten and disperse on scroll.
const finaleCanvas=select<HTMLCanvasElement>('#finale-dust');
const ctx=finaleCanvas.getContext('2d');
let finaleProgress=0;let finaleFrame=0;
const finalePoints=Array.from({length:innerWidth<761?75:160},(_,i)=>({x:((i*97)%163)/163,y:((i*67)%157)/157}));
const drawFinale=()=>{
  if(!ctx)return;const rect=finaleCanvas.getBoundingClientRect();
  const dpr=Math.min(devicePixelRatio,1.5);
  const width=Math.round(rect.width*dpr),height=Math.round(rect.height*dpr);
  if(finaleCanvas.width!==width||finaleCanvas.height!==height){finaleCanvas.width=width;finaleCanvas.height=height;}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,rect.width,rect.height);
  finalePoints.forEach((point,i)=>{
    const t=finaleProgress;const x=rect.width*(.32+(point.x-.32)*(.35+t*.65));const y=rect.height*(.4+(point.y-.4)*(.3+t*.7));
    const radius=(i%17===0?1.7:.7)*(innerWidth<761?.7:1);
    ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fillStyle=`rgba(${Math.round(220+t*25)},${Math.round(140+t*80)},${Math.round(170+t*65)},${(.15+t*.55)*(i%3===0?1:.6)})`;ctx.fill();
  });finaleFrame=0;
};
const finaleTrigger=ScrollTrigger.create({trigger:'.finale',start:'top bottom',end:'center center',onUpdate:self=>{finaleProgress=self.progress;if(!finaleFrame)finaleFrame=requestAnimationFrame(drawFinale);}});
drawFinale();
window.addEventListener(viewportResizeEvent,drawFinale,{passive:true});
// Reveal the opening once, with final font metrics and a decoded photograph.
const openingHash = location.hash;
let openingHashApplied = false;
let openingRevealed = false;
const waitForInitialNavigation = () => {
  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  const restored = navigation?.type==='reload' || navigation?.type==='back_forward';
  if((!openingHash && !restored) || document.readyState==='complete')return Promise.resolve();
  return new Promise<void>(resolve=>{
    let settled = false;
    const finish = () => {
      if(settled)return;
      settled = true;
      window.clearTimeout(deadline);
      window.removeEventListener('load',finish);
      requestAnimationFrame(()=>resolve());
    };
    const deadline = window.setTimeout(finish,5000);
    window.addEventListener('load',finish,{once:true});
  });
};
const syncOpeningTimeline = () => {
  ScrollTrigger.update();
  const trigger = timeline.scrollTrigger;
  trigger?.getTween()?.progress(1);
  if(trigger) timeline.progress(trigger.progress);
};
const releaseOpening = () => {
  openingRevealed = true;
  document.documentElement.classList.remove('hero-pending');
  window.clearTimeout((window as Window & {__maybellineOpeningTimer?:number}).__maybellineOpeningTimer);
  if(openingHashApplied && location.hash===openingHash && !engineDisposed){
    const destination=document.querySelector<HTMLElement>(openingHash);
    if(destination){destination.setAttribute('tabindex','-1');destination.focus({preventScroll:true});}
  }
};
const finishOpening = () => {
  if(engineDisposed){releaseOpening();return;}
  try {
    fitHeroTaglines();
    fitHeroEyebrow();
    fitTransitionCaption();
    fitUniverseHeading();
    ScrollTrigger.refresh();
    if(openingHash && location.hash===openingHash && document.documentElement.classList.contains('hero-pending')){
      scrollToSection(openingHash,true,false);
      openingHashApplied = true;
    }
    syncOpeningTimeline();
    alignEmitter();
  } finally {
    requestAnimationFrame(releaseOpening);
  }
};
const openingAssets = waitForHeroAssets(select<HTMLImageElement>('.hero-image'),document.fonts);
void openingAssets.then(result=>{
  if(result==='timeout')void document.fonts.ready.then(()=>{
    if(!engineDisposed){fitHeroTaglines();fitHeroEyebrow();}
  });
});
void Promise.all([openingAssets,waitForInitialNavigation()]).then(finishOpening,finishOpening);
window.addEventListener('load',()=>{
  ScrollTrigger.refresh();
  if(openingRevealed) syncOpeningTimeline();
  alignEmitter();
},{once:true});
window.addEventListener('pagehide',event=>{
  if(event.persisted)return;
  mobileHeroQuery.removeEventListener('change',refreshHeroChrome);
  headerChromeObserver?.disconnect();
  heroChromeTrigger?.kill();
  pageRoot.classList.remove('hero-chrome','menu-chrome');
  pageRoot.style.removeProperty('--cinema-chrome-color');
  setThemeColor(originalThemeColor);
});
window.addEventListener('pagehide',event=>{if(event.persisted)return;window.removeEventListener('stableviewportchange',refreshStableViewport);universe.destroy();mm.revert();timeline.scrollTrigger?.kill();timeline.kill();finaleTrigger.kill();headerTrigger.kill();ScrollTrigger.getAll().forEach(t=>t.kill());cancelAnimationFrame(finaleFrame);clearTimeout(focusTimer);window.removeEventListener(viewportResizeEvent,alignEmitter);window.removeEventListener(viewportResizeEvent,drawFinale);window.removeEventListener(viewportResizeEvent,fitUniverseHeading);window.removeEventListener(viewportResizeEvent,fitDisplayTitles);mobileHeroQuery.removeEventListener('change',updateHeroEdgeColor);mobileHeroQuery.removeEventListener('change',fitHeroTaglines);mobileHeroQuery.removeEventListener('change',fitHeroEyebrow);});
