// PixelCraft Image Editor
class ImageEditor {
    constructor() {
        this.canvas = document.getElementById('imageCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.processCanvas = document.getElementById('processCanvas');
        this.processCtx = this.processCanvas.getContext('2d');
        
        this.originalImage = null;
        this.currentImage = null;
        
        this.history = [];
        this.historyIndex = -1;
        this.maxHistory = 20;
        
        this.rotation = 0;
        this.flipH = 1;
        this.flipV = 1;
        
        this.cropMode = false;
        this.cropRect = null;
        this.cropRatio = null;
        
        this.adjustments = {
            brightness: 100,
            contrast: 100,
            saturation: 100,
            blur: 0,
            hue: 0,
            sepia: 0,
            grayscale: 0,
            invert: 0,
            opacity: 100
        };
        
        this.init();
    }
    
    init() {
        this.bindEvents();
        this.updateUI();
    }
    
    bindEvents() {
        // Upload
        document.getElementById('uploadBtn').addEventListener('click', () => {
            document.getElementById('fileInput').click();
        });
        
        document.getElementById('fileInput').addEventListener('change', (e) => {
            this.handleFile(e.target.files[0]);
        });
        
        const uploadArea = document.getElementById('uploadArea');
        uploadArea.addEventListener('click', () => {
            document.getElementById('fileInput').click();
        });
        
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('dragover');
        });
        
