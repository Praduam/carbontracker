// EcoPulse Frontend State Management and Interactive Logic

// Global State
const state = {
  activeTab: 'dashboard',
  calculatorInputs: {
    carDistance: 50,
    carType: 'petrol',
    publicTransitDistance: 20,
    flightsShort: 2,
    flightsLong: 0,
    electricity: 250,
    gas: 30,
    water: 5000,
    dietType: 'lowMeat',
    foodWaste: 'medium',
    clothingItems: 2,
    electronicsCount: 1,
    shoppingLevel: 'average'
  },
  logs: [], // Footprint log entries
  challenges: [], // List of all static challenges
  acceptedChallenges: [], // Array of challenge IDs
  completedChallenges: [], // Array of challenge IDs
  lastCalculationResult: null // Store calculation results from the API
};

// Calculations factors duplicate on client side for super smooth real-time slider updates
const CLIENT_FACTORS = {
  electricity: 0.38,
  gas: 2.03,
  water: 0.0003,
  car: { petrol: 0.19, diesel: 0.17, hybrid: 0.10, ev: 0.04, none: 0 },
  publicTransit: 0.04,
  flight: { short: 150, long: 750 },
  diet: { meatLover: 240, lowMeat: 150, vegetarian: 105, vegan: 75 },
  foodWaste: { low: 0.9, medium: 1.0, high: 1.25 },
  clothing: 12.5,
  electronics: 150,
  consumptionLevel: { low: 40, average: 100, high: 220 }
};

// Target budgets
const TARGET_BUDGET = 200; // kg CO2e / month
const AVERAGE_BUDGET = 800; // kg CO2e / month

// Initialize the Application
document.addEventListener('DOMContentLoaded', () => {
  // Initialize Lucide Icons
  lucide.createIcons();

  // Load from LocalStorage
  loadStateFromLocalStorage();

  // Initialize Elements and Event Listeners
  initNavigation();
  initCalculatorListeners();
  initMobileMenu();
  initActivityLogActions();

  // Load Challenges list from Server API
  fetchChallenges();

  // Run initial calculations
  updateLiveEstimation();
  refreshDashboard();
});

// Load and Save states
function loadStateFromLocalStorage() {
  const savedInputs = localStorage.getItem('ecopulse_inputs');
  if (savedInputs) {
    state.calculatorInputs = JSON.parse(savedInputs);
    // Apply saved inputs to the DOM values
    applyInputsToDOM();
  }

  const savedLogs = localStorage.getItem('ecopulse_logs');
  if (savedLogs) {
    state.logs = JSON.parse(savedLogs);
  }

  const savedAccepted = localStorage.getItem('ecopulse_accepted');
  if (savedAccepted) {
    state.acceptedChallenges = JSON.parse(savedAccepted);
  }

  const savedCompleted = localStorage.getItem('ecopulse_completed');
  if (savedCompleted) {
    state.completedChallenges = JSON.parse(savedCompleted);
  }

  const savedCalculation = localStorage.getItem('ecopulse_last_calc');
  if (savedCalculation) {
    state.lastCalculationResult = JSON.parse(savedCalculation);
  }
}

function saveStateToLocalStorage() {
  localStorage.setItem('ecopulse_inputs', JSON.stringify(state.calculatorInputs));
  localStorage.setItem('ecopulse_logs', JSON.stringify(state.logs));
  localStorage.setItem('ecopulse_accepted', JSON.stringify(state.acceptedChallenges));
  localStorage.setItem('ecopulse_completed', JSON.stringify(state.completedChallenges));
  if (state.lastCalculationResult) {
    localStorage.setItem('ecopulse_last_calc', JSON.stringify(state.lastCalculationResult));
  }
}

// Navigation Logic
function initNavigation() {
  const navItems = document.querySelectorAll('.nav-item');
  const tabViews = document.querySelectorAll('.tab-view');
  const pageTitle = document.getElementById('page-title');
  const pageSubtitle = document.getElementById('page-subtitle');

  const tabMeta = {
    dashboard: { title: 'Dashboard', subtitle: 'Welcome back! Here is your eco-footprint snapshot.' },
    calculator: { title: 'Carbon Calculator', subtitle: 'Input your energy and travel habits to calculate monthly emissions.' },
    challenges: { title: 'Action Plan', subtitle: 'Commit to carbon-reducing challenges and prioritize green habits.' },
    insights: { title: 'Insights & Analytics', subtitle: 'Deep-dive comparison and localized sustainability projection.' }
  };

  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const tabName = item.getAttribute('data-tab');
      
      // Update sidebar active link
      navItems.forEach(n => n.classList.remove('active'));
      item.classList.add('active');

      // Update View Visibility
      tabViews.forEach(view => {
        view.classList.remove('active-view');
        if (view.id === `view-${tabName}`) {
          view.classList.add('active-view');
        }
      });

      // Update titles
      if (tabMeta[tabName]) {
        pageTitle.textContent = tabMeta[tabName].title;
        pageSubtitle.textContent = tabMeta[tabName].subtitle;
      }

      state.activeTab = tabName;

      // Close mobile menu if open
      document.getElementById('app-sidebar').classList.remove('menu-open');

      // Trigger redraws if necessary
      if (tabName === 'dashboard') {
        refreshDashboard();
      } else if (tabName === 'insights') {
        renderInsightsTab();
      }
    });
  });

  // Empty state button link
  document.getElementById('empty-state-calc-btn').addEventListener('click', () => {
    document.getElementById('nav-calculator').click();
  });
}

