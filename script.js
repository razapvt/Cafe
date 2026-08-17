(function(){
  "use strict";

  /* ============ CONFIG ============ */
  var FRAME_COUNT = 108;
  var FRAME_PATH = function(i){ return 'frames/frame_' + String(i).padStart(4,'0') + '.jpg'; };

  /* ============ LOADER + FRAME PRELOAD ============ */
  var loader = document.getElementById('loader');
  var loaderBar = document.getElementById('loaderBar');
  var canvas = document.getElementById('frameCanvas');
  var ctx = canvas.getContext('2d');
  var frames = new Array(FRAME_COUNT);
  var loadedCount = 0;
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function resizeCanvas(){
    var dpr = window.devicePixelRatio || 1;
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    if (currentFrame >= 0) drawFrame(currentFrame);
  }

  function drawFrame(index){
    var img = frames[index];
    if (!img || !img.complete || img.naturalWidth === 0) return;
    var cw = canvas.width, ch = canvas.height;
    ctx.clearRect(0,0,cw,ch);
    var imgRatio = img.naturalWidth / img.naturalHeight;
    var canvasRatio = cw / ch;
    var drawW, drawH, drawX, drawY;
    if (canvasRatio > imgRatio){
      drawW = cw; drawH = cw / imgRatio;
    } else {
      drawH = ch; drawW = ch * imgRatio;
    }
    drawX = (cw - drawW) / 2;
    drawY = (ch - drawH) / 2;
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
  }

  function preloadFrames(){
    for (var i = 1; i <= FRAME_COUNT; i++){
      (function(idx){
        var img = new Image();
        img.onload = img.onerror = function(){
          loadedCount++;
          var pct = (loadedCount / FRAME_COUNT) * 100;
          loaderBar.style.width = pct + '%';
          if (idx === 1){ frames[0] = img; drawFrame(0); }
          if (loadedCount === FRAME_COUNT){
            loader.classList.add('hidden');
          }
        };
        img.src = FRAME_PATH(idx);
        frames[idx-1] = img;
      })(i);
    }
  }

  var currentFrame = -1;

  /* ============ PIN CONTENT REFS ============ */
  var pinHero = document.getElementById('pinHero');
  var scrollHint = document.querySelector('.scroll-hint');
  var pinTriad = document.getElementById('pinTriad');
  var triadWords = pinTriad.querySelectorAll('.word');
  var craftHeading = document.getElementById('craftHeading');
  var pinFinal = document.getElementById('pinFinal');
  var cards = Array.prototype.slice.call(document.querySelectorAll('.annotation-card'));
  var cardZones = cards.map(function(c){
    return { show: parseFloat(c.dataset.show), hide: parseFloat(c.dataset.hide) };
  });

  var HERO_END = 0.05;
  var TRIAD_START = 0.055, TRIAD_END = 0.135;
  var CRAFT_START = 0.14, CRAFT_END = 0.78;
  var FINAL_START = 0.855;

  function setOpacityState(el, active){
    el.classList.toggle('active', active);
  }

  function updatePinContent(progress){
    // hero
    var heroActive = progress < HERO_END;
    pinHero.style.opacity = heroActive ? 1 : 0;
    pinHero.style.transform = heroActive ? 'translateY(0)' : 'translateY(-24px)';
    scrollHint.style.opacity = progress < 0.03 ? '' : 0;

    // triad
    if (progress >= TRIAD_START && progress < TRIAD_END){
      pinTriad.style.display = 'flex';
      var span = TRIAD_END - TRIAD_START;
      var local = (progress - TRIAD_START) / span; // 0..1
      var wordIdx = Math.min(2, Math.floor(local * 3));
      triadWords.forEach(function(w, i){ w.classList.toggle('active', i === wordIdx); });
    } else {
      pinTriad.style.display = 'none';
    }

    // craft heading
    setOpacityState(craftHeading, progress >= CRAFT_START && progress < CRAFT_END);

    // cards
    cards.forEach(function(card, i){
      var z = cardZones[i];
      var visible = progress >= z.show && progress <= z.hide;
      card.classList.toggle('visible', visible);
    });

    // final
    setOpacityState(pinFinal, progress >= FINAL_START);
  }

  /* ============ SCROLL: FRAME MAPPING + NAV + PROGRESS ============ */
  var pinSection = document.querySelector('.scroll-animation');
  var navbar = document.getElementById('navbar');
  var scrollProgressBar = document.getElementById('scrollProgress');
  var ticking = false;

  function onScroll(){
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function(){
      // page-wide progress bar
      var docH = document.body.scrollHeight - window.innerHeight;
      var pagePct = docH > 0 ? (window.scrollY / docH) * 100 : 0;
      scrollProgressBar.style.width = pagePct + '%';

      // navbar
      navbar.classList.toggle('nav-scrolled', window.scrollY > 60);

      // pinned frame progress
      var rect = pinSection.getBoundingClientRect();
      var scrollable = pinSection.offsetHeight - window.innerHeight;
      var progress = Math.min(1, Math.max(0, -rect.top / scrollable));
      var frameIndex = Math.min(FRAME_COUNT - 1, Math.floor(progress * (FRAME_COUNT - 1)));
      if (frameIndex !== currentFrame){
        currentFrame = frameIndex;
        drawFrame(frameIndex);
      }
      updatePinContent(progress);

      ticking = false;
    });
  }

  window.addEventListener('scroll', onScroll, { passive:true });
  window.addEventListener('resize', resizeCanvas);

  /* ============ GENERIC REVEAL ON SCROLL ============ */
  var revealEls = document.querySelectorAll('.reveal, .phil-line');
  var revealObserver = new IntersectionObserver(function(entries){
    entries.forEach(function(entry){
      if (entry.isIntersecting){
        entry.target.classList.add('in');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold:0.25 });
  revealEls.forEach(function(el){ revealObserver.observe(el); });

  /* ============ MENU TABS ============ */
  var tabs = document.querySelectorAll('.menu-tab');
  var panels = document.querySelectorAll('.menu-panel');

  function activateTab(name){
    tabs.forEach(function(t){ t.classList.toggle('active', t.dataset.tab === name); });
    panels.forEach(function(p){ p.classList.toggle('active', p.id === 'panel-' + name); });
    var activePanel = document.getElementById('panel-' + name);
    var items = activePanel.querySelectorAll('.menu-item');
    items.forEach(function(item, i){
      item.classList.remove('in');
      setTimeout(function(){ item.classList.add('in'); }, 60 * i);
    });
  }

  tabs.forEach(function(tab){
    tab.addEventListener('click', function(){ activateTab(tab.dataset.tab); });
  });

  var menuObserver = new IntersectionObserver(function(entries){
    entries.forEach(function(entry){
      if (entry.isIntersecting){
        activateTab('coffee');
        menuObserver.disconnect();
      }
    });
  }, { threshold:0.2 });
  menuObserver.observe(document.getElementById('menu'));

  /* ============ INIT ============ */
  resizeCanvas();
  preloadFrames();
  onScroll();

  // Safety: hide loader after 6s regardless (in case of slow network)
  setTimeout(function(){ loader.classList.add('hidden'); }, 6000);

})();
