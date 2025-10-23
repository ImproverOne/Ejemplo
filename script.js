// Estado de la aplicación
let scenarios = [];
let scenarioCounter = 0;

// Elementos del DOM
const elements = {
    manufacturingCost: document.getElementById('manufacturingCost'),
    freight: document.getElementById('freight'),
    importTax: document.getElementById('importTax'),
    manufacturerMargin: document.getElementById('manufacturerMargin'),
    distributionMargin: document.getElementById('distributionMargin'),
    distributionMarkup: document.getElementById('distributionMarkup'),
    useMarkup: document.getElementById('useMarkup'),
    quantity: document.getElementById('quantity'),
    competitorPrice: document.getElementById('competitorPrice'),
    marketShare: document.getElementById('marketShare'),
    priceElasticity: document.getElementById('priceElasticity'),
    calculateBtn: document.getElementById('calculateBtn'),
    addScenarioBtn: document.getElementById('addScenarioBtn'),
    optimizeBtn: document.getElementById('optimizeBtn'),
    clearScenariosBtn: document.getElementById('clearScenariosBtn'),
    showSensitivity: document.getElementById('showSensitivity'),
    totalCost: document.getElementById('totalCost'),
    manufacturerPrice: document.getElementById('manufacturerPrice'),
    finalPrice: document.getElementById('finalPrice'),
    totalMarginAmount: document.getElementById('totalMarginAmount'),
    competitorDiff: document.getElementById('competitorDiff'),
    competitiveness: document.getElementById('competitiveness'),
    costBreakdown: document.getElementById('costBreakdown'),
    quantityDisplay: document.getElementById('quantityDisplay'),
    totalRevenue: document.getElementById('totalRevenue'),
    totalCostAggregated: document.getElementById('totalCostAggregated'),
    totalMarginAggregated: document.getElementById('totalMarginAggregated'),
    roi: document.getElementById('roi'),
    riskAnalysis: document.getElementById('riskAnalysis'),
    scenariosTable: document.getElementById('scenariosTable'),
    optimizationResults: document.getElementById('optimizationResults'),
    sensitivityAnalysis: document.getElementById('sensitivityAnalysis')
};

// Clase para cálculos de precios
class PricingCalculator {
    constructor(params) {
        this.manufacturingCost = parseFloat(params.manufacturingCost) || 0;
        this.freight = parseFloat(params.freight) || 0;
        this.importTax = parseFloat(params.importTax) || 0;
        this.manufacturerMargin = parseFloat(params.manufacturerMargin) || 0;
        this.distributionMargin = parseFloat(params.distributionMargin) || 0;
        this.distributionMarkup = parseFloat(params.distributionMarkup) || 0;
        this.useMarkup = params.useMarkup || false;
        this.quantity = parseInt(params.quantity) || 1;
        this.competitorPrice = parseFloat(params.competitorPrice) || 0;
        this.marketShare = parseFloat(params.marketShare) || 0;
        this.priceElasticity = parseFloat(params.priceElasticity) || 1;
    }

