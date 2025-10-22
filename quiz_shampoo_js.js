// Variables globales
let currentQuestion = 1;
const totalQuestions = 8;
const answers = {
    edad: null,
    genero: null,
    objetivo: null,
    tipo: null,
    cuero: null,
    procesos: [],
    casos_especiales: [],
    frecuencia: null
};

// Matriz de compatibilidad
const compatibilityMatrix = {
    "Clásico": ["Rizos", "Hidratante", "Hidratación media", "Control de grasa", "Reparación extrema", "base"],
    "Reforzado": ["Rizos", "Hidratante", "Hidratación media", "Control de grasa", "Reparación extrema", "base"],
    "Melis": ["Rizos", "Hidratante", "Hidratación media", "Control de grasa", "Reparación extrema", "base"],
    "Caballero": ["Hidratación media", "Control de grasa", "base"],
    "Kids": ["Clásico", "Reforzado", "Melis", "FELAS"],
    "Pita": ["base"],
    "FELAS": ["Clásico", "Caballero", "Reforzado", "Melis", "Kids"]
};

// Función para seleccionar una opción simple
function selectOption(element, field) {
    const question = element.closest('.question-card');
    const options = question.querySelectorAll('.option-btn');
    
    options.forEach(btn => btn.classList.remove('selected'));
    element.classList.add('selected');
    
    answers[field] = element.dataset.value;
    
    setTimeout(() => {
        nextQuestion();
    }, 300);
}

// Función para seleccionar múltiples opciones
function selectMultipleOption(element, field) {
    const value = element.dataset.value;
    
    // Si selecciona "ninguno" o "natural", deseleccionar todo lo demás
    if (value === 'ninguno' || value === 'natural') {
        const question = element.closest('.question-card');
        const options = question.querySelectorAll('.option-btn.multi');
        options.forEach(btn => btn.classList.remove('selected'));
        element.classList.add('selected');
        answers[field] = [value];
        return;
    }
    
    // Si ya hay "ninguno" o "natural" seleccionado, quitarlo
    if (answers[field].includes('ninguno') || answers[field].includes('natural')) {
        answers[field] = [];
        const question = element.closest('.question-card');
        const options = question.querySelectorAll('.option-btn.multi');
        options.forEach(btn => btn.classList.remove('selected'));
    }
    
    element.classList.toggle('selected');
    
    if (element.classList.contains('selected')) {
        if (!answers[field].includes(value)) {
            answers[field].push(value);
        }
    } else {
        answers[field] = answers[field].filter(v => v !== value);
    }
}

// Función para avanzar a la siguiente pregunta
function nextQuestion() {
    const currentCard = document.querySelector(`.question-card[data-question="${currentQuestion}"]`);
    currentCard.classList.remove('active');
    
    currentQuestion++;
    
    if (currentQuestion <= totalQuestions) {
        const nextCard = document.querySelector(`.question-card[data-question="${currentQuestion}"]`);
        nextCard.classList.add('active');
        updateProgress();
    } else {
        showResult();
    }
}

// Actualizar barra de progreso
function updateProgress() {
    const progress = (currentQuestion / totalQuestions) * 100;
    document.getElementById('progressFill').style.width = progress + '%';
    document.getElementById('progressText').textContent = `Pregunta ${currentQuestion} de ${totalQuestions}`;
}

// Reiniciar quiz
function restartQuiz() {
    currentQuestion = 1;
    Object.keys(answers).forEach(key => {
        if (Array.isArray(answers[key])) {
            answers[key] = [];
        } else {
            answers[key] = null;
        }
    });
    
    document.querySelectorAll('.question-card').forEach(card => {
        card.classList.remove('active');
    });
    
    document.querySelectorAll('.option-btn').forEach(btn => {
        btn.classList.remove('selected');
    });
    
    document.querySelector('.question-card[data-question="1"]').classList.add('active');
    updateProgress();
}

