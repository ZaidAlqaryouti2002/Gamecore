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
    const profit = metric === 'profit';
    const missing = Number(chart.dataset.missing);
    const unavailable = profit && missing > 0 && !Number(chart.dataset.known);
    chart.querySelector('[data-chart-empty]').hidden = !unavailable;
    chart.querySelector('.dashboard-chart-values').hidden = metric !== 'revenue';
    card.querySelectorAll('[data-chart-metric]').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.chartMetric === metric));
    });
    note.textContent = metric === 'orders' ? 'Orders placed, across all statuses.'
        : 'Delivered orders by order date, including delivery fees.';
    if (profit) {
        note.textContent = 'Delivered sales minus product costs, excluding delivery fees.';
        if (missing) note.textContent += ' Excluded ' + missing + ' units without recorded costs.';
        else if (!Number(chart.dataset.known)) note.textContent = 'No delivered items in this period.';
    }
    total.innerHTML = total.dataset.revenue;
    if (metric === 'orders') total.textContent = Number(total.dataset.orders).toLocaleString('en');
    if (unavailable) {
        total.textContent = '—';
        svg.replaceChildren();
        return;
    }
    const series = Array.from(chart.querySelectorAll('[data-cents]'), item => ({
        value: metric === 'orders' ? Number(item.dataset.orders) : Number(profit ? item.dataset.profit : item.dataset.cents) / 100,
        axis: item.dataset.axis,
        label: item.dataset.label,
    }));
    if (profit) {
        const sum = series.reduce((total, point) => total + point.value, 0);
        total.textContent = sum.toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ';
        const currency = document.createElement('small');
        currency.textContent = 'JOD';
        total.append(currency);
    }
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
        const values = series.map(point => point.value);
        const low = Math.min(0, ...values);
        const high = Math.max(0, ...values);
        const rawStep = Math.max(high - low, 1) / 4;
        const magnitude = 10 ** Math.floor(Math.log10(rawStep));
        const step = metric === 'orders' ? Math.ceil(rawStep) : [1, 2, 2.5, 5, 10].find(unit => unit * magnitude >= rawStep) * magnitude;
        const minimum = Math.floor(low / step) * step;
        const ticks = Math.max(4, Math.ceil((high - minimum) / step));
        const zero = bottom + minimum / (ticks * step) * plotHeight;
        const axisLabels = Array.from({ length: ticks + 1 }, (_, tick) => scaleLabel.format(minimum + tick * step));
        const left = Math.max(...axisLabels.map(label => label.length)) * 7 + 6;
        const points = series.map((point, index) => ({
            ...point,
            x: series.length === 1 ? (left + right) / 2 : left + (right - left) * index / (series.length - 1),
            y: bottom - (point.value - minimum) / (ticks * step) * plotHeight,
        }));

        svg.setAttribute('aria-label', metric === 'orders' ? 'Order trend' : profit ? 'Gross profit trend in JOD' : 'Revenue trend in JOD');
        svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
        const nodes = [];
        for (let tick = 0; tick <= ticks; tick++) {
            const y = bottom - tick * plotHeight / ticks;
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
            nodes.push(svgNode('path', { d: `${line} L ${last.x},${zero} L ${first.x},${zero} Z`, class: 'dashboard-chart-area' }));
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

const dashboardMenus = document.querySelectorAll('.dashboard-header-tools > details');
document.addEventListener('click', event => {
    for (const menu of dashboardMenus) {
        if (menu.open && !menu.contains(event.target)) menu.open = false;
    }
});
document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    for (const menu of dashboardMenus) {
        if (!menu.open) continue;
        const restoreFocus = menu.contains(document.activeElement);
        menu.open = false;
        if (restoreFocus) menu.querySelector('summary').focus();
    }
});

