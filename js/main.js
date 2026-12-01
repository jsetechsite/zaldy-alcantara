/* ==============================================================
   Zaldy Alcantara — Life Beyond the Horizon
   Core initialisation + GSAP ScrollTrigger + Three.js ocean
   ============================================================== */

import * as THREE from 'three';

let data = {};

// Load JSON data, then initialise
async function loadData(){
  const res = await fetch('data/zaldy.json');
  data = await res.json();
}

// DOM helpers
function qs(s, el=document){return el.querySelector(s)}
function qsa(s, el=document){return el.querySelectorAll(s)}
function ce(tag, opts={}){const e=document.createElement(tag);Object.assign(e,opts);return e}

const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ==== Three.js ocean (hero) ====
function initHeroCanvas(){
  const canvas = document.querySelector('#hero-canvas')
  if(!canvas) return
  canvas.width = canvas.offsetWidth
  canvas.height = canvas.offsetHeight
  const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true})
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(canvas.offsetWidth, canvas.offsetHeight)

  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(1,-1,1,-1,0.1,10)
  camera.position.z = 1

  const geometry = new THREE.PlaneGeometry(2, 2)
  const material = new THREE.MeshBasicMaterial({
    color: 0x001a33,
    transparent: true,
    opacity: .4,
    side: THREE.DoubleSide
  })
  const plane = new THREE.Mesh(geometry, material)
  scene.add(plane)

  function resize(){
    const w = canvas.offsetWidth, h = canvas.offsetHeight
    canvas.width = w; canvas.height = h
    renderer.setSize(w, h)
    camera.left = -window.innerWidth/2/w; camera.right = window.innerWidth/2/w
    camera.top = window.innerHeight/2/h; camera.bottom = -window.innerHeight/2/h
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize)

  let last = 0
  function animate(){
    renderer.render(scene, camera)
    requestAnimationFrame(animate)
  }
  animate()
}

// ==== Sea cards horizontal scroll ====
function initSeaScroll(){
  const track = qs('#sea-track')
  const viewport = qs('.sea__viewport')
  if(!track) return
  viewport.style.overflow = 'hidden'
  viewport.style.msOverflowStyle = 'none'
  viewport.style.scrollbarWidth = 'none'

  data.sea.forEach((item, i) => {
    const card = ce('div', {className: 'sea-card', innerHTML: `
      <img src="https://images.unsplash.com/${item.image}?auto=format&fit=crop&w=500&q=78" alt="${item.alt}" loading="lazy">
      <figcaption>
        <span class="sea-card__num">${i+1}</span>
        <span class="sea-card__title">${item.title}</span>
      </figcaption>
    `})
    track.appendChild(card)
  })

  let scrollX = 0
  function scrollTo(x){
    scrollX = Math.max(0, Math.min(track.scrollWidth - viewport.clientWidth, x))
    track.scrollTo({left: scrollX, behavior: prefersReduced?'auto':'smooth'})
  }
  qs('#sea-progress').parentElement.addEventListener('click', e=>{
    if(e.target.closest('i')) return
    const pos = e.offsetX / (e.target.clientWidth + 20) * track.scrollWidth
    scrollTo(pos)
  })

  const bar = qs('#sea-progress')
  track.addEventListener('scroll', ()=>{
    const max = track.scrollWidth - viewport.clientWidth
    const percent = track.scrollLeft / max
    bar.style.width = Math.max(0, Math.min(100, percent * 100)) + '%'
  })
}

