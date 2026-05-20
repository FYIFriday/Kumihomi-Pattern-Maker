// Application state
const state = {
    strandCount: 16,
    rowCount: 32,
    strandColors: [],
    autoPasture: [],
    personalPasture: [],
    currentPickerCell: null,
    currentColor: { r: 255, g: 0, b: 0 }
};

// Constants
const DEFAULT_COLOR = '#E5E5E5';
const CELL_SIZE = 20;
const CELL_SKEW = -15;

// Initialize application
function init() {
    loadFromLocalStorage();
    initializeStrandColors();
    initializeColorWheel();
    initializePastures();
    renderSetupRows();
    renderPattern();
    renderPlacementRing();
    attachEventListeners();

    // Check for eyedropper support
    if (window.EyeDropper) {
        document.getElementById('eyedropper-btn').classList.remove('hidden');
    }

    // Auto-open first cell
    setTimeout(() => openColorPicker(0), 100);
}

// Initialize strand colors with default color
function initializeStrandColors() {
    state.strandColors = new Array(state.strandCount).fill(DEFAULT_COLOR);
}

// Core braid math: Z-spiral kongoh gumi
function getCellColor(row, col) {
    const n = state.strandCount;
    const strandIndex = (col + row) % n;
    return state.strandColors[strandIndex];
}

// Render setup rows (2 rows: top half and bottom half of disk)
function renderSetupRows() {
    const container = document.getElementById('setup-rows');
    container.innerHTML = '';

    const halfCount = state.strandCount / 2;

    // Row 1: strands 0 to N/2 - 1
    const row1 = document.createElement('div');
    row1.className = 'setup-row';
    for (let i = 0; i < halfCount; i++) {
        const cell = createSetupCell(i);
        row1.appendChild(cell);
    }
    container.appendChild(row1);

    // Row 2: strands N/2 to N - 1
    const row2 = document.createElement('div');
    row2.className = 'setup-row';
    for (let i = halfCount; i < state.strandCount; i++) {
        const cell = createSetupCell(i);
        row2.appendChild(cell);
    }
    container.appendChild(row2);
}

// Create a setup cell
function createSetupCell(strandIndex) {
    const cell = document.createElement('div');
    cell.className = 'setup-cell';
    cell.style.backgroundColor = state.strandColors[strandIndex];
    cell.dataset.strandIndex = strandIndex;
    cell.addEventListener('click', () => openColorPicker(strandIndex));
    return cell;
}

// Render the pattern using SVG with parallelogram cells
function renderPattern() {
    const svg = document.getElementById('pattern-svg');
    svg.innerHTML = '';

    const width = state.strandCount * CELL_SIZE;
    const height = state.rowCount * CELL_SIZE;

    svg.setAttribute('width', width);
    svg.setAttribute('height', height);
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);

    for (let row = 0; row < state.rowCount; row++) {
        for (let col = 0; col < state.strandCount; col++) {
            const color = getCellColor(row, col);
            const cell = createPatternCell(row, col, color);
            svg.appendChild(cell);
        }
    }
}

// Create a parallelogram pattern cell
function createPatternCell(row, col, color) {
    const x = col * CELL_SIZE;
    const y = row * CELL_SIZE;

    // Create parallelogram using polygon
    // Skew creates the diagonal effect
    const skewOffset = Math.tan(CELL_SKEW * Math.PI / 180) * CELL_SIZE;

    const points = [
        [x + skewOffset, y],
        [x + CELL_SIZE + skewOffset, y],
        [x + CELL_SIZE, y + CELL_SIZE],
        [x, y + CELL_SIZE]
    ].map(p => p.join(',')).join(' ');

    const polygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    polygon.setAttribute('points', points);
    polygon.setAttribute('fill', color);
    polygon.setAttribute('stroke', '#fff');
    polygon.setAttribute('stroke-width', '0.5');

    return polygon;
}

// Render placement ring
function renderPlacementRing() {
    const svg = document.getElementById('placement-ring');
    svg.innerHTML = '';

    const centerX = 100;
    const centerY = 100;
    const radius = 80;

    const angleStep = (2 * Math.PI) / state.strandCount;

    for (let i = 0; i < state.strandCount; i++) {
        const startAngle = i * angleStep - Math.PI / 2; // Start at 12 o'clock
        const endAngle = (i + 1) * angleStep - Math.PI / 2;

        const x1 = centerX + radius * Math.cos(startAngle);
        const y1 = centerY + radius * Math.sin(startAngle);
        const x2 = centerX + radius * Math.cos(endAngle);
        const y2 = centerY + radius * Math.sin(endAngle);

        const largeArcFlag = angleStep > Math.PI ? 1 : 0;

        const pathData = [
            `M ${centerX} ${centerY}`,
            `L ${x1} ${y1}`,
            `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2}`,
            'Z'
        ].join(' ');

        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', pathData);
        path.setAttribute('fill', state.strandColors[i]);
        path.setAttribute('stroke', '#fff');
        path.setAttribute('stroke-width', '2');

        svg.appendChild(path);
    }
}

