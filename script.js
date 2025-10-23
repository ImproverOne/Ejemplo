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

        // Precio del fabricante (costo total + margen del fabricante)
        const manufacturerPrice = totalCost * (1 + this.manufacturerMargin / 100);

        // Precio final al cliente (precio fabricante + margen de distribución)
        const finalPrice = manufacturerPrice * (1 + this.distributionMargin / 100);

        // Márgenes en valor absoluto
        const manufacturerMarginAmount = manufacturerPrice - totalCost;
        const distributionMarginAmount = finalPrice - manufacturerPrice;
        const totalMarginAmount = manufacturerMarginAmount + distributionMarginAmount;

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
        const strategy4 = this.calculateOptimalDistribution(totalCost, aggressivePrice, 0.5, 0.5);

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

        const manufacturerMarginPercent = (manufacturerMarginAmount / totalCost) * 100;
        const distributorMarginPercent = (distributorMarginAmount / manufacturerPrice) * 100;

        return {
            manufacturerMargin: manufacturerMarginPercent,
            distributorMargin: distributorMarginPercent,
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
                    <th>Precio Final</th>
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
                <td>${parseFloat(scenario.inputs.distributionMargin).toFixed(1)}%</td>
                <td><strong>$${scenario.results.finalPrice.toFixed(2)}</strong></td>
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
    html += createOptimizationCard(
        'Estrategia Agresiva (90% vs competencia)',
        'Maximiza participación de mercado',
        optimization.strategies.aggressive,
        true
    );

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
                <div class="opt-label">Margen Fabricante:</div>
                <div class="opt-value">${strategy.manufacturerMargin.toFixed(2)}%</div>
            </div>
            <div class="opt-item">
                <div class="opt-label">Margen Distribuidor:</div>
                <div class="opt-value">${strategy.distributorMargin.toFixed(2)}%</div>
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
        { key: 'distributionMargin', label: 'Margen Distribuidor' }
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

// Auto-calcular cuando cambian los inputs
const autoCalculateInputs = [
    elements.manufacturingCost,
    elements.freight,
    elements.importTax,
    elements.manufacturerMargin,
    elements.distributionMargin,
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