// ==== Adventures rail ====
function initAdventures(){
  const rail = qs('#adv-rail')
  if(!rail) return
  data.localPhotos && data.localPhotos.adventures && data.localPhotos.adventures.forEach((path, i) => {
    const card = ce('div', {className: 'adv-card', innerHTML: `
      <div class="adv-card__media">
        <img src="${path}?auto=format&fit=crop&w=500&q=78" alt="Adventure photo" loading="lazy">
        <span class="adv-card__num">${i+1}</span>
      </div>
      <h3>Adventure ${i+1}</h3>
      <p>A journey worth remembering.</p>
    `})
    rail.appendChild(card)
  })
  data.adventures.forEach((item, i) => {
    const card = ce('div', {className: 'adv-card', innerHTML: `
      <div class="adv-card__media">
        <img src="https://images.unsplash.com/${item.image}?auto=format&fit=crop&w=500&q=78" alt="${item.alt}" loading="lazy">
        <span class="adv-card__num">${i+1}</span>
        <span class="adv-card__cat">${item.kicker}</span>
      </div>
      <h3>${item.title}</h3>
      <p>${item.copy}</p>
    `})
    rail.appendChild(card)
  })
  rail.style.scrollSnapType = 'x mandatory'
  rail.style.overflowX = 'auto'
  rail.style.scrollbarWidth = 'none'
  rail.innerHTML += '<div style="flex:0 0 100%"></div>'

  const btns = {prev: qs('#adv-prev'), next: qs('#adv-next')}
  const cards = qsa('.adv-card', rail)
  let idx = 0
  function go(delta){
    idx = Math.max(0, Math.min(cards.length-1, idx + delta))
    const card = cards[idx]
    const railRect = rail.getBoundingClientRect()
    const cardRect = card.getBoundingClientRect()
    const scroll = rail.scrollLeft + (cardRect.left - railRect.left) - (railRect.width - cardRect.width) / 2
    rail.scrollTo({left: scroll, behavior: prefersReduced?'auto':'smooth'})
  }
  if(btns.prev) btns.prev.addEventListener('click', ()=>go(-1))
  if(btns.next) btns.next.addEventListener('click', ()=>go(1))
}

// ==== Interests tabs ====
function initInterests(){
  const panel = qs('#interest-panel')
  const media = qs('#interest-media')
  const meta = qs('#interest-meta')
  const tabs = qs('#interest-tabs')

  if(!panel) return

  data.interests.forEach((it, i) => {
    const tab = ce('button', {
      className: 'interest-tab',
      'aria-selected': i===0,
      innerHTML: `<div class="interest-tab__num">${i+1}</div><div class="interest-tab__label">${it.name}</div><div class="interest-tab__arrow"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 12h14M13 6l6 6-6 6"/></svg></div>`
    })
    tabs.appendChild(tab)

    const panelContent = ce('div', {className: 'interest__media', innerHTML: `<img src="https://images.unsplash.com/${it.image}?auto=format&fit=crop" alt="${it.alt}" loading="lazy">`})
    const metaContent = ce('div', {className: 'interest__meta is-in', innerHTML: `
      <p class="interest__kicker" style="color:${it.accent}">${it.kicker}</p>
      <h3 class="interest__title">${it.short||it.copy.slice(0,60)}</h3>
      <p class="interest__copy">${it.copy}</p>
      <ul class="interest__tags">${it.tags.map(t=>`<li>${t}</li>`).join('')}</ul>
    `})
    panel.appendChild(panelContent)
    panel.appendChild(metaContent)

    tab.addEventListener('click', ()=>{
      qsa('.interest-tab').forEach(t=>t.setAttribute('aria-selected', 'false'))
      tab.setAttribute('aria-selected', 'true')

      const imgs = panel.querySelectorAll('.interest__media img')
      imgs.forEach((img,ii)=> img.classList.toggle('is-active', ii===i))

      qs('.interest__meta.is-in').classList.remove('is-in')
      setTimeout(()=>{
        meta.innerHTML = metaContent.innerHTML
        meta.classList.add('is-in')
      }, 50)
    })
  })

  if(tabs.firstElementChild) tabs.firstElementChild.click()
}

// ==== Roles ====
function initRoles(){
  const container = qs('#roles')
  if(!container) return
  data.roles.forEach((role, i) => {
    const card = ce('div', {className: 'role', innerHTML: `
      <div class="role__media">
        <img src="https://images.unsplash.com/${role.image}?auto=format&fit=crop&w=500&q=78" alt="${role.alt}" loading="lazy">
        <span class="role__num">${i+1}</span>
      </div>
      <div class="role__body">
        <h3>${role.title}</h3>
        <p>${role.copy}</p>
      </div>
    `})
    container.appendChild(card)
  })
}