// Mobile Menu toggle
function initMobileMenu() {
  const toggleBtn = document.getElementById('menu-toggle-btn');
  const sidebar = document.getElementById('app-sidebar');

  toggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    sidebar.classList.toggle('menu-open');
  });

  // Close sidebar clicking outside
  document.addEventListener('click', (e) => {
    if (sidebar.classList.contains('menu-open') && !sidebar.contains(e.target) && e.target !== toggleBtn) {
      sidebar.classList.remove('menu-open');
    }
  });
}

// Apply LocalStorage inputs back to sliders/dropdowns/radios on load
function applyInputsToDOM() {
  const inputs = state.calculatorInputs;
  
  // Set slider values & text
  const sliders = [
    { id: 'input-car-distance', valId: 'val-car-distance' },
    { id: 'input-transit-distance', valId: 'val-transit-distance' },
    { id: 'input-flights-short', valId: 'val-flights-short' },
    { id: 'input-flights-long', valId: 'val-flights-long' },
    { id: 'input-electricity', valId: 'val-electricity' },
    { id: 'input-gas', valId: 'val-gas' },
    { id: 'input-water', valId: 'val-water' },
    { id: 'input-clothing', valId: 'val-clothing' },
    { id: 'input-electronics', valId: 'val-electronics' }
  ];

  sliders.forEach(slider => {
    const el = document.getElementById(slider.id);
    const key = slider.id.replace('input-', '').replace('-distance', 'Distance').replace('-items', 'Items').replace('-count', 'Count');
    
    // Map IDs to specific keys
    let apiKey = '';
    if (slider.id === 'input-car-distance') apiKey = 'carDistance';
    else if (slider.id === 'input-transit-distance') apiKey = 'publicTransitDistance';
    else if (slider.id === 'input-flights-short') apiKey = 'flightsShort';
    else if (slider.id === 'input-flights-long') apiKey = 'flightsLong';
    else if (slider.id === 'input-electricity') apiKey = 'electricity';
    else if (slider.id === 'input-gas') apiKey = 'gas';
    else if (slider.id === 'input-water') apiKey = 'water';
    else if (slider.id === 'input-clothing') apiKey = 'clothingItems';
    else if (slider.id === 'input-electronics') apiKey = 'electronicsCount';

    if (el && inputs[apiKey] !== undefined) {
      el.value = inputs[apiKey];
      document.getElementById(slider.valId).textContent = inputs[apiKey];
    }
  });

  // Selects
  const carTypeSelect = document.getElementById('input-car-type');
  if (carTypeSelect && inputs.carType) carTypeSelect.value = inputs.carType;

  const dietTypeSelect = document.getElementById('input-diet-type');
  if (dietTypeSelect && inputs.dietType) dietTypeSelect.value = inputs.dietType;

  const shoppingSelect = document.getElementById('input-shopping-level');
  if (shoppingSelect && inputs.shoppingLevel) shoppingSelect.value = inputs.shoppingLevel;

  // Radios
  if (inputs.foodWaste) {
    const radio = document.querySelector(`input[name="input-food-waste"][value="${inputs.foodWaste}"]`);
    if (radio) radio.checked = true;
  }
}

