// =============================================
// Configuración inicial del sistema de coordenadas
// =============================================

// Tamaño base de cada unidad (pixeles por unidad en el canvas)
const DEFAULT_SCALE = 20;
const DEFAULT_OFFSET_X = 50;
const DEFAULT_OFFSET_Y = 550;

// Variables que se actualizarán según el rango de puntos ingresado
let SCALE = DEFAULT_SCALE;
let OFFSET_X = DEFAULT_OFFSET_X;
let OFFSET_Y = DEFAULT_OFFSET_Y;

// Referencias al canvas y su contexto 2D
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

// IDs de los campos de entrada de coordenadas
const inputIds = ["x1", "y1", "x2", "y2", "x3", "y3"];

// Dibuja un punto pequeño en el canvas
function drawPoint(ctx, x, y, size) {
    // ctx representa el canvas, x e y son las coordenadas del punto y size su tamaño
    ctx.fillRect(x - size/2, y - size/2, size, size);
}

// Convierte coordenadas de punto a coordenadas cartesiana (eje y invertido del canvas)
function canvasToCartesiana(p1, height) {
    // p1 es un array de 2 elementos x, y respectivamente y height el alto del canvas
    return [p1[0], height - p1[1]];
}

// Dibuja una línea usando el algoritmo DDA (incremento proporcional)
function drawDDA(x1, y1, x2, y2, lineWidth) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const steps = Math.max(Math.abs(dx), Math.abs(dy));

    if (steps === 0) {
        ctx.beginPath();
        ctx.arc(x1 * SCALE + OFFSET_X, OFFSET_Y - y1 * SCALE, lineWidth / 2, 0, 2 * Math.PI);
        ctx.fill();
        return;
    }

    const xInc = dx / steps;
    const yInc = dy / steps;

    ctx.beginPath();
    ctx.moveTo(x1 * SCALE + OFFSET_X, OFFSET_Y - y1 * SCALE);

    for (let i = 0; i <= steps; i++) {
        const x = x1 + i * xInc;
        const y = y1 + i * yInc;
        ctx.lineTo(Math.round(x * SCALE + OFFSET_X), Math.round(OFFSET_Y - y * SCALE));
    }

    ctx.stroke();
}

// Dibuja una línea usando el algoritmo de Bresenham (pasos enteros)
function drawBresenham(x1, y1, x2, y2, lineWidth) {
    const dx = Math.abs(x2 - x1);
    const dy = Math.abs(y2 - y1);
    const sx = x1 < x2 ? 1 : -1;
    const sy = y1 < y2 ? 1 : -1;

    let err = dx - dy;
    let x = x1;
    let y = y1;

    ctx.beginPath();
    ctx.moveTo(x * SCALE + OFFSET_X, OFFSET_Y - y * SCALE);

    while (true) {
        ctx.lineTo(x * SCALE + OFFSET_X, OFFSET_Y - y * SCALE);

        if (x === x2 && y === y2) break;

        const e2 = 2 * err;
        if (e2 > -dy) {
            err -= dy;
            x += sx;
        }
        if (e2 < dx) {
            err += dx;
            y += sy;
        }
    }

    ctx.stroke();
}

// Función wrapper que unifica la llamada a DDA o Bresenham y configura el contexto
function drawLine(x1, y1, x2, y2, size, method) {
    // Configuración común del contexto antes de dibujar cada línea
    ctx.strokeStyle = "green";
    ctx.lineWidth = size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Llamado a la función específica según el método seleccionado
    if (method === "dda") {
        drawDDA(x1, y1, x2, y2, size);
    } else {
        drawBresenham(x1, y1, x2, y2, size);
    }
}

// Ajusta la escala y offset para que los puntos quepan en el canvas
function ajustarEscala(maxX, maxY) {
    const margen = 50;
    const scaleX = (canvas.width - margen * 2) / Math.max(maxX, 1);
    const scaleY = (canvas.height - margen * 2) / Math.max(maxY, 1);

    SCALE = Math.min(scaleX, scaleY);
    OFFSET_X = margen;
    OFFSET_Y = canvas.height - margen;
}