// Color picker: Initialize color wheel
function initializeColorWheel() {
    const canvas = document.getElementById('color-wheel');
    const ctx = canvas.getContext('2d');
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = canvas.width / 2;

    // Draw HSL color wheel
    for (let angle = 0; angle < 360; angle++) {
        const startAngle = (angle - 90) * Math.PI / 180;
        const endAngle = (angle + 1 - 90) * Math.PI / 180;

        for (let r = 0; r < radius; r++) {
            const saturation = r / radius;
            const hue = angle;
            const lightness = 0.5;

            ctx.fillStyle = `hsl(${hue}, ${saturation * 100}%, ${lightness * 100}%)`;
            ctx.beginPath();
            ctx.arc(centerX, centerY, r, startAngle, endAngle);
            ctx.lineTo(centerX, centerY);
            ctx.fill();
        }
    }

    // Add click handler
    canvas.addEventListener('click', handleWheelClick);
}

// Handle color wheel click
function handleWheelClick(e) {
    const canvas = document.getElementById('color-wheel');
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const dx = x - centerX;
    const dy = y - centerY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const radius = canvas.width / 2;

    if (distance <= radius) {
        const angle = Math.atan2(dy, dx) * 180 / Math.PI + 90;
        const hue = (angle + 360) % 360;
        const saturation = distance / radius;
        const lightness = 0.5;

        const color = hslToRgb(hue, saturation, lightness);
        updateCurrentColor(color);

        // Update cursor position
        const cursor = document.getElementById('wheel-cursor');
        cursor.style.left = x + 'px';
        cursor.style.top = y + 'px';
    }
}

// Convert HSL to RGB
function hslToRgb(h, s, l) {
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs((h / 60) % 2 - 1));
    const m = l - c / 2;

    let r, g, b;

    if (h < 60) { r = c; g = x; b = 0; }
    else if (h < 120) { r = x; g = c; b = 0; }
    else if (h < 180) { r = 0; g = c; b = x; }
    else if (h < 240) { r = 0; g = x; b = c; }
    else if (h < 300) { r = x; g = 0; b = c; }
    else { r = c; g = 0; b = x; }

    return {
        r: Math.round((r + m) * 255),
        g: Math.round((g + m) * 255),
        b: Math.round((b + m) * 255)
    };
}

// Update current color and UI
function updateCurrentColor(color) {
    state.currentColor = color;

    const hex = rgbToHex(color.r, color.g, color.b);
    document.getElementById('color-preview').style.backgroundColor = hex;
    document.getElementById('hex-input').value = hex;
    document.getElementById('r-input').value = color.r;
    document.getElementById('g-input').value = color.g;
    document.getElementById('b-input').value = color.b;
}

// RGB to Hex
function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(x => {
        const hex = x.toString(16);
        return hex.length === 1 ? '0' + hex : hex;
    }).join('').toUpperCase();
}

// Hex to RGB
function hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
    } : null;
}

// Open color picker for a strand
function openColorPicker(strandIndex) {
    state.currentPickerCell = strandIndex;

    // Set current color to the strand's current color
    const currentHex = state.strandColors[strandIndex];
    if (currentHex !== DEFAULT_COLOR) {
        const rgb = hexToRgb(currentHex);
        if (rgb) {
            updateCurrentColor(rgb);
        }
    } else {
        updateCurrentColor({ r: 255, g: 0, b: 0 });
    }

    // Show modal
    document.getElementById('color-picker-modal').classList.remove('hidden');

    // Highlight active setup cell
    document.querySelectorAll('.setup-cell').forEach(cell => {
        cell.classList.remove('active');
    });
    const activeCell = document.querySelector(`[data-strand-index="${strandIndex}"]`);
    if (activeCell) {
        activeCell.classList.add('active');
    }
}

// Close color picker
function closeColorPicker() {
    document.getElementById('color-picker-modal').classList.add('hidden');
    state.currentPickerCell = null;

    // Remove active state from setup cells
    document.querySelectorAll('.setup-cell').forEach(cell => {
        cell.classList.remove('active');
    });
}

