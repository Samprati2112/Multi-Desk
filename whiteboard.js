(() => {
  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d');
  const colorPicker = document.getElementById('colorPicker');
  const sizeSlider = document.getElementById('sizeSlider');
  const sizeLabel = document.getElementById('sizeLabel');
  const shapesBtn = document.getElementById('shapesBtn');
  const shapesMenu = document.getElementById('shapesMenu');
  const undoBtn = document.getElementById('undoBtn');
  const redoBtn = document.getElementById('redoBtn');
  const clearBtn = document.getElementById('clearBtn');

  let tool = 'pen';
  let strokeColor = '#000000';
  let lineWidth = 2;
  let eraserSize = 14;
  let drawing = false;
  let startX, startY;
  let history = [];
  let step = -1;
  let currentShape = null;
  let savedCanvas = null;
  let isDrawingShape = false;

  // Set up drawing defaults and keep the first undo snapshot.
  function initCanvas() {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = lineWidth;
    pushHistory();
  }

  // Undo/redo history management.
  function pushHistory() {
    history = history.slice(0, step + 1);
    history.push(canvas.toDataURL());
    step = history.length - 1;
  }

  function restoreFromDataURL(url) {
    const img = new Image();
    img.onload = () => ctx.drawImage(img, 0, 0);
    img.src = url;
  }

  undoBtn.addEventListener('click', () => {
    if (step > 0) restoreFromDataURL(history[--step]);
  });
  redoBtn.addEventListener('click', () => {
    if (step < history.length - 1) restoreFromDataURL(history[++step]);
  });
  clearBtn.addEventListener('click', () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pushHistory();
  });

  // Brush color and size controls.
  colorPicker.addEventListener('input', (e) => strokeColor = e.target.value);
  sizeSlider.addEventListener('input', (e) => {
    const v = parseInt(e.target.value, 10);
    sizeLabel.textContent = v;
    if (tool === 'eraser') eraserSize = v;
    else lineWidth = v;
    ctx.lineWidth = v;
  });

  // Switch between drawing tools.
  document.querySelectorAll('.tool-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('text-blue-400'));
      btn.classList.add('text-blue-400');
      tool = btn.id;
    });
  });

  // Toggle the shape picker popover.
  shapesBtn.addEventListener('click', () => {
    const expanded = shapesMenu.classList.contains('scale-100');
    shapesMenu.classList.toggle('opacity-0', expanded);
    shapesMenu.classList.toggle('scale-0', expanded);
    shapesMenu.classList.toggle('opacity-100', !expanded);
    shapesMenu.classList.toggle('scale-100', !expanded);
  });

  document.querySelectorAll('.shape-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      currentShape = btn.dataset.shape;
      tool = 'shape';
      shapesMenu.classList.add('opacity-0', 'scale-0');
      shapesMenu.classList.remove('opacity-100', 'scale-100');
    });
  });

  // Core pointer interactions.
  canvas.addEventListener('pointerdown', (e) => {
    const { offsetX, offsetY } = e;
    drawing = true;
    startX = offsetX;
    startY = offsetY;
    savedCanvas = ctx.getImageData(0, 0, canvas.width, canvas.height);
    ctx.beginPath();

    if (tool === 'pen') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lineWidth;
      ctx.moveTo(offsetX, offsetY);
    } else if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = eraserSize;
      ctx.moveTo(offsetX, offsetY);
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    const { offsetX, offsetY } = e;

    if (tool === 'pen' || tool === 'eraser') {
      ctx.lineTo(offsetX, offsetY);
      ctx.stroke();
    } else if (tool === 'shape') {
      ctx.putImageData(savedCanvas, 0, 0);
      ctx.setLineDash([6]);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2;
      drawShape(currentShape, startX, startY, offsetX, offsetY);
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    if (!drawing) return;
    drawing = false;

    if (tool === 'shape') {
      ctx.putImageData(savedCanvas, 0, 0);
      ctx.setLineDash([]);
      drawShape(currentShape, startX, startY, e.offsetX, e.offsetY);
    }
    pushHistory();
  });

  // Draw the selected shape preview/final output.
  function drawShape(shape, x1, y1, x2, y2) {
    const w = x2 - x1, h = y2 - y1;
    ctx.beginPath();
    switch (shape) {
      case 'rect': ctx.rect(x1, y1, w, h); break;
      case 'square': {
        const side = Math.min(Math.abs(w), Math.abs(h));
        ctx.rect(x1, y1, side * Math.sign(w), side * Math.sign(h));
      } break;
      case 'circle': {
        const r = Math.sqrt(w * w + h * h) / 2;
        ctx.arc(x1 + w / 2, y1 + h / 2, r, 0, 2 * Math.PI);
      } break;
      case 'ellipse': ctx.ellipse(x1 + w / 2, y1 + h / 2, Math.abs(w / 2), Math.abs(h / 2), 0, 0, 2 * Math.PI); break;
      case 'triangle': ctx.moveTo(x1, y2); ctx.lineTo((x1 + x2) / 2, y1); ctx.lineTo(x2, y2); ctx.closePath(); break;
      case 'diamond': ctx.moveTo((x1 + x2) / 2, y1); ctx.lineTo(x2, (y1 + y2) / 2); ctx.lineTo((x1 + x2) / 2, y2); ctx.lineTo(x1, (y1 + y2) / 2); ctx.closePath(); break;
      case 'arrow': ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); const angle = Math.atan2(y2 - y1, x2 - x1); const len = 10; ctx.lineTo(x2 - len * Math.cos(angle - Math.PI / 6), y2 - len * Math.sin(angle - Math.PI / 6)); ctx.moveTo(x2, y2); ctx.lineTo(x2 - len * Math.cos(angle + Math.PI / 6), y2 - len * Math.sin(angle + Math.PI / 6)); break;
      case 'line': ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); break;
    }
    ctx.stroke();
  }

  // Text placement mode.
  canvas.addEventListener('click', (e) => {
    if (tool !== 'addText') return;
    const rect = canvas.getBoundingClientRect();
    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = 'Type...';
    input.style.position = 'absolute';
    input.style.left = `${rect.left + e.offsetX}px`;
    input.style.top = `${rect.top + e.offsetY}px`;
    input.style.fontSize = `${lineWidth + 14}px`;
    input.style.color = strokeColor;
    input.style.border = 'none';
    input.style.background = 'transparent';
    input.style.outline = 'none';
    input.style.zIndex = 9999;
    document.body.appendChild(input);
    input.focus();

    input.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ctx.fillStyle = strokeColor;
        ctx.font = `${lineWidth + 14}px Arial`;
        ctx.fillText(input.value, e.offsetX, e.offsetY);
        document.body.removeChild(input);
        pushHistory();
      } else if (ev.key === 'Escape') {
        document.body.removeChild(input);
      }
    });
  });

  initCanvas();
})();