// Dibuja los ejes X e Y del sistema (y marcas de referencia)
function dibujarEjes(maxX, maxY) {
    ctx.strokeStyle = "black";
    ctx.lineWidth = 2;
    ctx.fillStyle = "black";
    ctx.font = "12px Arial";

    ctx.beginPath();
    ctx.moveTo(OFFSET_X, OFFSET_Y);
    ctx.lineTo(OFFSET_X + maxX * SCALE + 20, OFFSET_Y);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(OFFSET_X, OFFSET_Y);
    ctx.lineTo(OFFSET_X, OFFSET_Y - maxY * SCALE - 20);
    ctx.stroke();

    const pasoX = Math.max(1, Math.ceil(maxX / 10));
    for (let i = 0; i <= maxX; i += pasoX) {
        const px = i * SCALE + OFFSET_X;
        ctx.beginPath();
        ctx.moveTo(px, OFFSET_Y - 5);
        ctx.lineTo(px, OFFSET_Y + 5);
        ctx.stroke();
        ctx.fillText(i.toString(), px - 8, OFFSET_Y + 20);
    }

    const pasoY = Math.max(1, Math.ceil(maxY / 10));
    for (let i = 0; i <= maxY; i += pasoY) {
        const py = OFFSET_Y - i * SCALE;
        ctx.beginPath();
        ctx.moveTo(OFFSET_X - 5, py);
        ctx.lineTo(OFFSET_X + 5, py);
        ctx.stroke();
        ctx.fillText(i.toString(), OFFSET_X - 30, py + 5);
    }
}

// Lee los valores de los inputs y devuelve un objeto con las coordenadas
function obtenerValores() {
    const values = inputIds.map(id => Number(document.getElementById(id).value));
    return {
        x1: values[0], y1: values[1],
        x2: values[2], y2: values[3],
        x3: values[4], y3: values[5],
        grosor: Number(document.getElementById("grosor").value),
        algoritmo: document.getElementById("algoritmo").value
    };
}

// Función principal que valida y dibuja el triángulo en el canvas
function verificar() {
    const {x1, y1, x2, y2, x3, y3, grosor, algoritmo} = obtenerValores();

    const textoR = document.getElementById("r");
    const textoValores = document.getElementById("valores");

    // Verifica coordenadas positivas (Cuadrante 1)
    if ([x1, y1, x2, y2, x3, y3].some(v => v < 0)) {
        textoR.textContent = "Solo se permiten coordenadas positivas (Cuadrante 1)";
        return;
    }

    // Muestra los valores ingresados
    textoValores.textContent = `Valores: x1=${x1}, y1=${y1}, x2=${x2}, y2=${y2}, x3=${x3}, y3=${y3}`;

    // Calcula el máximo para ajustar escala del canvas
    const maxX = Math.max(x1, x2, x3);
    const maxY = Math.max(y1, y2, y3);

    ajustarEscala(maxX, maxY);

    // Limpiar canvas y dibujar ejes primero
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    dibujarEjes(maxX, maxY);

    // Validar triángulo y dibujar líneas o puntos en rojo si no es
    if (esTriangulo(x1, y1, x2, y2, x3, y3)) {
        textoR.textContent = "Forman triángulo";
        drawLinea(x1, y1, x2, y2, grosor, algoritmo);
        drawLinea(x2, y2, x3, y3, grosor, algoritmo);
        drawLinea(x3, y3, x1, y1, grosor, algoritmo);
    } else {
        textoR.textContent = "No forman triángulo";
        ctx.fillStyle = "red";
        [[x1, y1], [x2, y2], [x3, y3]].forEach(([x, y]) => {
            ctx.beginPath();
            ctx.arc(x * SCALE + OFFSET_X, OFFSET_Y - y * SCALE, grosor / 2 + 3, 0, 2 * Math.PI);
            ctx.fill();
        });
    }
}

// Inicializa eventos y estado inicial del canvas
function init() {
    document.getElementById("btnComprobar").addEventListener("click", verificar);

    const grosorSelector = document.getElementById("grosor");
    const grosorValor = document.getElementById("grosorValor");

    grosorSelector.addEventListener("input", () => {
        grosorValor.textContent = grosorSelector.value;
    });

    // Dibujar ejes iniciales con 10x10 para referencia
    ajustarEscala(10, 10);
    dibujarEjes(10, 10);
}

// Ejecuta setup al cargar script
init();