// Algoritmo de recomendación
function calculateRecommendation() {
    let base = "Clásico";
    let variante = "base";
    let varianteBase = null;
    
    // 1) Selección de base disparada por objetivo "aclarar"
    if (answers.objetivo === "aclarar") {
        base = "FELAS";
        if (answers.edad === "niño") {
            varianteBase = "Kids";
        } else if (answers.genero === "hombre") {
            varianteBase = "Caballero";
        } else {
            varianteBase = "Clásico";
        }
        
        // Escalado por severidad
        if (answers.casos_especiales.length > 0 && !answers.casos_especiales.includes('ninguno')) {
            varianteBase = "Reforzado";
        }
        if (necesidadExtraPotencia()) {
            varianteBase = "Melis";
        }
        
        return ajusteRizoYCuero(base, varianteBase);
    }
    
    // 2) Edad/género
    if (answers.edad === "niño") {
        base = "Pita";
        if (["caida", "crecimiento", "ambas", "hidratacion", "reparacion", "grasa"].includes(answers.objetivo)) {
            base = "Kids";
            // Determinar variante Kids
            if (answers.casos_especiales.length > 0 && !answers.casos_especiales.includes('ninguno')) {
                varianteBase = "Reforzado";
            } else if (necesidadExtraPotencia()) {
                varianteBase = "Melis";
            } else {
                varianteBase = "Clásico";
            }
        }
    } else {
        // Adulto
        if (answers.genero === "hombre" && prefiereLineaHombre()) {
            base = "Caballero";
        } else {
            base = "Clásico";
        }
    }
    
    // 3) Severidad/casos especiales
    if (answers.casos_especiales.length > 0 && !answers.casos_especiales.includes('ninguno')) {
        if (answers.edad !== "niño") {
            base = "Reforzado";
        }
        // Casos muy severos
        if (answers.casos_especiales.some(c => ["alopecia", "quimio", "dialisis"].includes(c))) {
            base = "Melis";
        }
    }
    
    // 4) Objetivo principal (si no aclarar)
    switch (answers.objetivo) {
        case "grasa":
            variante = "Control de grasa";
            break;
        case "hidratacion":
            variante = "Hidratante";
            break;
        case "reparacion":
            variante = "Reparación extrema";
            break;
        case "caida":
        case "crecimiento":
        case "ambas":
            variante = bestMatchPorCueroYProcesos();
            break;
        default:
            variante = bestMatchGeneral();
    }
    
    // 5) Ajuste por tipo de cabello (Rizo)
    if (answers.tipo === "rizo") {
        variante = "Rizos";
        // Asegurar compatibilidad
        if (base === "Clásico" || base === "Caballero") {
            base = "Reforzado";
        }
        // Evitar fórmulas que relajen patrón
        if (["Hidratante", "Reparación extrema"].includes(variante)) {
            variante = "Rizos";
        }
    }
    
    // 6) Ajuste por cuero cabelludo
    if (answers.cuero === "graso") {
        if (variante !== "Rizos") {
            variante = "Control de grasa";
        }
        if (puntasSecasOLargo()) {
            variante = "Hidratación media";
        }
    } else if (answers.cuero === "seco") {
        if (variante === "Control de grasa") {
            variante = "Hidratación media";
        } else if (variante !== "Rizos") {
            variante = "Hidratante";
        }
    }
    
    // 7) Procesos/daño
    if (answers.procesos.some(p => ["tinte", "decoloracion", "calor", "alisados"].includes(p))) {
        if (answers.objetivo === "reparacion" || dañoVisible()) {
            if (answers.tipo !== "rizo") {
                variante = "Reparación extrema";
            }
        } else if (cueroSensible()) {
            variante = "Hidratación media";
        }
    }
    
    // 8) Frecuencia de lavado
    if (answers.frecuencia === "diario" && variante === "Control de grasa") {
        variante = "Hidratación media";
    }
    
    // 9) Compatibilidad final con matriz
    const resultado = compatibilizar(base, variante);
    
    return resultado;
}

// Funciones auxiliares
function necesidadExtraPotencia() {
    return answers.casos_especiales.some(c => 
        ["alopecia", "quimio", "dialisis"].includes(c)
    );
}

function prefiereLineaHombre() {
    return answers.objetivo !== "aclarar";
}

function bestMatchPorCueroYProcesos() {
    if (answers.cuero === "graso") return "Control de grasa";
    if (answers.cuero === "seco") return "Hidratante";
    if (answers.procesos.some(p => ["tinte", "decoloracion", "calor"].includes(p))) {
        return "Reparación extrema";
    }
    return "base";
}

function bestMatchGeneral() {
    if (answers.cuero === "graso") return "Control de grasa";
    if (answers.cuero === "seco") return "Hidratante";
    return "base";
}

function puntasSecasOLargo() {
    return answers.procesos.includes("calor") || 
           answers.cuero === "seco" ||
           answers.objetivo === "hidratacion";
}

function dañoVisible() {
    return answers.procesos.some(p => 
        ["decoloracion", "alisados", "calor"].includes(p)
    );
}

function cueroSensible() {
    return answers.casos_especiales.length > 0 && 
           !answers.casos_especiales.includes('ninguno');
}

