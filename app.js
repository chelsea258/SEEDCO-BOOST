/**
 * BOOST SeedCo Nexus AI - Main Application Logic
 * Implements interactive modules, charts, maps, USSD simulator, and local state management.
 */

// Global Application State
const state = {
  currentRole: 'ceo',
  currentView: 'overview',
  networkStatus: 'online',
  offlineSyncQueue: [],
  geminiKey: localStorage.getItem('gemini_api_key') || '',
  cropDoctorImage: null,
  cropDoctorScanning: false,
  counterfeitHistory: [
    { code: 'SC-MAIZE-9871', status: 'Genuine', date: '2026-06-25 10:15', location: 'Harare Depot' },
    { code: 'SC-SOYA-4402', status: 'FAKE', date: '2026-06-25 11:30', location: 'Bindura Market' },
    { code: 'SC-MAIZE-1109', status: 'Genuine', date: '2026-06-25 12:45', location: 'Gweru Distributor' }
  ],
  whatIfDrought: 15,
  whatIfFloods: 0,
  farmerXP: 350,
  farmerLevel: 2,
  chatLog: [
    { sender: 'assistant', text: 'Welcome to BOOST SeedCo Nexus AI Co-Pilot. I have analyzed current regional inventories, weather forecasts, and outbreak reports. Ask me anything about our Zimbabwe agronomic performance.' }
  ],
  voiceOutput: false,
  ussdState: {
    active: false,
    inputHistory: [],
    currentMenu: 'main', // main, verify, weather, prices, report
    lastOutput: ''
  }
};

// Navigation Items with Icons
const navItems = [
  { id: 'overview', title: 'Dashboard Overview', icon: 'layout-dashboard', roles: ['farmer', 'officer', 'agronomist', 'warehouse', 'ceo', 'guest'] },
  { id: 'crop-doctor', title: 'AI Crop Doctor', icon: 'stethoscope', roles: ['farmer', 'officer', 'agronomist'] },
  { id: 'seed-rec', title: 'Seed Matcher AI', icon: 'sprout', roles: ['farmer', 'officer', 'agronomist', 'ceo'] },
  { id: 'gis-map', title: 'GIS Intelligence', icon: 'map', roles: ['officer', 'agronomist', 'warehouse', 'ceo'] },
  { id: 'digital-twin', title: 'Digital Twin Sim', icon: 'cpu', roles: ['ceo', 'agronomist'] },
  { id: 'ussd-sms', title: 'USSD / SMS Platform', icon: 'smartphone', roles: ['farmer', 'officer', 'guest'] },
  { id: 'counterfeit', title: 'Anti-Fake Scan', icon: 'shield-alert', roles: ['farmer', 'warehouse', 'ceo'] },
  { id: 'ai-copilot', title: 'Executive Co-Pilot', icon: 'bot', roles: ['ceo', 'agronomist'] },
  { id: 'passport', title: 'Farmer Passport', icon: 'award', roles: ['farmer', 'officer', 'guest'] },
  { id: 'sustainability', title: 'ESG Sustainability', icon: 'leaf', roles: ['ceo', 'agronomist'] },
  { id: 'docs', title: 'Documentation Hub', icon: 'book-open', roles: ['farmer', 'officer', 'agronomist', 'warehouse', 'ceo', 'guest'] }
];

// Seed Co Hybrid Products Catalog
const seedCatalog = {
  maize: [
    { code: 'SC 727', name: 'SC 727 (Very Late Maturity)', type: 'White Hybrid', yield: '10-13 t/ha', rainfall: 'High (>800mm)', maturity: '150-160 days', features: 'Excellent drought tolerance, very high yield potential, good lodging resistance.' },
    { code: 'SC 608', name: 'SC 608 (Medium Maturity)', type: 'Yellow Hybrid', yield: '7-10 t/ha', rainfall: 'Medium (600-800mm)', maturity: '135-140 days', features: 'Excellent heat tolerance, high resistance to Maize Streak Virus, reliable under variable rainfall.' },
    { code: 'SC 513', name: 'SC 513 (Early Maturity)', type: 'White Hybrid', yield: '5-8 t/ha', rainfall: 'Low to Medium (500-650mm)', maturity: '120-130 days', features: 'Drought-escaping, very stable performer, widely adapted across Southern Africa.' },
    { code: 'SC 301', name: 'SC 301 (Ultra-Early Maturity)', type: 'White Hybrid', yield: '4-6 t/ha', rainfall: 'Low (<500mm)', maturity: '110-115 days', features: 'Outstanding drought-escaping hybrid, suited for dry zones and late planting.' }
  ]
};

// Leaflet Map instance reference
let activeMap = null;
let activeCharts = {};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  setupSidebar();
  setupRoleSelector();
  setupSettings();
  setupNetworkToggle();
  renderView(state.currentView);
  lucide.createIcons();

  // Mobile navigation drawer toggle
  document.getElementById('mobile-menu-btn').addEventListener('click', () => {
    document.querySelector('aside').classList.toggle('hidden');
    document.querySelector('aside').classList.toggle('flex');
  });
});

// Setup Role Switcher
function setupRoleSelector() {
  const selector = document.getElementById('role-selector');
  selector.value = state.currentRole;
  selector.addEventListener('change', (e) => {
    state.currentRole = e.target.value;
    setupSidebar();
    
    // Auto shift view to the default if current view is not permitted for the role
    const currentNavItem = navItems.find(item => item.id === state.currentView);
    if (!currentNavItem.roles.includes(state.currentRole)) {
      renderView('overview');
    } else {
      renderView(state.currentView);
    }
  });
}

// Render dynamic Sidebar based on permissions
function setupSidebar() {
  const navContainer = document.getElementById('sidebar-nav');
  navContainer.innerHTML = '';

  navItems.forEach(item => {
    // Show navigation links matching current user role permissions
    if (item.roles.includes(state.currentRole)) {
      const activeClass = state.currentView === item.id 
        ? 'bg-seedco-blue/10 text-seedco-blue dark:bg-seedco-blue/20 dark:text-seedco-green-light font-bold border-l-4 border-seedco-blue dark:border-seedco-green-light'
        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white';

      const link = document.createElement('a');
      link.href = '#';
      link.className = `flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm transition-all ${activeClass}`;
      link.innerHTML = `<i data-lucide="${item.icon}" class="w-4 h-4"></i> <span>${item.title}</span>`;
      
      link.addEventListener('click', (e) => {
        e.preventDefault();
        // Hide mobile sidebar on link clicks
        document.querySelector('aside').classList.add('hidden');
        renderView(item.id);
      });
      navContainer.appendChild(link);
    }
  });
  lucide.createIcons();
}

// System Settings Controls
function setupSettings() {
  const modal = document.getElementById('settings-modal');
  const btn = document.getElementById('settings-btn');
  const closeBtn = document.getElementById('close-settings-btn');
  const saveBtn = document.getElementById('save-settings-btn');
  const apiKeyInput = document.getElementById('gemini-key-input');
  const lightThemeBtn = document.getElementById('theme-light-btn');
  const darkThemeBtn = document.getElementById('theme-dark-btn');
  const clearCacheBtn = document.getElementById('clear-local-cache');

  // Input default key
  apiKeyInput.value = state.geminiKey;

  btn.addEventListener('click', () => {
    modal.classList.remove('hidden');
    setTimeout(() => {
      modal.classList.add('opacity-100');
    }, 10);
  });

  const closeModal = () => {
    modal.classList.remove('opacity-100');
    setTimeout(() => {
      modal.classList.add('hidden');
    }, 300);
  };

  closeBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  saveBtn.addEventListener('click', () => {
    const key = apiKeyInput.value.trim();
    state.geminiKey = key;
    localStorage.setItem('gemini_api_key', key);
    alert('Gemini API Key configuration saved successfully!');
    closeModal();
  });

  lightThemeBtn.addEventListener('click', () => {
    document.documentElement.classList.remove('dark');
    lightThemeBtn.classList.add('border-seedco-blue', 'text-seedco-blue');
    darkThemeBtn.classList.remove('border-seedco-blue', 'text-seedco-blue');
  });

  darkThemeBtn.addEventListener('click', () => {
    document.documentElement.classList.add('dark');
    darkThemeBtn.classList.add('border-seedco-blue', 'text-seedco-blue');
    lightThemeBtn.classList.remove('border-seedco-blue', 'text-seedco-blue');
  });

  clearCacheBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to clear the offline SQLite simulation cache?')) {
      state.offlineSyncQueue = [];
      updateSyncBadge();
      alert('Local storage cache purged.');
    }
  });
}

// Offline/Online Mode Logic
function setupNetworkToggle() {
  const toggle = document.getElementById('network-toggle');
  const dot = document.getElementById('network-dot');
  const text = document.getElementById('network-status-text');

  toggle.addEventListener('click', () => {
    if (state.networkStatus === 'online') {
      state.networkStatus = 'offline';
      toggle.className = "flex items-center space-x-2 px-3 py-1.5 rounded-full border border-yellow-200 dark:border-yellow-900/50 bg-yellow-50 dark:bg-yellow-950/20 text-yellow-700 dark:text-yellow-400 text-xs font-semibold transition-all shadow-sm";
      dot.className = "w-2.5 h-2.5 rounded-full bg-yellow-500 animate-pulse";
      text.innerText = "Offline Mode";
      showToast("Disconnected from internet. Switched to local SQLite caching database.", "warning");
    } else {
      state.networkStatus = 'online';
      toggle.className = "flex items-center space-x-2 px-3 py-1.5 rounded-full border border-green-200 dark:border-green-900/50 bg-green-50 dark:bg-green-950/20 text-green-700 dark:text-green-400 text-xs font-semibold transition-all shadow-sm";
      dot.className = "w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse";
      text.innerText = "Online Mode";
      showToast("Internet restored. Synchronizing local databases with cloud servers...", "success");
      
      // Simulate database background sync
      if (state.offlineSyncQueue.length > 0) {
        setTimeout(() => {
          showToast(`Synchronized ${state.offlineSyncQueue.length} offline field reports to Seed Co master database.`, "success");
          state.offlineSyncQueue = [];
          updateSyncBadge();
        }, 2000);
      }
    }
    updateSyncBadge();
  });
}

function updateSyncBadge() {
  const badge = document.getElementById('sync-badge');
  const countSpan = document.getElementById('sync-count');

  if (state.networkStatus === 'offline' && state.offlineSyncQueue.length > 0) {
    badge.classList.remove('hidden');
    badge.classList.add('flex');
    countSpan.innerText = `${state.offlineSyncQueue.length} local reports cached (SQLite)`;
  } else {
    badge.classList.add('hidden');
    badge.classList.remove('flex');
  }
}

