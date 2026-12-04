/* ===== ระบบสลับโหมด มืด / สว่าง (ใช้ร่วมกันทุกหน้า) ===== */
(function () {
  var KEY = 'wc-theme';
  var root = document.documentElement;

  function getStored() {
    try {
      var s = localStorage.getItem(KEY);
      return (s === 'dark' || s === 'light') ? s : null;
    } catch (e) { return null; }
  }

  function systemPref() {
    return (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  }

  var ICON_MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  var ICON_SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><line x1="12" y1="1.5" x2="12" y2="3.5"/><line x1="12" y1="20.5" x2="12" y2="22.5"/><line x1="4.2" y1="4.2" x2="5.6" y2="5.6"/><line x1="18.4" y1="18.4" x2="19.8" y2="19.8"/><line x1="1.5" y1="12" x2="3.5" y2="12"/><line x1="20.5" y1="12" x2="22.5" y2="12"/><line x1="4.2" y1="19.8" x2="5.6" y2="18.4"/><line x1="18.4" y1="5.6" x2="19.8" y2="4.2"/></svg>';

  function updateButton(theme) {
    var btn = document.getElementById('themeToggleBtn');
    if (!btn) return;
    var isDark = theme === 'dark';
    btn.innerHTML = (isDark ? ICON_SUN : ICON_MOON) +
      '<span class="tt-label">' + (isDark ? 'โหมดสว่าง' : 'โหมดมืด') + '</span>';
    btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    btn.title = isDark ? 'สลับเป็นโหมดสว่าง' : 'สลับเป็นโหมดมืด';
  }

  function apply(theme) {
    root.setAttribute('data-theme', theme);
    updateButton(theme);
  }

  // ตั้งค่าธีมทันทีก่อนหน้าเว็บแสดงผล (กันหน้าจอกะพริบ)
  apply(getStored() || systemPref());

  window.toggleTheme = function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.classList.add('theme-transition');
    apply(next);
    try { localStorage.setItem(KEY, next); } catch (e) {}
    setTimeout(function () { root.classList.remove('theme-transition'); }, 380);
  };

  function injectButton() {
    if (document.getElementById('themeToggleBtn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'themeToggleBtn';
    btn.className = 'theme-toggle';
    btn.onclick = window.toggleTheme;

    var navPill = document.querySelector('.ios-nav-pill');
    var host = document.querySelector('.topbar-right') || document.querySelector('.toolbar-controls');

    if (navPill && navPill.parentNode) {
      // หน้าแรก: วางปุ่มไว้ข้างป้าย ม.1 - ม.3
      var wrap = document.createElement('div');
      wrap.className = 'theme-nav-wrap';
      navPill.parentNode.insertBefore(wrap, navPill);
      wrap.appendChild(btn);
      wrap.appendChild(navPill);
    } else if (host) {
      host.insertBefore(btn, host.firstChild);
    } else {
      btn.classList.add('floating');
      document.body.appendChild(btn);
    }
    updateButton(root.getAttribute('data-theme'));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectButton);
  } else {
    injectButton();
  }

  // ถ้ายังไม่เคยเลือกเอง ให้เปลี่ยนตามระบบปฏิบัติการอัตโนมัติ
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onChange = function () { if (!getStored()) apply(systemPref()); };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }

  // ซิงก์ธีมข้ามแท็บ (เปิดหลายหน้าพร้อมกัน)
  window.addEventListener('storage', function (e) {
    if (e.key === KEY && (e.newValue === 'dark' || e.newValue === 'light')) apply(e.newValue);
  });
})();