        uploadArea.addEventListener('dragleave', () => {
            uploadArea.classList.remove('dragover');
        });
        
        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
            const file = e.dataTransfer.files[0];
            if (file && file.type.startsWith('image/')) {
                this.handleFile(file);
            }
        });
        
        // Download
        document.getElementById('downloadBtn').addEventListener('click', () => {
            this.downloadImage();
        });
        
        // Tabs
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
                btn.classList.add('active');
                document.getElementById(btn.dataset.tab).classList.add('active');
            });
        });
        
        // Adjustments
        const adjustmentIds = ['brightness', 'contrast', 'saturation', 'blur', 'hue', 'sepia', 'grayscale', 'invert', 'opacity'];
        adjustmentIds.forEach(id => {
            const input = document.getElementById(id);
            input.addEventListener('input', () => {
                this.adjustments[id] = parseInt(input.value);
                this.updateValueDisplay(id);
                this.render();
            });
        });
        
        // Filters
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.applyFilter(btn.dataset.filter);
            });
        });
        
        // Transform
        document.getElementById('rotateLeft').addEventListener('click', () => this.rotate(-90));
        document.getElementById('rotateRight').addEventListener('click', () => this.rotate(90));
        document.getElementById('flipH').addEventListener('click', () => this.flip('horizontal'));
        document.getElementById('flipV').addEventListener('click', () => this.flip('vertical'));
        
        // Crop
        document.querySelectorAll('.crop-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.crop-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.startCrop(btn.dataset.ratio);
            });
        });
        
        document.getElementById('applyCrop').addEventListener('click', () => this.applyCrop());
        document.getElementById('cancelCrop').addEventListener('click', () => this.cancelCrop());
        
        // History
        document.getElementById('undoBtn').addEventListener('click', () => this.undo());
        document.getElementById('redoBtn').addEventListener('click', () => this.redo());
        document.getElementById('resetBtn').addEventListener('click', () => this.reset());
    }
    
    handleFile(file) {
        if (!file || !file.type.startsWith('image/')) return;
        
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                this.originalImage = img;
                this.currentImage = img;
                this.resetAdjustments();
                this.rotation = 0;
                this.flipH = 1;
                this.flipV = 1;
                this.history = [];
                this.historyIndex = -1;
                this.saveState();
                this.setupCanvas();
                this.render();
                this.showEditor();
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }
    
    setupCanvas() {
        const maxWidth = window.innerWidth - 360;
        const maxHeight = window.innerHeight - 140;
        
        let width = this.originalImage.width;
        let height = this.originalImage.height;
        
        const scale = Math.min(maxWidth / width, maxHeight / height, 1);
        width *= scale;
        height *= scale;
        
        this.canvas.width = width;
        this.canvas.height = height;
    }
    
    render() {
        if (!this.currentImage) return;
        
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.ctx.save();
        
        // Apply transformations
        const cx = this.canvas.width / 2;
        const cy = this.canvas.height / 2;
        
        this.ctx.translate(cx, cy);
        this.ctx.rotate((this.rotation * Math.PI) / 180);
        this.ctx.scale(this.flipH, this.flipV);
        
        // Apply filters
        const filters = this.getFilterString();
        this.ctx.filter = filters;
        
        // Draw image
        const img = this.currentImage;
        const scale = Math.min(
            this.canvas.width / img.width,
            this.canvas.height / img.height
        );
        const w = img.width * scale;
        const h = img.height * scale;
        
        this.ctx.drawImage(img, -w / 2, -h / 2, w, h);
        this.ctx.restore();
    }
    
    getFilterString() {
        const a = this.adjustments;
        return [
            `brightness(${a.brightness}%)`,
            `contrast(${a.contrast}%)`,
            `saturate(${a.saturation}%)`,
            `blur(${a.blur}px)`,
            `hue-rotate(${a.hue}deg)`,
            `sepia(${a.sepia}%)`,
            `grayscale(${a.grayscale}%)`,
            `invert(${a.invert}%)`,
            `opacity(${a.opacity}%)`
        ].join(' ');
    }
    
    updateValueDisplay(id) {
        const value = this.adjustments[id];
        const display = document.getElementById(id + 'Value');
        if (display) {
            if (id === 'blur') {
                display.textContent = value + 'px';
            } else if (id === 'hue') {
                display.textContent = value + '°';
            } else {
                display.textContent = value + '%';
            }
        }
    }
    
    applyFilter(filterName) {
        this.saveState();
        
        switch (filterName) {
            case 'none':
                this.resetAdjustments();
                break;
            case 'vintage':
                this.adjustments = { ...this.adjustments, sepia: 50, contrast: 120, brightness: 90, saturation: 80 };
                break;
            case 'warm':
                this.adjustments = { ...this.adjustments, sepia: 30, saturation: 140, hue: -10 };
                break;
            case 'cool':
                this.adjustments = { ...this.adjustments, hue: 180, saturation: 90, brightness: 105 };
                break;
            case 'dramatic':
                this.adjustments = { ...this.adjustments, contrast: 150, saturation: 130, brightness: 90 };
                break;
            case 'blackwhite':
                this.adjustments = { ...this.adjustments, grayscale: 100, contrast: 120 };
                break;
            case 'faded':
                this.adjustments = { ...this.adjustments, contrast: 80, brightness: 110, saturation: 70, sepia: 20 };
                break;
            case 'vivid':
                this.adjustments = { ...this.adjustments, saturation: 180, contrast: 110, brightness: 105 };
                break;
        }
        
        this.updateAllSliders();
        this.render();
    }
    
    updateAllSliders() {
        Object.keys(this.adjustments).forEach(key => {
            const input = document.getElementById(key);
            if (input) {
                input.value = this.adjustments[key];
                this.updateValueDisplay(key);
            }
        });
    }
    
    rotate(degrees) {
        this.saveState();
        this.rotation = (this.rotation + degrees) % 360;
        this.render();
    }
    
    flip(direction) {
        this.saveState();
        if (direction === 'horizontal') {
            this.flipH *= -1;
        } else {
            this.flipV *= -1;
        }
        this.render();
    }
    
    startCrop(ratio) {
        this.cropMode = true;
        this.cropRatio = ratio === 'free' ? null : ratio;
        document.getElementById('cropControls').classList.remove('hidden');
        this.createCropOverlay();
    }
    
    createCropOverlay() {
        const container = document.querySelector('.canvas-container');
        const existing = document.querySelector('.crop-overlay');
        if (existing) existing.remove();
        
        const overlay = document.createElement('div');
        overlay.className = 'crop-overlay';
        
        const rect = this.canvas.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();
        
        let width = rect.width * 0.8;
        let height = rect.height * 0.8;
        
        if (this.cropRatio) {
            const [w, h] = this.cropRatio.split(':').map(Number);
            const ratio = w / h;
            if (width / height > ratio) {
                width = height * ratio;
            } else {
                height = width / ratio;
            }
        }
        
        overlay.style.width = width + 'px';
        overlay.style.height = height + 'px';
        overlay.style.left = (rect.left - containerRect.left + (rect.width - width) / 2) + 'px';
        overlay.style.top = (rect.top - containerRect.top + (rect.height - height) / 2) + 'px';
        
        ['nw', 'ne', 'sw', 'se'].forEach(pos => {
            const handle = document.createElement('div');
            handle.className = `crop-handle ${pos}`;
            overlay.appendChild(handle);
        });
        
        this.makeDraggable(overlay);
        container.appendChild(overlay);
        this.cropRect = overlay;
    }
    
    makeDraggable(element) {
        let isDragging = false;
        let startX, startY, startLeft, startTop;
        
        element.addEventListener('mousedown', (e) => {
            if (e.target.classList.contains('crop-handle')) return;
            isDragging = true;
            startX = e.clientX;
            startY = e.clientY;
            startLeft = element.offsetLeft;
            startTop = element.offsetTop;
        });
        
        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            const container = document.querySelector('.canvas-container');
            const canvas = document.getElementById('imageCanvas');
            const canvasRect = canvas.getBoundingClientRect();
            const containerRect = container.getBoundingClientRect();
            
            let newLeft = startLeft + (e.clientX - startX);
            let newTop = startTop + (e.clientY - startY);
            
            const maxLeft = canvasRect.left - containerRect.left + canvasRect.width - element.offsetWidth;
            const maxTop = canvasRect.top - containerRect.top + canvasRect.height - element.offsetHeight;
            
            newLeft = Math.max(canvasRect.left - containerRect.left, Math.min(newLeft, maxLeft));
            newTop = Math.max(canvasRect.top - containerRect.top, Math.min(newTop, maxTop));
            
            element.style.left = newLeft + 'px';
            element.style.top = newTop + 'px';
        });
        
        document.addEventListener('mouseup', () => {
            isDragging = false;
        });
    }
    
    applyCrop() {
        if (!this.cropRect) return;
        
        this.saveState();
        
        const rect = this.cropRect.getBoundingClientRect();
        const canvasRect = this.canvas.getBoundingClientRect();
        
        const scaleX = this.canvas.width / canvasRect.width;
        const scaleY = this.canvas.height / canvasRect.height;
        
        const x = (rect.left - canvasRect.left) * scaleX;
        const y = (rect.top - canvasRect.top) * scaleY;
        const width = rect.width * scaleX;
        const height = rect.height * scaleY;
        
        this.processCanvas.width = width;
        this.processCanvas.height = height;
        this.processCtx.drawImage(this.canvas, x, y, width, height, 0, 0, width, height);
        
        const img = new Image();
        img.onload = () => {
            this.currentImage = img;
            this.canvas.width = width;
            this.canvas.height = height;
            this.render();
            this.cancelCrop();
        };
        img.src = this.processCanvas.toDataURL();
    }
    
    cancelCrop() {
        this.cropMode = false;
        this.cropRatio = null;
        document.getElementById('cropControls').classList.add('hidden');
        document.querySelectorAll('.crop-btn').forEach(b => b.classList.remove('active'));
        if (this.cropRect) {
            this.cropRect.remove();
            this.cropRect = null;
        }
    }
    
    saveState() {
        const state = {
            adjustments: { ...this.adjustments },
            rotation: this.rotation,
            flipH: this.flipH,
            flipV: this.flipV,
            imageSrc: this.canvas.toDataURL()
        };
        
        if (this.historyIndex < this.history.length - 1) {
            this.history = this.history.slice(0, this.historyIndex + 1);
        }
        
        this.history.push(state);
        if (this.history.length > this.maxHistory) {
            this.history.shift();
        }
        
        this.historyIndex = this.history.length - 1;
        this.updateHistoryButtons();
    }
    
    undo() {
        if (this.historyIndex > 0) {
            this.historyIndex--;
            this.restoreState(this.history[this.historyIndex]);
        }
    }
    
    redo() {
        if (this.historyIndex < this.history.length - 1) {
            this.historyIndex++;
            this.restoreState(this.history[this.historyIndex]);
        }
    }
    
    restoreState(state) {
        this.adjustments = { ...state.adjustments };
        this.rotation = state.rotation;
        this.flipH = state.flipH;
        this.flipV = state.flipV;
        
        this.updateAllSliders();
        
        const img = new Image();
        img.onload = () => {
            this.currentImage = img;
            this.canvas.width = img.width;
            this.canvas.height = img.height;
            this.render();
        };
        img.src = state.imageSrc;
        
        this.updateHistoryButtons();
    }
    
    updateHistoryButtons() {
        document.getElementById('undoBtn').disabled = this.historyIndex <= 0;
        document.getElementById('redoBtn').disabled = this.historyIndex >= this.history.length - 1;
    }
    
    reset() {
        if (!this.originalImage) return;
        this.saveState();
        this.currentImage = this.originalImage;
        this.rotation = 0;
        this.flipH = 1;
        this.flipV = 1;
        this.resetAdjustments();
        this.setupCanvas();
        this.render();
    }
    
    resetAdjustments() {
        this.adjustments = {
            brightness: 100,
            contrast: 100,
            saturation: 100,
            blur: 0,
            hue: 0,
            sepia: 0,
            grayscale: 0,
            invert: 0,
            opacity: 100
        };
        this.updateAllSliders();
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    }
    
    showEditor() {
        document.getElementById('uploadArea').classList.add('hidden');
        document.getElementById('editorArea').classList.remove('hidden');
        document.getElementById('downloadBtn').disabled = false;
    }
    
    downloadImage() {
        const link = document.createElement('a');
        link.download = 'pixelcraft-edited.png';
        link.href = this.canvas.toDataURL('image/png');
        link.click();
    }
    
    updateUI() {
        // Initial UI state
        document.getElementById('downloadBtn').disabled = true;
    }
}

// Initialize
const editor = new ImageEditor();