// Confirm color selection
function confirmColor() {
    if (state.currentPickerCell === null) return;

    const hex = rgbToHex(state.currentColor.r, state.currentColor.g, state.currentColor.b);

    // Update strand color
    state.strandColors[state.currentPickerCell] = hex;

    // Add to auto-pasture
    addToAutoPasture(hex);

    // Save to localStorage
    saveToLocalStorage();

    // Re-render
    renderSetupRows();
    renderPattern();
    renderPlacementRing();

    // Auto-advance to next cell
    const nextIndex = state.currentPickerCell + 1;
    if (nextIndex < state.strandCount) {
        openColorPicker(nextIndex);
    } else {
        closeColorPicker();
    }
}

// Initialize pastures
function initializePastures() {
    renderAutoPasture();
    renderPersonalPasture();
}

// Render auto-pasture (LRU, 100 cells)
function renderAutoPasture() {
    const container = document.getElementById('auto-pasture');
    container.innerHTML = '';

    for (let i = 0; i < 100; i++) {
        const cell = document.createElement('div');
        cell.className = 'pasture-cell';

        if (i < state.autoPasture.length) {
            const color = state.autoPasture[i];
            cell.style.backgroundColor = color;
            cell.addEventListener('click', () => selectPastureColor(color));

            // Add "+" button to add to personal pasture
            const addBtn = document.createElement('button');
            addBtn.className = 'add-btn';
            addBtn.textContent = '+';
            addBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                addToPersonalPasture(color);
            });
            cell.appendChild(addBtn);
        } else {
            cell.classList.add('empty');
        }

        container.appendChild(cell);
    }
}

// Render personal pasture (20 cells)
function renderPersonalPasture() {
    const container = document.getElementById('personal-pasture');
    container.innerHTML = '';

    for (let i = 0; i < 20; i++) {
        const cell = document.createElement('div');
        cell.className = 'pasture-cell';

        if (i < state.personalPasture.length) {
            const color = state.personalPasture[i];
            cell.style.backgroundColor = color;
            cell.addEventListener('click', () => selectPastureColor(color));

            // Add "×" button to remove
            const removeBtn = document.createElement('button');
            removeBtn.className = 'remove-btn';
            removeBtn.textContent = '×';
            removeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                removeFromPersonalPasture(i);
            });
            cell.appendChild(removeBtn);
        } else {
            cell.classList.add('empty');
        }

        container.appendChild(cell);
    }
}

// Select color from pasture
function selectPastureColor(color) {
    const rgb = hexToRgb(color);
    if (rgb) {
        updateCurrentColor(rgb);
    }
}

// Add color to auto-pasture (LRU)
function addToAutoPasture(color) {
    // Remove if already exists (to move to front)
    state.autoPasture = state.autoPasture.filter(c => c !== color);

    // Add to front
    state.autoPasture.unshift(color);

    // Limit to 100
    if (state.autoPasture.length > 100) {
        state.autoPasture = state.autoPasture.slice(0, 100);
    }

    renderAutoPasture();
    saveToLocalStorage();
}

// Add color to personal pasture
function addToPersonalPasture(color) {
    // Check if already exists
    if (state.personalPasture.includes(color)) {
        return;
    }

    // Check capacity
    if (state.personalPasture.length >= 20) {
        showToast('Personal palette full — remove a color first');
        return;
    }

    state.personalPasture.push(color);
    renderPersonalPasture();
    saveToLocalStorage();
}

// Remove color from personal pasture
function removeFromPersonalPasture(index) {
    state.personalPasture.splice(index, 1);
    renderPersonalPasture();
    saveToLocalStorage();
}

// Show toast notification
function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// Save state to localStorage
function saveToLocalStorage() {
    try {
        localStorage.setItem('kumihimo.autoPasture', JSON.stringify(state.autoPasture));
        localStorage.setItem('kumihimo.personalPasture', JSON.stringify(state.personalPasture));
        localStorage.setItem('kumihimo.rowCount', state.rowCount.toString());
    } catch (e) {
        console.warn('Failed to save to localStorage:', e);
    }
}

// Load state from localStorage
function loadFromLocalStorage() {
    try {
        const autoPasture = localStorage.getItem('kumihimo.autoPasture');
        if (autoPasture) {
            state.autoPasture = JSON.parse(autoPasture);
        }

        const personalPasture = localStorage.getItem('kumihimo.personalPasture');
        if (personalPasture) {
            state.personalPasture = JSON.parse(personalPasture);
        }

        const rowCount = localStorage.getItem('kumihimo.rowCount');
        if (rowCount) {
            state.rowCount = parseInt(rowCount, 10);
            document.getElementById('row-count').value = state.rowCount;
        }
    } catch (e) {
        console.warn('Failed to load from localStorage:', e);
    }
}