// ==== Posts ====
function initPosts(){
  const container = qs('#posts')
  if(!container) return
  data.posts.forEach((post, i) => {
    const isLead = i === 0
    const card = ce('a', {
      className: `post${isLead ? ' post--lead' : ''}`,
      href: '#',
      innerHTML: `
        <div class="post__media">
          <img src="https://images.unsplash.com/${post.image}?auto=format&fit=crop&w=800&q=78" alt="${post.alt}" loading="lazy">
          <span class="post__cat">${post.category}</span>
        </div>
        <div class="post__body">
          <h3>${post.title}</h3>
          <p>${post.copy}</p>
          <div class="post__link">
            Read more
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true" focusable="false"><path d="M7 17 17 7M7 7h10v10"/></svg>
          </div>
        </div>
      `
    })
    container.appendChild(card)
  })
}

function getPhotoUrl(it, width){
  const photoRef = (it && (it.image || it.id)) || ''
  if(!photoRef) return ''
  if(photoRef.startsWith('http://') || photoRef.startsWith('https://') || photoRef.startsWith('photos/')) return photoRef
  const params = width ? `auto=format&fit=crop&w=${width}&q=74` : 'auto=format&fit=crop'
  return `https://images.unsplash.com/${photoRef}?${params}`
}

// ==== Gallery filtering ====
const galleryState = { items: [] }

function initGallery(){
  const gallery = qs('#gallery')
  const filters = qsa('.filter')
  if(!gallery) return

  // Map local photo categories
  const localPhotos = data.localPhotos || {}
  function resolveUrl(it, width){
    const photoRef = (it && (it.image || it.id)) || ''
    // If it's already an unsplash ID, keep it
    if(photoRef.startsWith('photo-')) return getPhotoUrl(it, width)
    // Check if this is a local photo key
    for(const [key] of Object.entries(localPhotos)){
      if(key === it.category || key === 'hero'){
        return null // signals local
      }
    }
    return getPhotoUrl(it, width)
  }

  function render(f='all'){
    const items = (data.gallery || []).filter(it => f === 'all' || it.category === f)
    galleryState.items = items
    gallery.innerHTML = ''
    items.forEach((it, index) => {
      const ar = it.ar || 1
      const width = Math.round(500*ar)
      // Check for local photo override
      let imgSrc = resolveUrl(it, width)
      if(!imgSrc){
        // Use local photo from data.localPhotos
        const localKey = it.id ? `gallery-${it.id.split('-').pop()}` : null
        imgSrc = (localKey && localPhotos[localKey]) || getPhotoUrl(it, width)
      }
      const card = ce('div', {
        className: 'gallery__item',
        innerHTML: `<img src="${imgSrc}" alt="${it.alt}" loading="lazy" decoding="async"><span class="gallery__tag">${it.label}</span><span class="gallery__zoom"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg></span>`
      })
      card.dataset.index = String(index)
      card.tabIndex = 0
      card.setAttribute('role', 'button')
      card.setAttribute('aria-label', `Open ${it.title || it.label || 'photo'} in the image viewer`)
      gallery.appendChild(card)
    })
    qs('#archive-count').textContent = `${items.length} frames`
  }
  render()

  filters.forEach(b => b.addEventListener('click', ()=>{
    filters.forEach(f=>f.setAttribute('aria-pressed', 'false'))
    b.setAttribute('aria-pressed', 'true')
    render(b.dataset.filter)
  }))
}