// Toast notification helper
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `fixed bottom-4 right-4 z-50 px-4 py-3 rounded-lg shadow-xl text-white text-sm font-semibold flex items-center space-x-2 transition-all duration-300 transform translate-y-10 opacity-0`;
  
  let bg = 'bg-seedco-blue';
  let icon = 'info';
  if (type === 'success') {
    bg = 'bg-green-600';
    icon = 'check-circle';
  } else if (type === 'warning') {
    bg = 'bg-yellow-600';
    icon = 'alert-triangle';
  } else if (type === 'error') {
    bg = 'bg-red-600';
    icon = 'x-octagon';
  }

  toast.classList.add(bg);
  toast.innerHTML = `<i data-lucide="${icon}" class="w-4 h-4"></i><span>${message}</span>`;
  document.body.appendChild(toast);
  lucide.createIcons();

  setTimeout(() => {
    toast.classList.remove('translate-y-10', 'opacity-0');
  }, 100);

  setTimeout(() => {
    toast.classList.add('translate-y-10', 'opacity-0');
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// Router: Renders view layouts
function renderView(viewName) {
  state.currentView = viewName;
  setupSidebar();
  
  // Set View Title
  const titleMap = {
    'overview': `${state.currentRole === 'ceo' ? 'Executive Intelligence Console' : 'Farmer Portal'} Overview`,
    'crop-doctor': 'AI Crop Doctor Diagnostics',
    'seed-rec': 'AI Seed Hybrid Recommender',
    'gis-map': 'GIS Regional Mapping & Logistics',
    'digital-twin': 'Live Digital Twin & What-If Simulator',
    'ussd-sms': 'SMS & USSD Network Simulator',
    'counterfeit': 'Anti-Counterfeit Product Scanner',
    'ai-copilot': 'Seed Co Executive Co-Pilot',
    'passport': 'Farmer Digital Passport',
    'sustainability': 'Seed Co ESG Sustainability Dashboard',
    'docs': 'Antigravity Workspace Documentation'
  };
  document.getElementById('current-view-title').innerText = titleMap[viewName] || 'Workspace';

  const container = document.getElementById('main-content');
  container.innerHTML = '';

  // Clean Leaflet maps reference
  if (activeMap) {
    activeMap.remove();
    activeMap = null;
  }
  // Reset active chart references
  activeCharts = {};

  switch (viewName) {
    case 'overview':
      renderOverview(container);
      break;
    case 'crop-doctor':
      renderCropDoctor(container);
      break;
    case 'seed-rec':
      renderSeedRec(container);
      break;
    case 'gis-map':
      renderGISMap(container);
      break;
    case 'digital-twin':
      renderDigitalTwin(container);
      break;
    case 'ussd-sms':
      renderUSSDSMS(container);
      break;
    case 'counterfeit':
      renderCounterfeit(container);
      break;
    case 'ai-copilot':
      renderAICopilot(container);
      break;
    case 'passport':
      renderPassport(container);
      break;
    case 'sustainability':
      renderSustainability(container);
      break;
    case 'docs':
      renderDocs(container);
      break;
    default:
      container.innerHTML = `<div class="p-8 text-center text-slate-400">View under construction</div>`;
  }
  lucide.createIcons();
}

// --- VIEW RENDERING FUNCTIONS ---

// 1. DASHBOARD OVERVIEW
function renderOverview(container) {
  if (state.currentRole === 'ceo') {
    // CEO Executive Dashboard Layout
    container.innerHTML = `
      <!-- KPI Top Row -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div class="p-6 rounded-2xl glass shadow-sm border border-slate-200 dark:border-slate-800 flex items-center space-x-4">
          <div class="p-3 bg-seedco-blue/10 text-seedco-blue rounded-xl">
            <i data-lucide="trending-up" class="w-6 h-6"></i>
          </div>
          <div>
            <span class="text-xs text-slate-400 font-semibold block">Total National Sales</span>
            <span class="text-2xl font-bold font-title">$14.8M USD</span>
            <span class="text-xs text-green-500 font-bold flex items-center mt-0.5"><i data-lucide="arrow-up-right" class="w-3.5 h-3.5 mr-0.5"></i>+12.4% vs LY</span>
          </div>
        </div>
        
        <div class="p-6 rounded-2xl glass shadow-sm border border-slate-200 dark:border-slate-800 flex items-center space-x-4">
          <div class="p-3 bg-seedco-green/10 text-seedco-green rounded-xl">
            <i data-lucide="users" class="w-6 h-6"></i>
          </div>
          <div>
            <span class="text-xs text-slate-400 font-semibold block">Active Registered Farmers</span>
            <span class="text-2xl font-bold font-title">184,209</span>
            <span class="text-xs text-green-500 font-bold flex items-center mt-0.5"><i data-lucide="arrow-up-right" class="w-3.5 h-3.5 mr-0.5"></i>+8,401 this month</span>
          </div>
        </div>

        <div class="p-6 rounded-2xl glass shadow-sm border border-slate-200 dark:border-slate-800 flex items-center space-x-4">
          <div class="p-3 bg-yellow-500/10 text-yellow-600 rounded-xl">
            <i data-lucide="warehouse" class="w-6 h-6"></i>
          </div>
          <div>
            <span class="text-xs text-slate-400 font-semibold block">Seed Stock Levels</span>
            <span class="text-2xl font-bold font-title">18,450 MT</span>
            <span class="text-xs text-yellow-500 font-bold flex items-center mt-0.5">Healthy (82% capacity)</span>
          </div>
        </div>

        <div class="p-6 rounded-2xl glass shadow-sm border border-slate-200 dark:border-slate-800 flex items-center space-x-4">
          <div class="p-3 bg-red-500/10 text-red-500 rounded-xl">
            <i data-lucide="alert-triangle" class="w-6 h-6"></i>
          </div>
          <div>
            <span class="text-xs text-slate-400 font-semibold block">Outbreak Risks (High)</span>
            <span class="text-2xl font-bold font-title">3 Provinces</span>
            <span class="text-xs text-red-500 font-bold flex items-center mt-0.5">Maize Streak Warning</span>
          </div>
        </div>
      </div>

      <!-- Charts & Visuals -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div class="lg:col-span-2 p-6 rounded-2xl glass border border-slate-200 dark:border-slate-800 shadow-sm">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-bold font-title">National Seed Sales Trend (2026)</h3>
            <span class="text-xs bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded text-slate-500">Monthly</span>
          </div>
          <div class="h-80 w-full">
            <canvas id="salesChart"></canvas>
          </div>
        </div>

        <div class="p-6 rounded-2xl glass border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <h3 class="text-lg font-bold font-title mb-4">Seed demand by Crop Type</h3>
            <div class="h-64 w-full flex items-center justify-center">
              <canvas id="cropDemandChart"></canvas>
            </div>
          </div>
          <div class="grid grid-cols-3 gap-2 text-center text-xs border-t border-slate-200 dark:border-slate-800 pt-4 mt-2">
            <div>
              <span class="text-slate-400 block">Maize</span>
              <span class="font-bold">65%</span>
            </div>
            <div>
              <span class="text-slate-400 block">Soya Beans</span>
              <span class="font-bold">20%</span>
            </div>
            <div>
              <span class="text-slate-400 block">Wheat / Other</span>
              <span class="font-bold">15%</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Live Strategic Alerts & Map teaser -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="p-6 rounded-2xl glass border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <h3 class="text-lg font-bold font-title flex items-center space-x-2">
            <i data-lucide="shield-check" class="text-seedco-blue w-5 h-5"></i>
            <span>Real-time Operations Feeds</span>
          </h3>
          <div class="space-y-3">
            <div class="p-3 bg-red-500/5 border border-red-500/10 rounded-xl flex items-start space-x-3">
              <span class="p-1 bg-red-100 dark:bg-red-950/20 text-red-500 rounded-lg text-xs font-bold mt-0.5">ALERT</span>
              <div>
                <span class="text-xs font-bold block">Grey Leaf Spot Threat - Manicaland</span>
                <p class="text-[11px] text-slate-400 mt-0.5">High moisture levels trigger disease warnings. Recommended advising farmers on fungicide applications.</p>
              </div>
            </div>
            <div class="p-3 bg-yellow-500/5 border border-yellow-500/10 rounded-xl flex items-start space-x-3">
              <span class="p-1 bg-yellow-100 dark:bg-yellow-950/20 text-yellow-600 rounded-lg text-xs font-bold mt-0.5">WARN</span>
              <div>
                <span class="text-xs font-bold block">Counterfeit Seed Batch Flagged</span>
                <p class="text-[11px] text-slate-400 mt-0.5">Scan checks flag fake SC 608 batches sold in Bindura Market. Logistics team dispatched.</p>
              </div>
            </div>
            <div class="p-3 bg-green-500/5 border border-green-500/10 rounded-xl flex items-start space-x-3">
              <span class="p-1 bg-green-100 dark:bg-green-950/20 text-green-600 rounded-lg text-xs font-bold mt-0.5">INFO</span>
              <div>
                <span class="text-xs font-bold block">Logistics Route Optimizations Live</span>
                <p class="text-[11px] text-slate-400 mt-0.5">AI routing engine reduced fuel consumption by 14% this week across Matabeleland distribution lines.</p>
              </div>
            </div>
          </div>
        </div>

        <div class="p-6 rounded-2xl glass border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <h3 class="text-lg font-bold font-title mb-2">Regional Crop Yield Projections</h3>
            <p class="text-xs text-slate-400 mb-4">Estimated average yields per hectare based on weather, sensor indices, and hybrid matching models.</p>
            <div class="space-y-3">
              <div>
                <div class="flex justify-between text-xs mb-1">
                  <span>Mashonaland Central (High Rainfall)</span>
                  <span class="font-bold">11.4 t/ha</span>
                </div>
                <div class="w-full bg-slate-200 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                  <div class="bg-seedco-blue h-full" style="width: 85%"></div>
                </div>
              </div>
              <div>
                <div class="flex justify-between text-xs mb-1">
                  <span>Midlands (Variable Rain)</span>
                  <span class="font-bold">7.2 t/ha</span>
                </div>
                <div class="w-full bg-slate-200 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                  <div class="bg-seedco-green-light h-full" style="width: 60%"></div>
                </div>
              </div>
              <div>
                <div class="flex justify-between text-xs mb-1">
                  <span>Matabeleland South (Low Rainfall)</span>
                  <span class="font-bold">4.8 t/ha</span>
                </div>
                <div class="w-full bg-slate-200 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                  <div class="bg-yellow-500 h-full" style="width: 40%"></div>
                </div>
              </div>
            </div>
          </div>
          <button onclick="renderView('gis-map')" class="w-full mt-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold py-2 rounded-lg transition-all text-center">
            Open GIS Regional Map
          </button>
        </div>
      </div>
    `;
    initCEODashboardCharts();
  } else {
    // Farmer Portal Dashboard Layout
    container.innerHTML = `
      <!-- Welcoming / Gamification Header -->
      <div class="p-6 rounded-2xl glass border border-slate-200 dark:border-slate-800 shadow-sm bg-gradient-to-r from-seedco-blue/5 to-seedco-green/5 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h3 class="text-2xl font-bold font-title">Mhoroi, Farmer Tinashe! 👋</h3>
          <p class="text-sm text-slate-400 mt-1">Welcome to your Seed Co Nexus Hub. You are maximizing production using intelligent agriculture.</p>
        </div>
        <div class="flex items-center space-x-4 bg-white/50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200/50 dark:border-slate-700/50 w-full md:w-auto">
          <div class="w-12 h-12 rounded-xl bg-gradient-to-tr from-seedco-accent to-yellow-600 flex items-center justify-center text-white shadow-md">
            <i data-lucide="award" class="w-6 h-6"></i>
          </div>
          <div class="flex-grow">
            <div class="flex items-center justify-between text-xs font-bold mb-1">
              <span>Smart Farmer Level ${state.farmerLevel}</span>
              <span class="text-seedco-accent">${state.farmerXP} / 500 XP</span>
            </div>
            <div class="w-48 bg-slate-200 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
              <div class="bg-seedco-accent h-full" style="width: 70%"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Quick Action Cards -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <!-- Crop Doctor Action -->
        <div class="p-6 rounded-2xl glass border border-slate-200 dark:border-slate-800 shadow-sm hover:border-seedco-green-light transition-all group flex flex-col justify-between">
          <div>
            <div class="w-12 h-12 bg-red-500/10 text-red-500 rounded-xl flex items-center justify-center mb-4">
              <i data-lucide="stethoscope" class="w-6 h-6"></i>
            </div>
            <h4 class="text-lg font-bold font-title mb-1">AI Crop Doctor</h4>
            <p class="text-xs text-slate-400 mb-4">Leaf spots? Disease symptoms? Snap a photo to diagnose crop illnesses instantly using local vision AI.</p>
          </div>
          <button onclick="renderView('crop-doctor')" class="w-full bg-seedco-blue group-hover:bg-seedco-blue-dark text-white font-bold text-xs py-2 rounded-lg transition-colors">
            Scan Crop Leaf
          </button>
        </div>

        <!-- Seed recommendation action -->
        <div class="p-6 rounded-2xl glass border border-slate-200 dark:border-slate-800 shadow-sm hover:border-seedco-green-light transition-all group flex flex-col justify-between">
          <div>
            <div class="w-12 h-12 bg-seedco-green/10 text-seedco-green rounded-xl flex items-center justify-center mb-4">
              <i data-lucide="sprout" class="w-6 h-6"></i>
            </div>
            <h4 class="text-lg font-bold font-title mb-1">Seed Matcher AI</h4>
            <p class="text-xs text-slate-400 mb-4">Input soil features, temperatures, and location coordinates to match the best Seed Co hybrid for your farm.</p>
          </div>
          <button onclick="renderView('seed-rec')" class="w-full bg-seedco-blue group-hover:bg-seedco-blue-dark text-white font-bold text-xs py-2 rounded-lg transition-colors">
            Find My Seed Match
          </button>
        </div>

        <!-- Weather Advisor -->
        <div class="p-6 rounded-2xl glass border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <div class="flex justify-between items-start mb-2">
              <div class="w-12 h-12 bg-yellow-500/10 text-yellow-500 rounded-xl flex items-center justify-center">
                <i data-lucide="cloud-sun" class="w-6 h-6"></i>
              </div>
              <span class="text-[10px] bg-amber-500/10 text-amber-500 font-bold px-2 py-0.5 rounded-full">Mazowe District</span>
            </div>
            <h4 class="text-lg font-bold font-title mb-1">Smart Weather Alert</h4>
            <p class="text-xs text-slate-400 mb-2">Heavy rain expected starting June 28th (55mm predicted).</p>
            <div class="p-3 bg-seedco-blue/5 border border-seedco-blue/10 rounded-xl">
              <span class="text-[11px] font-bold text-seedco-blue dark:text-seedco-green-light block flex items-center">
                <i data-lucide="sparkles" class="w-3.5 h-3.5 mr-1"></i>AI Advice:
              </span>
              <p class="text-[10px] text-slate-400 mt-0.5">Delay nitrogen fertilizer top-dressing application for 4 days to prevent nutrient leaching.</p>
            </div>
          </div>
          <button onclick="renderView('ussd-sms')" class="w-full mt-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold py-2 rounded-lg transition-all text-center">
            Open SMS Weather Hub
          </button>
        </div>
      </div>

      <!-- Farm Progress Tracker -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="p-6 rounded-2xl glass border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 class="text-lg font-bold font-title mb-4 flex items-center space-x-2">
            <i data-lucide="list-todo" class="w-5 h-5 text-seedco-blue"></i>
            <span>Recommended Farm Checklist</span>
          </h3>
          <div class="space-y-3">
            <label class="flex items-center space-x-3 p-3 bg-slate-100/50 dark:bg-slate-800/40 rounded-xl cursor-pointer">
              <input type="checkbox" checked class="w-4 h-4 text-seedco-blue rounded border-slate-300 dark:border-slate-700 focus:ring-seedco-blue">
              <div class="text-xs">
                <span class="font-bold line-through">Validate SC 727 seed purchase</span>
                <p class="text-[10px] text-slate-400 mt-0.5">Completed via counterfeit verification tool (+50 XP)</p>
              </div>
            </label>
            <label class="flex items-center space-x-3 p-3 bg-slate-100/50 dark:bg-slate-800/40 rounded-xl cursor-pointer">
              <input type="checkbox" class="w-4 h-4 text-seedco-blue rounded border-slate-300 dark:border-slate-700 focus:ring-seedco-blue">
              <div class="text-xs">
                <span class="font-bold">Soil Nitrogen Test</span>
                <p class="text-[10px] text-slate-400 mt-0.5">Submit soil report details to unlock optimization scores (+100 XP)</p>
              </div>
            </label>
            <label class="flex items-center space-x-3 p-3 bg-slate-100/50 dark:bg-slate-800/40 rounded-xl cursor-pointer">
              <input type="checkbox" class="w-4 h-4 text-seedco-blue rounded border-slate-300 dark:border-slate-700 focus:ring-seedco-blue">
              <div class="text-xs">
                <span class="font-bold">Weekly Leaf Inspection</span>
                <p class="text-[10px] text-slate-400 mt-0.5">Check for Fall Armyworm clusters in younger maize shoots (+40 XP)</p>
              </div>
            </label>
          </div>
        </div>

        <div class="p-6 rounded-2xl glass border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <h3 class="text-lg font-bold font-title mb-2">My Seasonal Yield Potential</h3>
            <p class="text-xs text-slate-400 mb-4">Predictions based on current soil parameters, planting date, and matched seed hybrids.</p>
            <div class="grid grid-cols-2 gap-4">
              <div class="p-4 bg-slate-100/50 dark:bg-slate-800/50 rounded-xl text-center">
                <span class="text-[10px] text-slate-400 block">Estimated Harvest</span>
                <span class="text-xl font-bold font-title text-seedco-blue dark:text-seedco-green-light">12.1 t/ha</span>
              </div>
              <div class="p-4 bg-slate-100/50 dark:bg-slate-800/50 rounded-xl text-center">
                <span class="text-[10px] text-slate-400 block">Expected Revenue</span>
                <span class="text-xl font-bold font-title text-green-500">$3,870/ha</span>
              </div>
            </div>
          </div>
          <button onclick="renderView('passport')" class="w-full mt-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold py-2 rounded-lg transition-all text-center">
            View My Digital Passport
          </button>
        </div>
      </div>
    `;
  }
}

function initCEODashboardCharts() {
  const salesCtx = document.getElementById('salesChart').getContext('2d');
  const demandCtx = document.getElementById('cropDemandChart').getContext('2d');

  const isDark = document.documentElement.classList.contains('dark');
  const textColor = isDark ? '#F8FAFC' : '#0F172A';
  const gridColor = isDark ? '#334155' : '#E2E8F0';

  activeCharts.sales = new Chart(salesCtx, {
    type: 'line',
    data: {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      datasets: [
        {
          label: '2026 Sales ($M)',
          data: [1.2, 1.5, 0.9, 0.5, 0.4, 0.8, 1.9, 2.8, 3.5, 4.2, 5.1, 4.8],
          borderColor: '#005BBB',
          backgroundColor: 'rgba(0, 91, 187, 0.05)',
          tension: 0.4,
          fill: true,
          borderWidth: 3
        },
        {
          label: '2025 Sales ($M)',
          data: [1.0, 1.2, 0.8, 0.4, 0.3, 0.6, 1.4, 2.2, 3.0, 3.8, 4.3, 4.0],
          borderColor: '#4CAF50',
          backgroundColor: 'transparent',
          tension: 0.4,
          borderWidth: 2,
          borderDash: [5, 5]
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: textColor, font: { family: 'Inter' } } }
      },
      scales: {
        x: { grid: { color: gridColor }, ticks: { color: textColor } },
        y: { grid: { color: gridColor }, ticks: { color: textColor } }
      }
    }
  });

  activeCharts.demand = new Chart(demandCtx, {
    type: 'doughnut',
    data: {
      labels: ['Maize', 'Soya Beans', 'Wheat/Barley', 'Sorhum/Millet'],
      datasets: [{
        data: [65, 20, 10, 5],
        backgroundColor: ['#005BBB', '#4CAF50', '#F2A900', '#EC4899'],
        borderWidth: isDark ? 2 : 0,
        borderColor: '#1E293B'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      }
    }
  });
}

// 2. AI CROP DOCTOR
function renderCropDoctor(container) {
  container.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      <!-- Upload Panel -->
      <div class="lg:col-span-1 p-6 rounded-2xl glass border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between space-y-6">
        <div>
          <h3 class="text-lg font-bold font-title mb-2">Upload Crop Image</h3>
          <p class="text-xs text-slate-400 mb-4">Select or drag an image of your crop leaf. You can also pick a pre-loaded sample leaf image below to run the simulation.</p>
          
          <!-- Crop image upload area -->
          <div id="drop-zone" class="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-seedco-blue rounded-xl p-8 text-center cursor-pointer transition-colors relative overflow-hidden group">
            <input type="file" id="crop-image-file" class="hidden">
            <div id="upload-placeholder" class="space-y-2">
              <i data-lucide="image-plus" class="w-10 h-10 text-slate-400 mx-auto group-hover:text-seedco-blue transition-colors"></i>
              <span class="text-xs font-semibold block text-slate-600 dark:text-slate-400">Click or Drag Image here</span>
              <span class="text-[10px] text-slate-400">Supports JPG, PNG (Max 5MB)</span>
            </div>
            
            <div id="image-preview-container" class="hidden absolute inset-0 w-full h-full bg-slate-900 flex items-center justify-center">
              <img id="image-preview" class="object-cover w-full h-full opacity-80" src="" alt="Crop Preview">
              <div id="scanner-line" class="hidden animate-scan"></div>
            </div>
          </div>

          <!-- Sample Preload Leaves -->
          <div class="mt-6">
            <span class="text-xs font-bold block mb-2 text-slate-500 uppercase tracking-wider">Test Sample Crops</span>
            <div class="grid grid-cols-2 gap-3">
              <button onclick="loadSampleLeaf('maize_streak')" class="p-2 border border-slate-200 dark:border-slate-800 rounded-lg hover:border-seedco-blue bg-slate-50 dark:bg-slate-800/40 text-left text-xs font-medium transition-all">
                🍂 Maize Streak Virus
              </button>
              <button onclick="loadSampleLeaf('grey_spot')" class="p-2 border border-slate-200 dark:border-slate-800 rounded-lg hover:border-seedco-blue bg-slate-50 dark:bg-slate-800/40 text-left text-xs font-medium transition-all">
                🍂 Grey Leaf Spot
              </button>
              <button onclick="loadSampleLeaf('armyworm')" class="p-2 border border-slate-200 dark:border-slate-800 rounded-lg hover:border-seedco-blue bg-slate-50 dark:bg-slate-800/40 text-left text-xs font-medium transition-all">
                🐛 Fall Armyworm
              </button>
              <button onclick="loadSampleLeaf('healthy')" class="p-2 border border-slate-200 dark:border-slate-800 rounded-lg hover:border-seedco-blue bg-slate-50 dark:bg-slate-800/40 text-left text-xs font-medium transition-all">
                🌿 Healthy Maize
              </button>
            </div>
          </div>
        </div>

        <button id="diagnose-btn" class="w-full bg-seedco-blue hover:bg-seedco-blue-dark disabled:bg-slate-300 dark:disabled:bg-slate-800 text-white font-bold text-sm py-2.5 rounded-lg transition-colors flex items-center justify-center space-x-2 shadow-md shadow-seedco-blue/20" disabled>
          <i data-lucide="scan" class="w-4 h-4"></i>
          <span>Run Diagnosis Scan</span>
        </button>
      </div>

      <!-- Results Panel -->
      <div class="lg:col-span-2 p-6 rounded-2xl glass border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-center min-h-[400px] relative overflow-hidden" id="diagnostics-result">
        <div class="text-center p-8 text-slate-400">
          <i data-lucide="heart-pulse" class="w-16 h-16 mx-auto mb-4 text-slate-300 dark:text-slate-700 animate-pulse"></i>
          <h4 class="text-lg font-bold font-title text-slate-500 dark:text-slate-400">AI Crop Doctor Ready</h4>
          <p class="text-sm max-w-sm mx-auto mt-2">Upload an image or pick a sample crop leaf on the left and run diagnosis to see treatment recommendations.</p>
        </div>
      </div>

    </div>
  `;

  // Attach event listeners for crop doctor upload
  const dropZone = document.getElementById('drop-zone');
  const fileInput = document.getElementById('crop-image-file');
  const diagnoseBtn = document.getElementById('diagnose-btn');

  dropZone.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', handleImageUpload);
  diagnoseBtn.addEventListener('click', runCropDoctorAI);

  // Drag and drop event handlers
  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('border-seedco-blue');
  });
  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('border-seedco-blue');
  });
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('border-seedco-blue');
    if (e.dataTransfer.files.length > 0) {
      fileInput.files = e.dataTransfer.files;
      handleImageUpload();
    }
  });
}

function handleImageUpload() {
  const fileInput = document.getElementById('crop-image-file');
  const preview = document.getElementById('image-preview');
  const container = document.getElementById('image-preview-container');
  const diagnoseBtn = document.getElementById('diagnose-btn');

  if (fileInput.files.length > 0) {
    const file = fileInput.files[0];
    const reader = new FileReader();

    reader.onload = (e) => {
      preview.src = e.target.result;
      container.classList.remove('hidden');
      diagnoseBtn.disabled = false;
      state.cropDoctorImage = e.target.result;
    };
    reader.readAsDataURL(file);
  }
}

// Global functions for crop doctor samples
window.loadSampleLeaf = function(type) {
  const preview = document.getElementById('image-preview');
  const container = document.getElementById('image-preview-container');
  const diagnoseBtn = document.getElementById('diagnose-btn');

  const sampleImages = {
    maize_streak: 'https://images.unsplash.com/photo-1599819811279-d5ad9cccf838?auto=format&fit=crop&q=80&w=400',
    grey_spot: 'https://images.unsplash.com/photo-1594901309228-444f8087955f?auto=format&fit=crop&q=80&w=400',
    armyworm: 'https://images.unsplash.com/photo-1520630835942-019689408660?auto=format&fit=crop&q=80&w=400',
    healthy: 'https://images.unsplash.com/photo-1530595467537-0b5996c41f2d?auto=format&fit=crop&q=80&w=400'
  };

  preview.src = sampleImages[type];
  container.classList.remove('hidden');
  diagnoseBtn.disabled = false;
  state.cropDoctorImage = type;
};

function runCropDoctorAI() {
  const scannerLine = document.getElementById('scanner-line');
  const resultsDiv = document.getElementById('diagnostics-result');
  const diagnoseBtn = document.getElementById('diagnose-btn');

  diagnoseBtn.disabled = true;
  scannerLine.classList.remove('hidden');

  resultsDiv.innerHTML = `
    <div class="text-center p-8">
      <div class="relative w-16 h-16 mx-auto mb-6">
        <div class="absolute inset-0 rounded-full border-4 border-slate-200 dark:border-slate-800"></div>
        <div class="absolute inset-0 rounded-full border-4 border-t-seedco-blue animate-spin"></div>
      </div>
      <h4 class="text-lg font-bold font-title">Vision AI Analyzing Leaf Structure...</h4>
      <p class="text-xs text-slate-400 mt-1">Analyzing tissue discolorations, edge decay, and pest footprint markers.</p>
    </div>
  `;

  setTimeout(() => {
    scannerLine.classList.add('hidden');
    diagnoseBtn.disabled = false;

    // Determine diagnosis outcome
    let data = {};
    if (state.cropDoctorImage === 'maize_streak') {
      data = {
        name: 'Maize Streak Virus (MSV)',
        confidence: '94.2%',
        severity: 'Moderate',
        symptoms: 'Uniform chlorotic streaks parallel to the veins starting at leaf bases.',
        cause: 'Leafhopper vectors (Cicadulina spp.) transmission.',
        chemicalTreatment: 'Imidacloprid for vector control. Early spray of chemical insecticides.',
        fertilizer: 'Apply high-nitrogen top dressing to support stressed crop recovery.',
        seedRecommend: 'Next season plant resistant Seed Co varieties: **SC 608** or **SC 513**.',
        preventive: 'Plant early. Practice crop rotation. Weed crop borders regularly.'
      };
    } else if (state.cropDoctorImage === 'grey_spot') {
      data = {
        name: 'Grey Leaf Spot (GLS)',
        confidence: '88.5%',
        severity: 'High Warning',
        symptoms: 'Rectangular, brown to grey spots bounded by leaf veins.',
        cause: 'Fungal pathogen (Cercospora zeae-maydis). Highly active under warm humidity.',
        chemicalTreatment: 'Apply triazole or strobilurin-based fungicides immediately.',
        fertilizer: 'Maintain potassium levels to boost stalk structure against lodging.',
        seedRecommend: 'Plant late-maturity resistant Seed Co hybrids: **SC 727**.',
        preventive: 'Tillage to bury residue. Rotate crops with non-grasses (Soya beans).'
      };
    } else if (state.cropDoctorImage === 'armyworm') {
      data = {
        name: 'Fall Armyworm Infestation',
        confidence: '97.0%',
        severity: 'CRITICAL',
        symptoms: 'Jagged leaf margins, whorl damage, sawdust-like fecal deposits (frass).',
        cause: 'Spodoptera frugiperda larvae feeding.',
        chemicalTreatment: 'Spray Emamectin Benzoate, Spinetoram, or Chlorantraniliprole into the whorl.',
        fertilizer: 'N/A. Control pest first before applying top dressing.',
        seedRecommend: 'Seed Co varieties are treated with Cruiser/Poncho for early crop protection.',
        preventive: 'Scout fields weekly. Hand-pick larvae on smaller holdings. Install pheromone traps.'
      };
    } else {
      data = {
        name: 'Healthy Maize Crop',
        confidence: '99.1%',
        severity: 'Excellent',
        symptoms: 'Rich green chlorophyll coverage, clean leaf margins, strong stalk development.',
        cause: 'Strong soil nutrient availability and optimal water uptake.',
        chemicalTreatment: 'No chemical spray required. Continue routine scouting.',
        fertilizer: 'Apply planned urea/ammonium nitrate top dressing according to schedule.',
        seedRecommend: 'Excellent management. Recommended to continue using current hybrid selection.',
        preventive: 'Ensure weeding schedule is maintained.'
      };
    }

    // Award XP on successful check
    if (state.currentRole === 'farmer') {
      state.farmerXP += 30;
      if (state.farmerXP >= 500) {
        state.farmerLevel++;
        state.farmerXP -= 500;
        showToast("LEVEL UP! You are now Level " + state.farmerLevel + " Smart Farmer!", "success");
      } else {
        showToast("Scouting complete! +30 XP gained", "success");
      }
    }

    // Log to offline reports if offline
    if (state.networkStatus === 'offline') {
      const report = { type: 'Crop Diagnosis', detail: data.name, date: new Date().toLocaleTimeString() };
      state.offlineSyncQueue.push(report);
      updateSyncBadge();
    }

    resultsDiv.innerHTML = `
      <div class="space-y-6">
        <!-- Diagnosis header -->
        <div class="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <span class="text-[10px] font-bold bg-seedco-blue/10 text-seedco-blue dark:text-seedco-green-light px-2 py-0.5 rounded-full uppercase tracking-wider">AI Crop Diagnosis</span>
            <h4 class="text-xl font-bold font-title mt-1 text-slate-800 dark:text-slate-100">${data.name}</h4>
          </div>
          <div class="mt-2 md:mt-0 flex items-center space-x-3 text-sm">
            <span class="font-medium text-slate-400">Confidence Score:</span>
            <span class="text-lg font-bold font-title text-green-500">${data.confidence}</span>
          </div>
        </div>

        <!-- Symptoms and Cause -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20">
            <span class="font-bold text-slate-500 block mb-1">Visual Symptoms</span>
            <p class="text-slate-700 dark:text-slate-300 leading-relaxed">${data.symptoms}</p>
          </div>
          <div class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20">
            <span class="font-bold text-slate-500 block mb-1">Pathological Cause</span>
            <p class="text-slate-700 dark:text-slate-300 leading-relaxed">${data.cause}</p>
          </div>
        </div>

        <!-- Recommendations Grid -->
        <div class="space-y-4">
          <h5 class="text-xs font-bold uppercase tracking-wider text-slate-400">Treatment Plan</h5>
          
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div class="p-4 rounded-xl bg-red-500/5 border border-red-500/10">
              <span class="font-bold text-red-500 block mb-1 flex items-center">
                <i data-lucide="droplet" class="w-3.5 h-3.5 mr-1"></i>Chemical Treatment
              </span>
              <p class="text-slate-700 dark:text-slate-300 leading-relaxed">${data.chemicalTreatment}</p>
            </div>
            
            <div class="p-4 rounded-xl bg-green-500/5 border border-green-500/10">
              <span class="font-bold text-green-500 block mb-1 flex items-center">
                <i data-lucide="leaf" class="w-3.5 h-3.5 mr-1"></i>Agronomic Support
              </span>
              <p class="text-slate-700 dark:text-slate-300 leading-relaxed">${data.fertilizer}</p>
            </div>

            <div class="p-4 rounded-xl bg-seedco-blue/5 border border-seedco-blue/10">
              <span class="font-bold text-seedco-blue dark:text-seedco-green-light block mb-1 flex items-center">
                <i data-lucide="sprout" class="w-3.5 h-3.5 mr-1"></i>Seed Co Solution
              </span>
              <p class="text-slate-700 dark:text-slate-300 leading-relaxed">${data.seedRecommend}</p>
            </div>
          </div>
        </div>

        <!-- Preventive Measures -->
        <div class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20 text-xs">
          <span class="font-bold text-slate-500 block mb-1">Long-term Preventive Actions</span>
          <p class="text-slate-700 dark:text-slate-300 leading-relaxed">${data.preventive}</p>
        </div>
      </div>
    `;
    lucide.createIcons();
  }, 2500);
}

// 3. AI SEED RECOMMENDATION ENGINE
function renderSeedRec(container) {
  container.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      <!-- Parameter Input Form -->
      <div class="p-6 rounded-2xl glass border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <h3 class="text-lg font-bold font-title">Enter Farm Parameters</h3>
        <p class="text-xs text-slate-400">Provide local soil, weather, and farm size parameters to run the seed selector matching algorithm.</p>
        
        <form id="seed-rec-form" class="space-y-4 text-xs">
          <div>
            <label class="block font-semibold mb-1">Geographic Zone (Zimbabwe)</label>
            <select id="rec-zone" class="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-2 focus:outline-none">
              <option value="high">Region II (High Rainfall, e.g. Mazowe, Concession)</option>
              <option value="medium" selected>Region III (Variable/Medium, e.g. Gweru, Kwekwe)</option>
              <option value="low">Region IV/V (Low/Semi-arid, e.g. Chiredzi, Beitbridge)</option>
            </select>
          </div>

          <div>
            <label class="block font-semibold mb-1">Soil Textural Class</label>
            <select id="rec-soil" class="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-2 focus:outline-none">
              <option value="clay">Clay / Red Clay loam (High water retention)</option>
              <option value="loam" selected>Loam / Sandy loam (Good drainage)</option>
              <option value="sand">Sandy soils (Low nutrient, high leaching)</option>
            </select>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold mb-1">Average Temp (°C)</label>
              <input type="number" id="rec-temp" value="24" class="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-2 focus:outline-none">
            </div>
            <div>
              <label class="block font-semibold mb-1">Seasonal Rain (mm)</label>
              <input type="number" id="rec-rain" value="680" class="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-2 focus:outline-none">
            </div>
          </div>

          <div>
            <label class="block font-semibold mb-1">Target Farm Size (Hectares)</label>
            <input type="number" id="rec-size" value="5" class="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-2 focus:outline-none">
          </div>

          <button type="submit" class="w-full bg-seedco-blue hover:bg-seedco-blue-dark text-white font-bold py-2.5 rounded-lg transition-colors flex items-center justify-center space-x-2 shadow-md">
            <i data-lucide="wand-2" class="w-4 h-4"></i>
            <span>Calculate Hybrid Matches</span>
          </button>
        </form>
      </div>

      <!-- Recommendation Report Panel -->
      <div class="lg:col-span-2 p-6 rounded-2xl glass border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-center min-h-[400px]" id="seed-rec-result">
        <div class="text-center p-8 text-slate-400">
          <i data-lucide="sprout" class="w-16 h-16 mx-auto mb-4 text-slate-300 dark:text-slate-700 animate-bounce"></i>
          <h4 class="text-lg font-bold font-title text-slate-500 dark:text-slate-400">AI Matcher Awaiting Inputs</h4>
          <p class="text-sm max-w-sm mx-auto mt-2">Adjust farm configurations on the left and submit the matching parameters to find the highest-performing Seed Co hybrid.</p>
        </div>
      </div>

    </div>
  `;

  // Submit handler
  document.getElementById('seed-rec-form').addEventListener('submit', (e) => {
    e.preventDefault();
    calculateSeedRecommendation();
  });
}

function calculateSeedRecommendation() {
  const zone = document.getElementById('rec-zone').value;
  const soil = document.getElementById('rec-soil').value;
  const rain = parseFloat(document.getElementById('rec-rain').value);
  const size = parseFloat(document.getElementById('rec-size').value);
  const resultDiv = document.getElementById('seed-rec-result');

  // Loading indicator
  resultDiv.innerHTML = `
    <div class="text-center p-8">
      <div class="relative w-16 h-16 mx-auto mb-6">
        <div class="absolute inset-0 rounded-full border-4 border-slate-200 dark:border-slate-800"></div>
        <div class="absolute inset-0 rounded-full border-4 border-t-seedco-green animate-spin"></div>
      </div>
      <h4 class="text-lg font-bold font-title">AI Processing Crop Growth Model...</h4>
      <p class="text-xs text-slate-400 mt-1">Cross-referencing historical soil databases, drought indexes, and maturity cycles.</p>
    </div>
  `;

  setTimeout(() => {
    // Select match
    let hybrid = {};
    let explainability = {};
    
    if (zone === 'high' || rain >= 800) {
      // SC 727
      hybrid = seedCatalog.maize[0];
      explainability = { yieldWeight: 95, droughtWeight: 50, soilWeight: 85, diseaseWeight: 90 };
    } else if (zone === 'low' || rain < 500) {
      // SC 301 / 513
      hybrid = seedCatalog.maize[3];
      explainability = { yieldWeight: 60, droughtWeight: 98, soilWeight: 75, diseaseWeight: 80 };
    } else {
      // SC 608
      hybrid = seedCatalog.maize[1];
      explainability = { yieldWeight: 85, droughtWeight: 75, soilWeight: 80, diseaseWeight: 88 };
    }

    const estYieldVal = parseFloat(hybrid.yield);
    const totalEstHarvest = (estYieldVal * size).toFixed(1);
    const seedRequirementsBag = Math.ceil(size * 25); // 25kg bags per ha roughly

    resultDiv.innerHTML = `
      <div class="space-y-6">
        <!-- Header -->
        <div class="border-b border-slate-200 dark:border-slate-800 pb-4">
          <span class="text-[10px] font-bold bg-seedco-green/10 text-seedco-green dark:text-seedco-green-light px-2 py-0.5 rounded-full uppercase tracking-wider">Explainable AI Seed Recommendation</span>
          <h4 class="text-xl font-bold font-title mt-1">${hybrid.name}</h4>
          <p class="text-xs text-slate-400 mt-0.5">${hybrid.type} | Mature in ${hybrid.maturity}</p>
        </div>

        <!-- Metric summaries -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          <div class="p-3 bg-slate-100/50 dark:bg-slate-800/40 rounded-xl">
            <span class="text-[10px] text-slate-400 block mb-0.5">Potential Yield</span>
            <span class="text-sm font-bold font-title text-seedco-blue dark:text-seedco-green-light">${hybrid.yield}</span>
          </div>
          <div class="p-3 bg-slate-100/50 dark:bg-slate-800/40 rounded-xl">
            <span class="text-[10px] text-slate-400 block mb-0.5">Est. Total Harvest</span>
            <span class="text-sm font-bold font-title text-green-500">${totalEstHarvest} Tons</span>
          </div>
          <div class="p-3 bg-slate-100/50 dark:bg-slate-800/40 rounded-xl">
            <span class="text-[10px] text-slate-400 block mb-0.5">Target Zone Match</span>
            <span class="text-sm font-bold font-title text-yellow-500">${hybrid.rainfall}</span>
          </div>
          <div class="p-3 bg-slate-100/50 dark:bg-slate-800/40 rounded-xl">
            <span class="text-[10px] text-slate-400 block mb-0.5">Seed Bag Needs</span>
            <span class="text-sm font-bold font-title text-purple-500">${seedRequirementsBag} bags (25kg)</span>
          </div>
        </div>

        <!-- Explainable AI Chart and Attributes -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div>
            <span class="text-xs font-bold block mb-3 text-slate-500 uppercase tracking-wider">Matching Suitability Weights</span>
            <div class="h-48 w-full">
              <canvas id="suitabilityChart"></canvas>
            </div>
          </div>

          <div class="space-y-3 text-xs">
            <span class="text-xs font-bold block text-slate-500 uppercase tracking-wider">Variety Features Details</span>
            <p class="text-slate-700 dark:text-slate-300 leading-relaxed border-l-2 border-seedco-green pl-3 py-1 font-medium">${hybrid.features}</p>
            
            <div class="p-3 bg-seedco-blue/5 border border-seedco-blue/10 rounded-xl space-y-1">
              <span class="text-[11px] font-bold text-seedco-blue dark:text-seedco-green-light flex items-center">
                <i data-lucide="info" class="w-3.5 h-3.5 mr-1"></i>Planting Guideline
              </span>
              <p class="text-[10px] text-slate-400">Target planting population: 44,000 plants per hectare. Split fertilizer applications: basal fertilizer at planting, top dressing 4-6 weeks post emergence.</p>
            </div>
          </div>
        </div>
      </div>
    `;

    lucide.createIcons();
    initSuitabilityChart(explainability);
  }, 2000);
}

function initSuitabilityChart(weights) {
  const ctx = document.getElementById('suitabilityChart').getContext('2d');
  const isDark = document.documentElement.classList.contains('dark');
  const textColor = isDark ? '#F8FAFC' : '#0F172A';

  activeCharts.suitability = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Yield Potential', 'Drought Resistance', 'Soil Adaptability', 'Disease Tolerance'],
      datasets: [{
        label: 'Suitability Weight (%)',
        data: [weights.yieldWeight, weights.droughtWeight, weights.soilWeight, weights.diseaseWeight],
        backgroundColor: ['rgba(0, 91, 187, 0.7)', 'rgba(76, 175, 80, 0.7)', 'rgba(242, 169, 0, 0.7)', 'rgba(236, 72, 153, 0.7)'],
        borderRadius: 6,
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: 'y',
      plugins: {
        legend: { display: false }
      },
      scales: {
        x: { min: 0, max: 100, ticks: { color: textColor } },
        y: { ticks: { color: textColor } }
      }
    }
  });
}

// 4. GIS MAP VIEW
function renderGISMap(container) {
  container.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-4 gap-6">
      
      <!-- Filter Sidebar -->
      <div class="lg:col-span-1 p-6 rounded-2xl glass border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div>
          <h3 class="text-lg font-bold font-title mb-2">GIS Filters</h3>
          <p class="text-xs text-slate-400 mb-4">Toggle geographic layers to examine spatial distributions across Zimbabwe.</p>
          
          <div class="space-y-3 text-xs">
            <label class="flex items-center space-x-3 p-2 bg-slate-100/50 dark:bg-slate-800/40 rounded-lg cursor-pointer">
              <input type="checkbox" id="map-layer-farms" checked class="w-4 h-4 text-seedco-blue rounded border-slate-300 dark:border-slate-700">
              <span class="font-semibold flex items-center"><i data-lucide="users" class="w-3.5 h-3.5 mr-2 text-seedco-blue"></i>Farmer Locations</span>
            </label>

            <label class="flex items-center space-x-3 p-2 bg-slate-100/50 dark:bg-slate-800/40 rounded-lg cursor-pointer">
              <input type="checkbox" id="map-layer-depots" checked class="w-4 h-4 text-seedco-blue rounded border-slate-300 dark:border-slate-700">
              <span class="font-semibold flex items-center"><i data-lucide="warehouse" class="w-3.5 h-3.5 mr-2 text-seedco-green-light"></i>Seed Co Depots</span>
            </label>

            <label class="flex items-center space-x-3 p-2 bg-slate-100/50 dark:bg-slate-800/40 rounded-lg cursor-pointer">
              <input type="checkbox" id="map-layer-outbreaks" checked class="w-4 h-4 text-seedco-blue rounded border-slate-300 dark:border-slate-700">
              <span class="font-semibold flex items-center"><i data-lucide="alert-triangle" class="w-3.5 h-3.5 mr-2 text-red-500"></i>Disease Outbreaks</span>
            </label>

            <label class="flex items-center space-x-3 p-2 bg-slate-100/50 dark:bg-slate-800/40 rounded-lg cursor-pointer">
              <input type="checkbox" id="map-layer-routes" checked class="w-4 h-4 text-seedco-blue rounded border-slate-300 dark:border-slate-700">
              <span class="font-semibold flex items-center"><i data-lucide="truck" class="w-3.5 h-3.5 mr-2 text-yellow-500"></i>Active Logistics Routes</span>
            </label>
          </div>
        </div>

        <div class="border-t border-slate-200 dark:border-slate-800 pt-4 text-xs">
          <span class="font-bold text-slate-500 block mb-2">Live Logistics Dispatch</span>
          <div class="p-3 bg-seedco-blue/5 border border-seedco-blue/10 rounded-xl space-y-1 mb-2">
            <span class="font-bold text-seedco-blue dark:text-seedco-green-light block">Truck Dispatch #ZIM-9022</span>
            <p class="text-[10px] text-slate-400">Route: Harare Depot ➔ Gweru Distributor.<br>Cargo: 15 Ton SC 727 hybrid seed.<br>Status: In-Transit (Updating coordinates).</p>
          </div>
        </div>
      </div>

      <!-- Map Display Area -->
      <div class="lg:col-span-3 h-[550px] relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm" id="map-container-area">
        <div id="gis-leaflet-map" class="w-full h-full"></div>
      </div>

    </div>
  `;

  initLeafletGISMap();
}

function initLeafletGISMap() {
  // Zimbabwe Center: -19.0154, 29.1549
  activeMap = L.map('gis-leaflet-map').setView([-19.0154, 29.1549], 6.5);

  // Tiles
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap contributors'
  }).addTo(activeMap);

  // Marker Storage
  const layers = {
    farms: L.layerGroup(),
    depots: L.layerGroup(),
    outbreaks: L.layerGroup(),
    routes: L.layerGroup()
  };

  // Mock markers
  // 1. Depots
  const depotPoints = [
    { coords: [-17.8252, 31.0335], name: 'Harare HQ & Warehouse' },
    { coords: [-20.1700, 28.5800], name: 'Bulawayo Regional Depot' },
    { coords: [-19.4500, 29.8167], name: 'Gweru Supply Hub' },
    { coords: [-18.9667, 32.6333], name: 'Mutare Distributor' }
  ];
  
  depotPoints.forEach(p => {
    L.circleMarker(p.coords, {
      radius: 8,
      fillColor: '#4CAF50',
      color: '#FFFFFF',
      weight: 2,
      fillOpacity: 0.9
    }).bindPopup(`<strong class="text-seedco-blue">${p.name}</strong><br><span class="text-xs text-slate-400">Seed Co Logistics depot</span>`)
      .addTo(layers.depots);
  });

  // 2. Outbreaks
  const outbreakPoints = [
    { coords: [-16.8200, 31.0600], name: 'Bindura', disease: 'Maize Streak Virus', severity: 'High' },
    { coords: [-18.9000, 32.2000], name: 'Chiduku', disease: 'Grey Leaf Spot', severity: 'Medium' },
    { coords: [-20.0600, 30.8600], name: 'Masvingo South', disease: 'Fall Armyworm', severity: 'High' }
  ];

  outbreakPoints.forEach(p => {
    // Spread radius circle (10km radius visualisation)
    L.circle(p.coords, {
      radius: 25000,
      fillColor: '#EF4444',
      color: '#EF4444',
      weight: 1,
      fillOpacity: 0.08
    }).addTo(layers.outbreaks);

    // Core hotspot marker
    L.circleMarker(p.coords, {
      radius: 10,
      fillColor: '#EF4444',
      color: '#FFFFFF',
      weight: 1,
      fillOpacity: 0.85
    }).bindPopup(`<strong style="color:#EF4444">${p.disease} — ${p.severity} Severity</strong><br><span style="font-size:11px">Location: ${p.name} District. Alert active.</span>`)
      .addTo(layers.outbreaks);
  });

  // 3. Farmers
  const farmerPoints = [
    { coords: [-17.65, 31.25], name: 'Tinashe Moyo Farm (Mazowe)', size: '12.5 ha', hybrid: 'SC 727' },
    { coords: [-19.20, 29.95], name: 'Sibanda Smallholding (Gweru)', size: '4.0 ha', hybrid: 'SC 608' },
    { coords: [-20.50, 28.90], name: 'Ndlovu Farm (Gwanda)', size: '6.8 ha', hybrid: 'SC 301' },
    { coords: [-18.35, 31.90], name: 'Chiduku Coop Plot (Manicaland)', size: '8.2 ha', hybrid: 'SC 513' },
    { coords: [-17.10, 30.05], name: 'Chaminuka Scheme (Concession)', size: '18.0 ha', hybrid: 'SC 727' },
    { coords: [-21.05, 29.70], name: 'Beitbridge Trial Farm', size: '2.5 ha', hybrid: 'SC 301' },
    { coords: [-19.80, 30.55], name: 'Masvingo Cooperative', size: '22.0 ha', hybrid: 'SC 608' },
    { coords: [-18.90, 31.55], name: 'Mutare Peri-Urban Farm', size: '3.1 ha', hybrid: 'SC 513' }
  ];

  farmerPoints.forEach(p => {
    L.circleMarker(p.coords, {
      radius: 6,
      fillColor: '#005BBB',
      color: '#FFFFFF',
      weight: 1.5,
      fillOpacity: 0.85
    }).bindPopup(`<strong>${p.name}</strong><br><span style="font-size:11px">Size: ${p.size} &bull; Hybrid: ${p.hybrid}</span>`)
      .addTo(layers.farms);
  });

  // 4. Routes polyline
  const routeCoords = [
    [-17.8252, 31.0335], // Harare
    [-19.4500, 29.8167], // Gweru
    [-20.1700, 28.5800]  // Bulawayo
  ];
  
  const routeLine = L.polyline(routeCoords, {
    color: '#F2A900',
    weight: 4,
    opacity: 0.8,
    dashArray: '10, 10'
  });
  
  routeLine.bindPopup('Active Logistics Corridor #ZIM-9022').addTo(layers.routes);

  // Add all layers originally
  Object.keys(layers).forEach(k => layers[k].addTo(activeMap));

  // Toggle handlers
  document.getElementById('map-layer-farms').addEventListener('change', (e) => {
    if (e.target.checked) activeMap.addLayer(layers.farms);
    else activeMap.removeLayer(layers.farms);
  });
  document.getElementById('map-layer-depots').addEventListener('change', (e) => {
    if (e.target.checked) activeMap.addLayer(layers.depots);
    else activeMap.removeLayer(layers.depots);
  });
  document.getElementById('map-layer-outbreaks').addEventListener('change', (e) => {
    if (e.target.checked) activeMap.addLayer(layers.outbreaks);
    else activeMap.removeLayer(layers.outbreaks);
  });
  document.getElementById('map-layer-routes').addEventListener('change', (e) => {
    if (e.target.checked) activeMap.addLayer(layers.routes);
    else activeMap.removeLayer(layers.routes);
  });
}

// 5. DIGITAL TWIN & CLIMATE RISK SIMULATOR
function renderDigitalTwin(container) {
  // Calculate impacts based on state
  const harvestYieldDrop = (state.whatIfDrought * 0.45 + state.whatIfFloods * 0.6).toFixed(1);
  const revenueLossPct = Math.round(state.whatIfDrought * 0.5 + state.whatIfFloods * 0.7);

  container.innerHTML = `
    <!-- Top digital twin monitoring layout -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      <!-- Left Simulator Control -->
      <div class="p-6 rounded-2xl glass border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div>
          <h3 class="text-lg font-bold font-title mb-2">Climate Risk Simulator</h3>
          <p class="text-xs text-slate-400 mb-4">Simulate severe climate hazards to estimate national crop failures, warehouse inventory drops, and Seed Co revenue deficits.</p>
          
          <div class="space-y-6 text-xs">
            <!-- Drought severity slider -->
            <div>
              <div class="flex justify-between font-bold mb-2">
                <span>Drought Risk Severity</span>
                <span class="text-seedco-blue">${state.whatIfDrought}%</span>
              </div>
              <input type="range" id="drought-slider" min="0" max="100" value="${state.whatIfDrought}" class="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-seedco-blue">
              <span class="text-[10px] text-slate-400 block mt-1">Simulates soil moisture depletion and heat stress.</span>
            </div>

            <!-- Flooding severity slider -->
            <div>
              <div class="flex justify-between font-bold mb-2">
                <span>Flooding / Heavy Rainfall Risk</span>
                <span class="text-seedco-green">${state.whatIfFloods}%</span>
              </div>
              <input type="range" id="flood-slider" min="0" max="100" value="${state.whatIfFloods}" class="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-seedco-green">
              <span class="text-[10px] text-slate-400 block mt-1">Simulates nutrient leaching and root rot.</span>
            </div>
          </div>
        </div>

        <div class="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3">
          <h4 class="text-xs font-bold uppercase tracking-wider text-slate-500">Live Simulation Status</h4>
          
          <div class="p-4 rounded-xl bg-red-500/5 border border-red-500/10 text-center text-xs">
            <span class="text-[10px] font-bold text-red-500 block mb-1 uppercase">Predicted Loss Impact</span>
            <span class="text-2xl font-bold font-title text-red-600 dark:text-red-500">-${harvestYieldDrop}% Yield</span>
            <p class="text-[10px] text-slate-400 mt-1">Estimated revenue decrease: ~${revenueLossPct}% nationwide.</p>
          </div>
        </div>
      </div>

      <!-- Right Digital Twin Visualizer -->
      <div class="lg:col-span-2 p-6 rounded-2xl glass border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between mb-4">
            <div>
              <h3 class="text-lg font-bold font-title">Digital Twin Simulation Charts</h3>
              <p class="text-xs text-slate-400">Comparing expected harvest yields under normal weather vs current simulated climate parameters.</p>
            </div>
            <span class="flex items-center space-x-1 px-2.5 py-1 rounded bg-green-500/10 text-green-500 text-xs font-bold animate-pulse">
              <span class="w-2 h-2 rounded-full bg-green-500"></span>
              <span>LIVE RUNNING</span>
            </span>
          </div>
          
          <div class="h-80 w-full">
            <canvas id="twinSimChart"></canvas>
          </div>
        </div>

        <div class="grid grid-cols-3 gap-4 border-t border-slate-200 dark:border-slate-800 pt-4 text-center mt-4">
          <div class="text-xs">
            <span class="text-slate-400 block">Carbon Offset</span>
            <span class="font-bold font-title text-green-500">4,201 Tons CO2</span>
          </div>
          <div class="text-xs">
            <span class="text-slate-400 block">Crop Water Stress Index</span>
            <span class="font-bold font-title text-yellow-500">${(state.whatIfDrought * 0.08).toFixed(2)}</span>
          </div>
          <div class="text-xs">
            <span class="text-slate-400 block">National Safe Seed Stock</span>
            <span class="font-bold font-title text-seedco-blue">${(18450 * (1 - revenueLossPct/100)).toFixed(0)} MT</span>
          </div>
        </div>
      </div>

    </div>
  `;

  initDigitalTwinChart();

  // Attach slider updates
  document.getElementById('drought-slider').addEventListener('input', (e) => {
    state.whatIfDrought = parseInt(e.target.value);
    renderDigitalTwin(container);
  });
  document.getElementById('flood-slider').addEventListener('input', (e) => {
    state.whatIfFloods = parseInt(e.target.value);
    renderDigitalTwin(container);
  });
}

function initDigitalTwinChart() {
  const ctx = document.getElementById('twinSimChart').getContext('2d');
  const isDark = document.documentElement.classList.contains('dark');
  const textColor = isDark ? '#F8FAFC' : '#0F172A';
  const gridColor = isDark ? '#334155' : '#E2E8F0';

  // Base yields vs simulated drops
  const normalYields = [12.0, 11.4, 7.2, 8.5, 4.8];
  const lossFactor = 1 - (state.whatIfDrought * 0.45 + state.whatIfFloods * 0.6) / 100;
  const simulatedYields = normalYields.map(y => (y * lossFactor).toFixed(1));

  activeCharts.twin = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Mazowe (II)', 'Bindura (II)', 'Gweru (III)', 'Kwekwe (III)', 'Gwanda (IV)'],
      datasets: [
        {
          label: 'Expected Yield (t/ha) [Historical Base]',
          data: normalYields,
          backgroundColor: '#005BBB',
          borderRadius: 6
        },
        {
          label: 'Simulated Yield (t/ha) [Climate Risk Applied]',
          data: simulatedYields,
          backgroundColor: '#EF4444',
          borderRadius: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: textColor } }
      },
      scales: {
        x: { grid: { color: gridColor }, ticks: { color: textColor } },
        y: { grid: { color: gridColor }, ticks: { color: textColor } }
      }
    }
  });
}

// 6. SMS & USSD PLATFORM SIMULATOR
function renderUSSDSMS(container) {
  container.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      <!-- Phone Graphic Frame -->
      <div class="lg:col-span-1 flex justify-center">
        <div class="w-80 h-[580px] bg-slate-900 rounded-[40px] border-8 border-slate-800 shadow-2xl relative p-4 flex flex-col justify-between text-white">
          <!-- Speaker/Camera Notch -->
          <div class="absolute top-2 left-1/2 transform -translate-x-1/2 w-28 h-5 bg-slate-800 rounded-full flex items-center justify-between px-4">
            <span class="w-1.5 h-1.5 rounded-full bg-slate-700"></span>
            <span class="w-12 h-1 bg-slate-700 rounded-full"></span>
          </div>

          <!-- Network Bar -->
          <div class="flex justify-between items-center text-[10px] text-slate-400 mt-2 px-2 font-mono">
            <span>BOOST Net</span>
            <div class="flex space-x-1 items-center">
              <i data-lucide="signal" class="w-3 h-3 text-green-500"></i>
              <span>10:15 AM</span>
            </div>
          </div>

          <!-- USSD Screen area -->
          <div class="flex-grow bg-emerald-950/20 border border-emerald-900/50 rounded-2xl my-4 p-4 flex flex-col justify-between font-mono-ussd overflow-hidden relative">
            
            <div id="phone-screen-output" class="text-xs text-emerald-400 whitespace-pre-wrap leading-relaxed">
              <!-- Default screen -->
              Nexus USSD Gateway<br>Dial *143# to access Seed Co farming dashboard.
            </div>

            <!-- Input bar for USSD prompt -->
            <div id="ussd-input-area" class="hidden border-t border-emerald-900/40 pt-2 mt-2">
              <input type="text" id="phone-screen-input" class="w-full bg-transparent border-none text-emerald-400 placeholder-emerald-800 text-xs focus:outline-none" placeholder="Enter option..." autofocus>
            </div>
          </div>

          <!-- Phone Keys Grid -->
          <div class="grid grid-cols-3 gap-2 text-center text-slate-400 pb-2">
            <button onclick="phoneKeyPress('1')" class="py-2 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-xl text-lg font-bold font-title">1</button>
            <button onclick="phoneKeyPress('2')" class="py-2 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-xl text-lg font-bold font-title">2</button>
            <button onclick="phoneKeyPress('3')" class="py-2 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-xl text-lg font-bold font-title">3</button>
            <button onclick="phoneKeyPress('4')" class="py-2 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-xl text-lg font-bold font-title">4</button>
            <button onclick="phoneKeyPress('5')" class="py-2 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-xl text-lg font-bold font-title">5</button>
            <button onclick="phoneKeyPress('6')" class="py-2 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-xl text-lg font-bold font-title">6</button>
            <button onclick="phoneKeyPress('7')" class="py-2 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-xl text-lg font-bold font-title">7</button>
            <button onclick="phoneKeyPress('8')" class="py-2 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-xl text-lg font-bold font-title">8</button>
            <button onclick="phoneKeyPress('9')" class="py-2 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-xl text-lg font-bold font-title">9</button>
            <button onclick="phoneKeyPress('*')" class="py-2 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-xl text-lg font-bold font-title">*</button>
            <button onclick="phoneKeyPress('0')" class="py-2 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-xl text-lg font-bold font-title">0</button>
            <button onclick="phoneKeyPress('#')" class="py-2 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-xl text-lg font-bold font-title">#</button>
            
            <button onclick="phoneBackSpace()" class="py-2 bg-red-950/20 text-red-500 rounded-xl text-xs font-bold col-span-1 flex items-center justify-center"><i data-lucide="delete" class="w-4 h-4"></i></button>
            <button onclick="phoneSubmit()" class="py-2 bg-emerald-950/20 text-emerald-500 rounded-xl text-xs font-bold col-span-2">SEND / CALL</button>
          </div>
        </div>
      </div>

      <!-- SMS Platform Logger -->
      <div class="lg:col-span-2 p-6 rounded-2xl glass border border-slate-200 dark:border-slate-800 shadow-sm space-y-6 flex flex-col justify-between">
        <div>
          <h3 class="text-lg font-bold font-title mb-2">USSD Platform Instructions</h3>
          <p class="text-xs text-slate-400 mb-4">This mobile phone simulator models feature-phone connectivity (used widely by smallholders without smartphone data packages). All operations are processed using standard USSD signaling rules, matching to a local SQLite cache when offline.</p>
          
          <div class="space-y-4">
            <span class="text-xs font-bold block text-slate-500 uppercase tracking-wider">Example Testing Sequences</span>
            
            <div class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-xs space-y-2">
              <p><strong>Option A: Verify Seed Genuine Check</strong></p>
              <ol class="list-decimal pl-4 space-y-1 text-[11px] text-slate-400">
                <li>Dial <span class="bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 px-1 py-0.5 rounded font-mono">*143#</span> on keypad and click SEND.</li>
                <li>Enter option <span class="font-bold text-slate-800 dark:text-slate-200">1</span>.</li>
                <li>Input mock code <span class="font-bold text-slate-800 dark:text-slate-200">SC98234</span> to check validity.</li>
              </ol>
            </div>

            <div class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-xs space-y-2">
              <p><strong>Option B: Report Outbreak Offline</strong></p>
              <ol class="list-decimal pl-4 space-y-1 text-[11px] text-slate-400">
                <li>Toggle the global top bar to <strong>Offline Mode</strong>.</li>
                <li>Dial <span class="bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 px-1 py-0.5 rounded font-mono">*143#</span> and select option <span class="font-bold text-slate-800 dark:text-slate-200">4</span>.</li>
                <li>Check the top status bar: the queue will automatically buffer the report locally in SQLite.</li>
              </ol>
            </div>
          </div>
        </div>
        
        <div class="border-t border-slate-200 dark:border-slate-800 pt-4 text-xs">
          <span class="font-bold text-slate-500 block mb-2">Simulated SMS Notifications Log</span>
          <div class="p-3 bg-seedco-blue/5 border border-seedco-blue/10 rounded-xl text-[11px] text-slate-400 flex items-start space-x-2">
            <i data-lucide="message-square" class="w-4 h-4 text-seedco-blue mt-0.5 flex-shrink-0"></i>
            <div>
              <span class="font-bold text-slate-700 dark:text-slate-300 block">From: SeedCo_Alert (10:12 AM)</span>
              <p class="mt-0.5">Seed Co verifying SMS: Code SC-MAIZE-9871 matches genuine SC 727 high rainfall hybrid bags batch #902. Plant safely!</p>
            </div>
          </div>
        </div>
      </div>

    </div>
  `;
  lucide.createIcons();
}

// Global functions for USSD phone keyboard
window.phoneKeyPress = function(key) {
  const output = document.getElementById('phone-screen-output');
  const inputArea = document.getElementById('ussd-input-area');
  const inputField = document.getElementById('phone-screen-input');

  if (!state.ussdState.active) {
    // Typing code to initiate
    if (output.innerHTML.includes('Gateway')) {
      output.innerText = key;
    } else {
      output.innerText += key;
    }
  } else {
    // Typing input inside active menu
    inputField.value += key;
  }
};

window.phoneBackSpace = function() {
  const output = document.getElementById('phone-screen-output');
  const inputField = document.getElementById('phone-screen-input');

  if (!state.ussdState.active) {
    output.innerText = output.innerText.slice(0, -1);
    if (output.innerText === '') output.innerText = 'Nexus USSD Gateway';
  } else {
    inputField.value = inputField.value.slice(0, -1);
  }
};

window.phoneSubmit = function() {
  const output = document.getElementById('phone-screen-output');
  const inputArea = document.getElementById('ussd-input-area');
  const inputField = document.getElementById('phone-screen-input');

  if (!state.ussdState.active) {
    const dialed = output.innerText.trim();
    if (dialed === '*143#') {
      state.ussdState.active = true;
      state.ussdState.currentMenu = 'main';
      inputArea.classList.remove('hidden');
      inputField.focus();
      output.innerHTML = `Seed Co Nexus USSD<br>1. Verify Seed Code<br>2. Weather Advisory<br>3. Grain Prices<br>4. Report Outbreak<br>5. Exit`;
    } else {
      alert('Unknown USSD code. Try *143#');
    }
  } else {
    const val = inputField.value.trim();
    inputField.value = '';
    processUSSDMenuInput(val);
  }
};

function processUSSDMenuInput(val) {
  const output = document.getElementById('phone-screen-output');
  const inputArea = document.getElementById('ussd-input-area');

  if (state.ussdState.currentMenu === 'main') {
    if (val === '1') {
      state.ussdState.currentMenu = 'verify';
      output.innerHTML = `Verify Seed Bag<br>Enter 7-digit Serial Code:`;
    } else if (val === '2') {
      output.innerHTML = `Mazowe District Weather:<br>Heavy rainfall forecast starting June 28th.<br><br>Press 0 to return.`;
      state.ussdState.currentMenu = 'sub';
    } else if (val === '3') {
      output.innerHTML = `Current Grain Prices:<br>Maize: $340/Ton<br>Wheat: $420/Ton<br>Soya: $480/Ton<br><br>Press 0 to return.`;
      state.ussdState.currentMenu = 'sub';
    } else if (val === '4') {
      state.ussdState.currentMenu = 'report';
      output.innerHTML = `Report Crop Outbreak<br>Select Disease:<br>1. Maize Streak Virus<br>2. Grey Leaf Spot<br>3. Fall Armyworm`;
    } else {
      // Exit or invalid
      state.ussdState.active = false;
      inputArea.classList.add('hidden');
      output.innerHTML = `USSD Session Terminated.<br>Thank you for using Seed Co.`;
    }
  } else if (state.ussdState.currentMenu === 'verify') {
    // Validate mock seed codes
    if (val.toLowerCase().includes('sc98234') || val.includes('727')) {
      output.innerHTML = `✔ Genuine Seed Co Product<br>SC 727 Late Maturity.<br>Batch: #302-B.<br>Status: Certified.<br><br>Press 0 to return.`;
    } else {
      output.innerHTML = `❌ FAKE SEED ALERT!<br>Code ${val} is not registered.<br>Do not buy this seed.<br>Reporting hotspot location.<br><br>Press 0 to return.`;
      
      // Log to counterfeit hotspot automatically
      state.counterfeitHistory.unshift({
        code: val.toUpperCase(),
        status: 'FAKE',
        date: new Date().toISOString().slice(0, 16).replace('T', ' '),
        location: 'USSD Automated Flag'
      });
    }
    state.ussdState.currentMenu = 'sub';
  } else if (state.ussdState.currentMenu === 'report') {
    let diseaseName = 'Unknown Outbreak';
    if (val === '1') diseaseName = 'Maize Streak Virus';
    if (val === '2') diseaseName = 'Grey Leaf Spot';
    if (val === '3') diseaseName = 'Fall Armyworm';

    output.innerHTML = `✔ Outbreak Logged<br>Reported: ${diseaseName}.<br>Agronomist notified.<br><br>Press 0 to return.`;
    
    // Save locally or sync
    if (state.networkStatus === 'offline') {
      state.offlineSyncQueue.push({ type: 'Outbreak Log', detail: diseaseName, date: new Date().toLocaleTimeString() });
      updateSyncBadge();
    }
    state.ussdState.currentMenu = 'sub';
  } else if (state.ussdState.currentMenu === 'sub') {
    if (val === '0') {
      state.ussdState.currentMenu = 'main';
      output.innerHTML = `Seed Co Nexus USSD<br>1. Verify Seed Code<br>2. Weather Advisory<br>3. Grain Prices<br>4. Report Outbreak<br>5. Exit`;
    } else {
      state.ussdState.active = false;
      inputArea.classList.add('hidden');
      output.innerHTML = `USSD Session Terminated.<br>Thank you for using Seed Co.`;
    }
  }
}

// 7. COUNTERFEIT SEED DETECTION
function renderCounterfeit(container) {
  container.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      <!-- Scan check form -->
      <div class="p-6 rounded-2xl glass border border-slate-200 dark:border-slate-800 shadow-sm space-y-6 flex flex-col justify-between">
        <div>
          <h3 class="text-lg font-bold font-title mb-2">Tamper Verification</h3>
          <p class="text-xs text-slate-400 mb-4">Every Seed Co product contains a unique serial code and scratch-off verification PIN. Scan or input details below.</p>
          
          <div class="space-y-4 text-xs">
            <div>
              <label class="block font-semibold mb-1">Enter Serial Code / PIN</label>
              <input type="text" id="serial-code-input" class="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 focus:outline-none" placeholder="e.g. SC-MAIZE-1109">
            </div>

            <div class="p-4 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl text-center cursor-pointer hover:border-seedco-blue transition-colors">
              <i data-lucide="qr-code" class="w-8 h-8 text-slate-400 mx-auto mb-2"></i>
              <span class="text-[10px] text-slate-400 block">Simulate Barcode / QR Camera Scan</span>
            </div>
          </div>
        </div>

        <button id="verify-code-btn" class="w-full bg-seedco-blue hover:bg-seedco-blue-dark text-white font-bold text-sm py-2.5 rounded-lg transition-colors flex items-center justify-center space-x-2 shadow-md">
          <i data-lucide="shield-check" class="w-4 h-4"></i>
          <span>Check Authenticity</span>
        </button>
      </div>

      <!-- History log & Hotspot map teaser -->
      <div class="lg:col-span-2 p-6 rounded-2xl glass border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div class="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <h3 class="text-lg font-bold font-title">Scan Verification Log</h3>
          <span class="text-xs bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded text-slate-500">Live checks feed</span>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-xs text-left">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <th class="pb-3">Serial Code</th>
                <th class="pb-3">Status</th>
                <th class="pb-3">Verification Date</th>
                <th class="pb-3">Location Flagged</th>
              </tr>
            </thead>
            <tbody id="counterfeit-log-rows">
              <!-- rows filled dynamic -->
            </tbody>
          </table>
        </div>
      </div>

    </div>
  `;

  renderCounterfeitRows();

  document.getElementById('verify-code-btn').addEventListener('click', () => {
    const input = document.getElementById('serial-code-input');
    const val = input.value.trim().toUpperCase();
    if (val === '') return;

    let status = 'FAKE';
    if (val.includes('MAIZE') || val.includes('727') || val.includes('SOYA')) {
      status = 'Genuine';
    }

    state.counterfeitHistory.unshift({
      code: val,
      status: status,
      date: new Date().toISOString().slice(0, 16).replace('T', ' '),
      location: 'Web Portal Direct'
    });

    renderCounterfeitRows();
    input.value = '';

    if (status === 'Genuine') {
      showToast("Verification Match: Certified Seed Co Product.", "success");
    } else {
      showToast("WARNING: Fake seed code detected! Reporting coordinates.", "error");
    }
  });
}

function renderCounterfeitRows() {
  const tbody = document.getElementById('counterfeit-log-rows');
  if (!tbody) return;

  tbody.innerHTML = '';
  state.counterfeitHistory.forEach(item => {
    const badgeColor = item.status === 'Genuine' 
      ? 'bg-green-500/10 text-green-500' 
      : 'bg-red-500/10 text-red-500 font-bold';

    tbody.innerHTML += `
      <tr class="border-b border-slate-100 dark:border-slate-800/40">
        <td class="py-3.5 font-mono">${item.code}</td>
        <td class="py-3.5">
          <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold ${badgeColor}">${item.status}</span>
        </td>
        <td class="py-3.5 text-slate-400">${item.date}</td>
        <td class="py-3.5 text-slate-500">${item.location}</td>
      </tr>
    `;
  });
}

// 8. AI CO-PILOT CHATBOT
function renderAICopilot(container) {
  container.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[550px]">
      
      <!-- Strategic recommendations Sidebar -->
      <div class="lg:col-span-1 p-6 rounded-2xl glass border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 flex flex-col justify-between overflow-y-auto">
        <div class="space-y-4">
          <h3 class="text-md font-bold font-title">AI Business Insights</h3>
          <p class="text-xs text-slate-400">Click on any hot topic to feed it to the executive co-pilot chatbot.</p>
          
          <div class="space-y-2 text-xs">
            <button onclick="askCopilot('Analyze seed inventories in Gweru Depot.')" class="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-seedco-blue text-left font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition-all">
              📦 Kwekwe/Gweru Stock Levels
            </button>
            
            <button onclick="askCopilot('Assess climate risk impact on SC 727 hybrid sales.')" class="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-seedco-blue text-left font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition-all">
              🌾 Climate Impact on SC 727
            </button>

            <button onclick="askCopilot('Review logistics routes for cost reductions.')" class="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-seedco-blue text-left font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition-all">
              🚚 Logistics Route Savings
            </button>
          </div>
        </div>

        <!-- Voice feedback toggle -->
        <div class="border-t border-slate-200 dark:border-slate-800 pt-4 text-xs space-y-2">
          <span class="font-bold text-slate-500 block">Accessibility Settings</span>
          <label class="flex items-center justify-between p-2 rounded-lg bg-slate-100/50 dark:bg-slate-800/40 cursor-pointer">
            <span>Voice Speech Output</span>
            <input type="checkbox" id="voice-synthesis-toggle" ${state.voiceOutput ? 'checked' : ''} class="w-4 h-4 text-seedco-blue rounded border-slate-300 dark:border-slate-700">
          </label>
        </div>
      </div>

      <!-- Chat Screen Panel -->
      <div class="lg:col-span-3 p-6 rounded-2xl glass border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between overflow-hidden">
        <!-- Messages Log -->
        <div id="copilot-chat-log" class="flex-grow space-y-4 overflow-y-auto mb-4 pr-2">
          <!-- messages injected dynamically -->
        </div>

        <!-- Send input form -->
        <form id="copilot-chat-form" class="flex items-center space-x-3 text-xs">
          <input type="text" id="copilot-input-text" class="flex-grow bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 focus:outline-none focus:border-seedco-blue" placeholder="Ask Co-Pilot strategic queries...">
          <button type="submit" class="bg-seedco-blue hover:bg-seedco-blue-dark text-white font-bold p-3 rounded-xl transition-all shadow-md">
            <i data-lucide="send" class="w-5 h-5"></i>
          </button>
        </form>
      </div>

    </div>
  `;

  renderChatLog();

  // Attach event listener
  document.getElementById('copilot-chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('copilot-input-text');
    const txt = input.value.trim();
    if (txt === '') return;

    input.value = '';
    askCopilot(txt);
  });

  document.getElementById('voice-synthesis-toggle').addEventListener('change', (e) => {
    state.voiceOutput = e.target.checked;
  });
}

