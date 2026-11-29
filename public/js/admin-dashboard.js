for (const bar of document.querySelectorAll('.dashboard-chart-bar[data-bar-height]')) {
    bar.style.setProperty('--bar-height', bar.dataset.barHeight + '%');
}