// ==== Lightbox ====
function initLightbox(){
  const lb = qs('#lightbox')
  if(!lb) return

  const img = qs('#lb-img', lb)
  const cat = qs('#lb-cat', lb)
  const title = qs('#lb-title', lb)
  const count = qs('#lb-count', lb)
  const btnClose = qs('#lb-close', lb)
  const btnPrev = qs('#lb-prev', lb)
  const btnNext = qs('#lb-next', lb)
  const gallery = qs('#gallery')

  let items = []
  let idx = 0
  let isOpen = false
  let lastTrigger = null

  function preload(i){
    const it = items[(items.length + i) % items.length]
    if(!it) return
    const src = getPhotoUrl(it, 1400)
    if(!src) return
    const im = new Image()
    im.src = src
  }

  function paint(){
    const it = items[idx]
    if(!it) return
    img.src = getPhotoUrl(it, 1600)
    img.alt = it.alt || ''
    cat.textContent = it.label || ''
    title.textContent = it.title || ''
    count.textContent = `#${idx + 1} of ${items.length}`
    preload(idx - 1)
    preload(idx + 1)
  }

  function open(startIdx, list, trigger){
    const nextItems = (list && list.length) ? list : (data.gallery || [])
    if(!nextItems.length) return
    items = nextItems
    idx = ((startIdx % items.length) + items.length) % items.length
    lastTrigger = trigger || null
    isOpen = true

    // `inert` is a boolean attribute: set the property, never the string "false"
    lb.inert = false
    lb.setAttribute('aria-hidden', 'false')
    lb.classList.add('is-open')
    document.documentElement.classList.add('is-lb-locked')
    paint()

    // Force the new styles to apply (the dialog transitions from visibility:hidden)
    // before moving focus inside it.
    void lb.offsetWidth
    btnClose.focus({ preventScroll: true })
  }

  function close(){
    if(!isOpen) return
    isOpen = false
    lb.classList.remove('is-open')

    // Move focus out before making the dialog inert / aria-hidden
    if(lastTrigger && typeof lastTrigger.focus === 'function') lastTrigger.focus()
    lastTrigger = null

    lb.inert = true
    lb.setAttribute('aria-hidden', 'true')
    document.documentElement.classList.remove('is-lb-locked')
  }

  function show(i){
    if(!items.length) return
    idx = ((i % items.length) + items.length) % items.length
    paint()
  }

  btnNext.addEventListener('click', ()=> show(idx + 1))
  btnPrev.addEventListener('click', ()=> show(idx - 1))
  btnClose.addEventListener('click', close)
  lb.addEventListener('click', e=>{
    if(e.target === e.currentTarget) close()
  })

  // Delegated open handlers survive gallery re-renders (filter changes)
  if(gallery){
    gallery.addEventListener('click', e=>{
      const card = e.target.closest('.gallery__item')
      if(!card || !gallery.contains(card)) return
      const i = Number(card.dataset.index)
      if(Number.isNaN(i)) return
      open(i, galleryState.items, card)
    })
    gallery.addEventListener('keydown', e=>{
      if(e.key !== 'Enter' && e.key !== ' ') return
      const card = e.target.closest('.gallery__item')
      if(!card) return
      e.preventDefault()
      const i = Number(card.dataset.index)
      if(Number.isNaN(i)) return
      open(i, galleryState.items, card)
    })
  }

  document.addEventListener('keydown', e=>{
    if(!isOpen) return
    if(e.key === 'Escape'){
      e.preventDefault()
      close()
    } else if(e.key === 'ArrowRight'){
      e.preventDefault()
      show(idx + 1)
    } else if(e.key === 'ArrowLeft'){
      e.preventDefault()
      show(idx - 1)
    } else if(e.key === 'Tab'){
      const focusables = [btnClose, btnPrev, btnNext].filter(el=> el && !el.disabled)
      if(!focusables.length) return
      const first = focusables[0]
      const last = focusables[focusables.length - 1]

      // If focus escaped the dialog, pull it back in.
      if(!lb.contains(document.activeElement)){
        e.preventDefault()
        first.focus()
        return
      }

      if(e.shiftKey && document.activeElement === first){
        e.preventDefault()
        last.focus()
      } else if(!e.shiftKey && document.activeElement === last){
        e.preventDefault()
        first.focus()
      }
    }
  })
}

// ==== Timeline ====
function initTimeline(){
  const tl = qs('#timeline')
  const progress = qs('.timeline__progress')
  if(!tl) return

  data.timeline.forEach((it, i)=>{
    const item = ce('div', {className: 'tl-item', innerHTML: `
      <div class="tl-card">
        <p class="tl-kicker">${it.kicker}</p>
        <h3>${it.title}</h3>
        <p>${it.copy}</p>
      </div>
      <div class="tl-media">
        <img src="https://images.unsplash.com/${it.image}?auto=format&fit=crop" alt="${it.alt}" loading="lazy">
      </div>
    `})
    tl.appendChild(item)
  })

  const total = data.timeline.length
  let filled = 0
  function updateProgress(){
    filled += 1/ total
    if(filled >= 1) filled = 1
    progress.style.height = `${filled * 100}%`
    if(filled < 1) requestAnimationFrame(updateProgress)
  }
  const obs = new IntersectionObserver((entries)=>{
    if(entries[0].isIntersecting && !progress.classList.contains('is-visible')){
      progress.classList.add('is-visible')
      requestAnimationFrame(updateProgress)
    }
  }, {threshold:.3})
  obs.observe(tl)
}