function renderChatLog() {
  const container = document.getElementById('copilot-chat-log');
  if (!container) return;

  container.innerHTML = '';
  state.chatLog.forEach(msg => {
    const isAssistant = msg.sender === 'assistant';
    const messageClass = isAssistant 
      ? 'bg-seedco-blue/5 border border-seedco-blue/10 text-slate-800 dark:text-slate-200 mr-12'
      : 'bg-seedco-blue text-white ml-12';
    
    const alignClass = isAssistant ? 'justify-start' : 'justify-end';
    const logoClass = isAssistant ? '' : 'hidden';

    container.innerHTML += `
      <div class="flex items-start space-x-2.5 ${alignClass}">
        <div class="w-8 h-8 rounded-lg bg-gradient-to-tr from-seedco-blue to-seedco-green flex items-center justify-center text-white font-bold text-sm ${logoClass}">
          N
        </div>
        <div class="p-3.5 rounded-2xl text-xs leading-relaxed ${messageClass}">
          ${msg.text}
        </div>
      </div>
    `;
  });

  // Auto scroll down
  container.scrollTop = container.scrollHeight;
}

window.askCopilot = function(question) {
  state.chatLog.push({ sender: 'user', text: question });
  renderChatLog();

  // Call Gemini or fallback to smart rules
  const logContainer = document.getElementById('copilot-chat-log');
  logContainer.innerHTML += `
    <div class="flex items-start space-x-2.5 justify-start" id="copilot-loading-dots">
      <div class="w-8 h-8 rounded-lg bg-gradient-to-tr from-seedco-blue to-seedco-green flex items-center justify-center text-white font-bold text-sm">
        N
      </div>
      <div class="p-3.5 rounded-2xl text-xs bg-seedco-blue/5 border border-seedco-blue/10 text-slate-400">
        Co-Pilot thinking...
      </div>
    </div>
  `;
  logContainer.scrollTop = logContainer.scrollHeight;

  if (state.geminiKey) {
    callGeminiAPI(question);
  } else {
    // Smart business rules fallback response
    setTimeout(() => {
      document.getElementById('copilot-loading-dots')?.remove();
      
      let answer = '';
      if (question.toLowerCase().includes('inventory') || question.toLowerCase().includes('stock')) {
        answer = 'Seed Co inventory log: Harare main warehouse has 12,400 MT of SC 727. Kwekwe holds 2,500 MT. Bulawayo regional depot is slightly undersupplied at 850 MT due to logistic route blocks. Recommending stock redistribution of 1,200 MT from Harare to Bulawayo Depot.';
      } else if (question.toLowerCase().includes('climate') || question.toLowerCase().includes('risk') || question.toLowerCase().includes('drought')) {
        answer = `Climate Risk analysis: At current simulated drought severity of ${state.whatIfDrought}%, national soil moisture indicators predict a potential harvest decline of ${state.whatIfDrought * 0.45}%. This will trigger seed sales demand shifts towards early-maturity crop varieties. I suggest reallocating production resources to boost SC 513 and SC 301 stockpiles to match early-season demand.`;
      } else if (question.toLowerCase().includes('route') || question.toLowerCase().includes('logistics') || question.toLowerCase().includes('fuel')) {
        answer = 'Logistics operations log: Routing algorithm has optimized dispatch paths from Mount Hampden farm to regional hubs. Re-routing fuel-efficient carriers via bypass corridors has reduced delivery lead time by 11.2 hours and cut fuel consumption by 14% across the Matabeleland route network.';
      } else {
        answer = 'I have processed your query with our regional agronomic database. Seed Co sales forecasts look stable at +12% YoY, supported by high adoption rates of SC 727 hybrid seeds in central Mashonaland. Let me know if you want me to generate inventory allocation models.';
      }

      state.chatLog.push({ sender: 'assistant', text: answer });
      renderChatLog();
      speakResponse(answer);
    }, 1500);
  }
};