    calculate() {
        // Costo base
        const baseCost = this.manufacturingCost + this.freight;

        // Impuestos de importación sobre el costo base
        const importTaxAmount = baseCost * (this.importTax / 100);

        // Costo total
        const totalCost = baseCost + importTaxAmount;

        // Precio del fabricante usando fórmula correcta de margen
        // Margen sobre precio de venta: Precio = Costo / (1 - Margen%)
        let manufacturerPrice;
        if (this.manufacturerMargin >= 100) {
            // Evitar división por cero o negativos
            manufacturerPrice = totalCost * 2; // Fallback
        } else {
            manufacturerPrice = totalCost / (1 - this.manufacturerMargin / 100);
        }

        // Precio final al cliente
        let finalPrice;
        if (this.useMarkup) {
            // Markup: margen sobre costo
            // Precio = Costo * (1 + Markup%)
            finalPrice = manufacturerPrice * (1 + this.distributionMarkup / 100);
        } else {
            // Margen: sobre precio de venta
            // Precio = Costo / (1 - Margen%)
            if (this.distributionMargin >= 100) {
                finalPrice = manufacturerPrice * 2; // Fallback
            } else {
                finalPrice = manufacturerPrice / (1 - this.distributionMargin / 100);
            }
        }

        // Márgenes en valor absoluto
        const manufacturerMarginAmount = manufacturerPrice - totalCost;
        const distributionMarginAmount = finalPrice - manufacturerPrice;
        const totalMarginAmount = manufacturerMarginAmount + distributionMarginAmount;

        // Verificar los porcentajes reales
        const actualManufacturerMarginPercent = (manufacturerMarginAmount / manufacturerPrice) * 100;
        const actualDistributionMarginPercent = this.useMarkup
            ? (distributionMarginAmount / manufacturerPrice) * 100  // Markup sobre costo
            : (distributionMarginAmount / finalPrice) * 100;         // Margen sobre precio

        // Métricas agregadas
        const totalRevenue = finalPrice * this.quantity;
        const totalCostAggregated = totalCost * this.quantity;
        const totalMarginAggregated = totalMarginAmount * this.quantity;
        const roi = totalCostAggregated > 0 ? (totalMarginAggregated / totalCostAggregated) * 100 : 0;

        // Análisis de competencia
        const competitorDiff = finalPrice - this.competitorPrice;
        const competitorDiffPercent = this.competitorPrice > 0
            ? ((competitorDiff / this.competitorPrice) * 100)
            : 0;

        // Índice de competitividad (menor es mejor)
        // Considera precio, elasticidad y participación de mercado
        const priceRatio = this.competitorPrice > 0 ? finalPrice / this.competitorPrice : 1;
        const competitivenessIndex = priceRatio * this.priceElasticity * (100 / Math.max(this.marketShare, 1));

        return {
            baseCost,
            importTaxAmount,
            totalCost,
            manufacturerPrice,
            finalPrice,
            manufacturerMarginAmount,
            distributionMarginAmount,
            totalMarginAmount,
            actualManufacturerMarginPercent,
            actualDistributionMarginPercent,
            quantity: this.quantity,
            totalRevenue,
            totalCostAggregated,
            totalMarginAggregated,
            roi,
            competitorDiff,
            competitorDiffPercent,
            competitivenessIndex,
            breakdown: {
                manufacturingCost: this.manufacturingCost,
                freight: this.freight,
                importTaxAmount,
                manufacturerMarginAmount,
                distributionMarginAmount
            }
        };
    }

    // Optimizar márgenes considerando competencia
    optimizeMargins() {
        const targetPrice = this.competitorPrice * 0.95; // Apuntar a 5% menos que competencia
        const baseCost = this.manufacturingCost + this.freight;
        const importTaxAmount = baseCost * (this.importTax / 100);
        const totalCost = baseCost + importTaxAmount;

        // Margen total disponible
        const totalMarginAvailable = targetPrice - totalCost;

        if (totalMarginAvailable <= 0) {
            return {
                feasible: false,
                message: 'No es posible competir con este costo. El precio objetivo es menor al costo total.'
            };
        }

        // Estrategia 1: Distribución balanceada (50/50)
        const strategy1 = this.calculateOptimalDistribution(totalCost, targetPrice, 0.5, 0.5);

        // Estrategia 2: Favorecer fabricante (60/40)
        const strategy2 = this.calculateOptimalDistribution(totalCost, targetPrice, 0.6, 0.4);

        // Estrategia 3: Favorecer distribuidor (40/60)
        const strategy3 = this.calculateOptimalDistribution(totalCost, targetPrice, 0.4, 0.6);

        // Estrategia 4: Maximizar participación de mercado (precio más agresivo)
        const aggressivePrice = this.competitorPrice * 0.90;
        const aggressiveFeasible = aggressivePrice > totalCost;
        const strategy4 = aggressiveFeasible
            ? this.calculateOptimalDistribution(totalCost, aggressivePrice, 0.5, 0.5)
            : null;

        return {
            feasible: true,
            targetPrice,
            totalMarginAvailable,
            strategies: {
                balanced: strategy1,
                manufacturerFocus: strategy2,
                distributorFocus: strategy3,
                aggressive: strategy4
            }
        };
    }