function ajusteRizoYCuero(base, varianteBase) {
    let variante = varianteBase || "base";
    
    // Ajuste por tipo de cabello
    if (answers.tipo === "rizo") {
        variante = "Rizos";
        if (!["Reforzado", "Melis"].includes(base)) {
            base = "Melis";
        }
    }
    
    // Ajuste por cuero
    if (answers.cuero === "graso" && variante !== "Rizos") {
        variante = "Control de grasa";
    } else if (answers.cuero === "seco" && variante !== "Rizos") {
        variante = "Hidratante";
    }
    
    return compatibilizar(base, variante);
}

function compatibilizar(base, variante) {
    // Verificar si la combinación es válida
    if (base === "Kids") {
        // Kids acepta: Clásico, Reforzado, Melis, FELAS
        if (!["Clásico", "Reforzado", "Melis", "FELAS"].includes(variante)) {
            return { base: "Kids", variante: "Clásico" };
        }
        return { base: "Kids", variante: variante };
    }
    
    if (base === "Pita") {
        return { base: "Pita", variante: null };
    }
    
    if (base === "FELAS") {
        // FELAS acepta: Clásico, Caballero, Reforzado, Melis, Kids
        if (!["Clásico", "Caballero", "Reforzado", "Melis", "Kids"].includes(variante)) {
            variante = "Clásico";
        }
        return { base: "FELAS", variante: variante };
    }
    
    if (base === "Caballero") {
        // Caballero solo acepta: Hidratación media, Control de grasa
        if (!["Hidratación media", "Control de grasa", "base"].includes(variante)) {
            variante = "base";
        }
        return { base: "Caballero", variante: variante === "base" ? null : variante };
    }
    
    // Para Clásico, Reforzado, Melis
    const validVariantes = ["Rizos", "Hidratante", "Hidratación media", "Control de grasa", "Reparación extrema", "base"];
    if (!validVariantes.includes(variante)) {
        variante = "base";
    }
    
    return { base: base, variante: variante === "base" ? null : variante };
}

// Mostrar resultado
function showResult() {
    const resultado = calculateRecommendation();
    const resultCard = document.querySelector('.question-card[data-question="result"]');
    const resultContent = document.getElementById('resultContent');
    
    // Construir nombre del producto
    let productName = `Shampoo ${resultado.base}`;
    if (resultado.variante) {
        productName += ` - ${resultado.variante}`;
    }
    
    // Obtener beneficios
    const beneficios = getBeneficios(resultado);
    const usageInstructions = getUsageInstructions(resultado);
    const warnings = getWarnings(resultado);
    const complementos = getComplementos(resultado);
    
    // Construir HTML del resultado
    let html = `
        <h3>Tu shampoo ideal es:</h3>
        <div class="product-name">${productName}</div>
        
        <div class="benefits">
            <h4>✨ Beneficios principales:</h4>
            <ul>
                ${beneficios.map(b => `<li>${b}</li>`).join('')}
            </ul>
        </div>
        
        <div class="usage-instructions">
            <h4>📋 Modo de uso:</h4>
            <p>${usageInstructions}</p>
        </div>
    `;
    
    if (warnings.length > 0) {
        html += `
            <div class="warning-box">
                <h4>⚠️ Importante:</h4>
                ${warnings.map(w => `<p>${w}</p>`).join('')}
            </div>
        `;
    }
    
    if (complementos.length > 0) {
        html += `
            <div class="benefits" style="margin-top: 20px;">
                <h4>💡 Productos complementarios recomendados:</h4>
                <ul>
                    ${complementos.map(c => `<li>${c}</li>`).join('')}
                </ul>
            </div>
        `;
    }
    
    resultContent.innerHTML = html;
    resultCard.classList.add('active');
    
    // Actualizar barra de progreso a 100%
    document.getElementById('progressFill').style.width = '100%';
    document.getElementById('progressText').textContent = '¡Completado!';
}