async function callGeminiAPI(prompt) {
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${state.geminiKey}`;
    
    // Inject system directive in user message
    const requestBody = {
      contents: [{
        parts: [{
          text: `You are BOOST SeedCo Nexus AI Co-Pilot, an agricultural analyst advising Seed Co executives in Zimbabwe. Use these metrics: Harare HQ has 12,400 MT SC 727, Bulawayo has 850 MT. Drought simulator factor: ${state.whatIfDrought}%. Sales: $14.8M. Be highly analytical, strategic, and concise. Context query: ${prompt}`
        }]
      }]
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody)
    });

    const data = await response.json();
    document.getElementById('copilot-loading-dots')?.remove();

    const outputText = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response returned from Gemini API. Check your API key limits.';
    
    state.chatLog.push({ sender: 'assistant', text: outputText });
    renderChatLog();
    speakResponse(outputText);
  } catch (error) {
    document.getElementById('copilot-loading-dots')?.remove();
    const errMsg = 'Error calling Gemini API endpoint. Falling back to local diagnostic rules.';
    state.chatLog.push({ sender: 'assistant', text: errMsg });
    renderChatLog();
    speakResponse(errMsg);
    console.error(error);
  }
}

// Speak aloud using Web Speech API
function speakResponse(text) {
  if (!state.voiceOutput) return;

  // Clean speaking first
  window.speechSynthesis.cancel();

  // Strip markdown markers before speech
  const cleanedText = text.replace(/[*#_`]/g, '');

  const utterance = new SpeechSynthesisUtterance(cleanedText);
  utterance.rate = 1.0;
  utterance.pitch = 1.0;
  
  // Set voice to english if possible
  const voices = window.speechSynthesis.getVoices();
  const englishVoice = voices.find(v => v.lang.startsWith('en'));
  if (englishVoice) utterance.voice = englishVoice;

  window.speechSynthesis.speak(utterance);
}