for (const input of document.querySelectorAll('[data-custom-dates] input[type="date"]')) {
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'dashboard-calendar-trigger';
    trigger.setAttribute('aria-expanded', 'false');
    const panel = document.createElement('div');
    panel.className = 'dashboard-calendar';
    panel.hidden = true;
    const dateAt = value => new Date(value + 'T12:00:00');
    const dayLabel = new Intl.DateTimeFormat('en', { dateStyle: 'medium' });
    const monthLabel = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' });
    const iso = date => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
    let month;

    function updateLabel() {
        const label = input.labels[0].textContent.trim();
        trigger.textContent = input.value ? dayLabel.format(dateAt(input.value)) : 'Choose date';
        trigger.setAttribute('aria-label', label + ': ' + trigger.textContent);
    }

    function render() {
        const year = month.getFullYear();
        const index = month.getMonth();
        const heading = document.createElement('div');
        heading.className = 'dashboard-calendar-heading';
        for (const offset of [-1, 0, 1]) {
            if (!offset) {
                const title = document.createElement('strong');
                title.textContent = monthLabel.format(month);
                title.setAttribute('aria-live', 'polite');
                heading.append(title);
                continue;
            }
            const button = document.createElement('button');
            button.type = 'button';
            button.innerHTML = offset < 0 ? '<i class="bi bi-chevron-left" aria-hidden="true"></i>' : '<i class="bi bi-chevron-right" aria-hidden="true"></i>';
            button.setAttribute('aria-label', offset < 0 ? 'Previous month' : 'Next month');
            const next = new Date(year, index + offset, 1, 12);
            button.disabled = offset > 0 && iso(next) > input.max;
            button.addEventListener('click', () => {
                month = next;
                render();
                const buttons = panel.querySelectorAll('.dashboard-calendar-heading button');
                const target = buttons[offset < 0 ? 0 : 1];
                (target.disabled ? buttons[0] : target).focus();
            });
            heading.append(button);
        }
        const days = document.createElement('div');
        days.className = 'dashboard-calendar-days';
        for (const name of ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']) {
            const label = document.createElement('span');
            label.textContent = name;
            days.append(label);
        }
        for (let blank = 0; blank < month.getDay(); blank++) days.append(document.createElement('span'));
        for (let day = 1; day <= new Date(year, index + 1, 0).getDate(); day++) {
            const date = new Date(year, index, day, 12);
            const value = iso(date);
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = day;
            button.disabled = value > input.max;
            button.setAttribute('aria-label', dayLabel.format(date));
            button.setAttribute('aria-pressed', String(value === input.value));
            button.addEventListener('click', () => {
                input.value = value;
                trigger.click();
                updateLabel();
                trigger.focus();
            });
            days.append(button);
        }
        panel.replaceChildren(heading, days);
    }

    updateLabel();
    input.after(trigger, panel);
    input.hidden = true;
    trigger.addEventListener('click', () => {
        const opening = panel.hidden;
        panel.hidden = !opening;
        trigger.setAttribute('aria-expanded', String(opening));
        if (opening) {
            for (const other of input.form.querySelectorAll('.dashboard-calendar-trigger[aria-expanded="true"]')) {
                if (other !== trigger) other.click();
            }
            const date = dateAt(input.value || input.max);
            month = new Date(date.getFullYear(), date.getMonth(), 1, 12);
            render();
        }
    });
    input.closest('details').addEventListener('toggle', event => {
        if (!event.currentTarget.open && !panel.hidden) trigger.click();
    });
    input.form.addEventListener('change', () => {
        if (input.disabled && !panel.hidden) trigger.click();
    });
    input.form.addEventListener('submit', event => {
        const start = input.form.elements.start;
        const end = input.form.elements.end;
        if (input.name === 'end' && !input.disabled && end.value < start.value) {
            event.preventDefault();
            const error = input.form.querySelector('[data-calendar-error]');
            error.textContent = 'End date must be on or after the start date.';
            error.hidden = false;
            trigger.focus();
        }
    });
}