// ==== Scroll progress global ====
function initScrollProgress(){
  const bar = qs('#scroll-progress')
  if(!bar) return
  let max = document.body.scrollHeight - window.innerHeight
  function update(){
    const scroll = window.pageYOffset || document.documentElement.scrollTop
    const pct = Math.max(0, Math.min(100, scroll / max * 100))
    bar.style.width = `${pct}%`
  }
  update()
  let ticking = false
  window.addEventListener('scroll', ()=>{
    if(!ticking){
      window.requestAnimationFrame(()=>{
        update()
        ticking = false
      })
      ticking = true
    }
  })
  window.addEventListener('resize', ()=>{
    max = document.body.scrollHeight - window.innerHeight
    update()
  })
}

// ==== Mobile menu toggle ====
function initMobileMenu(){
  const btn = qs('#menu-btn')
  const menu = qs('#mobile-menu')
  if(!btn || !menu) return
  
  function openMenu(){
    btn.setAttribute('aria-expanded', 'true')
    menu.setAttribute('aria-hidden', 'false')
    menu.classList.add('is-open')
    document.documentElement.classList.add('is-locked')
  }
  
  function closeMenu(){
    btn.setAttribute('aria-expanded', 'false')
    menu.setAttribute('aria-hidden', 'true')
    menu.classList.remove('is-open')
    document.documentElement.classList.remove('is-locked')
  }
  
  btn.addEventListener('click', ()=>{
    const expanded = btn.getAttribute('aria-expanded') === 'true'
    if(expanded) closeMenu()
    else openMenu()
  })
  
  // Close menu when clicking a link
  qsa('.mobile-menu__nav a').forEach(link=>{
    link.addEventListener('click', closeMenu)
  })
  
  // Close menu on Escape
  document.addEventListener('keydown', e=>{
    if(e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true'){
      closeMenu()
    }
  })
}

// ==== Year footer ====
document.getElementById('year').textContent = new Date().getFullYear()

// ==== Service worker (app-shell + runtime caching) ====
function initServiceWorker(){
  if(!('serviceWorker' in navigator)) return
  if(location.protocol !== 'http:' && location.protocol !== 'https:'){
    // Service workers are not available on file:// — open the site through a server
    console.info('[sw] skipped: service workers require http(s)')
    return
  }
  window.addEventListener('load', ()=>{
    navigator.serviceWorker.register('./sw.js').catch(err=>{
      console.warn('[sw] registration failed', err)
    })
  })
}

// ==== Reduced motion ====
if(prefersReduced){document.documentElement.classList.add('reduced')}