// Export as PNG
function exportAsPNG() {
    const exportRowCount = 32; // Always export 32 rows
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const scale = 2; // 2x for retina

    const width = state.strandCount * CELL_SIZE;
    const height = exportRowCount * CELL_SIZE;

    canvas.width = width * scale;
    canvas.height = height * scale;
    ctx.scale(scale, scale);

    // Draw pattern
    for (let row = 0; row < exportRowCount; row++) {
        for (let col = 0; col < state.strandCount; col++) {
            const color = getCellColor(row, col);
            const x = col * CELL_SIZE;
            const y = row * CELL_SIZE;

            // Draw parallelogram
            const skewOffset = Math.tan(CELL_SKEW * Math.PI / 180) * CELL_SIZE;

            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.moveTo(x + skewOffset, y);
            ctx.lineTo(x + CELL_SIZE + skewOffset, y);
            ctx.lineTo(x + CELL_SIZE, y + CELL_SIZE);
            ctx.lineTo(x, y + CELL_SIZE);
            ctx.closePath();
            ctx.fill();

            // Draw border
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 0.5;
            ctx.stroke();
        }
    }

    // Download
    canvas.toBlob(blob => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `kumihimo-${state.strandCount}strand-${Date.now()}.png`;
        a.click();
        URL.revokeObjectURL(url);
    });
}

// Export as SVG
function exportAsSVG() {
    const exportRowCount = 32; // Always export 32 rows
    const width = state.strandCount * CELL_SIZE;
    const height = exportRowCount * CELL_SIZE;

    let svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`;

    for (let row = 0; row < exportRowCount; row++) {
        for (let col = 0; col < state.strandCount; col++) {
            const color = getCellColor(row, col);
            const x = col * CELL_SIZE;
            const y = row * CELL_SIZE;

            const skewOffset = Math.tan(CELL_SKEW * Math.PI / 180) * CELL_SIZE;

            const points = [
                [x + skewOffset, y],
                [x + CELL_SIZE + skewOffset, y],
                [x + CELL_SIZE, y + CELL_SIZE],
                [x, y + CELL_SIZE]
            ].map(p => p.join(',')).join(' ');

            svgContent += `<polygon points="${points}" fill="${color}" stroke="#fff" stroke-width="0.5"/>`;
        }
    }

    svgContent += '</svg>';

    // Download
    const blob = new Blob([svgContent], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kumihimo-${state.strandCount}strand-${Date.now()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
}

// Attach event listeners
function attachEventListeners() {
    // Strand count selector
    document.getElementById('strand-count').addEventListener('change', (e) => {
        state.strandCount = parseInt(e.target.value, 10);
        initializeStrandColors();
        renderSetupRows();
        renderPattern();
        renderPlacementRing();
    });

    // Row count input
    document.getElementById('row-count').addEventListener('change', (e) => {
        state.rowCount = parseInt(e.target.value, 10);
        renderPattern();
        saveToLocalStorage();
    });

    // Color picker inputs
    document.getElementById('hex-input').addEventListener('input', (e) => {
        const hex = e.target.value;
        const rgb = hexToRgb(hex);
        if (rgb) {
            updateCurrentColor(rgb);
        }
    });

    ['r-input', 'g-input', 'b-input'].forEach(id => {
        document.getElementById(id).addEventListener('input', () => {
            const r = parseInt(document.getElementById('r-input').value, 10) || 0;
            const g = parseInt(document.getElementById('g-input').value, 10) || 0;
            const b = parseInt(document.getElementById('b-input').value, 10) || 0;
            updateCurrentColor({ r, g, b });
        });
    });

    // Eyedropper
    document.getElementById('eyedropper-btn').addEventListener('click', async () => {
        if (window.EyeDropper) {
            try {
                const eyeDropper = new EyeDropper();
                const result = await eyeDropper.open();
                const rgb = hexToRgb(result.sRGBHex);
                if (rgb) {
                    updateCurrentColor(rgb);
                }
            } catch (e) {
                console.warn('Eyedropper cancelled or failed:', e);
            }
        }
    });

    // Color picker actions
    document.getElementById('picker-confirm').addEventListener('click', confirmColor);
    document.getElementById('picker-cancel').addEventListener('click', closeColorPicker);

    // Export buttons
    document.getElementById('export-png').addEventListener('click', exportAsPNG);
    document.getElementById('export-svg').addEventListener('click', exportAsSVG);

    // Close modal on background click
    document.getElementById('color-picker-modal').addEventListener('click', (e) => {
        if (e.target.id === 'color-picker-modal') {
            closeColorPicker();
        }
    });
}

// Start the app
document.addEventListener('DOMContentLoaded', init);