// Calculator Form Listeners
function initCalculatorListeners() {
  // Sliders input events
  const sliderMap = [
    { sliderId: 'input-car-distance', valId: 'val-car-distance', stateKey: 'carDistance' },
    { sliderId: 'input-transit-distance', valId: 'val-transit-distance', stateKey: 'publicTransitDistance' },
    { sliderId: 'input-flights-short', valId: 'val-flights-short', stateKey: 'flightsShort' },
    { sliderId: 'input-flights-long', valId: 'val-flights-long', stateKey: 'flightsLong' },
    { sliderId: 'input-electricity', valId: 'val-electricity', stateKey: 'electricity' },
    { sliderId: 'input-gas', valId: 'val-gas', stateKey: 'gas' },
    { sliderId: 'input-water', valId: 'val-water', stateKey: 'water' },
    { sliderId: 'input-clothing', valId: 'val-clothing', stateKey: 'clothingItems' },
    { sliderId: 'input-electronics', valId: 'val-electronics', stateKey: 'electronicsCount' }
  ];

  sliderMap.forEach(item => {
    const el = document.getElementById(item.sliderId);
    if (el) {
      el.addEventListener('input', (e) => {
        const value = parseInt(e.target.value, 10);
        document.getElementById(item.valId).textContent = value;
        state.calculatorInputs[item.stateKey] = value;
        updateLiveEstimation();
        saveStateToLocalStorage();
      });
    }
  });

  // Select inputs
  const selectMap = [
    { id: 'input-car-type', stateKey: 'carType' },
    { id: 'input-diet-type', stateKey: 'dietType' },
    { id: 'input-shopping-level', stateKey: 'shoppingLevel' }
  ];

  selectMap.forEach(item => {
    const el = document.getElementById(item.id);
    if (el) {
      el.addEventListener('change', (e) => {
        state.calculatorInputs[item.stateKey] = e.target.value;
        updateLiveEstimation();
        saveStateToLocalStorage();
      });
    }
  });

  // Radios input
  const foodWasteRadios = document.querySelectorAll('input[name="input-food-waste"]');
  foodWasteRadios.forEach(radio => {
    radio.addEventListener('change', (e) => {
      state.calculatorInputs.foodWaste = e.target.value;
      updateLiveEstimation();
      saveStateToLocalStorage();
    });
  });

  // Calculator Sub-Tabs Switch (Inside Calculator View)
  const calcTabBtns = document.querySelectorAll('.calc-tab-btn');
  const calcContents = document.querySelectorAll('.calc-tab-content');
  calcTabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      calcTabBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const target = btn.getAttribute('data-calc-tab');
      calcContents.forEach(c => {
        c.classList.remove('active');
        if (c.id === `calc-${target}`) {
          c.classList.add('active');
        }
      });
    });
  });

  // Save Footprint Log Button Click
  const btnSave = document.getElementById('btn-save-log');
  btnSave.addEventListener('click', async () => {
    btnSave.innerHTML = `<i data-lucide="loader" class="animate-spin"></i> Saving...`;
    lucide.createIcons();

    const loggedResult = await requestServerCalculation(state.calculatorInputs);
    
    if (loggedResult) {
      // Add entry to logs list
      const timestamp = new Date().toLocaleString();
      const newLog = {
        id: 'log-' + Date.now(),
        timestamp,
        inputs: { ...state.calculatorInputs },
        totals: loggedResult.totals,
        grandTotal: loggedResult.totals.grandTotal
      };
      
      state.logs.unshift(newLog); // prepend
      state.lastCalculationResult = loggedResult;
      saveStateToLocalStorage();
      
      // Update UI
      refreshDashboard();

      // Show temporary positive feedback on button
      btnSave.classList.add('btn-green');
      btnSave.innerHTML = `<i data-lucide="check"></i> Footprint Logged!`;
      lucide.createIcons();

      setTimeout(() => {
        btnSave.classList.remove('btn-green');
        btnSave.innerHTML = `<i data-lucide="check-circle-2"></i> Log Monthly Footprint`;
        lucide.createIcons();
      }, 2000);
      
      // Trigger navigation back to dashboard to view change
      setTimeout(() => {
        document.getElementById('nav-dashboard').click();
      }, 800);
    } else {
      btnSave.innerHTML = `<i data-lucide="alert-triangle"></i> Connection Failed`;
      lucide.createIcons();
      setTimeout(() => {
        btnSave.innerHTML = `<i data-lucide="check-circle-2"></i> Log Monthly Footprint`;
        lucide.createIcons();
      }, 2000);
    }
  });
}

// Initialize activity clear buttons and deletion handlers
function initActivityLogActions() {
  const clearBtn = document.getElementById('btn-clear-logs');
  clearBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to clear your local carbon footprint history?')) {
      state.logs = [];
      state.lastCalculationResult = null;
      saveStateToLocalStorage();
      refreshDashboard();
    }
  });
}

// Request server calculation via API
async function requestServerCalculation(inputs) {
  try {
    const response = await fetch('/api/calculate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(inputs)
    });
    if (!response.ok) throw new Error('API server calculation failure');
    return await response.json();
  } catch (error) {
    console.warn('API calculation request failed. Using local calculation fallback.', error);
    // Fallback logic
    const calc = performLocalCalculation(inputs);
    return {
      success: true,
      totals: calc,
      comparisons: {
        vsAverage: Math.round(((calc.grandTotal - AVERAGE_BUDGET) / AVERAGE_BUDGET) * 100),
        vsTarget: Math.round(((calc.grandTotal - TARGET_BUDGET) / TARGET_BUDGET) * 100),
        nationalAverage: AVERAGE_BUDGET,
        targetGoal: TARGET_BUDGET
      },
      primaryDriver: calc.primaryDriver,
      insights: getLocalInsights(calc.primaryDriver, inputs)
    };
  }
}