// ==== Initialise ====
async function init(){
  try {
    await loadData();
  } catch (e) {
    console.error('Failed to load data — continuing without gallery/roles/timeline data:', e)
  }
  initMobileMenu();
  initHeroCanvas();
  initSeaScroll();
  initAdventures();
  initInterests();
  initRoles();
  initPosts();
  initGallery();
  initLightbox();
  initTimeline();
  initScrollProgress();
  initServiceWorker();

  // GSAP ScrollTrigger init
  gsap.registerPlugin(ScrollTrigger);

  gsap.to(".hero__title .line__i", {
    opacity: 1,
    y: 0,
    duration: 1,
    stagger: 0.1,
    ease: "power3.out",
    scrollTrigger: {
      trigger: ".hero",
      start: "top top",
      toggleActions: "play none none none"
    }
  });

  gsap.to(".hero__frame", {
    opacity: 1,
    y: 0,
    duration: 1,
    delay: 0.5,
    ease: "power3.out"
  });

  gsap.to(".hero__ghost", {
    opacity: 0.9,
    y: 0,
    duration: 1.5,
    ease: "power3.out"
  });

  gsap.to(".hero__bottom", {
    opacity: 1,
    y: 0,
    duration: 1,
    delay: 0.8,
    ease: "power3.out"
  });

  gsap.from("[data-reveal]", {
    y: 30,
    opacity: 0,
    duration: 1,
    stagger: 0.15,
    ease: "power3.out",
    scrollTrigger: {
      trigger: ".hero",
      start: "top bottom-=100",
      toggleActions: "play none none none"
    }
  });

  gsap.from(".role__media img", {
    scale: 0.85,
    opacity: 0.5,
    duration: 1,
    stagger: 0.2,
    ease: "power3.out",
    scrollTrigger: {
      trigger: ".roles",
      start: "top 80%",
      toggleActions: "play none none reverse"
    }
  });

  gsap.from(".sea-card", {
    x: -50,
    opacity: 0,
    duration: 1,
    stagger: 0.2,
    ease: "power3.out",
    scrollTrigger: {
      trigger: ".sea__stage",
      start: "top bottom-=100",
      toggleActions: "play none none reverse"
    }
  });

  gsap.from(".family__figure", {
    y: 40,
    opacity: 0,
    duration: 1,
    stagger: 0.2,
    ease: "power3.out",
    scrollTrigger: {
      trigger: ".family__gallery",
      start: "top bottom-=100",
      toggleActions: "play none none reverse"
    }
  });

  gsap.from(".adv-card", {
    x: -40,
    opacity: 0,
    duration: 1,
    stagger: 0.15,
    ease: "power3.out",
    scrollTrigger: {
      trigger: ".adv__rail",
      start: "top bottom-=100",
      toggleActions: "play none none reverse"
    }
  });

  gsap.from(".interest-tab", {
    y: 20,
    opacity: 0,
    duration: 0.8,
    stagger: 0.1,
    ease: "power3.out",
    scrollTrigger: {
      trigger: "#interest-tabs",
      start: "top bottom-=100",
      toggleActions: "play none none reverse"
    }
  });

  gsap.from(".interest-panel", {
    opacity: 0,
    y: 30,
    duration: 1,
    ease: "power3.out",
    scrollTrigger: {
      trigger: "#interest-panel",
      start: "top bottom-=100",
      toggleActions: "play none none reverse"
    }
  });

  gsap.from(".post", {
    y: 30,
    opacity: 0,
    duration: 1,
    stagger: 0.2,
    ease: "power3.out",
    scrollTrigger: {
      trigger: ".posts",
      start: "top bottom-=100",
      toggleActions: "play none none reverse"
    }
  });

  gsap.from(".gallery__item img", {
    y: 30,
    opacity: 0,
    duration: 1,
    stagger: 0.05,
    ease: "power3.out",
    scrollTrigger: {
      trigger: "#gallery",
      start: "top bottom-=100",
      toggleActions: "play none none reverse"
    }
  });

  gsap.from(".tl-item", {
    y: 40,
    opacity: 0,
    duration: 1,
    stagger: 0.2,
    ease: "power3.out",
    scrollTrigger: {
      trigger: "#timeline",
      start: "top bottom-=100",
      toggleActions: "play none none reverse"
    }
  });

  gsap.to(".timeline__progress", {
    height: "100%",
    duration: 2,
    ease: "power3.out",
    scrollTrigger: {
      trigger: "#timeline",
      start: "top 80%",
      toggleActions: "play none none reverse"
    }
  });

  gsap.from(".closing h2", {
    y: 40,
    opacity: 0,
    duration: 1,
    ease: "power3.out",
    scrollTrigger: {
      trigger: ".closing__inner",
      start: "top bottom-=100",
      toggleActions: "play none none reverse"
    }
  });

  gsap.from(".closing__support", {
    y: 20,
    opacity: 0,
    duration: 1,
    delay: 0.2,
    ease: "power3.out",
    scrollTrigger: {
      trigger: ".closing__inner",
      start: "top bottom-=100",
      toggleActions: "play none none reverse"
    }
  });

  gsap.from(".closing__actions .btn", {
    y: 20,
    opacity: 0,
    duration: 0.8,
    stagger: 0.2,
    delay: 0.4,
    ease: "power3.out",
    scrollTrigger: {
      trigger: ".closing__actions",
      start: "top bottom-=100",
      toggleActions: "play none none reverse"
    }
  });
}

if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
} 