document.addEventListener('DOMContentLoaded', () => {
    const fromCurrencySelect = document.getElementById('from-currency');
    const toCurrencySelect = document.getElementById('to-currency');
    const swapBtn = document.getElementById('swap-btn');
    
    // View switching
    const navRates = document.getElementById('nav-rates');
    const navCharts = document.getElementById('nav-charts');
    const viewRates = document.getElementById('view-rates');
    const viewCharts = document.getElementById('view-charts');

    // Rates view elements
    const convertedAmountDisplay = document.getElementById('converted-amount');
    const targetCurrencyLabel = document.getElementById('target-currency-label');
    const rateInfoDisplay = document.getElementById('rate-info');

    // Charts view elements
    const ctx = document.getElementById('rateChart').getContext('2d');
    let rateChart;

    let exchangeRates = {};
    const priorityCurrencies = ['USD', 'EUR', 'JPY', 'GBP', 'AUD', 'CAD', 'CHF', 'CNY', 'HKD', 'NZD'];
    
    const currencySymbols = {
        'USD': '$', 'EUR': '€', 'JPY': '¥', 'GBP': '£', 'AUD': 'A$',
        'CAD': 'C$', 'CHF': 'CHF', 'CNY': '¥', 'HKD': 'HK$', 'NZD': 'NZ$'
    };

    let currentView = 'rates'; // 'rates' or 'charts'

    // Switch Views
    function switchView(viewName) {
        currentView = viewName;
        if (viewName === 'rates') {
            viewRates.style.display = 'block';
            viewCharts.style.display = 'none';
            navRates.style.color = 'var(--primary)';
            navCharts.style.color = 'var(--ink)';
            calculateExchange();
        } else {
            viewRates.style.display = 'none';
            viewCharts.style.display = 'block';
            navRates.style.color = 'var(--ink)';
            navCharts.style.color = 'var(--primary)';
            updateChart();
        }
    }

    navRates.addEventListener('click', (e) => {
        e.preventDefault();
        switchView('rates');
    });

    navCharts.addEventListener('click', (e) => {
        e.preventDefault();
        switchView('charts');
    });

    // Fetch initial exchange rates
    async function fetchExchangeRates() {
        try {
            const response = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
            const data = await response.json();
            exchangeRates = data.rates;
            
            populateCurrencyDropdowns();
            calculateExchange();
        } catch (error) {
            console.error('Error fetching exchange rates:', error);
            rateInfoDisplay.textContent = 'Failed to load exchange rates. Please try again later.';
        }
    }

    function populateCurrencyDropdowns() {
        const currencies = Object.keys(exchangeRates);
        
        currencies.sort((a, b) => {
            const indexA = priorityCurrencies.indexOf(a);
            const indexB = priorityCurrencies.indexOf(b);
            
            if (indexA !== -1 && indexB !== -1) return indexA - indexB;
            if (indexA !== -1) return -1;
            if (indexB !== -1) return 1;
            return a.localeCompare(b);
        });

        const optionsHtml = currencies.map(currency => {
            const symbol = currencySymbols[currency] ? ` (${currencySymbols[currency]})` : '';
            return `<option value="${currency}">${currency}${symbol}</option>`;
        }).join('');

        fromCurrencySelect.innerHTML = optionsHtml;
        toCurrencySelect.innerHTML = optionsHtml;

        fromCurrencySelect.value = 'USD';
        toCurrencySelect.value = 'JPY';
    }

    // Rates logic
    function calculateExchange() {
        if (currentView !== 'rates') return;
        
        const fromCurrency = fromCurrencySelect.value;
        const toCurrency = toCurrencySelect.value;

        if (!exchangeRates[fromCurrency] || !exchangeRates[toCurrency]) return;

        const rate = exchangeRates[toCurrency] / exchangeRates[fromCurrency];
        
        const currentDisplayedValue = parseFloat(convertedAmountDisplay.textContent.replace(/,/g, '')) || 0;
        animateValue(convertedAmountDisplay, currentDisplayedValue, rate, 600);
        
        targetCurrencyLabel.textContent = toCurrency;
        rateInfoDisplay.textContent = `1 ${fromCurrency} = ${rate.toFixed(4)} ${toCurrency}`;
    }

    function animateValue(obj, start, end, duration) {
        let startTimestamp = null;
        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            
            const easeProgress = 1 - Math.pow(1 - progress, 4);
            const current = start + (end - start) * easeProgress;
            
            let decimalPlaces = 2;
            if (current > 1000 || end > 1000) decimalPlaces = 0;
            if (current < 1 && current > 0) decimalPlaces = 4;

            obj.textContent = current.toLocaleString('en-US', {
                minimumFractionDigits: decimalPlaces,
                maximumFractionDigits: decimalPlaces
            });
            
            if (progress < 1) {
                window.requestAnimationFrame(step);
            } else {
                obj.textContent = end.toLocaleString('en-US', {
                    minimumFractionDigits: decimalPlaces,
                    maximumFractionDigits: decimalPlaces
                });
            }
        };
        window.requestAnimationFrame(step);
    }

    // Charts logic
    let currentChartDays = 30;
    let currentChartLabel = '1M';
    const chartTitle = document.getElementById('chart-title');
    
    // Setup time toggles dynamically once added to DOM
    // The toggles might not exist when the script runs if they are hidden, but they are in DOM.
    const timeToggles = document.querySelectorAll('.time-toggle');
    timeToggles.forEach(toggle => {
        toggle.addEventListener('click', (e) => {
            timeToggles.forEach(t => t.classList.remove('active'));
            e.target.classList.add('active');
            currentChartDays = parseInt(e.target.getAttribute('data-days'));
            currentChartLabel = e.target.getAttribute('data-label');
            chartTitle.textContent = `PERFORMANCE CHART (${currentChartLabel})`;
            updateChart();
        });
    });

    function generateMockData(currentRate, days) {
        const labels = [];
        const data = [];
        let rate = currentRate * (1 - (Math.random() * 0.2 - 0.1)); 
        
        const points = Math.min(days, 100);
        const stepDays = days / points;

        const today = new Date();
        for (let i = points; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(date.getDate() - Math.round(i * stepDays));
            
            if (days <= 365) {
                labels.push(`${date.getMonth() + 1}/${date.getDate()}`);
            } else {
                labels.push(`${date.getFullYear()}/${date.getMonth() + 1}`);
            }
            
            const volatility = days > 365 ? 0.05 : 0.02;
            const change = (Math.random() - 0.45) * volatility * rate; 
            rate += change;
            if (rate <= 0) rate = currentRate * 0.1;
            data.push(rate);
        }
        data[data.length - 1] = currentRate;
        return { labels, data };
    }

    function updateChart() {
        if (currentView !== 'charts') return;
        
        const fromCurrency = fromCurrencySelect.value;
        const toCurrency = toCurrencySelect.value;

        if (!exchangeRates[fromCurrency] || !exchangeRates[toCurrency]) return;

        const currentRate = exchangeRates[toCurrency] / exchangeRates[fromCurrency];
        const { labels, data } = generateMockData(currentRate, currentChartDays);

        if (rateChart) {
            rateChart.destroy();
        }

        Chart.defaults.color = '#969696';
        Chart.defaults.font.family = 'Inter';

        rateChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: `${fromCurrency} to ${toCurrency}`,
                    data: data,
                    borderColor: '#da291c',
                    backgroundColor: 'rgba(218, 41, 28, 0.1)',
                    borderWidth: 2,
                    pointRadius: 0,
                    pointHitRadius: 10,
                    pointHoverRadius: 4,
                    fill: true,
                    tension: 0.1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: '#303030',
                        titleColor: '#ffffff',
                        bodyColor: '#ffffff',
                        borderColor: '#ebebeb',
                        borderWidth: 1,
                        callbacks: {
                            label: function(context) {
                                return `1 ${fromCurrency} = ${context.parsed.y.toFixed(4)} ${toCurrency}`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        grid: { color: '#303030', drawBorder: false }
                    },
                    y: {
                        grid: { color: '#303030', drawBorder: false }
                    }
                }
            }
        });
    }

    // Event Listeners
    swapBtn.addEventListener('click', () => {
        const temp = fromCurrencySelect.value;
        fromCurrencySelect.value = toCurrencySelect.value;
        toCurrencySelect.value = temp;
        
        swapBtn.style.transform = 'rotate(180deg)';
        setTimeout(() => {
            swapBtn.style.transition = 'none';
            swapBtn.style.transform = 'rotate(0deg)';
            setTimeout(() => {
                swapBtn.style.transition = 'all 0.2s';
            }, 10);
        }, 200);

        if (currentView === 'rates') {
            calculateExchange();
        } else {
            updateChart();
        }
    });

    fromCurrencySelect.addEventListener('change', () => {
        if (currentView === 'rates') calculateExchange();
        else updateChart();
    });
    
    toCurrencySelect.addEventListener('change', () => {
        if (currentView === 'rates') calculateExchange();
        else updateChart();
    });

    // Initialize
    fetchExchangeRates();
});