// Local calculation matching the server formula
function performLocalCalculation(inputs) {
  // transport
  const car = inputs.carDistance * 4.33 * CLIENT_FACTORS.car[inputs.carType]; // km/wk to month
  const transit = inputs.publicTransitDistance * 4.33 * CLIENT_FACTORS.publicTransit;
  const shortFlight = (inputs.flightsShort * CLIENT_FACTORS.flight.short) / 12;
  const longFlight = (inputs.flightsLong * CLIENT_FACTORS.flight.long) / 12;
  const transportTotal = car + transit + shortFlight + longFlight;

  // energy
  const elec = inputs.electricity * CLIENT_FACTORS.electricity;
  const gas = inputs.gas * CLIENT_FACTORS.gas;
  const water = inputs.water * CLIENT_FACTORS.water;
  const energyTotal = elec + gas + water;

  // food
  const dietVal = CLIENT_FACTORS.diet[inputs.dietType];
  const wasteMult = CLIENT_FACTORS.foodWaste[inputs.foodWaste];
  const foodTotal = dietVal * wasteMult;

  // goods
  const cloth = inputs.clothingItems * CLIENT_FACTORS.clothing;
  const elecDevices = (inputs.electronicsCount * CLIENT_FACTORS.electronics) / 12;
  const generalGoods = CLIENT_FACTORS.consumptionLevel[inputs.shoppingLevel];
  const goodsTotal = cloth + elecDevices + generalGoods;

  const grandTotal = transportTotal + energyTotal + foodTotal + goodsTotal;

  // Sort sectors to determine highest category
  const categories = [
    { name: 'Transport', value: transportTotal },
    { name: 'Energy', value: energyTotal },
    { name: 'Food', value: foodTotal },
    { name: 'Goods', value: goodsTotal }
  ];
  categories.sort((a, b) => b.value - a.value);

  return {
    grandTotal: Math.round(grandTotal),
    transport: Math.round(transportTotal),
    energy: Math.round(energyTotal),
    food: Math.round(foodTotal),
    goods: Math.round(goodsTotal),
    primaryDriver: categories[0].name
  };
}

// Generate local fallback insights
function getLocalInsights(primaryDriver, inputs) {
  const insights = [];
  if (primaryDriver === 'Transport') {
    insights.push({
      title: 'Optimize Daily Transit',
      text: 'Transport is your largest emission contributor. Switch to public transit or carpool for your daily commute. If you drive a petrol/diesel vehicle, switching to an electric vehicle (EV) can slash your transit footprint by up to 80%.',
      impact: 'High'
    });
  } else if (primaryDriver === 'Energy') {
    insights.push({
      title: 'Upgrade Home Efficiency',
      text: 'Home energy heating and electricity are driving your emissions. Switch to LED lighting, unplug phantom loads (idle electronics), and install a programmable smart thermostat to reduce heating/cooling waste.',
      impact: 'High'
    });
  } else if (primaryDriver === 'Food') {
    insights.push({
      title: 'Try Plant-Forward Meals',
      text: 'Your diet holds your biggest carbon reduction potential. Swapping beef and lamb for poultry, fish, or plant-based proteins even 3 days a week drastically cuts greenhouse gas output.',
      impact: 'High'
    });
  } else {
    insights.push({
      title: 'Consumables & Circular Economy',
      text: 'Shopping, apparel, and electronics are your main drivers. Try the "5 R\'s": Refuse, Reduce, Reuse, Repurpose, Recycle. Shop secondhand and repair devices to extend their lifespan.',
      impact: 'Medium'
    });
  }
  return insights;
}

// Perform Live Estimation for the Sidebar Card (Instant Calculations)
function updateLiveEstimation() {
  const inputs = state.calculatorInputs;
  const calc = performLocalCalculation(inputs);

  // Update co2 total text
  document.getElementById('live-carbon-val').textContent = calc.grandTotal;

  // Calculate percentage comparison
  const vsAverage = Math.round(((calc.grandTotal - AVERAGE_BUDGET) / AVERAGE_BUDGET) * 100);
  const compareText = document.getElementById('live-compare-avg');
  
  if (vsAverage < 0) {
    compareText.textContent = `${Math.abs(vsAverage)}% below average`;
    compareText.style.color = 'var(--accent-green)';
  } else if (vsAverage === 0) {
    compareText.textContent = `Equal to national average`;
    compareText.style.color = 'var(--text-main)';
  } else {
    compareText.textContent = `${vsAverage}% above average`;
    compareText.style.color = 'var(--accent-orange)';
  }

  // Budget meter visual update
  const pctOfAverage = Math.min(Math.max(Math.round((calc.grandTotal / AVERAGE_BUDGET) * 100), 5), 100);
  document.getElementById('live-carbon-pct').textContent = `${pctOfAverage}%`;
  
  const budgetBar = document.getElementById('live-budget-bar');
  budgetBar.style.width = `${pctOfAverage}%`;

  // Color budget bar based on performance
  if (calc.grandTotal <= TARGET_BUDGET) {
    budgetBar.style.background = 'var(--accent-blue)';
  } else if (calc.grandTotal <= AVERAGE_BUDGET) {
    budgetBar.style.background = 'var(--accent-green)';
  } else {
    budgetBar.style.background = 'linear-gradient(90deg, var(--accent-green), var(--accent-orange))';
  }
}

// Calculate active challenge savings
function getActiveChallengeSavings() {
  if (state.challenges.length === 0) return 0;
  
  // Sum up savings of currently accepted and active challenges
  // Note: Only subtract savings if they are active (not completed yet)
  let activeSavings = 0;
  state.acceptedChallenges.forEach(id => {
    if (!state.completedChallenges.includes(id)) {
      const challenge = state.challenges.find(c => c.id === id);
      if (challenge) {
        activeSavings += challenge.monthlySavings;
      }
    }
  });
  return activeSavings;
}