// 9. FARMER PASSPORT
function renderPassport(container) {
  container.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      <!-- Left Passport Profile Card -->
      <div class="p-6 rounded-2xl glass border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div class="text-center">
          <div class="w-24 h-24 rounded-full bg-gradient-to-tr from-seedco-blue to-seedco-green p-1 mx-auto mb-4">
            <div class="w-full h-full rounded-full bg-white dark:bg-seedco-darkCard flex items-center justify-center font-bold text-3xl text-seedco-blue">
              TM
            </div>
          </div>
          <h3 class="text-lg font-bold font-title">Tinashe Moyo</h3>
          <span class="text-xs text-slate-400 font-semibold block">Farmer Passport ID: SC-FARM-9023</span>
          
          <div class="flex justify-center space-x-1.5 mt-3">
            <span class="px-2.5 py-0.5 rounded-full bg-green-500/10 text-green-500 text-[10px] font-bold">Mazowe District</span>
            <span class="px-2.5 py-0.5 rounded-full bg-seedco-blue/10 text-seedco-blue text-[10px] font-bold">Level ${state.farmerLevel} Smart Farmer</span>
          </div>
        </div>

        <div class="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3 text-xs">
          <div class="flex justify-between">
            <span class="text-slate-400">Total Cultivated Area:</span>
            <span class="font-bold">12.5 Hectares</span>
          </div>
          <div class="flex justify-between">
            <span class="text-slate-400">Preferred Hybrid:</span>
            <span class="font-bold">SC 727 (White late)</span>
          </div>
          <div class="flex justify-between">
            <span class="text-slate-400">Active Soil Organic Carbon:</span>
            <span class="font-bold text-green-500">2.8% (Healthy)</span>
          </div>
        </div>
      </div>

      <!-- Gamified badges & Achievements -->
      <div class="lg:col-span-2 p-6 rounded-2xl glass border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div>
          <h3 class="text-lg font-bold font-title mb-2">My Digital Badges & Certificates</h3>
          <p class="text-xs text-slate-400 mb-4">Complete agronomic tasks, scans, and verified purchases to unlock premium reward multipliers and training qualifications.</p>
          
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
            <div class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
              <div class="w-10 h-10 bg-green-500/10 text-green-500 rounded-full flex items-center justify-center mx-auto">
                <i data-lucide="shield-check" class="w-5 h-5"></i>
              </div>
              <span class="text-[10px] font-bold block">Anti-Fake Expert</span>
              <p class="text-[9px] text-slate-400">Verified 3 genuine seed bags.</p>
            </div>

            <div class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
              <div class="w-10 h-10 bg-yellow-500/10 text-yellow-500 rounded-full flex items-center justify-center mx-auto">
                <i data-lucide="stethoscope" class="w-5 h-5"></i>
              </div>
              <span class="text-[10px] font-bold block">Crop Scout</span>
              <p class="text-[9px] text-slate-400">Completed crop doctor scan.</p>
            </div>

            <div class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2 opacity-50">
              <div class="w-10 h-10 bg-slate-300 dark:bg-slate-700 text-slate-500 rounded-full flex items-center justify-center mx-auto">
                <i data-lucide="leaf" class="w-5 h-5"></i>
              </div>
              <span class="text-[10px] font-bold block">Carbon Champion</span>
              <p class="text-[9px] text-slate-400">Locked at 3.0% soil organic carbon.</p>
            </div>

            <div class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
              <div class="w-10 h-10 bg-purple-500/10 text-purple-500 rounded-full flex items-center justify-center mx-auto">
                <i data-lucide="award" class="w-5 h-5"></i>
              </div>
              <span class="text-[10px] font-bold block">Training Completed</span>
              <p class="text-[9px] text-slate-400">Mastered conservation agriculture.</p>
            </div>
          </div>
        </div>

        <div class="border-t border-slate-200 dark:border-slate-800 pt-6">
          <h3 class="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">Mazowe District Leaderboard</h3>
          <div class="space-y-2.5">
            <div class="flex justify-between items-center text-xs p-2.5 bg-seedco-blue/5 rounded-lg border border-seedco-blue/10">
              <div class="flex items-center space-x-2.5">
                <span class="font-bold text-seedco-blue font-title">#1</span>
                <span>You (Tinashe Moyo)</span>
              </div>
              <span class="font-bold text-seedco-blue dark:text-seedco-green-light">850 XP</span>
            </div>
            <div class="flex justify-between items-center text-xs p-2.5 rounded-lg border border-slate-100 dark:border-slate-800/40">
              <div class="flex items-center space-x-2.5">
                <span class="font-bold text-slate-400">#2</span>
                <span>Rudo Gumbo</span>
              </div>
              <span class="font-bold">780 XP</span>
            </div>
            <div class="flex justify-between items-center text-xs p-2.5 rounded-lg border border-slate-100 dark:border-slate-800/40">
              <div class="flex items-center space-x-2.5">
                <span class="font-bold text-slate-400">#3</span>
                <span>Chenjerai Zhou</span>
              </div>
              <span class="font-bold">710 XP</span>
            </div>
          </div>
        </div>
      </div>

    </div>
  `;
  lucide.createIcons();
}

// 10. SUSTAINABILITY DASHBOARD
function renderSustainability(container) {
  container.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      <!-- Sustainability KPIs -->
      <div class="lg:col-span-1 p-6 rounded-2xl glass border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div>
          <h3 class="text-lg font-bold font-title mb-2">ESG Core Indexes</h3>
          <p class="text-xs text-slate-400 mb-4">Tracking carbon capture, water use efficiency, and soil nutrient conservation across Zimbabwe supplier farms.</p>
          
          <div class="space-y-4 text-xs">
            <div class="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl flex items-center justify-between">
              <div>
                <span class="text-slate-400 block font-medium">Global Sustainability Score</span>
                <span class="text-2xl font-bold font-title text-green-500">88.5 / 100</span>
              </div>
              <div class="p-2 bg-green-500/10 text-green-500 rounded-lg">
                <i data-lucide="leaf" class="w-5 h-5"></i>
              </div>
            </div>

            <div class="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl flex items-center justify-between">
              <div>
                <span class="text-slate-400 block font-medium">Accumulated Carbon Offsets</span>
                <span class="text-2xl font-bold font-title text-seedco-blue">14,208 Tons</span>
              </div>
              <div class="p-2 bg-seedco-blue/10 text-seedco-blue rounded-lg">
                <i data-lucide="globe" class="w-5 h-5"></i>
              </div>
            </div>
          </div>
        </div>

        <div class="border-t border-slate-200 dark:border-slate-800 pt-4 text-xs space-y-3">
          <span class="font-bold text-slate-500 block">Agronomic Guidelines Impact</span>
          <p class="text-[11px] text-slate-400 leading-relaxed">Providing conservation agriculture parameters through AI recommendation matches has improved overall water efficiency by 18.2% and lowered synthetic nitrogen reliance by 12% across partner cooperatives.</p>
        </div>
      </div>

      <!-- ESG Charts -->
      <div class="lg:col-span-2 p-6 rounded-2xl glass border border-slate-200 dark:border-slate-800 shadow-sm">
        <h3 class="text-lg font-bold font-title mb-4">Regional Fertilizer Efficiency Trends</h3>
        <div class="h-80 w-full">
          <canvas id="sustainabilityChart"></canvas>
        </div>
      </div>

    </div>
  `;

  initSustainabilityChart();
}