    calculateOptimalDistribution(totalCost, targetPrice, manufacturerRatio, distributorRatio) {
        const totalMargin = targetPrice - totalCost;
        const manufacturerMarginAmount = totalMargin * manufacturerRatio;
        const distributorMarginAmount = totalMargin * distributorRatio;

        const manufacturerPrice = totalCost + manufacturerMarginAmount;
        const finalPrice = manufacturerPrice + distributorMarginAmount;

        // Calcular porcentajes de margen correctamente (margen sobre precio de venta)
        const manufacturerMarginPercent = (manufacturerMarginAmount / manufacturerPrice) * 100;
        const distributorMarginPercent = (distributorMarginAmount / finalPrice) * 100;

        // También calcular markup (margen sobre costo) para referencia
        const distributorMarkupPercent = (distributorMarginAmount / manufacturerPrice) * 100;

        return {
            manufacturerMargin: manufacturerMarginPercent,
            distributorMargin: distributorMarginPercent,
            distributorMarkup: distributorMarkupPercent,
            manufacturerPrice,
            finalPrice,
            totalMargin: totalMargin,
            manufacturerMarginAmount,
            distributorMarginAmount
        };
    }
}

// Funciones de UI
function getCurrentInputs() {
    return {
        manufacturingCost: elements.manufacturingCost.value,
        freight: elements.freight.value,
        importTax: elements.importTax.value,
        manufacturerMargin: elements.manufacturerMargin.value,
        distributionMargin: elements.distributionMargin.value,
        distributionMarkup: elements.distributionMarkup.value,
        useMarkup: elements.useMarkup.checked,
        quantity: elements.quantity.value,
        competitorPrice: elements.competitorPrice.value,
        marketShare: elements.marketShare.value,
        priceElasticity: elements.priceElasticity.value
    };
}

function calculatePrice() {
    const inputs = getCurrentInputs();
    const calculator = new PricingCalculator(inputs);
    const results = calculator.calculate();

    displayResults(results);

    if (elements.showSensitivity.checked) {
        displaySensitivityAnalysis(inputs);
    }

    return results;
}