// Refresh Dashboard Stats, Chart, and Logs List
function refreshDashboard() {
  // 1. Core Carbon score: Check if user has logs. Else fallback to current live calculator state
  let currentFootprint = 0;
  let hasHistory = false;

  if (state.logs.length > 0) {
    currentFootprint = state.logs[0].grandTotal; // Use latest logged monthly total
    hasHistory = true;
  } else {
    // Fallback to active slider calculation
    const calc = performLocalCalculation(state.calculatorInputs);
    currentFootprint = calc.grandTotal;
  }

  // Subtract savings from active accepted challenges
  const monthlySavings = getActiveChallengeSavings();
  const netFootprint = Math.max(currentFootprint - monthlySavings, 0);

  // Update DOM values
  document.getElementById('dash-footprint-value').textContent = netFootprint;
  document.getElementById('dash-savings-value').textContent = monthlySavings;
  document.getElementById('dash-challenges-count').textContent = state.acceptedChallenges.length - state.completedChallenges.length;

  // Comparison Trend vs average
  const vsAverage = Math.round(((netFootprint - AVERAGE_BUDGET) / AVERAGE_BUDGET) * 100);
  const trendEl = document.getElementById('dash-footprint-trend');
  const trendPct = document.getElementById('dash-footprint-pct');

  if (vsAverage <= 0) {
    trendEl.className = 'trend trend-down';
    trendEl.innerHTML = `<i data-lucide="trending-down"></i> <span id="dash-footprint-pct">${Math.abs(vsAverage)}% lower</span>`;
  } else {
    trendEl.className = 'trend trend-up';
    trendEl.style.color = 'var(--accent-orange)';
    trendEl.style.background = 'rgba(249, 115, 22, 0.08)';
    trendEl.innerHTML = `<i data-lucide="trending-up"></i> <span id="dash-footprint-pct">${vsAverage}% higher</span>`;
  }

  // Update Eco Score Grade Badge
  const gradeBadge = document.getElementById('header-eco-score');
  let grade = 'F';
  let badgeClass = 'badge';

  if (netFootprint <= TARGET_BUDGET) {
    grade = 'A+ (Net Zero Hero)';
    badgeClass = 'badge badge-blue';
  } else if (netFootprint <= 350) {
    grade = 'A (Eco Warrior)';
    badgeClass = 'badge badge-green';
  } else if (netFootprint <= 500) {
    grade = 'B (Sustainable)';
    badgeClass = 'badge badge-green';
  } else if (netFootprint <= 650) {
    grade = 'C (Moderate)';
    badgeClass = 'badge';
  } else if (netFootprint <= 800) {
    grade = 'D (Standard)';
    badgeClass = 'badge';
  } else {
    grade = 'F (High Carbon)';
    badgeClass = 'badge';
  }
  gradeBadge.className = badgeClass;
  gradeBadge.innerHTML = `<i data-lucide="award"></i> <span>Eco Grade: ${grade}</span>`;

  lucide.createIcons();

  // 2. Render Donut Chart
  let sectors = { transport: 0, energy: 0, food: 0, goods: 0 };
  if (hasHistory) {
    sectors = state.logs[0].totals;
  } else {
    const calc = performLocalCalculation(state.calculatorInputs);
    sectors = calc;
  }

  renderDonutChart(sectors);

  // 3. Render Activity Logs
  renderActivityLogs();

  // 4. Update Priority reduction tip at Action tab
  updateActionTabHeader(sectors);
}

// Render the Custom SVG Donut Chart
function renderDonutChart(sectors) {
  const svg = document.getElementById('donut-svg');
  const legend = document.getElementById('chart-legend-container');
  const centerValue = document.getElementById('chart-center-value');

  const { transport = 0, energy = 0, food = 0, goods = 0 } = sectors;
  const total = transport + energy + food + goods;

  centerValue.textContent = total;

  // Clear previous dynamic segments
  const prevSegments = svg.querySelectorAll('.donut-segment');
  prevSegments.forEach(el => el.remove());

  // Sector config
  const sectorData = [
    { label: 'Transport', value: transport, color: 'var(--accent-orange)' },
    { label: 'Energy', value: energy, color: 'var(--accent-blue)' },
    { label: 'Food', value: food, color: 'var(--accent-green)' },
    { label: 'Goods', value: goods, color: 'var(--accent-purple)' }
  ];

  legend.innerHTML = '';

  if (total === 0) {
    // Render blank circular track if no footprint
    legend.innerHTML = `<div class="empty-state" style="padding: 10px">No sectors to display. Try logging data.</div>`;
    return;
  }

  const radius = 40;
  const circumference = 2 * Math.PI * radius; // 251.327
  let cumulativePercent = 0;

  sectorData.forEach(sector => {
    const sharePercent = sector.value / total;
    if (sharePercent > 0) {
      const strokeLength = sharePercent * circumference;
      const strokeOffset = circumference - strokeLength + (cumulativePercent * circumference);

      // Create SVG circular path
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', '50');
      circle.setAttribute('cy', '50');
      circle.setAttribute('r', radius.toString());
      circle.setAttribute('fill', 'transparent');
      circle.setAttribute('stroke', sector.color);
      circle.setAttribute('stroke-width', '12');
      circle.setAttribute('stroke-dasharray', `${strokeLength} ${circumference}`);
      circle.setAttribute('stroke-dashoffset', (-cumulativePercent * circumference).toString());
      circle.setAttribute('class', 'donut-segment');
      
      // Simple hover tip
      circle.innerHTML = `<title>${sector.label}: ${sector.value} kg (${Math.round(sharePercent * 100)}%)</title>`;
      
      svg.appendChild(circle);
      cumulativePercent += sharePercent;
    }

    // Add legend item
    const pctLabel = total > 0 ? Math.round((sector.value / total) * 100) : 0;
    const legendItem = document.createElement('div');
    legendItem.className = 'legend-item';
    legendItem.innerHTML = `
      <div class="legend-info">
        <span class="legend-color" style="background-color: ${sector.color}"></span>
        <span class="legend-lbl">${sector.label}</span>
      </div>
      <span class="legend-val">${sector.value} kg <small style="color:var(--text-muted);font-weight:400">(${pctLabel}%)</small></span>
    `;
    legend.appendChild(legendItem);
  });
}