function initSustainabilityChart() {
  const ctx = document.getElementById('sustainabilityChart').getContext('2d');
  const isDark = document.documentElement.classList.contains('dark');
  const textColor = isDark ? '#F8FAFC' : '#0F172A';
  const gridColor = isDark ? '#334155' : '#E2E8F0';

  activeCharts.sustainability = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Mash Central', 'Mash East', 'Midlands', 'Manicaland', 'Masvingo'],
      datasets: [
        {
          label: 'Nitrogen Efficiency Index (%)',
          data: [82, 75, 68, 80, 58],
          backgroundColor: '#4CAF50',
          borderRadius: 6
        },
        {
          label: 'Water Conservation Score (%)',
          data: [88, 81, 74, 85, 62],
          backgroundColor: '#005BBB',
          borderRadius: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: textColor } }
      },
      scales: {
        x: { grid: { color: gridColor }, ticks: { color: textColor } },
        y: { grid: { color: gridColor }, ticks: { color: textColor } }
      }
    }
  });
}

// 11. DOCUMENTATION WORKSPACE
function renderDocs(container) {
  container.innerHTML = `
    <div class="p-6 rounded-2xl glass border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
      <div class="border-b border-slate-200 dark:border-slate-800 pb-4 flex justify-between items-center">
        <div>
          <h3 class="text-xl font-bold font-title">BOOST SeedCo Nexus AI System Deliverables</h3>
          <p class="text-xs text-slate-400">Access enterprise architectures, database ERDs, API schemas, and deployment instructions.</p>
        </div>
        <div class="flex items-center space-x-2 text-xs">
          <button onclick="switchDocTab('arch')" id="doc-tab-arch-btn" class="px-3 py-1.5 rounded-lg bg-seedco-blue text-white font-bold transition-all">Architecture & ERD</button>
          <button onclick="switchDocTab('api')" id="doc-tab-api-btn" class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold transition-all">API Specs (Swagger)</button>
          <button onclick="switchDocTab('business')" id="doc-tab-business-btn" class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold transition-all">Investor Pitch Deck</button>
          <button onclick="switchDocTab('manuals')" id="doc-tab-manuals-btn" class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold transition-all">User Manual & Risks</button>
        </div>
      </div>

      <!-- Docs body screen -->
      <div id="docs-tab-content" class="min-h-[400px] text-xs font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-xl p-6 overflow-y-auto whitespace-pre-wrap leading-relaxed text-slate-800 dark:text-slate-300">
        <!-- populated dynamic -->
      </div>
    </div>
  `;

  // Load default tab
  switchDocTab('arch');
}