/* =========================================================
   ระบบเมนูวาดเขียนบนสไลด์ (ปากกา, ไฮไลต์, ยางลบ, เลือกสี, ย้อนกลับ)
   ทำงานอัตโนมัติบนทุกหน้าที่มีสไลด์ (.slide-stage) — Week 1, 2, 3
========================================================= */
(function () {
  function initSlideAnnotator() {
    var stage = document.querySelector('.slide-stage');
    var topbarRight = document.querySelector('.topbar-right');
    if (!stage || !topbarRight) return;
    if (document.getElementById('slideDrawToggleBtn')) return;

    var COLORS = [
      { hex: '#FF3B30', name: 'สีแดง' },
      { hex: '#007AFF', name: 'สีน้ำเงิน' },
      { hex: '#34C759', name: 'สีเขียว' },
      { hex: '#FF9500', name: 'สีส้ม' },
      { hex: '#FFD60A', name: 'สีเหลือง' },
      { hex: '#AF52DE', name: 'สีม่วง' },
      { hex: '#1C1C1E', name: 'สีดำ' },
      { hex: '#FFFFFF', name: 'สีขาว' }
    ];

    var SIZES = [
      { id: 'sm', px: 3, label: 'เส้นเล็ก' },
      { id: 'md', px: 6, label: 'เส้นกลาง' },
      { id: 'lg', px: 12, label: 'เส้นใหญ่' }
    ];

    var ICON_PEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
    var ICON_POINTER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 4 7.07 17 2.51-7.39L21 11.07z"/></svg>';
    var ICON_HIGHLIGHT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/></svg>';
    var ICON_ERASER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/></svg>';
    var ICON_UNDO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>';
    var ICON_TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>';
    var ICON_CLOSE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';

    var state = {
      open: false,
      tool: 'pen',       // 'pointer' | 'pen' | 'highlighter' | 'eraser'
      color: '#FF3B30',
      size: 6,
      drawing: false,
      currentStroke: null,
      slideIndex: 0,
      strokesBySlide: {}
    };

    function getActiveSlideIndex() {
      var slides = document.querySelectorAll('.slide');
      for (var i = 0; i < slides.length; i++) {
        if (slides[i].classList.contains('active')) return i;
      }
      return 0;
    }

    function getStrokes(idx) {
      if (!state.strokesBySlide[idx]) state.strokesBySlide[idx] = [];
      return state.strokesBySlide[idx];
    }

    // 1. สร้าง Canvas วาดเขียนทับสไลด์
    var canvas = document.createElement('canvas');
    canvas.id = 'slideDrawCanvas';
    canvas.className = 'slide-draw-canvas';
    document.body.appendChild(canvas);
    var ctx = canvas.getContext('2d');

    function resizeCanvas() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = window.innerWidth;
      var h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      redraw();
    }

    function drawStroke(stroke, w, h) {
      var pts = stroke.points;
      if (!pts || !pts.length) return;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (stroke.tool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0,0,0,1)';
        ctx.lineWidth = stroke.size * 4.2;
      } else if (stroke.tool === 'highlighter') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 0.32;
        ctx.strokeStyle = stroke.color;
        ctx.lineWidth = stroke.size * 3.6;
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        ctx.strokeStyle = stroke.color;
        ctx.lineWidth = stroke.size;
      }

      ctx.beginPath();
      var x0 = pts[0].x * w;
      var y0 = pts[0].y * h;
      if (pts.length === 1) {
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0 + 0.01, y0 + 0.01);
      } else {
        ctx.moveTo(x0, y0);
        for (var i = 1; i < pts.length - 1; i++) {
          var xc = ((pts[i].x + pts[i + 1].x) * 0.5) * w;
          var yc = ((pts[i].y + pts[i + 1].y) * 0.5) * h;
          ctx.quadraticCurveTo(pts[i].x * w, pts[i].y * h, xc, yc);
        }
        var last = pts[pts.length - 1];
        ctx.lineTo(last.x * w, last.y * h);
      }
      ctx.stroke();
      ctx.restore();
    }

    function redraw() {
      var w = window.innerWidth;
      var h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);
      var list = getStrokes(state.slideIndex);
      for (var i = 0; i < list.length; i++) {
        drawStroke(list[i], w, h);
      }
      if (state.currentStroke) {
        drawStroke(state.currentStroke, w, h);
      }
      updateActionStates();
    }

    // 2. สร้างปุ่มเปิดเมนูวาดเขียนใน .topbar-right
    var toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.id = 'slideDrawToggleBtn';
    toggleBtn.className = 'draw-toggle-btn';
    toggleBtn.title = 'เปิดเครื่องมือปากกา ยางลบ และสีสำหรับเขียนบนสไลด์';
    toggleBtn.innerHTML = ICON_PEN + '<span class="dt-label">วาดเขียน</span>';

    var themeBtn = document.getElementById('themeToggleBtn');
    if (themeBtn && themeBtn.parentNode === topbarRight) {
      topbarRight.insertBefore(toggleBtn, themeBtn.nextSibling);
    } else {
      topbarRight.insertBefore(toggleBtn, topbarRight.firstChild);
    }

    // 3. สร้างแถบเครื่องมือลอย (Floating Palette)
    var dock = document.createElement('div');
    dock.id = 'slideDrawDock';
    dock.className = 'slide-draw-dock';
    dock.setAttribute('role', 'toolbar');
    dock.setAttribute('aria-label', 'เครื่องมือวาดเขียนบนสไลด์');

    var colorHtml = COLORS.map(function (c) {
      var borderCls = c.hex === '#FFFFFF' ? ' is-white' : '';
      var activeCls = c.hex === state.color ? ' active' : '';
      return '<button type="button" class="draw-color-dot' + borderCls + activeCls + '" data-color="' + c.hex + '" title="' + c.name + '" style="background:' + c.hex + ';"></button>';
    }).join('');

    var sizeHtml = SIZES.map(function (s) {
      var activeCls = s.px === state.size ? ' active' : '';
      var dotPx = s.px === 3 ? 6 : (s.px === 6 ? 10 : 14);
      return '<button type="button" class="draw-size-btn' + activeCls + '" data-size="' + s.px + '" title="' + s.label + '"><span style="width:' + dotPx + 'px;height:' + dotPx + 'px;"></span></button>';
    }).join('');

    dock.innerHTML =
      '<div class="draw-dock-grip" id="slideDrawGrip" title="ลากเพื่อย้ายแถบเครื่องมือ">⋮⋮</div>' +
      '<div class="draw-dock-group">' +
        '<button type="button" class="draw-tool-btn" data-tool="pointer" title="โหมดเมาส์ (กดปุ่มบนสไลด์ได้)">' + ICON_POINTER + '<span>เมาส์</span></button>' +
        '<button type="button" class="draw-tool-btn active" data-tool="pen" title="ปากกา">' + ICON_PEN + '<span>ปากกา</span></button>' +
        '<button type="button" class="draw-tool-btn" data-tool="highlighter" title="ปากกาไฮไลต์">' + ICON_HIGHLIGHT + '<span>ไฮไลต์</span></button>' +
        '<button type="button" class="draw-tool-btn" data-tool="eraser" title="ยางลบ">' + ICON_ERASER + '<span>ยางลบ</span></button>' +
      '</div>' +
      '<span class="draw-dock-sep"></span>' +
      '<div class="draw-dock-colors" id="slideDrawColors">' + colorHtml + '</div>' +
      '<span class="draw-dock-sep"></span>' +
      '<div class="draw-dock-sizes" id="slideDrawSizes">' + sizeHtml + '</div>' +
      '<span class="draw-dock-sep"></span>' +
      '<div class="draw-dock-group">' +
        '<button type="button" class="draw-action-btn" id="slideDrawUndoBtn" title="ย้อนกลับ (Ctrl+Z)">' + ICON_UNDO + '</button>' +
        '<button type="button" class="draw-action-btn danger" id="slideDrawClearBtn" title="ล้างเส้นทั้งหมดในหน้านี้">' + ICON_TRASH + '</button>' +
        '<button type="button" class="draw-action-btn close" id="slideDrawCloseBtn" title="ปิดเมนูวาดเขียน (Esc)">' + ICON_CLOSE + '</button>' +
      '</div>';

    document.body.appendChild(dock);

    function updateCanvasMode() {
      var canDraw = state.open && state.tool !== 'pointer';
      canvas.classList.toggle('active', canDraw);
      canvas.classList.toggle('tool-eraser', canDraw && state.tool === 'eraser');
      canvas.classList.toggle('tool-highlighter', canDraw && state.tool === 'highlighter');
      dock.classList.toggle('open', state.open);
      toggleBtn.classList.toggle('active', state.open);
      toggleBtn.setAttribute('aria-pressed', state.open ? 'true' : 'false');

      var toolBtns = dock.querySelectorAll('.draw-tool-btn');
      for (var i = 0; i < toolBtns.length; i++) {
        toolBtns[i].classList.toggle('active', toolBtns[i].getAttribute('data-tool') === state.tool);
      }
      var colorBtns = dock.querySelectorAll('.draw-color-dot');
      for (var j = 0; j < colorBtns.length; j++) {
        colorBtns[j].classList.toggle('active', colorBtns[j].getAttribute('data-color') === state.color);
      }
      var sizeBtns = dock.querySelectorAll('.draw-size-btn');
      for (var k = 0; k < sizeBtns.length; k++) {
        sizeBtns[k].classList.toggle('active', parseInt(sizeBtns[k].getAttribute('data-size'), 10) === state.size);
      }
    }

    function updateActionStates() {
      var undoBtn = document.getElementById('slideDrawUndoBtn');
      var clearBtn = document.getElementById('slideDrawClearBtn');
      var count = getStrokes(state.slideIndex).length;
      if (undoBtn) undoBtn.disabled = count === 0;
      if (clearBtn) clearBtn.disabled = count === 0;
    }

    function toggleDock(forceOpen) {
      var next = typeof forceOpen === 'boolean' ? forceOpen : !state.open;
      state.open = next;
      if (state.open && state.tool === 'pointer') {
        state.tool = 'pen';
      }
      updateCanvasMode();
    }

    toggleBtn.addEventListener('click', function () { toggleDock(); });

    dock.addEventListener('click', function (e) {
      var toolBtn = e.target.closest('.draw-tool-btn');
      if (toolBtn) {
        state.tool = toolBtn.getAttribute('data-tool');
        updateCanvasMode();
        return;
      }
      var colorBtn = e.target.closest('.draw-color-dot');
      if (colorBtn) {
        state.color = colorBtn.getAttribute('data-color');
        if (state.tool === 'eraser' || state.tool === 'pointer') {
          state.tool = 'pen';
        }
        updateCanvasMode();
        return;
      }
      var sizeBtn = e.target.closest('.draw-size-btn');
      if (sizeBtn) {
        state.size = parseInt(sizeBtn.getAttribute('data-size'), 10) || 6;
        updateCanvasMode();
        return;
      }
    });

    document.getElementById('slideDrawUndoBtn').addEventListener('click', function () {
      var list = getStrokes(state.slideIndex);
      if (list.length > 0) {
        list.pop();
        redraw();
      }
    });

    document.getElementById('slideDrawClearBtn').addEventListener('click', function () {
      state.strokesBySlide[state.slideIndex] = [];
      redraw();
    });

    document.getElementById('slideDrawCloseBtn').addEventListener('click', function () {
      toggleDock(false);
    });

    // 4. ระบบวาดด้วยเมาส์ / นิ้ว / ปากกา Stylus (Pointer Events)
    canvas.addEventListener('pointerdown', function (e) {
      if (!state.open || state.tool === 'pointer') return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      state.drawing = true;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      var w = window.innerWidth || 1;
      var h = window.innerHeight || 1;
      state.currentStroke = {
        tool: state.tool,
        color: state.color,
        size: state.size,
        points: [{ x: e.clientX / w, y: e.clientY / h }]
      };
      redraw();
    });

    canvas.addEventListener('pointermove', function (e) {
      if (!state.drawing || !state.currentStroke) return;
      e.preventDefault();
      var w = window.innerWidth || 1;
      var h = window.innerHeight || 1;
      var nx = e.clientX / w;
      var ny = e.clientY / h;
      var pts = state.currentStroke.points;
      var prev = pts[pts.length - 1];
      var dx = (nx - prev.x) * w;
      var dy = (ny - prev.y) * h;
      if (dx * dx + dy * dy < 3) return;
      pts.push({ x: nx, y: ny });
      redraw();
    });

    function finishStroke(e) {
      if (!state.drawing) return;
      state.drawing = false;
      if (e && e.pointerId != null) {
        try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}
      }
      if (state.currentStroke && state.currentStroke.points.length > 0) {
        getStrokes(state.slideIndex).push(state.currentStroke);
      }
      state.currentStroke = null;
      redraw();
    }

    canvas.addEventListener('pointerup', finishStroke);
    canvas.addEventListener('pointercancel', finishStroke);

    // 5. ลากย้ายแถบเครื่องมือได้ตามใจชอบ
    var grip = document.getElementById('slideDrawGrip');
    var draggingDock = false;
    var dragOffsetX = 0;
    var dragOffsetY = 0;

    grip.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      draggingDock = true;
      var rect = dock.getBoundingClientRect();
      dock.style.left = rect.left + 'px';
      dock.style.top = rect.top + 'px';
      dock.style.bottom = 'auto';
      dock.style.transform = 'none';
      dragOffsetX = e.clientX - rect.left;
      dragOffsetY = e.clientY - rect.top;
      try { grip.setPointerCapture(e.pointerId); } catch (err) {}
    });

    grip.addEventListener('pointermove', function (e) {
      if (!draggingDock) return;
      var maxX = Math.max(8, window.innerWidth - dock.offsetWidth - 8);
      var maxY = Math.max(58, window.innerHeight - dock.offsetHeight - 8);
      var nx = Math.max(8, Math.min(maxX, e.clientX - dragOffsetX));
      var ny = Math.max(58, Math.min(maxY, e.clientY - dragOffsetY));
      dock.style.left = nx + 'px';
      dock.style.top = ny + 'px';
    });

    function stopDockDrag(e) {
      if (!draggingDock) return;
      draggingDock = false;
      if (e && e.pointerId != null) {
        try { grip.releasePointerCapture(e.pointerId); } catch (err) {}
      }
    }
    grip.addEventListener('pointerup', stopDockDrag);
    grip.addEventListener('pointercancel', stopDockDrag);

    // 6. ตรวจจับการเปลี่ยนสไลด์อัตโนมัติ (แยกภาพวาดแต่ละหน้า!)
    function syncActiveSlide() {
      var idx = getActiveSlideIndex();
      if (idx !== state.slideIndex) {
        state.slideIndex = idx;
        state.drawing = false;
        state.currentStroke = null;
        redraw();
      }
    }

    var slideNodes = document.querySelectorAll('.slide');
    if (window.MutationObserver && slideNodes.length > 0) {
      var mo = new MutationObserver(syncActiveSlide);
      for (var s = 0; s < slideNodes.length; s++) {
        mo.observe(slideNodes[s], { attributes: true, attributeFilter: ['class'] });
      }
    }

    // คีย์ลัด Ctrl+Z ย้อนกลับ และ Esc ปิดเมนูวาดเขียน
    window.addEventListener('keydown', function (e) {
      if (!state.open) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        var list = getStrokes(state.slideIndex);
        if (list.length > 0) {
          e.preventDefault();
          list.pop();
          redraw();
        }
      } else if (e.key === 'Escape') {
        toggleDock(false);
      }
    });

    window.addEventListener('resize', resizeCanvas);
    state.slideIndex = getActiveSlideIndex();
    resizeCanvas();
    updateCanvasMode();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSlideAnnotator);
  } else {
    initSlideAnnotator();
  }
})();