// Render Recent Footprint Activity Logs
function renderActivityLogs() {
  const logList = document.getElementById('activity-log-list');
  const emptyState = document.getElementById('activity-empty-state');

  // Clear previous log lists (excluding empty state)
  const items = logList.querySelectorAll('.activity-item');
  items.forEach(item => item.remove());

  if (state.logs.length === 0) {
    emptyState.style.display = 'flex';
    return;
  }

  emptyState.style.display = 'none';

  // Limit display to recent 5 entries
  state.logs.slice(0, 5).forEach(log => {
    const item = document.createElement('div');
    item.className = 'activity-item';
    
    // Icon depends on highest category
    let icon = 'calendar';
    let iconClass = 'icon-blue';
    const categories = [
      { name: 'Transport', val: log.totals.transport, icon: 'car', cls: 'icon-purple' },
      { name: 'Energy', val: log.totals.energy, icon: 'zap', cls: 'icon-blue' },
      { name: 'Food', val: log.totals.food, icon: 'utensils', cls: 'icon-green' },
      { name: 'Goods', val: log.totals.goods, icon: 'shopping-bag', cls: 'icon-green' }
    ];
    categories.sort((a, b) => b.val - a.val);
    icon = categories[0].icon;
    iconClass = categories[0].cls;

    item.innerHTML = `
      <div class="activity-details">
        <div class="activity-icon-box ${iconClass}">
          <i data-lucide="${icon}"></i>
        </div>
        <div class="activity-txt">
          <span class="activity-title-str">Logged footprint</span>
          <span class="activity-meta">${log.timestamp} • Primary: ${categories[0].name}</span>
        </div>
      </div>
      <div class="activity-emissions">
        <span class="emissions-value ${log.grandTotal > AVERAGE_BUDGET ? 'bad' : ''}">${log.grandTotal} kg CO₂e</span>
        <button class="btn-delete-log" data-log-id="${log.id}" title="Delete entry">
          <i data-lucide="trash-2" style="width:16px;height:16px"></i>
        </button>
      </div>
    `;

    logList.appendChild(item);
  });

  // Attach delete click listeners
  const deleteBtns = logList.querySelectorAll('.btn-delete-log');
  deleteBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const logId = btn.getAttribute('data-log-id');
      if (confirm('Delete this logged history point?')) {
        state.logs = state.logs.filter(l => l.id !== logId);
        // If we deleted the most recent, reload the calculation response
        if (state.logs.length > 0) {
          // Trigger mock API calculation for new head log
          requestServerCalculation(state.logs[0].inputs).then(res => {
            state.lastCalculationResult = res;
            saveStateToLocalStorage();
            refreshDashboard();
          });
        } else {
          state.lastCalculationResult = null;
          saveStateToLocalStorage();
          refreshDashboard();
        }
      }
    });
  });

  lucide.createIcons();
}

// Update primary drivers advice at the top of Action tab
function updateActionTabHeader(sectors) {
  const insightText = document.getElementById('highest-emissions-insight');
  
  const { transport = 0, energy = 0, food = 0, goods = 0 } = sectors;
  const categories = [
    { name: 'Transport', value: transport, tip: 'Commute and flight emissions are your highest priority. Try swapping single-occupant car drives for rail, bike, or bus transits.' },
    { name: 'Energy', value: energy, tip: 'Electricity and heating are driving your carbon output. Switch to cold laundry cycles, install efficient LED bulbs, and contact your utility provider to switch to green renewables.' },
    { name: 'Food', value: food, tip: 'Diet choices hold your highest carbon footprint share. Opting for plant-based vegan or vegetarian meals multiple times a week cuts greenhouse gases exponentially.' },
    { name: 'Goods', value: goods, tip: 'Purchasing habits represent a major carbon share. Adopt circular economy values: reduce purchases, shop secondhand, and repair old devices.' }
  ];

  categories.sort((a, b) => b.value - a.value);
  
  if (transport + energy + food + goods > 0) {
    insightText.innerHTML = `<strong>Primary Driver: ${categories[0].name} (${categories[0].value} kg)</strong>. ${categories[0].tip}`;
  } else {
    insightText.textContent = 'Calculations pending. Log your current footprint to uncover personalized advice.';
  }
}