function displayResults(results) {
    elements.totalCost.textContent = `$${results.totalCost.toFixed(2)}`;
    elements.manufacturerPrice.textContent = `$${results.manufacturerPrice.toFixed(2)}`;
    elements.finalPrice.textContent = `$${results.finalPrice.toFixed(2)}`;
    elements.totalMarginAmount.textContent = `$${results.totalMarginAmount.toFixed(2)}`;

    // Métricas agregadas
    elements.quantityDisplay.textContent = results.quantity.toLocaleString();
    elements.totalRevenue.textContent = `$${results.totalRevenue.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
    elements.totalCostAggregated.textContent = `$${results.totalCostAggregated.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
    elements.totalMarginAggregated.textContent = `$${results.totalMarginAggregated.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
    elements.roi.textContent = `${results.roi.toFixed(2)}%`;

    const diffClass = results.competitorDiff > 0 ? 'negative' : 'positive';
    const diffSign = results.competitorDiff > 0 ? '+' : '';
    elements.competitorDiff.innerHTML = `
        <span class="${diffClass}">
            ${diffSign}$${results.competitorDiff.toFixed(2)}
            (${diffSign}${results.competitorDiffPercent.toFixed(1)}%)
        </span>
    `;

    let competitivenessText = '';
    let competitivenessClass = '';
    if (results.competitivenessIndex < 1) {
        competitivenessText = 'Excelente';
        competitivenessClass = 'positive';
    } else if (results.competitivenessIndex < 2) {
        competitivenessText = 'Buena';
        competitivenessClass = 'positive';
    } else if (results.competitivenessIndex < 3) {
        competitivenessText = 'Regular';
        competitivenessClass = '';
    } else {
        competitivenessText = 'Baja';
        competitivenessClass = 'negative';
    }
    elements.competitiveness.innerHTML = `<span class="${competitivenessClass}">${competitivenessText} (${results.competitivenessIndex.toFixed(2)})</span>`;

    displayCostBreakdown(results.breakdown, results.finalPrice);
    displayRiskAnalysis(results);
}

function displayCostBreakdown(breakdown, finalPrice) {
    const items = [
        { label: 'Costo de Fabricación', value: breakdown.manufacturingCost, class: 'chart-manufacturing' },
        { label: 'Flete', value: breakdown.freight, class: 'chart-freight' },
        { label: 'Impuestos Importación', value: breakdown.importTaxAmount, class: 'chart-tax' },
        { label: 'Margen Fabricante', value: breakdown.manufacturerMarginAmount, class: 'chart-manufacturer-margin' },
        { label: 'Margen Distribución', value: breakdown.distributionMarginAmount, class: 'chart-distribution-margin' }
    ];

    let html = '';
    items.forEach(item => {
        const percentage = (item.value / finalPrice) * 100;
        html += `
            <div class="breakdown-item">
                <span class="breakdown-label">${item.label}:</span>
                <div class="breakdown-bar ${item.class}" style="width: ${percentage}%">
                    $${item.value.toFixed(2)} (${percentage.toFixed(1)}%)
                </div>
            </div>
        `;
    });

    elements.costBreakdown.innerHTML = html;
}

function displayRiskAnalysis(results) {
    const inputs = getCurrentInputs();
    let html = '';

    // Análisis de competitividad
    const competitivenessIndex = results.competitivenessIndex;
    const priceDiff = results.competitorDiff;
    const priceDiffPercent = results.competitorDiffPercent;

    let riskLevel = '';
    let riskClass = '';
    let riskIcon = '';
    let recommendations = [];

    // Determinar nivel de riesgo basado en competitividad
    if (competitivenessIndex < 1) {
        riskLevel = 'Bajo';
        riskClass = 'risk-low';
        riskIcon = '✅';
        recommendations = [
            'Tu posición es muy competitiva. Mantén la calidad del servicio.',
            'Considera aumentar ligeramente los márgenes si el valor lo justifica.',
            'Monitorea regularmente a la competencia para mantener la ventaja.'
        ];
    } else if (competitivenessIndex < 2) {
        riskLevel = 'Moderado';
        riskClass = 'risk-moderate';
        riskIcon = '⚠️';
        recommendations = [
            'Posición competitiva pero requiere monitoreo constante.',
            'Evalúa oportunidades de diferenciación (calidad, servicio, marca).',
            'Considera estrategias de fidelización de clientes.'
        ];
    } else if (competitivenessIndex < 3) {
        riskLevel = 'Alto';
        riskClass = 'risk-high';
        riskIcon = '⚠️';
        recommendations = [
            'URGENTE: Revisa tu estructura de costos y márgenes.',
            'Considera reducir precio o aumentar valor percibido.',
            'Evalúa negociar mejores términos con proveedores.',
            'Analiza si el mercado objetivo es el correcto.'
        ];
    } else {
        riskLevel = 'Crítico';
        riskClass = 'risk-critical';
        riskIcon = '🚨';
        recommendations = [
            'ACCIÓN INMEDIATA REQUERIDA: Posición altamente vulnerable.',
            'Reduce márgenes inmediatamente o busca mercados alternativos.',
            'Optimiza toda la cadena de costos (fabricación, logística).',
            'Considera alianzas estratégicas o economías de escala.',
            'Evalúa viabilidad del producto en el mercado actual.'
        ];
    }

    html += `<div class="risk-card ${riskClass}">`;
    html += `<div class="risk-header">`;
    html += `<span class="risk-icon">${riskIcon}</span>`;
    html += `<h4>Nivel de Riesgo: ${riskLevel}</h4>`;
    html += `</div>`;

    // Análisis de precio vs competencia
    html += `<div class="risk-section">`;
    html += `<h5>Análisis de Precio</h5>`;
    if (priceDiff > 0) {
        const percentOverCompetitor = Math.abs(priceDiffPercent);
        if (percentOverCompetitor > 20) {
            html += `<p class="risk-warning">⚠️ Tu precio es <strong>${percentOverCompetitor.toFixed(1)}% más alto</strong> que la competencia. Alto riesgo de pérdida de ventas.</p>`;
        } else if (percentOverCompetitor > 10) {
            html += `<p class="risk-moderate">⚠️ Tu precio es <strong>${percentOverCompetitor.toFixed(1)}% más alto</strong> que la competencia. Riesgo moderado.</p>`;
        } else {
            html += `<p class="risk-info">Tu precio es <strong>${percentOverCompetitor.toFixed(1)}% más alto</strong> que la competencia. Diferencia manejable si ofreces valor adicional.</p>`;
        }
    } else {
        const percentUnderCompetitor = Math.abs(priceDiffPercent);
        if (percentUnderCompetitor > 15) {
            html += `<p class="risk-info">💡 Tu precio es <strong>${percentUnderCompetitor.toFixed(1)}% más bajo</strong> que la competencia. Excelente para ganar participación, pero verifica que los márgenes sean sostenibles.</p>`;
        } else {
            html += `<p class="risk-success">✅ Tu precio es <strong>${percentUnderCompetitor.toFixed(1)}% más bajo</strong> que la competencia. Posición competitiva fuerte.</p>`;
        }
    }
    html += `</div>`;

    // Análisis de elasticidad
    html += `<div class="risk-section">`;
    html += `<h5>Sensibilidad del Mercado</h5>`;
    const elasticity = parseFloat(inputs.priceElasticity);
    if (elasticity < 0.5) {
        html += `<p class="risk-success">✅ Baja elasticidad (${elasticity}): Los clientes son poco sensibles al precio. Puedes mantener márgenes más altos.</p>`;
    } else if (elasticity < 1.0) {
        html += `<p class="risk-info">Elasticidad moderada (${elasticity}): Sensibilidad normal al precio. Mantén competitividad razonable.</p>`;
    } else if (elasticity < 2.0) {
        html += `<p class="risk-moderate">⚠️ Alta elasticidad (${elasticity}): Los clientes son muy sensibles al precio. Pequeños aumentos pueden reducir ventas significativamente.</p>`;
    } else {
        html += `<p class="risk-warning">⚠️ Elasticidad muy alta (${elasticity}): Mercado extremadamente sensible al precio. Evita aumentos de precio.</p>`;
    }
    html += `</div>`;

    // Análisis de participación de mercado
    html += `<div class="risk-section">`;
    html += `<h5>Objetivo de Participación de Mercado</h5>`;
    const marketShare = parseFloat(inputs.marketShare);
    if (marketShare < 10) {
        html += `<p class="risk-info">Objetivo de nicho (${marketShare}%): Permite márgenes más altos con menos volumen.</p>`;
    } else if (marketShare < 25) {
        html += `<p class="risk-info">Objetivo moderado (${marketShare}%): Balance entre precio y volumen requerido.</p>`;
    } else if (marketShare < 40) {
        html += `<p class="risk-moderate">⚠️ Objetivo ambicioso (${marketShare}%): Requiere precios muy competitivos y fuerte diferenciación.</p>`;
    } else {
        html += `<p class="risk-warning">⚠️ Objetivo de liderazgo (${marketShare}%): Requiere estrategia agresiva de precio o ventaja competitiva significativa.</p>`;
    }
    html += `</div>`;

    // Recomendaciones
    html += `<div class="risk-section">`;
    html += `<h5>Recomendaciones</h5>`;
    html += `<ul class="recommendations-list">`;
    recommendations.forEach(rec => {
        html += `<li>${rec}</li>`;
    });
    html += `</ul>`;
    html += `</div>`;

    html += `</div>`;

    elements.riskAnalysis.innerHTML = html;
}

function addScenario() {
    const inputs = getCurrentInputs();
    const calculator = new PricingCalculator(inputs);
    const results = calculator.calculate();

    scenarioCounter++;
    scenarios.push({
        id: scenarioCounter,
        name: `Escenario ${scenarioCounter}`,
        inputs,
        results
    });

    displayScenariosTable();
}

function displayScenariosTable() {
    if (scenarios.length === 0) {
        elements.scenariosTable.innerHTML = '<p class="info-text">No hay escenarios guardados. Agregue escenarios para compararlos.</p>';
        return;
    }

    let html = `
        <table>
            <thead>
                <tr>
                    <th>Escenario</th>
                    <th>Costo Fab.</th>
                    <th>Flete</th>
                    <th>Imp. Import.</th>
                    <th>Margen Fab.</th>
                    <th>Margen Dist.</th>
                    <th>Cantidad</th>
                    <th>Precio Final</th>
                    <th>Revenue Total</th>
                    <th>vs Competencia</th>
                    <th>Competitividad</th>
                    <th>Acción</th>
                </tr>
            </thead>
            <tbody>
    `;

    scenarios.forEach(scenario => {
        const diffClass = scenario.results.competitorDiff > 0 ? 'negative' : 'positive';
        const diffSign = scenario.results.competitorDiff > 0 ? '+' : '';

        html += `
            <tr>
                <td><strong>${scenario.name}</strong></td>
                <td>$${parseFloat(scenario.inputs.manufacturingCost).toFixed(2)}</td>
                <td>$${parseFloat(scenario.inputs.freight).toFixed(2)}</td>
                <td>${parseFloat(scenario.inputs.importTax).toFixed(1)}%</td>
                <td>${parseFloat(scenario.inputs.manufacturerMargin).toFixed(1)}%</td>
                <td>${scenario.inputs.useMarkup ? parseFloat(scenario.inputs.distributionMarkup).toFixed(1) + '% (M)' : parseFloat(scenario.inputs.distributionMargin).toFixed(1) + '%'}</td>
                <td>${parseInt(scenario.inputs.quantity).toLocaleString()}</td>
                <td><strong>$${scenario.results.finalPrice.toFixed(2)}</strong></td>
                <td>$${scenario.results.totalRevenue.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
                <td class="${diffClass}">${diffSign}$${scenario.results.competitorDiff.toFixed(2)}</td>
                <td>${scenario.results.competitivenessIndex.toFixed(2)}</td>
                <td><button class="scenario-delete" onclick="deleteScenario(${scenario.id})">Eliminar</button></td>
            </tr>
        `;
    });

    html += `
            </tbody>
        </table>
    `;

    elements.scenariosTable.innerHTML = html;
}

function deleteScenario(id) {
    scenarios = scenarios.filter(s => s.id !== id);
    displayScenariosTable();
}

function clearScenarios() {
    scenarios = [];
    scenarioCounter = 0;
    displayScenariosTable();
}

function optimizeMargins() {
    const inputs = getCurrentInputs();
    const calculator = new PricingCalculator(inputs);
    const optimization = calculator.optimizeMargins();

    if (!optimization.feasible) {
        elements.optimizationResults.innerHTML = `
            <div class="optimization-card" style="background: linear-gradient(135deg, #ef4444, #dc2626);">
                <h3>Optimización No Viable</h3>
                <p>${optimization.message}</p>
            </div>
        `;
        return;
    }

    let html = '';

    // Estrategia Balanceada
    html += createOptimizationCard(
        'Estrategia Balanceada (50/50)',
        'Distribución equilibrada entre fabricante y distribuidor',
        optimization.strategies.balanced
    );

    // Estrategia Fabricante
    html += createOptimizationCard(
        'Estrategia Pro-Fabricante (60/40)',
        'Favorece el margen del fabricante',
        optimization.strategies.manufacturerFocus
    );

    // Estrategia Distribuidor
    html += createOptimizationCard(
        'Estrategia Pro-Distribuidor (40/60)',
        'Favorece el margen del distribuidor',
        optimization.strategies.distributorFocus
    );

    // Estrategia Agresiva
    if (optimization.strategies.aggressive) {
        html += createOptimizationCard(
            'Estrategia Agresiva (90% vs competencia)',
            'Maximiza participación de mercado',
            optimization.strategies.aggressive,
            true
        );
    }

    elements.optimizationResults.innerHTML = html;
}

function createOptimizationCard(title, description, strategy, isAgressive = false) {
    const gradient = isAgressive
        ? 'linear-gradient(135deg, #f59e0b, #d97706)'
        : 'linear-gradient(135deg, #10b981, #059669)';

    return `
        <div class="optimization-card" style="background: ${gradient};">
            <h3>${title}</h3>
            <p style="opacity: 0.9; margin-bottom: 15px; font-size: 0.9rem;">${description}</p>
            <div class="opt-item">
                <div class="opt-label">Margen Fabricante (sobre venta):</div>
                <div class="opt-value">${strategy.manufacturerMargin.toFixed(2)}%</div>
            </div>
            <div class="opt-item">
                <div class="opt-label">Margen Distribuidor (sobre venta):</div>
                <div class="opt-value">${strategy.distributorMargin.toFixed(2)}%</div>
            </div>
            <div class="opt-item">
                <div class="opt-label">Markup Distribuidor (sobre costo):</div>
                <div class="opt-value">${strategy.distributorMarkup.toFixed(2)}%</div>
            </div>
            <div class="opt-item">
                <div class="opt-label">Precio Final:</div>
                <div class="opt-value">$${strategy.finalPrice.toFixed(2)}</div>
            </div>
            <div class="opt-item">
                <div class="opt-label">Margen Total:</div>
                <div class="opt-value">$${strategy.totalMargin.toFixed(2)}</div>
            </div>
        </div>
    `;
}

function displaySensitivityAnalysis(inputs) {
    const variations = [-10, -5, 5, 10]; // Variaciones porcentuales
    const parameters = [
        { key: 'manufacturingCost', label: 'Costo de Fabricación' },
        { key: 'freight', label: 'Flete' },
        { key: 'importTax', label: 'Impuestos Import.' },
        { key: 'manufacturerMargin', label: 'Margen Fabricante' },
        { key: inputs.useMarkup ? 'distributionMarkup' : 'distributionMargin', label: inputs.useMarkup ? 'Markup Distribuidor' : 'Margen Distribuidor' }
    ];

    let html = '';

    parameters.forEach(param => {
        html += `<div class="sensitivity-card">`;
        html += `<h4>${param.label}</h4>`;

        variations.forEach(variation => {
            const modifiedInputs = { ...inputs };
            const originalValue = parseFloat(inputs[param.key]);
            modifiedInputs[param.key] = originalValue * (1 + variation / 100);

            const calculator = new PricingCalculator(modifiedInputs);
            const results = calculator.calculate();

            const originalCalculator = new PricingCalculator(inputs);
            const originalResults = originalCalculator.calculate();

            const priceDiff = results.finalPrice - originalResults.finalPrice;
            const priceChangePercent = (priceDiff / originalResults.finalPrice) * 100;

            const changeClass = priceDiff > 0 ? 'negative' : 'positive';
            const changeSign = priceDiff > 0 ? '+' : '';

            html += `
                <div class="sensitivity-item">
                    <span>${variation > 0 ? '+' : ''}${variation}%:</span>
                    <span class="${changeClass}">
                        ${changeSign}$${priceDiff.toFixed(2)} (${changeSign}${priceChangePercent.toFixed(2)}%)
                    </span>
                </div>
            `;
        });

        html += `</div>`;
    });

    elements.sensitivityAnalysis.innerHTML = html;
}

// Sincronizar margen y markup
function syncMarginMarkup(sourceIsMargin) {
    if (sourceIsMargin) {
        // Convertir margen (sobre venta) a markup (sobre costo)
        // Markup = Margen / (1 - Margen)
        const margin = parseFloat(elements.distributionMargin.value) / 100;
        if (margin < 1) {
            const markup = (margin / (1 - margin)) * 100;
            elements.distributionMarkup.value = markup.toFixed(2);
        }
    } else {
        // Convertir markup (sobre costo) a margen (sobre venta)
        // Margen = Markup / (1 + Markup)
        const markup = parseFloat(elements.distributionMarkup.value) / 100;
        const margin = (markup / (1 + markup)) * 100;
        elements.distributionMargin.value = margin.toFixed(2);
    }
}

// Event Listeners
elements.calculateBtn.addEventListener('click', calculatePrice);
elements.addScenarioBtn.addEventListener('click', addScenario);
elements.optimizeBtn.addEventListener('click', optimizeMargins);
elements.clearScenariosBtn.addEventListener('click', clearScenarios);

elements.showSensitivity.addEventListener('change', (e) => {
    if (e.target.checked) {
        displaySensitivityAnalysis(getCurrentInputs());
    } else {
        elements.sensitivityAnalysis.innerHTML = '';
    }
});

// Sincronizar margen y markup cuando cambian
elements.distributionMargin.addEventListener('input', () => {
    if (!elements.useMarkup.checked) {
        syncMarginMarkup(true);
    }
});

elements.distributionMarkup.addEventListener('input', () => {
    if (elements.useMarkup.checked) {
        syncMarginMarkup(false);
    }
});

// Cambiar modo entre margen y markup
elements.useMarkup.addEventListener('change', () => {
    calculatePrice();
});

// Auto-calcular cuando cambian los inputs
const autoCalculateInputs = [
    elements.manufacturingCost,
    elements.freight,
    elements.importTax,
    elements.manufacturerMargin,
    elements.distributionMargin,
    elements.distributionMarkup,
    elements.quantity,
    elements.competitorPrice,
    elements.marketShare,
    elements.priceElasticity
];

autoCalculateInputs.forEach(input => {
    input.addEventListener('input', () => {
        calculatePrice();
    });
});

// Cálculo inicial
calculatePrice();
