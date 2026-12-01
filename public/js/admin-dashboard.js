let metric = 'revenue';
let chartObserver;

function initialiseChart() {
    chartObserver?.disconnect();
    const chart = document.querySelector('[data-revenue-chart]');
    if (!chart) return;
    const svg = chart.querySelector('svg');
    chart.dataset.metric = metric;
    const card = chart.closest('.dashboard-revenue');
    const total = card.querySelector('[data-chart-total]');
    const note = card.querySelector('[data-chart-note]');
    const unavailable = metric === 'profit';
    chart.querySelector('[data-chart-empty]').hidden = !unavailable;
    chart.querySelector('.dashboard-chart-values').hidden = metric !== 'revenue';
    card.querySelectorAll('[data-chart-metric]').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.chartMetric === metric));
    });
    note.textContent = metric === 'orders' ? 'Orders placed, across all statuses.'
        : unavailable ? 'Gross profit by order date.' : 'Delivered orders by order date, including delivery fees.';
    total.innerHTML = total.dataset.revenue;
    if (metric === 'orders') total.textContent = Number(total.dataset.orders).toLocaleString('en');
    if (unavailable) {
        total.textContent = '—';
        svg.replaceChildren();
        return;
    }
    const series = Array.from(chart.querySelectorAll('[data-cents]'), item => ({
        value: metric === 'orders' ? Number(item.dataset.orders) : Number(item.dataset.cents) / 100,
        axis: item.dataset.axis,
        label: item.dataset.label,
    }));
    const money = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });
    const scaleLabel = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
    const svgNode = (name, attributes, content) => {
        const node = document.createElementNS('http://www.w3.org/2000/svg', name);
        Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
        if (content !== undefined) node.textContent = content;
        return node;
    };

    chartObserver = new ResizeObserver(([entry]) => {
        const { width, height } = entry.contentRect;
        if (width < 80 || height < 60) return;
        const right = width - 5;
        const bottom = height - 22;
        const plotHeight = bottom - 12;
        const rawStep = Math.max(...series.map(point => point.value), 1) / 4;
        const magnitude = 10 ** Math.floor(Math.log10(rawStep));
        const step = metric === 'orders' ? Math.ceil(rawStep) : [1, 2, 2.5, 5, 10].find(unit => unit * magnitude >= rawStep) * magnitude;
        const axisLabels = Array.from({ length: 5 }, (_, tick) => scaleLabel.format(tick * step));
        const left = Math.max(...axisLabels.map(label => label.length)) * 7 + 6;
        const points = series.map((point, index) => ({
            ...point,
            x: series.length === 1 ? (left + right) / 2 : left + (right - left) * index / (series.length - 1),
            y: bottom - point.value / (4 * step) * plotHeight,
        }));

        svg.setAttribute('aria-label', metric === 'orders' ? 'Order trend' : 'Revenue trend in JOD');
        svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
        const nodes = [];
        for (let tick = 0; tick <= 4; tick++) {
            const y = bottom - tick * plotHeight / 4;
            nodes.push(svgNode('line', { x1: left, x2: right, y1: y, y2: y, class: 'dashboard-chart-grid' }));
            nodes.push(svgNode('text', { x: 0, y: y + 4 }, axisLabels[tick]));
        }

        if (points.length > 1) {
            const first = points[0];
            const last = points.at(-1);
            let line = `M ${first.x},${first.y}`;
            for (let index = 1; index < points.length; index++) {
                const previous = points[index - 1];
                const current = points[index];
                const mid = (previous.x + current.x) / 2;
                line += ` C ${mid},${previous.y} ${mid},${current.y} ${current.x},${current.y}`;
            }
            nodes.push(svgNode('path', { d: `${line} L ${last.x},${bottom} L ${first.x},${bottom} Z`, class: 'dashboard-chart-area' }));
            nodes.push(svgNode('path', { d: line, class: 'dashboard-chart-line' }));
        }

        points.forEach((point, index) => {
            const label = `${point.label}: ${money.format(point.value)} ${metric === 'orders' ? 'orders' : 'JOD'}`;
            const dot = svgNode('circle', { cx: point.x, cy: point.y, r: 4, class: 'dashboard-chart-point', tabindex: 0, 'aria-label': label });
            dot.append(svgNode('title', {}, label));
            nodes.push(dot);
            const skip = index % Math.max(1, Math.ceil(points.length * 48 / (right - left))) !== 0;
            if (!skip || index === 0 || index === points.length - 1) {
                const anchor = points.length === 1 ? 'middle' : index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle';
                nodes.push(svgNode('text', { x: point.x, y: height - 8, 'text-anchor': anchor }, point.axis));
            }
        });

        svg.replaceChildren(...nodes);
    });
    chartObserver.observe(chart);
}

function syncDates(form) {
    const custom = form.elements.period.value === 'custom';
    const dates = form.querySelector('[data-custom-dates]');
    dates.hidden = !custom;
    dates.querySelectorAll('input').forEach(input => { input.disabled = !custom; });
}

function refreshDashboard() {
    const total = document.querySelector('[data-chart-total]');
    if (total) total.dataset.revenue = total.innerHTML;
    document.querySelectorAll('[data-dashboard-filter]').forEach(syncDates);
    initialiseChart();
}

document.addEventListener('click', event => {
    const button = event.target.closest('[data-chart-metric]');
    if (button) {
        metric = button.dataset.chartMetric;
        initialiseChart();
    }
});
document.addEventListener('change', event => {
    const form = event.target.closest('[data-dashboard-filter]');
    if (!form || event.target.name !== 'period') return;
    syncDates(form);
});
refreshDashboard();