// Fetch Challenges from API (Fallback to local array if server is down)
async function fetchChallenges() {
  try {
    const res = await fetch('/api/challenges');
    const data = await res.json();
    if (data.success) {
      state.challenges = data.challenges;
    }
  } catch (error) {
    console.warn('API challenges request failed. Loading default challenge items.', error);
    state.challenges = [
      { id: 'veg-week', title: 'Vegetarian Week', category: 'Food', description: 'Replace all meat products with plant-based alternatives (dairy/eggs allowed) for 7 days.', monthlySavings: 30, difficulty: 'Medium', duration: '7 Days' },
      { id: 'bike-commute', title: 'Bike to Work/School', category: 'Transport', description: 'Commute via bicycle or walking instead of driving for your journeys this week.', monthlySavings: 45, difficulty: 'Hard', duration: '5 Days' },
      { id: 'cold-wash', title: 'Cold Laundry Wash Only', category: 'Energy', description: 'Wash all clothes in cold water. Heating water accounts for 90% of washing machine energy.', monthlySavings: 8, difficulty: 'Easy', duration: '1 Month' },
      { id: 'line-dry', title: 'Sun Dry Clothes', category: 'Energy', description: 'Use a clothesline or drying rack instead of an energy-intensive electric dryer.', monthlySavings: 15, difficulty: 'Easy', duration: '1 Month' },
      { id: 'unplug-vampires', title: 'Vanquish Vampires', category: 'Energy', description: 'Unplug television consoles, microwave clocks, chargers, and computers when not in use.', monthlySavings: 6, difficulty: 'Easy', duration: 'Ongoing' },
      { id: 'no-new-clothes', title: 'No-New-Clothes Month', category: 'Goods', description: 'Refrain from purchasing any new clothing or fashion accessories for 30 days.', monthlySavings: 25, difficulty: 'Medium', duration: '30 Days' },
      { id: 'digital-cleanup', title: 'Digital Clean Up', category: 'Goods', description: 'Clean out email archives, old cloud files, and unsubscribe from junk. Data centers draw massive grid loads.', monthlySavings: 2, difficulty: 'Easy', duration: '1 Day' },
      { id: 'zero-waste-day', title: 'Zero Food Waste Day', category: 'Food', description: 'Plan meals, utilize leftovers, freeze fresh foods, and ensure zero food is thrown away today.', monthlySavings: 10, difficulty: 'Easy', duration: '1 Day' }
    ];
  }
  renderChallenges();
}

// Render challenges columns (Available, Active, Completed)
function renderChallenges() {
  const availList = document.getElementById('available-challenges-list');
  const activeList = document.getElementById('active-challenges-list');
  const completedList = document.getElementById('completed-challenges-list');
  const activeEmpty = document.getElementById('active-empty-state');

  // Clear lists
  availList.innerHTML = '';
  const activeItems = activeList.querySelectorAll('.challenge-card');
  activeItems.forEach(el => el.remove());
  completedList.innerHTML = '';

  let availCount = 0;
  let activeCount = 0;
  let completedCount = 0;

  state.challenges.forEach(chal => {
    const isAccepted = state.acceptedChallenges.includes(chal.id);
    const isCompleted = state.completedChallenges.includes(chal.id);

    // Color categories
    let catClass = 'badge';
    if (chal.category === 'Food') catClass = 'badge badge-green';
    else if (chal.category === 'Energy') catClass = 'badge badge-blue';
    else if (chal.category === 'Transport') catClass = 'badge badge-purple';

    const card = document.createElement('div');
    card.className = 'challenge-card';
    
    if (isCompleted) {
      completedCount++;
      card.innerHTML = `
        <div class="chal-header">
          <span class="chal-title" style="text-decoration: line-through; color: var(--text-dark);">${chal.title}</span>
          <span class="badge badge-green"><i data-lucide="check"></i> Completed</span>
        </div>
        <p class="chal-desc" style="color: var(--text-dark);">${chal.description}</p>
        <div class="chal-footer">
          <div class="chal-meta">
            <span class="chal-savings">Saved: ${chal.monthlySavings} kg CO₂e</span>
          </div>
        </div>
      `;
      completedList.appendChild(card);
    } else if (isAccepted) {
      activeCount++;
      card.innerHTML = `
        <div class="chal-header">
          <span class="chal-title">${chal.title}</span>
          <span class="${catClass}">${chal.category}</span>
        </div>
        <p class="chal-desc">${chal.description}</p>
        <div class="chal-footer">
          <div class="chal-meta">
            <span class="chal-savings">Est. Savings: -${chal.monthlySavings} kg</span>
            <span>• ${chal.difficulty}</span>
          </div>
          <button class="btn btn-primary btn-sm btn-complete-chal" data-id="${chal.id}">
            <i data-lucide="check-circle"></i> Complete
          </button>
        </div>
      `;
      activeList.appendChild(card);
    } else {
      availCount++;
      card.innerHTML = `
        <div class="chal-header">
          <span class="chal-title">${chal.title}</span>
          <span class="${catClass}">${chal.category}</span>
        </div>
        <p class="chal-desc">${chal.description}</p>
        <div class="chal-footer">
          <div class="chal-meta">
            <span class="chal-savings">Savings: -${chal.monthlySavings} kg/mo</span>
            <span>• ${chal.duration}</span>
          </div>
          <button class="btn btn-secondary btn-sm btn-accept-chal" data-id="${chal.id}">
            Accept
          </button>
        </div>
      `;
      availList.appendChild(card);
    }
  });

  // Display empty state for active list if none
  if (activeCount === 0) {
    activeEmpty.style.display = 'flex';
  } else {
    activeEmpty.style.display = 'none';
  }

  // Update badges
  document.getElementById('avail-challenges-badge').textContent = availCount;
  document.getElementById('active-challenges-badge').textContent = activeCount;
  document.getElementById('completed-challenges-badge').textContent = completedCount;

  // Add event listeners for Buttons
  const acceptBtns = availList.querySelectorAll('.btn-accept-chal');
  acceptBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      state.acceptedChallenges.push(id);
      saveStateToLocalStorage();
      renderChallenges();
      refreshDashboard();
    });
  });

  const completeBtns = activeList.querySelectorAll('.btn-complete-chal');
  completeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      state.completedChallenges.push(id);
      saveStateToLocalStorage();
      renderChallenges();
      refreshDashboard();
    });
  });

  lucide.createIcons();
}

