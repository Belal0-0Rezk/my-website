/* ============================================================
   ENERGIX — app.js
   All interactive logic: navigation, inventory, modal, reports
   ============================================================ */

   'use strict'; 

   /* ============================================================
      PAGE NAVIGATION
      ============================================================ */
   function showPage(id) {
     document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
     const target = document.getElementById(`page-${id}`);
     if (target) {
       target.classList.add('active');
       window.scrollTo({ top: 0, behavior: 'smooth' });
     } 
   
     // Update nav active state
     document.querySelectorAll('.nav-link').forEach(btn => {
       btn.classList.remove('active');
       if (btn.textContent.trim().toLowerCase().includes(id === 'inventory' ? 'dashboard' : id)) {
         btn.classList.add('active');
       }
     });
   
     // Trigger timeline animations on about page
     if (id === 'about') {
       setTimeout(animateTimeline, 200);
     }
   
     // Initialise inventory on first load
     if (id === 'inventory') {
       initInventory();
     }
   }
   
   /* ============================================================
      STICKY NAV ON SCROLL
      ============================================================ */
   window.addEventListener('scroll', () => {
     const nav = document.getElementById('navbar');
     if (window.scrollY > 20) nav.classList.add('scrolled');
     else nav.classList.remove('scrolled');
   }, { passive: true });
   
   /* ============================================================
      MOBILE NAV
      ============================================================ */
   const hamburger   = document.getElementById('hamburger');
   const mobileNav   = document.getElementById('mobile-nav');
   
   hamburger.addEventListener('click', () => {
     const open = mobileNav.classList.toggle('open');
     hamburger.classList.toggle('open', open);
     hamburger.setAttribute('aria-expanded', String(open));
   });
   
   function closeMobileNav() {
     mobileNav.classList.remove('open');
     hamburger.classList.remove('open');
     hamburger.setAttribute('aria-expanded', 'false');
   }
   
   // Close on outside click
   document.addEventListener('click', e => {
     if (!hamburger.contains(e.target) && !mobileNav.contains(e.target)) {
       closeMobileNav();
     }
   });
   
   /* ============================================================
      INVENTORY DATA — Mock Generator
      ============================================================ */
   const UNIT_TYPES = [
     { icon: '🏭', name: 'Production Hall', locs: ['Block A', 'Block B', 'North Wing', 'South Wing'] },
     { icon: '🏢', name: 'Office Building',  locs: ['Floor 1', 'Floor 2', 'Floor 3', 'HQ'] },
     { icon: '🏬', name: 'Warehouse',        locs: ['Zone 1', 'Zone 2', 'Central Store', 'Loading Bay'] },
     { icon: '🔧', name: 'HVAC System',      locs: ['Roof Unit A', 'Roof Unit B', 'Basement', 'Server Room'] },
     { icon: '💡', name: 'Lighting Grid',   locs: ['Exterior', 'Interior', 'Parking Lot', 'Emergency'] },
     { icon: '❄️',  name: 'Cold Storage',    locs: ['Freezer 1', 'Freezer 2', 'Chiller', 'Cold Room'] },
     { icon: '⚙️',  name: 'Machinery Unit',  locs: ['Line 1', 'Line 2', 'Assembly', 'Press Hall'] },
     { icon: '🌞', name: 'Solar Array',      locs: ['Roof East', 'Roof West', 'Ground Mount', 'Carport'] },
   ];
   
   let inventoryData = [];
   let currentFilter = 'all';
   let activeCard    = null;
   
   function rand(min, max) {
     return Math.round(Math.random() * (max - min) + min);
   }
   
   function generateInventoryItem(i) {
     const type     = UNIT_TYPES[i % UNIT_TYPES.length];
     const consumed = rand(300, 2400);
     const saved    = rand(50, Math.floor(consumed * 0.45));
     const money    = Math.round(saved * 0.12 * rand(8, 14) / 10);
     const eff      = Math.round((saved / consumed) * 100);
     let   status   = 'low';
     if (eff < 15)      status = 'high';
     else if (eff < 28) status = 'medium';
   
     return {
       id:       i + 1,
       icon:     type.icon,
       name:     `${type.name} ${String(i + 1).padStart(2, '0')}`,
       location: type.locs[i % type.locs.length],
       consumed,
       saved,
       money,
       eff,
       status,
     };
   }
   
   let inventoryInitialised = false;
   
   function initInventory() {
     if (inventoryInitialised) return;
     inventoryInitialised = true;
     inventoryData = Array.from({ length: 12 }, (_, i) => generateInventoryItem(i));
     renderInventory(inventoryData);
     updateDashStats(inventoryData);
     updateDashMeta();
   }
   
   function renderInventory(items) {
     const grid = document.getElementById('inventory-grid');
     if (!items.length) {
       grid.innerHTML = `<p style="color:var(--text-muted);padding:40px 0;grid-column:1/-1;text-align:center;">
         No inventory units match your search.</p>`;
       return;
     }
   
     grid.innerHTML = items.map(item => `
       <article class="inv-card" role="listitem" tabindex="0"
                onclick="openModal(${item.id})"
                onkeydown="if(event.key==='Enter'||event.key===' ')openModal(${item.id})"
                aria-label="${item.name} — ${item.status} energy status">
         <div class="card-top">
           <div class="card-icon-wrap" aria-hidden="true">${item.icon}</div>
           <div class="card-status status-${item.status}">
             ${item.status === 'low' ? '● Efficient' : item.status === 'medium' ? '● Moderate' : '● High Usage'}
           </div>
         </div>
         <div class="card-title">${item.name}</div>
         <div class="card-loc">📍 ${item.location}</div>
   
         <div class="card-metrics">
           <div class="metric-row">
             <span class="metric-label">⚡ Consumed</span>
             <span class="metric-val red">${item.consumed.toLocaleString()} kWh</span>
           </div>
           <div class="progress-bar" role="progressbar"
                aria-valuenow="${item.consumed}" aria-valuemin="0" aria-valuemax="2400"
                aria-label="Energy consumed progress">
             <div class="progress-fill" style="width:${Math.min((item.consumed/2400)*100, 100)}%;
                  background:linear-gradient(90deg,var(--danger),#ff9a6c)"></div>
           </div>
   
           <div class="metric-row" style="margin-top:6px">
             <span class="metric-label">🌿 Saved</span>
             <span class="metric-val grn">${item.saved.toLocaleString()} kWh</span>
           </div>
           <div class="progress-bar" role="progressbar"
                aria-valuenow="${item.saved}" aria-valuemin="0" aria-valuemax="1000"
                aria-label="Energy saved progress">
             <div class="progress-fill" style="width:${Math.min((item.saved/1000)*100, 100)}%"></div>
           </div>
   
           <div class="metric-row" style="margin-top:6px">
             <span class="metric-label">💰 Money Saved</span>
             <span class="metric-val ylw">$${item.money.toLocaleString()}</span>
           </div>
   
           <div class="metric-row">
             <span class="metric-label">📊 Efficiency</span>
             <span class="metric-val" style="color:${item.eff >= 28 ? 'var(--emerald)' : item.eff >= 15 ? 'var(--warn)' : 'var(--danger)'}">
               ${item.eff}%
             </span>
           </div>
         </div>
       </article>
     `).join('');
   }
   
   function updateDashStats(items) {
     const totalConsumed = items.reduce((s, i) => s + i.consumed, 0);
     const totalSaved    = items.reduce((s, i) => s + i.saved, 0);
     const totalMoney    = items.reduce((s, i) => s + i.money, 0);
   
     document.getElementById('total-consumed').textContent = totalConsumed.toLocaleString();
     document.getElementById('total-saved').textContent    = totalSaved.toLocaleString();
     document.getElementById('total-money').textContent    = `$${totalMoney.toLocaleString()}`;
     document.getElementById('total-units').textContent    = items.length;
   }
   
   function updateDashMeta() {
     const now = new Date();
     document.getElementById('dash-meta').textContent =
       `Last updated: ${now.toLocaleDateString('en-US', { weekday:'long', year:'numeric', month:'long', day:'numeric' })}
        at ${now.toLocaleTimeString('en-US', { hour:'2-digit', minute:'2-digit' })}`;
   }
   
   function refreshInventory() {
     inventoryInitialised = false;
     initInventory();
     showToast('🔄', 'Inventory data refreshed!');
   }
   
   /* ============================================================
      SEARCH & FILTER
      ============================================================ */
   function filterInventory() {
     const query = document.getElementById('search-input').value.toLowerCase().trim();
     let filtered = inventoryData;
     if (currentFilter !== 'all') {
       filtered = filtered.filter(i => i.status === currentFilter);
     }
     if (query) {
       filtered = filtered.filter(i =>
         i.name.toLowerCase().includes(query) ||
         i.location.toLowerCase().includes(query)
       );
     }
     renderInventory(filtered);
     updateDashStats(filtered);
   }
   
   function setFilter(filter, btn) {
     currentFilter = filter;
     document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
     btn.classList.add('active');
     filterInventory();
   }
   
   /* ============================================================
      MODAL
      ============================================================ */
   function openModal(id) {
     const item = inventoryData.find(i => i.id === id);
     if (!item) return;
     activeCard = item;
   
     document.getElementById('modal-icon').textContent        = item.icon;
     document.getElementById('modal-title-text').textContent  = item.name;
     document.getElementById('modal-subtitle').textContent    = `📍 ${item.location} · Efficiency: ${item.eff}%`;
     document.getElementById('mm-consumed').textContent       = `${item.consumed.toLocaleString()} kWh`;
     document.getElementById('mm-saved').textContent          = `${item.saved.toLocaleString()} kWh`;
     document.getElementById('mm-money').textContent          = `$${item.money.toLocaleString()}`;
   
     // Hide report
     const report = document.getElementById('weekly-report');
     report.classList.remove('show');
     report.innerHTML = buildReportHTML(item); // pre-render but hide
   
     const overlay = document.getElementById('modal-overlay');
     overlay.classList.add('open');
     document.body.style.overflow = 'hidden';
   
     // Re-inject fresh report div
     document.getElementById('weekly-report').classList.remove('show');
   }
   
   function closeModal() {
     document.getElementById('modal-overlay').classList.remove('open');
     document.body.style.overflow = '';
     activeCard = null;
   }
   
   // Close on overlay click
   document.getElementById('modal-overlay').addEventListener('click', function(e) {
     if (e.target === this) closeModal();
   });
   
   // Close on Escape
   document.addEventListener('keydown', e => {
     if (e.key === 'Escape') closeModal();
   });
   
   /* ============================================================
      WEEKLY REPORT GENERATOR
      ============================================================ */
   const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
   
   function buildReportHTML(item) {
     const dailySavings = DAYS.map(day => ({
       day,
       kwh:   rand(Math.floor(item.saved * 0.08), Math.floor(item.saved * 0.22)),
       money: rand(Math.floor(item.money * 0.08), Math.floor(item.money * 0.22)),
     }));
   
     const totalKwh   = dailySavings.reduce((s, d) => s + d.kwh, 0);
     const totalMoney = dailySavings.reduce((s, d) => s + d.money, 0);
   
     const today = new Date();
     const weekAgo = new Date(today); weekAgo.setDate(today.getDate() - 7);
     const dateRange = `${weekAgo.toLocaleDateString('en-US',{month:'short',day:'numeric'})} – ${today.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}`;
   
     const rows = dailySavings.map(d => `
       <div class="report-row">
         <span class="day">${d.day}</span>
         <span>${d.kwh} kWh saved</span>
         <span style="color:var(--warn)">$${d.money}</span>
       </div>
     `).join('');
   
     return `
       <div class="report-header">
         <h4>📊 Weekly Energy Report — ${item.name}</h4>
         <span class="report-date">${dateRange}</span>
       </div>
       <div class="report-rows">${rows}</div>
       <div class="report-total">
         <span>Total Saved This Week</span>
         <span>${totalKwh} kWh · $${totalMoney}</span>
       </div>
     `;
   }
   
   function generateReport() {
     if (!activeCard) return;
     const reportDiv = document.getElementById('weekly-report');
     reportDiv.innerHTML = buildReportHTML(activeCard);
     reportDiv.classList.add('show');
     reportDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
     showToast('📋', 'Weekly report generated!');
   }
   
   /* ============================================================
      TIMELINE ANIMATION (About Page)
      ============================================================ */
   function animateTimeline() {
     const items = document.querySelectorAll('.t-item');
     items.forEach((item, i) => {
       setTimeout(() => item.classList.add('visible'), i * 180);
     });
   }
   
   /* ============================================================
      TOAST NOTIFICATION
      ============================================================ */
   function showToast(icon, msg) {
     const toast = document.getElementById('toast');
     document.getElementById('toast-icon').textContent = icon;
     document.getElementById('toast-msg').textContent  = msg;
     toast.classList.add('show');
     setTimeout(() => toast.classList.remove('show'), 3200);
   }
   
   /* ============================================================
      INIT
      ============================================================ */
   document.addEventListener('DOMContentLoaded', () => {
     // Scroll-triggered nav shadow
     window.dispatchEvent(new Event('scroll'));
     // Set footer year dynamically
     const yr = document.querySelectorAll('.footer-bottom p');
     if (yr.length) yr[0].textContent = `© ${new Date().getFullYear()} Energix. All rights reserved.`;
   });