// Obtener beneficios según el producto
function getBeneficios(resultado) {
    const beneficios = [];
    
    // Beneficios base según el shampoo principal
    switch (resultado.base) {
        case "Pita":
            return [
                "Cuidado ultra delicado para bebés e infantes",
                "Limpieza suave sin irritar",
                "Con caléndula, manzanilla y miel",
                "Protege y da brillo desde la raíz"
            ];
        case "Kids":
            beneficios.push("Fórmula exclusiva con miel para niños");
            beneficios.push("Activador de crecimiento natural");
            beneficios.push("Protección contra daños diarios");
            break;
        case "Clásico":
            beneficios.push("Fórmula 100% natural con 25 plantas ancestrales");
            beneficios.push("Estimula el crecimiento y frena la caída");
            beneficios.push("Resultados visibles desde la segunda semana");
            break;
        case "Reforzado":
            beneficios.push("Potente fórmula con 35 plantas medicinales");
            beneficios.push("Ideal para casos especiales (diabetes, tiroides, post-COVID)");
            beneficios.push("Sin Minoxidil, hormonas ni químicos agresivos");
            break;
        case "Melis":
            beneficios.push("Máxima potencia con 45 extractos naturales");
            beneficios.push("Funciona donde otros fallan");
            beneficios.push("Ideal para calvicie, alopecia, post-quimio o diálisis");
            break;
        case "Caballero":
            beneficios.push("Fórmula especializada para hombres");
            beneficios.push("35 extractos para revitalizar desde la raíz");
            beneficios.push("Fortalece folículos y reduce caída");
            break;
        case "FELAS":
            beneficios.push("Potenciado con caléndula, manzanilla y miel");
            beneficios.push("Equilibra la grasa sin resecar");
            beneficios.push("Suaviza y aclara de forma natural");
            break;
    }
    
    // Beneficios adicionales según la variante
    if (resultado.variante) {
        switch (resultado.variante) {
            case "Rizos":
                beneficios.push("Define cada rizo con volumen y actitud");
                beneficios.push("Efecto antifrizz para rizos perfectos");
                beneficios.push("Hidratación profunda sin perder definición");
                break;
            case "Hidratante":
                beneficios.push("Hidratación profunda para cabello seco");
                beneficios.push("Elimina el frizz con efecto duradero");
                beneficios.push("Prepara el cabello para planchado");
                break;
            case "Hidratación media":
                beneficios.push("Equilibrio perfecto entre control de grasa e hidratación");
                beneficios.push("Ideal para cabello largo y mixto");
                beneficios.push("Raíces frescas y puntas hidratadas");
                break;
            case "Control de grasa":
                beneficios.push("Elimina caspa y regula exceso de grasa");
                beneficios.push("Limpieza profunda sin resecar");
                beneficios.push("Cabello fresco por más tiempo");
                break;
            case "Reparación extrema":
                beneficios.push("Reconstruye desde la raíz hasta las puntas");
                beneficios.push("Sella puntas abiertas y reduce quiebre");
                beneficios.push("Ideal después de tintes, alisados o decoloraciones");
                break;
        }
    }
    
    return beneficios;
}

// Obtener instrucciones de uso
function getUsageInstructions(resultado) {
    if (resultado.base === "Pita") {
        return "Aplica sobre el cuero cabelludo, masajea suavemente y lava como siempre. Ideal para el cuidado diario de tu bebé.";
    }
    return "Agita antes de usar, aplícalo en seco sobre el cuero cabelludo 10 minutos antes del baño y luego lava como siempre. ¡Fácil y efectivo!";
}

// Obtener advertencias
function getWarnings(resultado) {
    const warnings = [];
    
    if (resultado.variante === "Rizos" && answers.procesos.includes("tinte")) {
        warnings.push("Si tiñes tu cabello rizado, considera usar TÓNICO en lugar de este shampoo para evitar resequedad por la combinación de plantas + tinte.");
    }
    
    if (["Hidratante", "Reparación extrema"].includes(resultado.variante) && answers.tipo === "rizo") {
        warnings.push("Esta fórmula puede suavizar el patrón rizado. Si deseas mantener tus rizos definidos, considera la versión RIZOS.");
    }
    
    if (answers.procesos.includes("tinte") && ["Reforzado", "Melis"].includes(resultado.base)) {
        warnings.push("Las fórmulas potentes con tinte podrían resecar tu cabello. Considera usar TÓNICO para aplicación directa en cuero cabelludo sin tocar la hebra capilar.");
    }
    
    if (resultado.base === "Caballero" && answers.procesos.includes("minoxidil")) {
        warnings.push("Si usas Minoxidil, al dejarlo puede haber caída temporal. Este shampoo actúa naturalmente para mantener tu cabello fuerte sin dependencia química.");
    }
    
    return warnings;
}

// Obtener productos complementarios
function getComplementos(resultado) {
    const complementos = [];
    
    if (answers.cuero === "seco" || answers.objetivo === "hidratacion") {
        complementos.push("Acondicionador Soft o de Almendras para hidratación profunda");
        complementos.push("Mascarilla Hidratante (2-3 veces por semana)");
    }
    
    if (answers.procesos.some(p => ["tinte", "decoloracion", "calor"].includes(p))) {
        complementos.push("Oleo Reparador como termo protector");
    }
    
    if (answers.objetivo === "crecimiento" || answers.objetivo === "ambas") {
        complementos.push("Tónico Clásico B5 para aplicación diaria sin enjuague");
    }
    
    if (answers.objetivo === "caida" || answers.casos_especiales.some(c => ["alopecia", "posparto"].includes(c))) {
        complementos.push("Tónico Clásico B5 para fortalecer desde la raíz");
    }
    
    return complementos;
}

// Inicializar
updateProgress();