// Render Insights and Comparative Projections
function renderInsightsTab() {
  const userBar = document.getElementById('insight-bar-user');
  const userValText = document.getElementById('insight-bar-user-val');
  const projectionText = document.getElementById('ecological-projections-text');
  const recContainer = document.getElementById('insights-recommendations-list');
  const emptyState = document.getElementById('insights-empty-state');

  let currentFootprint = 0;
  if (state.logs.length > 0) {
    currentFootprint = state.logs[0].grandTotal;
  } else {
    const calc = performLocalCalculation(state.calculatorInputs);
    currentFootprint = calc.grandTotal;
  }

  // Net footprint after active challenge deductions
  const activeSavings = getActiveChallengeSavings();
  const netFootprint = Math.max(currentFootprint - activeSavings, 0);

  // Update comparison bars
  userValText.textContent = `${netFootprint} kg`;
  // Average is 800kg, user fill percentage is computed relative to average (max 100%)
  const userBarWidth = Math.min(Math.max(Math.round((netFootprint / AVERAGE_BUDGET) * 80), 5), 100);
  userBar.style.width = `${userBarWidth}%`;

  // Ecological Projections Text
  const yearlyTons = ((netFootprint * 12) / 1000).toFixed(1);
  const treesNeeded = Math.round((netFootprint * 12) / 22); // A mature tree absorbs ~22kg of CO2 per year

  let climateVerdict = '';
  if (netFootprint <= TARGET_BUDGET) {
    climateVerdict = 'Fantastic! Your emissions align perfectly with the IPCC 1.5°C global climate target. Keep leading the way.';
  } else if (netFootprint <= AVERAGE_BUDGET) {
    climateVerdict = 'Good job. Your emissions are lower than the average citizen, but further actions can help close the gap towards the 1.5°C warming safety limit.';
  } else {
    climateVerdict = 'Your carbon footprint is higher than average. Committing to active challenges, limiting car travel, and optimizing utility bills are highly recommended.';
  }

  projectionText.innerHTML = `
    Based on your footprint, you release approximately <strong>${yearlyTons} tons of CO₂e</strong> per year. 
    To absorb these emissions naturally, you would need to plant and grow <strong>${treesNeeded} trees</strong> annually. <br><br>
    <em>Verdict: ${climateVerdict}</em>
  `;

  // Render Dynamic Insights list
  recContainer.innerHTML = '';
  let insights = [];

  if (state.lastCalculationResult && state.lastCalculationResult.insights) {
    insights = state.lastCalculationResult.insights;
  } else {
    // Fallback to local calculation primary driver
    const calc = performLocalCalculation(state.calculatorInputs);
    insights = getLocalInsights(calc.primaryDriver, state.calculatorInputs);
  }

  if (insights.length === 0) {
    emptyState.style.display = 'flex';
  } else {
    emptyState.style.display = 'none';
    insights.forEach(insight => {
      const recCard = document.createElement('div');
      recCard.className = 'rec-card';
      recCard.innerHTML = `
        <div class="rec-icon-wrap">
          <i data-lucide="leaf" style="width:20px;height:20px"></i>
        </div>
        <div class="rec-body">
          <span class="rec-title">${insight.title} <span class="badge ${insight.impact === 'High' ? 'badge-green' : 'badge-blue'} btn-sm">${insight.impact} Impact</span></span>
          <span class="rec-desc">${insight.text}</span>
        </div>
      `;
      recContainer.appendChild(recCard);
    });
    lucide.createIcons();
  }
}