window.switchDocTab = function(tabName) {
  const content = document.getElementById('docs-tab-content');
  if (!content) return;

  // Reset tab buttons class
  ['arch', 'api', 'business', 'manuals'].forEach(name => {
    const btn = document.getElementById(`doc-tab-${name}-btn`);
    if (btn) {
      if (name === tabName) {
        btn.className = "px-3 py-1.5 rounded-lg bg-seedco-blue text-white font-bold transition-all";
      } else {
        btn.className = "px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold transition-all";
      }
    }
  });

  if (tabName === 'arch') {
    content.innerHTML = `
=== SYSTEM ARCHITECTURE ===

BOOST SeedCo Nexus AI leverages Clean Architecture and Domain-Driven Design (DDD).

+---------------------------------------------------------------------------------+
|                                Frontend SPA UI                                  |
|         React / Next.js / TypeScript / Tailwind CSS / Leaflet Map / Chart.js    |
+------------------------------------+--------------------------------------------+
                                     |
                                     | (REST APIs / JSON)
                                     v
+---------------------------------------------------------------------------------+
|                             API Gateway & Security                              |
|                    Reverse Proxy (NGINX/YARP) + JWT Authenticator               |
+------------------------------------+--------------------------------------------+
                                     |
                                     |
                                     v
+---------------------------------------------------------------------------------+
|                        ASP.NET Core Web APIs (Backend)                          |
|         Clean Architecture (Web / Infrastructure / Application / Domain)        |
+------------------------------------+--------------------------------------------+
                                     |
                +--------------------+---------------------+
                |                                          |
                v (EF Core / Npgsql)                       v (StackExchange.Redis)
+-------------------------------+          +-------------------------------+
|    PostgreSQL Relational DB   |          |      Redis Memory Cache       |
|    (Farms, Users, Ledger)     |          |   (Weather, Sessions, USSD)   |
+-------------------------------+          +-------------------------------+
                |
                | (Offline Sync Service)
                v
+-------------------------------+
|     SQLite (Mobile Sync)      |
|    (IndexedDB on Client)      |
+-------------------------------+

=== DATABASE ERD (ENTITY RELATIONSHIP DIAGRAM) ===

[Users]
  - PK_UserId (UUID)
  - Name (Varchar)
  - Role (Enum: Farmer, Agronomist, Officer, CEO, Warehouse)
  - PhoneNumber (Varchar, Unique)
  - PasswordHash (Varchar)

[Farms]
  - PK_FarmId (UUID)
  - FK_FarmerId (UUID) -> References Users(UserId)
  - FarmName (Varchar)
  - Latitude (Decimal)
  - Longitude (Decimal)
  - SoilTexturalClass (Varchar)
  - SoilOrganicCarbon (Decimal)

[SeedVerifications]
  - PK_VerificationId (UUID)
  - SerialCode (Varchar, Unique)
  - SeedVariety (Varchar)
  - Status (Enum: Genuine, Fake)
  - CheckedAt (Timestamp)
  - Latitude (Decimal)
  - Longitude (Decimal)

[Outbreaks]
  - PK_OutbreakId (UUID)
  - FK_ReporterId (UUID) -> References Users(UserId)
  - DiseaseName (Varchar)
  - Severity (Enum: Low, Medium, High)
  - ReportedAt (Timestamp)
  - Latitude (Decimal)
  - Longitude (Decimal)
  - Status (Enum: Unresolved, In-Treatment, Resolved)
`;
  } else if (tabName === 'api') {
    content.innerHTML = `
openapi: 3.0.3
info:
  title: BOOST SeedCo Nexus AI API Spec
  description: Backend services API for seed validation, GIS hotspots, and Crop doctor diagnostics.
  version: 1.0.0
paths:
  /api/v1/auth/login:
    post:
      summary: User Authentication
      description: Logs in users and returns a JWT token.
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                phoneNumber:
                  type: string
                  example: "+263771234567"
                password:
                  type: string
                  example: "passwordHash"
      responses:
        '200':
          description: Successfully authenticated.
          content:
            application/json:
              schema:
                type: object
                properties:
                  token:
                    type: string
                  role:
                    type: string

  /api/v1/seeds/verify:
    post:
      summary: Verify Seed Bag Code
      security:
        - BearerAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                serialCode:
                  type: string
                  example: "SC-MAIZE-9871"
                latitude:
                  type: number
                longitude:
                  type: number
      responses:
        '200':
          description: Returns verification status.
          content:
            application/json:
              schema:
                type: object
                properties:
                  serialCode:
                    type: string
                  status:
                    type: string
                    enum: [Genuine, Fake]
                  variety:
                    type: string

  /api/v1/outbreaks:
    post:
      summary: Report Disease Outbreak
      security:
        - BearerAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                diseaseName:
                  type: string
                  example: "Maize Streak Virus"
                severity:
                  type: string
                  enum: [Low, Medium, High]
                latitude:
                  type: number
                longitude:
                  type: number
      responses:
        '201':
          description: Outbreak logged successfully.
`;
  } else if (tabName === 'business') {
    content.innerHTML = `
=== BOOST SEEDCO NEXUS AI INVESTOR PITCH DECK ===

1. PROBLEM STATEMENT
  - 25% of seed sold in Southern Africa is counterfeit, costing Seed Co millions and leading to up to 80% yield loss for farmers.
  - Climate volatility (El Nino droughts) results in crop failures due to improper hybrid variety choices.
  - Agronomic support is limited by extension officer coverage (currently 1 officer per 800 farmers).

2. THE SOLUTION (BOOST SeedCo Nexus AI)
  - Instantly verify seed authenticity via QR codes, USSD (*143#), and local text logs.
  - AI Crop Doctor and Seed Recommendation engines scale agronomist advise to every smallholder.
  - Executive dashboards with predictive digital twins improve stock redistribution and logistical routing.

3. REVENUE & COMMERCIALIZATION PLAN
  - B2B Enterprise SaaS License: Cloud dashboards for governments, NGOs, and bulk distributors.
  - SMS Advertisements: Seed Co products recommended on the USSD verification screens.
  - Premium Soil Quality Analysis Integration: Partnerships with agrilabs for detailed mapping packages.

4. EXPANSION ROADMAP
  - Q1-Q2 2026: Production pilot in Zimbabwe (Mazowe, Bindura, Goromonzi).
  - Q3-Q4 2026: Expand to Zambia, Malawi, and Mozambique (Seed Co's primary export hubs).
  - Q1 2027: Rollout regional carbon offsets validation ledger.
`;
  } else if (tabName === 'manuals') {
    content.innerHTML = `
=== USER MANUAL (FARMER PORTAL) ===
1. Access the platform by typing in your unique farm profile ID or signing up with your phone number.
2. If you do not have internet connection, dial *143# on your keypad. You can verify seeds and report outbreaks without data.
3. Open the "AI Crop Doctor", snap a photo of any damaged leaf, and click "Diagnose" to receive target pesticide suggestions.

=== DEPLOYMENT GUIDE (AZURE & DOCKER) ===

To deploy the application inside Docker containers:

1. Clone Repository:
   $ git clone https://github.com/seedco-nexus/nexus-ai.git

2. Build backend and frontend images:
   $ docker-compose build

3. Launch environment:
   $ docker-compose up -d
   (Fires up PostgreSQL on port 5432, Redis on 6379, and ASP.NET Core Backend on 8080)

4. Production deployment in Kubernetes/Azure (AKS):
   $ az aks create --resource-group SeedCoNexusRG --name NexusCluster --node-count 3 --enable-addons monitoring
   $ kubectl apply -f k8s/deployment.yaml
`;
  }
};
