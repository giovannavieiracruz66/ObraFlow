// ==========================================
// OBRAS PAGE
// ==========================================

let obrasFilter = { status: '', responsible: '', search: '', page: 1 };
let obrasSelectMode = false;
let obrasSelected = new Set();

function renderObras() {
  const projects = Store.getList('projects');
  const clients = Store.getList('clients');
  const getClientName = id => clients.find(c => c.id === id)?.name || '—';
  const responsibles = [...new Set(projects.map(p => p.responsible))].sort();

  const content = document.getElementById('page-content');
  content.innerHTML = `
    <div class="page-header">
      <div class="page-header-left">
        <h1>Obras & Projetos</h1>
        <p>${projects.length} projetos cadastrados</p>
      </div>
      <div class="page-header-actions">
        <div class="view-switcher">
          <button class="view-btn active" id="view-grid" onclick="setObrasView('grid')">
            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
            Grade
          </button>
          <button class="view-btn" id="view-list" onclick="setObrasView('list')">
            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
            Lista
          </button>
        </div>
        ${canWrite() ? `
        <button class="btn btn-sm ${obrasSelectMode ? 'btn-danger' : 'btn-outline'}" id="btn-select-mode" onclick="toggleObrasSelectMode()">
          ${obrasSelectMode
            ? `<svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg> Cancelar seleção`
            : `<svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path stroke-linecap="round" stroke-linejoin="round" d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg> Excluir obras`}
        </button>
        <button class="btn btn-primary" onclick="openNewProjectModal()">
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Nova Obra
        </button>` : ''}
      </div>
    </div>

    <!-- FILTERS -->
    <div class="filters-bar">
      <div class="search-wrapper">
        <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input class="search-input" type="text" placeholder="Buscar obra ou cliente..." value="${obrasFilter.search}" oninput="obrasFilter.search=this.value;obrasFilter.page=1;renderObrasContent()" id="obras-search">
      </div>
      <select class="filter-select" onchange="obrasFilter.status=this.value;obrasFilter.page=1;renderObrasContent()">
        <option value="">Todos os status</option>
        <option value="orcamento" ${obrasFilter.status==='orcamento'?'selected':''}>Orçamento</option>
        <option value="aprovado" ${obrasFilter.status==='aprovado'?'selected':''}>Aprovado</option>
        <option value="programada" ${obrasFilter.status==='programada'?'selected':''}>Programada</option>
        <option value="em_andamento" ${obrasFilter.status==='em_andamento'?'selected':''}>Em Andamento</option>
        <option value="pausada" ${obrasFilter.status==='pausada'?'selected':''}>Pausada</option>
        <option value="concluida" ${obrasFilter.status==='concluida'?'selected':''}>Concluída</option>
        <option value="cancelada" ${obrasFilter.status==='cancelada'?'selected':''}>Cancelada</option>
      </select>
      <select class="filter-select" onchange="obrasFilter.responsible=this.value;obrasFilter.page=1;renderObrasContent()">
        <option value="">Todos os responsáveis</option>
        ${responsibles.map(r => `<option value="${r}" ${obrasFilter.responsible===r?'selected':''}>${r}</option>`).join('')}
      </select>
      <button class="btn btn-sm btn-ghost" onclick="obrasFilter={status:'',responsible:'',search:'',page:1};renderObras()">Limpar</button>
    </div>

    <!-- BARRA DE SELEÇÃO EM LOTE -->
    <div id="obras-select-bar" style="display:${obrasSelectMode ? 'flex' : 'none'};align-items:center;justify-content:space-between;gap:12px;background:#fef2f2;border:1.5px solid #fecaca;border-radius:10px;padding:12px 16px;margin-bottom:16px;">
      <div style="display:flex;align-items:center;gap:12px;">
        <label style="display:flex;align-items:center;gap:7px;cursor:pointer;font-size:13px;font-weight:600;color:#991b1b;">
          <input type="checkbox" id="obras-select-all" onchange="obrasToggleAll(this.checked)" style="width:16px;height:16px;cursor:pointer;">
          Selecionar todas
        </label>
        <span id="obras-select-count" style="font-size:13px;color:#7f1d1d;">0 selecionadas</span>
      </div>
      <button onclick="deleteSelectedProjects()" id="btn-delete-selected" disabled
        style="background:#ef4444;color:#fff;border:none;border-radius:8px;padding:8px 18px;font-size:13px;font-weight:700;cursor:pointer;opacity:.4;transition:opacity .15s;"
      >
        <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" style="margin-right:6px;vertical-align:-2px;"><polyline points="3 6 5 6 21 6"/><path stroke-linecap="round" stroke-linejoin="round" d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg>
        Excluir selecionadas
      </button>
    </div>

    <!-- CONTENT -->
    <div id="obras-content"></div>
    <div id="obras-pag"></div>
  `;

  window.currentObrasView = 'grid';
  renderObrasContent();
}

let currentObrasView = 'grid';

function setObrasView(view) {
  currentObrasView = view;
  document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(`view-${view}`)?.classList.add('active');
  renderObrasContent();
}

function renderObrasContent() {
  // Registra o callback de paginação para que changePage('obras', n) funcione
  if (typeof _pageCallbacks !== 'undefined') {
    _pageCallbacks['obras'] = (p) => { obrasFilter.page = p; renderObrasContent(); };
  }

  const projects = Store.getList('projects');
  const clients = Store.getList('clients');
  const getClientName = id => clients.find(c => c.id === id)?.name || '—';

  let filtered = projects.filter(p => {
    const matchSearch = !obrasFilter.search || p.name.toLowerCase().includes(obrasFilter.search.toLowerCase()) || getClientName(p.clientId).toLowerCase().includes(obrasFilter.search.toLowerCase());
    const matchStatus = !obrasFilter.status || p.status === obrasFilter.status;
    const matchResp = !obrasFilter.responsible || p.responsible === obrasFilter.responsible;
    return matchSearch && matchStatus && matchResp;
  });

  filtered.sort((a, b) => {
    const order = { em_andamento: 0, programada: 1, aprovado: 2, pausada: 3, orcamento: 4, concluida: 5, cancelada: 6 };
    return (order[a.status] || 9) - (order[b.status] || 9);
  });

  const perPage = currentObrasView === 'grid' ? 9 : 10;
  const total = filtered.length;
  const totalPages = Math.ceil(total / perPage);
  const page = Math.min(Math.max(1, obrasFilter.page || 1), Math.max(1, totalPages));
  obrasFilter.page = page;
  const pageItems = filtered.slice((page - 1) * perPage, page * perPage);

  const container = document.getElementById('obras-content');

  if (!pageItems.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon"><svg width="28" height="28" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/></svg></div>
        <h3>Nenhuma obra encontrada</h3>
        <p>Tente ajustar os filtros ou cadastre uma nova obra.</p>
        ${canWrite() ? `<button class="btn btn-primary" onclick="openNewProjectModal()">Nova Obra</button>` : ''}
      </div>
    `;
    document.getElementById('obras-pag').innerHTML = '';
    return;
  }

  if (currentObrasView === 'grid') {
    container.innerHTML = `<div class="obras-grid">${pageItems.map(p => obrasCard(p, getClientName(p.clientId))).join('')}</div>`;
  } else {
    container.innerHTML = `
      <div class="card">
        <div class="table-wrapper">
          <table>
            <thead>
              <tr>
                ${obrasSelectMode ? `<th style="width:40px;"></th>` : ''}
                <th>OBRA</th><th>CLIENTE</th><th>RESPONSÁVEL</th><th>INÍCIO</th><th>CONCLUSÃO</th><th>VALOR</th><th>PROGRESSO</th><th>STATUS</th>
                ${!obrasSelectMode ? '<th></th>' : ''}
              </tr>
            </thead>
            <tbody>
              ${pageItems.map(p => {
                const sel = obrasSelectMode && obrasSelected.has(p.id);
                return `
                <tr style="${sel ? 'background:#fef2f2;' : ''}" ${obrasSelectMode ? `onclick="obrasToggleItem('${p.id}', this)" style="cursor:pointer;${sel ? 'background:#fef2f2;' : ''}"` : ''}>
                  ${obrasSelectMode ? `
                  <td onclick="event.stopPropagation();">
                    <input type="checkbox" data-id="${p.id}" ${sel ? 'checked' : ''} onchange="obrasToggleItem('${p.id}', this.closest('tr'))" style="width:16px;height:16px;cursor:pointer;accent-color:#ef4444;">
                  </td>` : ''}
                  <td>
                    <div class="td-main">${p.name}</div>
                    <div class="td-muted">${p.city} • ${p.category}</div>
                  </td>
                  <td>${getClientName(p.clientId)}</td>
                  <td>${p.responsible}</td>
                  <td>${fmt.date(p.startDate)}</td>
                  <td>${fmt.date(p.endDate)}</td>
                  <td class="font-semibold">${fmt.currency(p.contractValue)}</td>
                  <td>
                    <div style="min-width:80px;">
                      <div class="progress-bar-wrap"><div class="progress-bar blue" style="width:${p.physicalProgress}%"></div></div>
                      <div style="font-size:10px;color:var(--text-faint);margin-top:2px;">${p.physicalProgress}%</div>
                    </div>
                  </td>
                  <td>${badge('project', p.status)}</td>
                  ${!obrasSelectMode ? `
                  <td>
                    <div style="display:flex;gap:4px;">
                      <button class="btn btn-sm btn-ghost" onclick="openProjectDetail('${p.id}')">
                        <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                      </button>
                      <button class="btn btn-sm btn-ghost" onclick="openEditProjectModal('${p.id}')">
                        <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                      </button>
                      ${!['concluida','cancelada'].includes(p.status) ? `
                      <button class="btn btn-sm btn-ghost" style="color:var(--success,#16a34a);" title="Finalizar obra" onclick="finalizeProject('${p.id}')">
                        <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                      </button>` : ''}
                      <button class="btn btn-sm btn-ghost" style="color:var(--danger);" onclick="deleteProject('${p.id}')">
                        <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path stroke-linecap="round" stroke-linejoin="round" d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg>
                      </button>
                    </div>
                  </td>` : ''}
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // Pagination
  document.getElementById('obras-pag').innerHTML = total > perPage ? renderPagination(page, totalPages, total, (page-1)*perPage, pageItems.length, 'obras') : '';
}

function obrasCard(p, clientName) {
  const colorMap = { em_andamento: '#10b981', concluida: '#0f3460', programada: '#0ea5e9', aprovado: '#06b6d4', pausada: '#8b5cf6', orcamento: '#f59e0b', cancelada: '#ef4444' };
  const color    = colorMap[p.status] || '#94a3b8';
  const selected = obrasSelectMode && obrasSelected.has(p.id);

  if (obrasSelectMode) {
    return `
      <div class="obra-card" onclick="obrasToggleItem('${p.id}', this)" style="cursor:pointer;border:2px solid ${selected ? '#ef4444' : 'var(--border)'};position:relative;${selected ? 'background:#fef2f2;' : ''}">
        <div style="position:absolute;top:10px;right:10px;z-index:2;">
          <input type="checkbox" data-id="${p.id}" ${selected ? 'checked' : ''} onclick="event.stopPropagation();obrasToggleItem('${p.id}', this.closest('.obra-card'))" style="width:18px;height:18px;cursor:pointer;accent-color:#ef4444;">
        </div>
        <div class="obra-card-header" style="padding-right:32px;">
          <div>
            <div class="obra-card-title">${p.name}</div>
            <div class="obra-card-client">${clientName} • ${p.city}</div>
          </div>
          ${badge('project', p.status)}
        </div>
        <div class="obra-card-body">
          <div class="obra-card-row">
            <span class="obra-card-row-label">Valor contratado</span>
            <span class="obra-card-row-value">${fmt.currency(p.contractValue)}</span>
          </div>
          <div class="obra-card-row">
            <span class="obra-card-row-label">Responsável</span>
            <span class="obra-card-row-value">${p.responsible}</span>
          </div>
        </div>
      </div>`;
  }

  return `
    <div class="obra-card" onclick="openProjectDetail('${p.id}')">
      <div class="obra-card-header">
        <div>
          <div class="obra-card-title">${p.name}</div>
          <div class="obra-card-client">${clientName} • ${p.city}</div>
        </div>
        ${badge('project', p.status)}
      </div>
      <div class="obra-card-body">
        <div class="obra-card-row">
          <span class="obra-card-row-label">Valor contratado</span>
          <span class="obra-card-row-value">${fmt.currency(p.contractValue)}</span>
        </div>
        <div class="obra-card-row">
          <span class="obra-card-row-label">Responsável</span>
          <span class="obra-card-row-value">${p.responsible}</span>
        </div>
        <div class="obra-card-row">
          <span class="obra-card-row-label">Prazo</span>
          <span class="obra-card-row-value">${fmt.date(p.endDate)}</span>
        </div>
      </div>
      <div>
        <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-faint);margin-bottom:4px;">
          <span>Progresso físico</span><span>${p.physicalProgress}%</span>
        </div>
        <div class="progress-bar-wrap">
          <div class="progress-bar blue" style="width:${p.physicalProgress}%;background:${color};"></div>
        </div>
      </div>
    </div>
  `;
}

// === PROJECT DETAIL ===
function openProjectDetail(id) {
  const project = Store.getById('projects', id);
  if (!project) return;
  const client = Store.getById('clients', project.clientId);
  const fin = Store.getProjectFinancials(id);

  const content = document.getElementById('page-content');
  content.innerHTML = `
    <div style="margin-bottom:16px;">
      <button class="btn btn-ghost btn-sm" onclick="Pages.obras()">
        <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
        Voltar para Obras
      </button>
    </div>

    <!-- Header -->
    <div class="obra-detail-header">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:16px;">
        <div style="position:relative;z-index:1;">
          ${badge('project', project.status)}
          <h2 style="color:white;font-size:24px;font-weight:800;margin:8px 0 4px;letter-spacing:-0.02em;">${project.name}</h2>
          <p style="color:rgba(255,255,255,0.7);font-size:14px;">${client?.name || '—'} • ${project.city} • ${project.category}</p>
        </div>
        <div class="obra-hero-actions" style="display:flex;flex-wrap:wrap;gap:8px;position:relative;z-index:1;">
          <button class="btn btn-outline" style="color:white;border-color:rgba(255,255,255,0.3);" onclick="openEditProjectModal('${id}')">Editar</button>
          ${!['concluida','cancelada'].includes(project.status) ? `
          <button class="btn btn-outline" style="color:#34d399;border-color:rgba(52,211,153,0.5);" onclick="finalizeProject('${id}')">
            <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            Finalizar Obra
          </button>` : ''}
          <button class="btn" style="background:white;color:var(--primary-800);" onclick="openNewMeasurementModal('${id}')">+ Medição</button>
        </div>
      </div>
      <div class="obra-hero-kpis" style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-top:24px;position:relative;z-index:1;">
        ${[
          ['Valor Contratado', fmt.currency(project.contractValue), 'white'],
          ['Recebido', fmt.currency(fin.received), '#34d399'],
          ['A Receber', fmt.currency(fin.open), '#fbbf24'],
          ['Progresso Físico', `${project.physicalProgress}%`, '#93c5fd']
        ].map(([l, v, c]) => `
          <div style="background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.12);border-radius:10px;padding:14px 16px;">
            <div style="font-size:10px;color:rgba(255,255,255,0.5);text-transform:uppercase;letter-spacing:.08em;margin-bottom:4px;">${l}</div>
            <div class="obra-hero-kpi-value" style="font-size:20px;font-weight:800;color:${c};">${v}</div>
          </div>
        `).join('')}
      </div>
    </div>

    <!-- Dados da Proposta / Contrato -->
    <div class="card" style="margin-bottom:24px;">
      <div class="card-header"><div class="card-title">Dados da Proposta / Contrato</div></div>
      <div class="card-body">
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px;">
          ${[
            ['Cliente', client?.name || '—'],
            ['Obra', project.name],
            ['Nº da Proposta', project.proposalNumber || '—'],
            ['Local', [project.address, project.city].filter(Boolean).join(', ') || '—'],
            ['Responsável', project.responsible || '—'],
            ['E-mail', project.contactEmail || client?.email || '—'],
            ['Data Base', fmt.date(project.baseDate)],
            ['Validade da Proposta', fmt.date(project.proposalValidUntil)],
            ['Forma de Pagamento', project.paymentMethod || '—'],
            ['Disponibilidade Início', fmt.date(project.startDate)],
            ['Prazo de Execução', project.executionDeadline || '—']
          ].map(([l, v]) => `
            <div>
              <div style="font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--text-faint);font-weight:700;margin-bottom:2px;">${l}</div>
              <div style="font-size:14px;font-weight:600;color:var(--text);">${v}</div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>

    <!-- Progress bars -->
    <div class="card" style="margin-bottom:24px;">
      <div class="card-body">
        <div style="display:flex;flex-direction:column;gap:16px;">
          ${progressBar(project.physicalProgress, 100, 'green', 'Progresso Físico')}
          ${progressBar(fin.finProgress, 100, 'blue', 'Progresso Financeiro (faturado)')}
          ${progressBar(fin.receivedProgress, 100, 'orange', 'Progresso Financeiro (recebido)')}
        </div>
      </div>
    </div>

    <!-- Tabs -->
    <div class="tabs" id="project-tabs">
      <button class="tab active" onclick="showProjectTab('overview','${id}')">
        <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
        Visão Geral
      </button>
      <button class="tab" onclick="showProjectTab('financial','${id}')">
        <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
        Financeiro
      </button>
      <button class="tab" onclick="showProjectTab('measurements','${id}')">
        <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>
        Medições
      </button>
      <button class="tab" onclick="showProjectTab('services','${id}')">
        <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
        Serviços
      </button>
      <button class="tab" onclick="showProjectTab('notes','${id}')">
        <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
        Observações
      </button>
      <button class="tab" onclick="showProjectTab('compras','${id}')">
        <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/></svg>
        Materiais / Almox
      </button>
    </div>

    <div id="project-tab-content"></div>
  `;

  showProjectTab('overview', id);
}

function showProjectTab(tab, projectId) {
  const project = Store.getById('projects', projectId);
  const client = Store.getById('clients', project.clientId);
  const fin = Store.getProjectFinancials(projectId);

  // Update active tab
  document.querySelectorAll('#project-tabs .tab').forEach((t, i) => {
    t.classList.toggle('active', ['overview','financial','measurements','services','notes','compras'].indexOf(tab) === i);
  });

  const container = document.getElementById('project-tab-content');

  if (tab === 'overview') {
    container.innerHTML = `
      <div class="grid grid-cols-2" style="gap:24px;">
        <div class="card">
          <div class="card-header"><div class="card-title">Detalhes da Obra</div></div>
          <div class="card-body">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
              ${[
                ['Categoria', project.category],
                ['Responsável', project.responsible],
                ['Fechamento', fmt.date(project.closedAt)],
                ['Início Previsto', fmt.date(project.startDate)],
                ['Conclusão Prevista', fmt.date(project.endDate)],
                ['Forma de Pagamento', project.paymentMethod],
                ['Endereço', project.address],
                ['Cidade', project.city]
              ].map(([l, v]) => `
                <div>
                  <div style="font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--text-faint);font-weight:700;margin-bottom:2px;">${l}</div>
                  <div style="font-size:14px;font-weight:600;color:var(--text);">${v || '—'}</div>
                </div>
              `).join('')}
            </div>
            ${project.description ? `<div style="margin-top:16px;padding-top:16px;border-top:1px solid var(--border);"><div style="font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--text-faint);font-weight:700;margin-bottom:6px;">Descrição</div><p style="font-size:14px;color:var(--text-light);">${project.description}</p></div>` : ''}
          </div>
        </div>
        <div class="card">
          <div class="card-header"><div class="card-title">Cliente</div></div>
          <div class="card-body">
            <div style="display:flex;align-items:center;gap:16px;margin-bottom:20px;">
              <div class="user-avatar" style="width:52px;height:52px;font-size:18px;background:${avatarColor(client?.name||'C')};">${initials(client?.name||'C')}</div>
              <div>
                <div style="font-size:16px;font-weight:700;color:var(--text);">${client?.name || '—'}</div>
                <div style="font-size:13px;color:var(--text-muted);">${client?.company || 'Pessoa Física'}</div>
              </div>
            </div>
            ${client ? `
              <div style="display:flex;flex-direction:column;gap:8px;">
                <div style="display:flex;gap:8px;align-items:center;font-size:13px;"><svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/></svg>${client.phone}</div>
                <div style="display:flex;gap:8px;align-items:center;font-size:13px;"><svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>${client.email}</div>
              </div>
              <button class="btn btn-sm btn-outline" style="margin-top:16px;" onclick="openClientDetail('${client.id}')">Ver perfil do cliente</button>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }

  if (tab === 'financial') {
    container.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:24px;">
        ${[
          ['Valor Contratado', fmt.currency(project.contractValue), 'blue'],
          ['Faturado', fmt.currency(fin.billed), 'cyan'],
          ['Recebido', fmt.currency(fin.received), 'green'],
          ['Em Aberto', fmt.currency(fin.open), 'orange'],
          ['Custo Estimado', fmt.currency(fin.cost), 'red'],
          ['Lucro Estimado', fmt.currency(fin.profit), fin.profit >= 0 ? 'green' : 'red'],
          ['Margem', `${fin.margin.toFixed(1)}%`, fin.margin >= 20 ? 'green' : 'orange'],
          ['A Receber Total', fmt.currency(project.contractValue - fin.received), 'blue']
        ].map(([l, v, c]) => `
          <div class="kpi-card ${c}" style="padding:16px;">
            <div class="kpi-label">${l}</div>
            <div class="kpi-value" style="font-size:20px;margin-top:4px;">${v}</div>
          </div>
        `).join('')}
      </div>
      <div class="card">
        <div class="card-header">
          <div class="card-title">Movimentações Financeiras</div>
          <button class="btn btn-sm btn-primary" onclick="openNewTransactionModal('${projectId}')">+ Lançamento</button>
        </div>
        <div class="table-wrapper">
          <table>
            <thead><tr><th>DESCRIÇÃO</th><th>VALOR</th><th>VENCIMENTO</th><th>PAGAMENTO</th><th>TIPO</th><th>STATUS</th><th></th></tr></thead>
            <tbody>
              ${fin.transactions.length ? fin.transactions.map(t => `
                <tr>
                  <td class="td-main">${t.description}</td>
                  <td class="font-semibold">${fmt.currency(t.value)}</td>
                  <td>${fmt.date(t.dueDate)}</td>
                  <td>${fmt.date(t.paidAt)}</td>
                  <td><span style="font-size:12px;color:var(--text-muted);">${t.paymentMethod}</span></td>
                  <td>${badge('financial', t.situation)}</td>
                  <td><button class="btn btn-sm btn-ghost" style="color:var(--danger);" onclick="deleteTransaction('${t.id}','${projectId}')"><svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg></button></td>
                </tr>
              `).join('') : '<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--text-muted);">Nenhuma movimentação cadastrada</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  if (tab === 'measurements') {
    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title">Medições</div>
          <button class="btn btn-sm btn-primary" onclick="openNewMeasurementModal('${projectId}')">+ Nova Medição</button>
        </div>
        <div class="table-wrapper">
          <table>
            <thead><tr><th>#</th><th>PERÍODO</th><th>DESCRIÇÃO</th><th>BRUTO</th><th>LÍQUIDO</th><th>APROVADO</th><th>VENCIMENTO</th><th>PAGO EM</th><th>STATUS</th></tr></thead>
            <tbody>
              ${fin.measurements.length ? fin.measurements.map(m => {
                const b = getMeasurementBreakdown(m);
                return `
                <tr>
                  <td class="td-main">Med. ${m.number}</td>
                  <td>${m.period}</td>
                  <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${m.description}</td>
                  <td class="font-semibold">${fmt.currency(b.gross)}</td>
                  <td class="font-semibold" style="color:var(--primary-700);">${fmt.currency(b.net)}</td>
                  <td>${m.approvedValue ? fmt.currency(m.approvedValue) : '—'}</td>
                  <td>${fmt.date(m.paymentDue)}</td>
                  <td>${fmt.date(m.paidAt)}</td>
                  <td>${badge('measurement', m.status)}</td>
                </tr>
              `}).join('') : '<tr><td colspan="9" style="text-align:center;padding:24px;color:var(--text-muted);">Nenhuma medição cadastrada</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  if (tab === 'services') {
    const services = getProjectServicesProgress(projectId);

    const renderServiceRow = (s, isSub = false) => `
      <tr>
        <td class="td-main" style="${isSub ? 'padding-left:32px;color:var(--text-muted);font-weight:500;' : ''}">${s.name}</td>
        <td>${isSub && s.quantity ? `${fmt.number(s.quantity)}${s.unit ? ' ' + s.unit : ''}` : '—'}</td>
        <td class="font-semibold">
          ${fmt.currency(s.budgetedValue)}
          ${isSub && (s.materialValue || s.laborValue) ? `<div style="font-size:10px;font-weight:400;color:var(--text-faint);">Mat: ${fmt.currency(s.materialValue||0)} • MO: ${fmt.currency(s.laborValue||0)}</div>` : ''}
        </td>
        <td>
          <div style="min-width:120px;">
            <div class="progress-bar-wrap"><div class="progress-bar ${s.executedPct >= 100 ? 'green' : 'blue'}" style="width:${s.executedPct}%"></div></div>
            <div style="font-size:10px;color:var(--text-faint);margin-top:2px;">${s.executedPct.toFixed(1)}%</div>
          </div>
        </td>
        <td class="font-semibold" style="color:var(--primary-700);">${fmt.currency(s.executedValue)}</td>
        <td>${canWrite() ? `<button class="btn btn-sm btn-ghost" style="color:var(--danger);" onclick="deleteProjectService('${s.id}','${projectId}')"><svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg></button>` : ''}</td>
      </tr>
    `;

    const rowsHtml = services.flatMap(s => [
      renderServiceRow(s),
      ...(s.subItems || []).map(sub => renderServiceRow(sub, true))
    ]).join('');

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title">Serviços da Obra</div>
          ${canWrite() ? `<button class="btn btn-sm btn-primary" onclick="openNewProjectServiceModal('${projectId}')">+ Adicionar Serviço</button>` : ''}
        </div>
        <div class="table-wrapper">
          <table>
            <thead><tr><th>SERVIÇO</th><th>QTD.</th><th>VALOR ORÇADO</th><th>PROGRESSO</th><th>VALOR EXECUTADO</th><th></th></tr></thead>
            <tbody>
              ${services.length ? rowsHtml : '<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--text-muted);">Nenhum serviço cadastrado. Adicione manualmente ou aprove um orçamento com itens.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  if (tab === 'notes') {
    container.innerHTML = `
      <div class="card">
        <div class="card-header"><div class="card-title">Observações</div></div>
        <div class="card-body">
          <textarea class="form-control" rows="6" placeholder="Observações sobre a obra..." style="min-height:120px;">${project.notes || ''}</textarea>
          <button class="btn btn-primary" style="margin-top:12px;" onclick="saveProjectNotes('${projectId}', this.previousElementSibling.value)">Salvar</button>
        </div>
      </div>
    `;
  }

  if (tab === 'orders') {
    const orders = Store.getList('orders').filter(o => o.projectId === projectId);
    const totalItens = orders.length;
    const entregues = orders.filter(o => getOrderStatus(o) === 'concluido').length;
    const parciais = orders.filter(o => getOrderStatus(o) === 'parcial').length;
    const atrasados = orders.filter(o => getOrderStatus(o) === 'atrasado').length;

    container.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:20px;">
        <div class="kpi-card blue" style="padding:16px;"><div class="kpi-label">Itens Totais</div><div class="kpi-value" style="font-size:20px;margin-top:4px;">${totalItens}</div></div>
        <div class="kpi-card green" style="padding:16px;"><div class="kpi-label">Entregues</div><div class="kpi-value" style="font-size:20px;margin-top:4px;">${entregues}</div></div>
        <div class="kpi-card orange" style="padding:16px;"><div class="kpi-label">Parciais</div><div class="kpi-value" style="font-size:20px;margin-top:4px;">${parciais}</div></div>
        <div class="kpi-card red" style="padding:16px;"><div class="kpi-label">Atrasados</div><div class="kpi-value" style="font-size:20px;margin-top:4px;">${atrasados}</div></div>
      </div>
      <div class="card">
        <div class="card-header">
          <div class="card-title">Materiais / Almoxarifado</div>
          <button class="btn btn-sm btn-primary" onclick="openNewOrderModal('${projectId}')">+ Novo Pedido</button>
        </div>
        <div class="table-wrapper">
          <table>
            <thead><tr><th>ITEM / SKU</th><th>FORNECEDOR</th><th>PREVISÃO</th><th>QTD. TOTAL</th><th>ENTREGUE</th><th>SALDO</th><th>VALOR TOTAL</th><th>STATUS</th><th></th></tr></thead>
            <tbody>
              ${orders.length ? orders.map(o => {
                const saldo = o.quantity - o.delivered;
                const status = getOrderStatus(o);
                return `
                <tr>
                  <td>
                    <div class="td-main">${o.item}</div>
                    <div class="td-muted">${o.sku || '—'}</div>
                  </td>
                  <td>${o.supplier || '—'}</td>
                  <td>${fmt.date(o.expectedDate)}</td>
                  <td>${fmt.number(o.quantity)} ${o.unit}</td>
                  <td style="font-weight:600;color:var(--primary-700);">${fmt.number(o.delivered)} ${o.unit}</td>
                  <td style="font-weight:700;color:${saldo > 0 ? 'var(--danger)' : 'var(--text-faint)'};">${fmt.number(saldo)} ${o.unit}</td>
                  <td class="font-semibold">${fmt.currency(o.quantity * o.unitValue)}</td>
                  <td>${badge('order', status)}</td>
                  <td>
                    <div style="display:flex;gap:4px;">
                      ${saldo > 0 && canWrite() ? `<button class="btn btn-sm btn-outline" onclick="openReceiveMaterialModal('${o.id}', () => { openProjectDetail('${projectId}'); showProjectTab('orders','${projectId}'); })">Receber</button>` : ''}
                      ${canWrite() ? `<button class="btn btn-sm btn-ghost" onclick="openEditOrderModal('${o.id}', '${projectId}')">
                        <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                      </button>` : ''}
                      <button class="btn btn-sm btn-ghost" style="color:var(--danger);" onclick="deleteOrder('${o.id}', '${projectId}')">
                        <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg>
                      </button>
                    </div>
                  </td>
                </tr>
              `}).join('') : '<tr><td colspan="9" style="text-align:center;padding:24px;color:var(--text-muted);">Nenhum pedido cadastrado</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  if (tab === 'compras') {
    renderMateriaisTab(projectId);
  }
}

function saveProjectNotes(id, notes) {
  Store.update('projects', id, { notes });
  Toast.success('Salvo!', 'Observações atualizadas.');
}

// === MODALS ===
function openNewProjectModal(prefill = {}) {
  const clients = Store.getList('clients');
  const responsibles = [...new Set(Store.getList('projects').map(p => p.responsible).filter(Boolean))].sort();

  const { close } = Modal.create({
    title: 'Nova Obra',
    size: 'modal-xl',
    body: `
      <div class="form-grid">
        <div class="form-group form-col-span-2">
          <label class="form-label">Nome da Obra / Projeto *</label>
          <input class="form-control" id="pj-name" placeholder="Ex: Residência Alto Padrão - Alphaville" value="${prefill.name||''}">
        </div>
        <div class="form-group">
          <label class="form-label">Cliente *</label>
          <select class="form-control" id="pj-client">
            <option value="">Selecionar cliente</option>
            ${clients.map(c => `<option value="${c.id}" ${prefill.clientId===c.id?'selected':''}>${c.name}${c.company?` — ${c.company}`:''}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Responsável</label>
          <input class="form-control" id="pj-responsible" list="pj-responsible-list" placeholder="Nome do responsável">
          <datalist id="pj-responsible-list">
            ${responsibles.map(r => `<option value="${r}">`).join('')}
          </datalist>
        </div>
        <div class="form-group">
          <label class="form-label">Categoria / Tipo</label>
          <select class="form-control" id="pj-category">
            ${['Residencial','Comercial','Industrial','Hotelaria','Corporativo','Infraestrutura','Manutenção'].map(c => `<option>${c}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Status</label>
          <select class="form-control" id="pj-status">
            ${Object.entries(StatusHelpers.project.labels).map(([v,l]) => `<option value="${v}">${l}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Endereço da Obra</label>
          <input class="form-control" id="pj-address" placeholder="Rua, número">
        </div>
        <div class="form-group">
          <label class="form-label">Cidade</label>
          <input class="form-control" id="pj-city" placeholder="São Paulo">
        </div>
        <div class="form-group">
          <label class="form-label">Valor Total do Contrato</label>
          <input class="form-control" id="pj-value" type="number" placeholder="0">
        </div>
        <div class="form-group">
          <label class="form-label">Nº da Proposta</label>
          <input class="form-control" id="pj-proposal" placeholder="Ex: ORC-2026-001">
        </div>
        <div class="form-group">
          <label class="form-label">E-mail de Contato</label>
          <input class="form-control" id="pj-email" type="email" placeholder="cliente@empresa.com">
        </div>
        <div class="form-group">
          <label class="form-label">Forma de Pagamento</label>
          <input class="form-control" id="pj-payment" placeholder="Ex: Medições mensais">
        </div>
        <div class="form-group">
          <label class="form-label">Data Base</label>
          <input class="form-control" id="pj-basedate" type="date">
        </div>
        <div class="form-group">
          <label class="form-label">Validade da Proposta</label>
          <input class="form-control" id="pj-validuntil" type="date">
        </div>
        <div class="form-group">
          <label class="form-label">Prazo de Execução</label>
          <input class="form-control" id="pj-execdeadline" placeholder="Ex: 90 dias corridos">
        </div>
        <div class="form-group">
          <label class="form-label">Data de Fechamento</label>
          <input class="form-control" id="pj-closed" type="date">
        </div>
        <div class="form-group">
          <label class="form-label">Disponibilidade Início</label>
          <input class="form-control" id="pj-start" type="date">
        </div>
        <div class="form-group">
          <label class="form-label">Conclusão Prevista</label>
          <input class="form-control" id="pj-end" type="date">
        </div>
        <div class="form-group form-col-span-2">
          <label class="form-label">Descrição</label>
          <textarea class="form-control" id="pj-desc" rows="3" placeholder="Descreva o escopo da obra..."></textarea>
        </div>
        <div class="form-group form-col-span-2">
          <label class="form-label">Observações</label>
          <textarea class="form-control" id="pj-notes" rows="2" placeholder="Observações internas..."></textarea>
        </div>
      </div>
    `,
    footer: `
      <button class="btn btn-outline" id="modal-cancel">Cancelar</button>
      <button class="btn btn-primary" id="modal-save">Salvar Obra</button>
    `
  });

  setTimeout(() => {
    document.getElementById('modal-cancel')?.addEventListener('click', close);
    document.getElementById('modal-save')?.addEventListener('click', () => {
      const name = document.getElementById('pj-name').value.trim();
      if (!name) { Toast.error('Campo obrigatório', 'Informe o nome da obra.'); return; }
      const item = {
        name,
        clientId: document.getElementById('pj-client').value,
        responsible: document.getElementById('pj-responsible').value,
        category: document.getElementById('pj-category').value,
        status: document.getElementById('pj-status').value,
        address: document.getElementById('pj-address').value,
        city: document.getElementById('pj-city').value,
        contractValue: parseFloat(document.getElementById('pj-value').value) || 0,
        proposalNumber: document.getElementById('pj-proposal').value.trim() || null,
        contactEmail: document.getElementById('pj-email').value.trim() || null,
        paymentMethod: document.getElementById('pj-payment').value,
        baseDate: document.getElementById('pj-basedate').value || null,
        proposalValidUntil: document.getElementById('pj-validuntil').value || null,
        executionDeadline: document.getElementById('pj-execdeadline').value.trim() || null,
        closedAt: document.getElementById('pj-closed').value || null,
        startDate: document.getElementById('pj-start').value || null,
        endDate: document.getElementById('pj-end').value || null,
        description: document.getElementById('pj-desc').value,
        notes: document.getElementById('pj-notes').value,
        receivedValue: 0, costValue: 0, physicalProgress: 0
      };
      Store.add('projects', item);
      close();
      Toast.success('Obra cadastrada!', `${name} adicionada com sucesso.`);
      renderObras();
    });
  }, 50);
}

function finalizeProject(id) {
  const p = Store.getById('projects', id);
  if (!p) return;
  confirmDialog({
    title: 'Finalizar Obra',
    message: `Confirma a conclusão de "${p.name}"? O status será alterado para Concluída e o progresso físico será marcado como 100%.`,
    confirmText: 'Finalizar',
    type: 'warning',
    onConfirm: () => {
      Store.update('projects', id, { status: 'concluida', physicalProgress: 100 });
      Toast.success('Obra finalizada!', `"${p.name}" marcada como Concluída.`);
      // Redireciona pra lista se estiver no detalhe, senão apenas rerenderiza
      const content = document.getElementById('page-content');
      if (content?.querySelector('.obra-detail-header')) {
        openProjectDetail(id);
      } else {
        renderObras();
      }
    }
  });
}

function openEditProjectModal(id) {
  const p = Store.getById('projects', id);
  if (!p) return;
  const clients = Store.getList('clients');
  const responsibles = [...new Set(Store.getList('projects').map(pr => pr.responsible).filter(Boolean))].sort();

  const { close } = Modal.create({
    title: 'Editar Obra',
    size: 'modal-xl',
    body: `
      <div class="form-grid">
        <div class="form-group form-col-span-2">
          <label class="form-label">Nome da Obra</label>
          <input class="form-control" id="epj-name" value="${p.name}">
        </div>
        <div class="form-group">
          <label class="form-label">Cliente</label>
          <select class="form-control" id="epj-client">
            ${clients.map(c => `<option value="${c.id}" ${p.clientId===c.id?'selected':''}>${c.name}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Responsável</label>
          <input class="form-control" id="epj-responsible" list="epj-responsible-list" value="${p.responsible || ''}" placeholder="Nome do responsável">
          <datalist id="epj-responsible-list">
            ${responsibles.map(r => `<option value="${r}">`).join('')}
          </datalist>
        </div>
        <div class="form-group">
          <label class="form-label">Status</label>
          <select class="form-control" id="epj-status">
            ${Object.entries(StatusHelpers.project.labels).map(([v,l]) => `<option value="${v}" ${p.status===v?'selected':''}>${l}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Progresso Físico (%)</label>
          <input class="form-control" id="epj-progress" type="number" min="0" max="100" value="${p.physicalProgress}">
        </div>
        <div class="form-group">
          <label class="form-label">Valor Contratado</label>
          <input class="form-control" id="epj-value" type="number" value="${p.contractValue}">
        </div>
        <div class="form-group">
          <label class="form-label">Endereço da Obra</label>
          <input class="form-control" id="epj-address" value="${p.address || ''}">
        </div>
        <div class="form-group">
          <label class="form-label">Cidade</label>
          <input class="form-control" id="epj-city" value="${p.city || ''}">
        </div>
        <div class="form-group">
          <label class="form-label">Nº da Proposta</label>
          <input class="form-control" id="epj-proposal" value="${p.proposalNumber || ''}">
        </div>
        <div class="form-group">
          <label class="form-label">E-mail de Contato</label>
          <input class="form-control" id="epj-email" type="email" value="${p.contactEmail || ''}">
        </div>
        <div class="form-group">
          <label class="form-label">Forma de Pagamento</label>
          <input class="form-control" id="epj-payment" value="${p.paymentMethod || ''}">
        </div>
        <div class="form-group">
          <label class="form-label">Data Base</label>
          <input class="form-control" id="epj-basedate" type="date" value="${p.baseDate || ''}">
        </div>
        <div class="form-group">
          <label class="form-label">Validade da Proposta</label>
          <input class="form-control" id="epj-validuntil" type="date" value="${p.proposalValidUntil || ''}">
        </div>
        <div class="form-group">
          <label class="form-label">Prazo de Execução</label>
          <input class="form-control" id="epj-execdeadline" value="${p.executionDeadline || ''}">
        </div>
        <div class="form-group">
          <label class="form-label">Disponibilidade Início</label>
          <input class="form-control" id="epj-start" type="date" value="${p.startDate||''}">
        </div>
        <div class="form-group">
          <label class="form-label">Conclusão Prevista</label>
          <input class="form-control" id="epj-end" type="date" value="${p.endDate||''}">
        </div>
        <div class="form-group form-col-span-2">
          <label class="form-label">Descrição</label>
          <textarea class="form-control" id="epj-desc" rows="3">${p.description||''}</textarea>
        </div>
      </div>
    `,
    footer: `
      <button class="btn btn-outline" id="modal-cancel">Cancelar</button>
      <button class="btn btn-primary" id="modal-save">Salvar Alterações</button>
    `
  });

  setTimeout(() => {
    document.getElementById('modal-cancel')?.addEventListener('click', close);
    document.getElementById('modal-save')?.addEventListener('click', () => {
      Store.update('projects', id, {
        name: document.getElementById('epj-name').value,
        clientId: document.getElementById('epj-client').value,
        responsible: document.getElementById('epj-responsible').value,
        status: document.getElementById('epj-status').value,
        physicalProgress: parseInt(document.getElementById('epj-progress').value) || 0,
        contractValue: parseFloat(document.getElementById('epj-value').value) || 0,
        address: document.getElementById('epj-address').value,
        city: document.getElementById('epj-city').value,
        proposalNumber: document.getElementById('epj-proposal').value.trim() || null,
        contactEmail: document.getElementById('epj-email').value.trim() || null,
        paymentMethod: document.getElementById('epj-payment').value,
        baseDate: document.getElementById('epj-basedate').value || null,
        proposalValidUntil: document.getElementById('epj-validuntil').value || null,
        executionDeadline: document.getElementById('epj-execdeadline').value.trim() || null,
        startDate: document.getElementById('epj-start').value || null,
        endDate: document.getElementById('epj-end').value || null,
        description: document.getElementById('epj-desc').value
      });
      close();
      Toast.success('Alterações salvas!');
      renderObras();
    });
  }, 50);
}

// === EXCLUSÃO EM LOTE =========================================================
function toggleObrasSelectMode() {
  obrasSelectMode = !obrasSelectMode;
  obrasSelected.clear();
  renderObras();
}

function obrasToggleItem(id, el) {
  if (obrasSelected.has(id)) {
    obrasSelected.delete(id);
    el?.querySelector('input[type=checkbox]')?.setAttribute('checked', false);
  } else {
    obrasSelected.add(id);
  }
  // Atualiza contagem e botão
  const count  = obrasSelected.size;
  const countEl = document.getElementById('obras-select-count');
  const btn     = document.getElementById('btn-delete-selected');
  const allChk  = document.getElementById('obras-select-all');
  if (countEl) countEl.textContent = `${count} selecionada${count !== 1 ? 's' : ''}`;
  if (btn) { btn.disabled = count === 0; btn.style.opacity = count === 0 ? '.4' : '1'; }
  // Reflete visualmente sem re-renderizar tudo
  document.querySelectorAll('[data-id]').forEach(inp => {
    const row = inp.closest('tr') || inp.closest('.obra-card');
    if (!row) return;
    const sel = obrasSelected.has(inp.dataset.id);
    inp.checked = sel;
    if (row.tagName === 'TR') row.style.background = sel ? '#fef2f2' : '';
    else { row.style.border = `2px solid ${sel ? '#ef4444' : 'var(--border)'}`; row.style.background = sel ? '#fef2f2' : ''; }
  });
  if (allChk) {
    const total = document.querySelectorAll('[data-id]').length;
    allChk.checked = count > 0 && count === total;
    allChk.indeterminate = count > 0 && count < total;
  }
}

function obrasToggleAll(checked) {
  const all = document.querySelectorAll('[data-id]');
  all.forEach(inp => {
    const id = inp.dataset.id;
    if (checked) obrasSelected.add(id); else obrasSelected.delete(id);
    inp.checked = checked;
    const row = inp.closest('tr') || inp.closest('.obra-card');
    if (!row) return;
    if (row.tagName === 'TR') row.style.background = checked ? '#fef2f2' : '';
    else { row.style.border = `2px solid ${checked ? '#ef4444' : 'var(--border)'}`; row.style.background = checked ? '#fef2f2' : ''; }
  });
  const count   = obrasSelected.size;
  const countEl = document.getElementById('obras-select-count');
  const btn     = document.getElementById('btn-delete-selected');
  if (countEl) countEl.textContent = `${count} selecionada${count !== 1 ? 's' : ''}`;
  if (btn) { btn.disabled = count === 0; btn.style.opacity = count === 0 ? '.4' : '1'; }
}

function deleteSelectedProjects() {
  const ids   = [...obrasSelected];
  const names = ids.map(id => Store.getById('projects', id)?.name).filter(Boolean);
  if (!ids.length) return;
  confirmDialog({
    title: `Excluir ${ids.length} obra${ids.length > 1 ? 's' : ''}`,
    message: `Você está prestes a excluir permanentemente:\n\n${names.map(n => `• ${n}`).join('\n')}\n\nEsta ação não pode ser desfeita.`,
    confirmText: `Excluir ${ids.length} obra${ids.length > 1 ? 's' : ''}`,
    type: 'danger',
    onConfirm: () => {
      ids.forEach(id => Store.remove('projects', id));
      Toast.success(`${ids.length} obra${ids.length > 1 ? 's excluídas' : ' excluída'}!`);
      obrasSelectMode = false;
      obrasSelected.clear();
      renderObras();
    }
  });
}

function deleteProject(id) {
  const p = Store.getById('projects', id);
  confirmDialog({
    title: 'Excluir Obra',
    message: `Tem certeza que deseja excluir "${p?.name}"? Esta ação não pode ser desfeita.`,
    confirmText: 'Excluir',
    type: 'danger',
    onConfirm: () => {
      Store.remove('projects', id);
      Toast.success('Obra excluída!');
      renderObras();
    }
  });
}

function openNewTransactionModal(projectId) {
  const { close } = Modal.create({
    title: 'Novo Lançamento Financeiro',
    size: 'modal-lg',
    body: `
      <div class="form-grid">
        <div class="form-group form-col-span-2">
          <label class="form-label">Descrição *</label>
          <input class="form-control" id="tx-desc" placeholder="Ex: 3ª Medição">
        </div>
        <div class="form-group">
          <label class="form-label">Valor *</label>
          <input class="form-control" id="tx-value" type="number" placeholder="0">
        </div>
        <div class="form-group">
          <label class="form-label">Forma de Pagamento</label>
          <select class="form-control" id="tx-method">
            ${['Transferência','Boleto','PIX','Cheque','Dinheiro'].map(m => `<option>${m}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Data do Lançamento</label>
          <input class="form-control" id="tx-date" type="date" value="${new Date().toISOString().split('T')[0]}">
        </div>
        <div class="form-group">
          <label class="form-label">Vencimento</label>
          <input class="form-control" id="tx-due" type="date">
        </div>
        <div class="form-group">
          <label class="form-label">Data do Pagamento</label>
          <input class="form-control" id="tx-paid" type="date">
        </div>
        <div class="form-group">
          <label class="form-label">Situação</label>
          <select class="form-control" id="tx-situation">
            ${Object.entries(StatusHelpers.financial.labels).map(([v,l]) => `<option value="${v}">${l}</option>`).join('')}
          </select>
        </div>
        <div class="form-group form-col-span-2">
          <label class="form-label">Observações</label>
          <textarea class="form-control" id="tx-notes" rows="2"></textarea>
        </div>
      </div>
    `,
    footer: `
      <button class="btn btn-outline" id="modal-cancel">Cancelar</button>
      <button class="btn btn-primary" id="modal-save">Salvar</button>
    `
  });

  setTimeout(() => {
    document.getElementById('modal-cancel')?.addEventListener('click', close);
    document.getElementById('modal-save')?.addEventListener('click', () => {
      const desc = document.getElementById('tx-desc').value.trim();
      if (!desc) { Toast.error('Campo obrigatório', 'Informe a descrição.'); return; }
      const project = Store.getById('projects', projectId);
      Store.add('financial', {
        projectId, clientId: project?.clientId,
        description: desc,
        value: parseFloat(document.getElementById('tx-value').value) || 0,
        date: document.getElementById('tx-date').value,
        dueDate: document.getElementById('tx-due').value || null,
        paidAt: document.getElementById('tx-paid').value || null,
        type: 'receita',
        situation: document.getElementById('tx-situation').value,
        paymentMethod: document.getElementById('tx-method').value,
        notes: document.getElementById('tx-notes').value
      });
      close();
      Toast.success('Lançamento adicionado!');
      openProjectDetail(projectId);
      showProjectTab('financial', projectId);
    });
  }, 50);
}

function deleteTransaction(txId, projectId) {
  confirmDialog({
    title: 'Excluir Lançamento',
    message: 'Deseja excluir este lançamento financeiro?',
    confirmText: 'Excluir',
    type: 'danger',
    onConfirm: () => {
      Store.remove('financial', txId);
      Toast.success('Lançamento excluído!');
      openProjectDetail(projectId);
      showProjectTab('financial', projectId);
    }
  });
}

// === FORNECEDORES (cadastro reutilizável) ===
function supplierFieldHTML(prefix, currentName = '') {
  const suppliers = Store.getList('suppliers');
  const hasCurrent = currentName && !suppliers.some(s => s.name === currentName);
  return `
    <div class="form-group">
      <label class="form-label">Fornecedor</label>
      <div style="display:flex;gap:6px;">
        <select class="form-control" id="${prefix}-supplier" style="flex:1;">
          <option value="">Selecionar fornecedor</option>
          ${hasCurrent ? `<option value="${currentName}" selected>${currentName} (não cadastrado)</option>` : ''}
          ${suppliers.map(s => `<option value="${s.name}" ${s.name === currentName ? 'selected' : ''}>${s.name}</option>`).join('')}
        </select>
        <button type="button" class="btn btn-sm btn-outline" style="flex-shrink:0;" onclick="openNewSupplierModal('${prefix}')">+ Novo</button>
      </div>
    </div>
  `;
}

function openNewSupplierModal(prefix) {
  const { close } = Modal.create({
    title: 'Novo Fornecedor',
    size: 'modal-sm',
    body: `
      <div class="form-group">
        <label class="form-label">Nome *</label>
        <input class="form-control" id="sup-name" placeholder="Ex: Votorantim Materiais">
      </div>
      <div class="form-group">
        <label class="form-label">Telefone</label>
        <input class="form-control" id="sup-phone" placeholder="(11) 99999-9999">
      </div>
      <div class="form-group">
        <label class="form-label">Observações</label>
        <textarea class="form-control" id="sup-notes" rows="2"></textarea>
      </div>
    `,
    footer: `
      <button class="btn btn-outline" id="sup-modal-cancel">Cancelar</button>
      <button class="btn btn-primary" id="sup-modal-save">Salvar</button>
    `
  });

  setTimeout(() => {
    document.getElementById('sup-modal-cancel')?.addEventListener('click', close);
    document.getElementById('sup-modal-save')?.addEventListener('click', () => {
      const name = document.getElementById('sup-name').value.trim();
      if (!name) { Toast.error('Campo obrigatório', 'Informe o nome do fornecedor.'); return; }

      Store.add('suppliers', {
        name,
        phone: document.getElementById('sup-phone').value.trim() || null,
        notes: document.getElementById('sup-notes').value
      });
      close();
      Toast.success('Fornecedor cadastrado!');

      const select = document.getElementById(`${prefix}-supplier`);
      if (select) {
        select.innerHTML = `<option value="">Selecionar fornecedor</option>` +
          Store.getList('suppliers').map(s => `<option value="${s.name}">${s.name}</option>`).join('');
        select.value = name;
      }
    });
  }, 50);
}

function openNewOrderModal(projectId) {
  const MAX_ITEMS = 20;

  const { close } = Modal.create({
    title: 'Novo Pedido',
    size: 'modal-xl',
    body: `
      <div class="form-grid" style="margin-bottom:20px;">
        ${supplierFieldHTML('ord')}
        <div class="form-group">
          <label class="form-label">Previsão de Entrega</label>
          <input class="form-control" id="ord-expected" type="date">
        </div>
      </div>

      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
        <span class="form-label" style="margin:0;">Itens do Pedido *</span>
        <button type="button" class="btn btn-sm btn-outline" id="add-order-item-btn" onclick="addOrderItemRow()">+ Adicionar Item</button>
      </div>

      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;" id="order-items-table">
          <thead>
            <tr style="border-bottom:1px solid var(--border);">
              <th style="text-align:left;padding:6px 8px;font-size:11px;font-weight:600;color:var(--text-muted);text-transform:uppercase;">Item / Descrição *</th>
              <th style="text-align:left;padding:6px 8px;font-size:11px;font-weight:600;color:var(--text-muted);text-transform:uppercase;width:120px;">SKU</th>
              <th style="text-align:left;padding:6px 8px;font-size:11px;font-weight:600;color:var(--text-muted);text-transform:uppercase;width:80px;">Unidade</th>
              <th style="text-align:left;padding:6px 8px;font-size:11px;font-weight:600;color:var(--text-muted);text-transform:uppercase;width:110px;">Quantidade *</th>
              <th style="text-align:left;padding:6px 8px;font-size:11px;font-weight:600;color:var(--text-muted);text-transform:uppercase;width:130px;">Valor Unit. (R$)</th>
              <th style="width:36px;"></th>
            </tr>
          </thead>
          <tbody id="order-items-body"></tbody>
        </table>
      </div>

      <div id="order-items-count" style="font-size:12px;color:var(--text-muted);margin-top:6px;text-align:right;">1 / 20 itens</div>

      <div class="form-group" style="margin-top:16px;">
        <label class="form-label">Observações</label>
        <textarea class="form-control" id="ord-notes" rows="2" placeholder="Observações sobre o pedido..."></textarea>
      </div>
    `,
    footer: `
      <button class="btn btn-outline" id="modal-cancel">Cancelar</button>
      <button class="btn btn-primary" id="modal-save">Salvar Pedido(s)</button>
    `
  });

  window._orderMaxItems = MAX_ITEMS;
  addOrderItemRow();

  setTimeout(() => {
    document.getElementById('modal-cancel')?.addEventListener('click', close);
    document.getElementById('modal-save')?.addEventListener('click', () => {
      const supplier = document.getElementById('ord-supplier').value || null;
      const expectedDate = document.getElementById('ord-expected').value || null;
      const notes = document.getElementById('ord-notes').value;

      const rows = document.querySelectorAll('#order-items-body .order-item-row');
      if (!rows.length) { Toast.error('Nenhum item', 'Adicione ao menos um item ao pedido.'); return; }

      const items = [];
      let hasError = false;
      rows.forEach(row => {
        const item = row.querySelector('.oi-item').value.trim();
        const qty = parseFloat(row.querySelector('.oi-qty').value);
        if (!item || !qty || qty <= 0) { hasError = true; return; }
        items.push({
          item,
          sku: row.querySelector('.oi-sku').value.trim() || null,
          unit: row.querySelector('.oi-unit').value.trim() || 'un',
          quantity: qty,
          unitValue: parseFloat(row.querySelector('.oi-value').value) || 0,
        });
      });

      if (hasError || !items.length) {
        Toast.error('Campos obrigatórios', 'Preencha item e quantidade (> 0) em todas as linhas.');
        return;
      }

      items.forEach(itm => {
        Store.add('orders', { projectId, supplier, expectedDate, notes, delivered: 0, ...itm });
      });

      close();
      Toast.success(`${items.length} pedido(s) adicionado(s)!`);
      openProjectDetail(projectId);
      showProjectTab('orders', projectId);
    });
  }, 50);
}

function addOrderItemRow() {
  const tbody = document.getElementById('order-items-body');
  if (!tbody) return;
  const count = tbody.querySelectorAll('.order-item-row').length;
  const max = window._orderMaxItems || 20;
  if (count >= max) { Toast.warning('Limite atingido', `Máximo de ${max} itens por pedido.`); return; }

  const tr = document.createElement('tr');
  tr.className = 'order-item-row';
  tr.style.borderBottom = '1px solid var(--border-light, var(--border))';
  tr.innerHTML = `
    <td style="padding:6px 8px;position:relative;">
      <input class="form-control oi-item" placeholder="Ex: Cimento CP II, Aço CA50..." style="min-width:160px;">
    </td>
    <td style="padding:6px 8px;">
      <input class="form-control oi-sku" placeholder="CIM-CPII-50">
    </td>
    <td style="padding:6px 8px;">
      <input class="form-control oi-unit" placeholder="un" value="un">
    </td>
    <td style="padding:6px 8px;">
      <input class="form-control oi-qty" type="number" placeholder="0" min="1">
    </td>
    <td style="padding:6px 8px;">
      <input class="form-control oi-value" type="number" placeholder="0">
    </td>
    <td style="padding:6px 4px;text-align:center;">
      <button type="button" onclick="removeOrderItemRow(this)" style="background:none;border:none;cursor:pointer;color:var(--danger);padding:4px;border-radius:4px;display:flex;align-items:center;justify-content:center;" title="Remover">
        <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
    </td>
  `;
  tbody.appendChild(tr);
  _updateOrderItemsUI();

  const itemInput = tr.querySelector('.oi-item');
  if (typeof attachMatAutocomplete === 'function') {
    attachMatAutocomplete(itemInput, (mat) => {
      itemInput.value = mat.name;
      itemInput.dataset.matCode = mat.code || '';
      tr.querySelector('.oi-sku').value = mat.code || mat.sku || '';
      tr.querySelector('.oi-unit').value = mat.unit || 'un';
      if (mat.defaultPrice) tr.querySelector('.oi-value').value = mat.defaultPrice;
    });
  }
  itemInput.focus();
}

function removeOrderItemRow(btn) {
  const tbody = document.getElementById('order-items-body');
  if (!tbody) return;
  const count = tbody.querySelectorAll('.order-item-row').length;
  if (count <= 1) { Toast.warning('Mínimo de 1 item', 'O pedido precisa ter ao menos um item.'); return; }
  btn.closest('.order-item-row').remove();
  _updateOrderItemsUI();
}

function _updateOrderItemsUI() {
  const tbody = document.getElementById('order-items-body');
  const addBtn = document.getElementById('add-order-item-btn');
  const countEl = document.getElementById('order-items-count');
  if (!tbody) return;
  const count = tbody.querySelectorAll('.order-item-row').length;
  const max = window._orderMaxItems || 20;
  if (addBtn) {
    addBtn.disabled = count >= max;
    addBtn.textContent = count >= max ? 'Limite atingido' : '+ Adicionar Item';
  }
  if (countEl) countEl.textContent = `${count} / ${max} itens`;
}

function openEditOrderModal(orderId, projectId) {
  const o = Store.getById('orders', orderId);
  if (!o) return;

  const { close } = Modal.create({
    title: 'Editar Pedido',
    size: 'modal-lg',
    body: `
      <div class="form-grid">
        <div class="form-group form-col-span-2">
          <label class="form-label">Item / Descrição *</label>
          <input class="form-control" id="eord-item" value="${o.item || ''}">
        </div>
        <div class="form-group">
          <label class="form-label">SKU / Código</label>
          <input class="form-control" id="eord-sku" value="${o.sku || ''}">
        </div>
        ${supplierFieldHTML('eord', o.supplier)}
        <div class="form-group">
          <label class="form-label">Unidade de Medida</label>
          <input class="form-control" id="eord-unit" value="${o.unit || 'un'}">
        </div>
        <div class="form-group">
          <label class="form-label">Quantidade Total *</label>
          <input class="form-control" id="eord-qty" type="number" min="${o.delivered || 0}" value="${o.quantity}">
        </div>
        <div class="form-group">
          <label class="form-label">Já Entregue</label>
          <input class="form-control" id="eord-delivered" type="number" min="0" value="${o.delivered || 0}">
        </div>
        <div class="form-group">
          <label class="form-label">Valor Unitário (R$)</label>
          <input class="form-control" id="eord-unit-value" type="number" value="${o.unitValue || 0}">
        </div>
        <div class="form-group">
          <label class="form-label">Previsão de Entrega</label>
          <input class="form-control" id="eord-expected" type="date" value="${o.expectedDate || ''}">
        </div>
        <div class="form-group form-col-span-2">
          <label class="form-label">Observações</label>
          <textarea class="form-control" id="eord-notes" rows="2">${o.notes || ''}</textarea>
        </div>
      </div>
    `,
    footer: `
      <button class="btn btn-outline" id="modal-cancel">Cancelar</button>
      <button class="btn btn-primary" id="modal-save">Salvar</button>
    `
  });

  setTimeout(() => {
    document.getElementById('modal-cancel')?.addEventListener('click', close);
    document.getElementById('modal-save')?.addEventListener('click', () => {
      const item = document.getElementById('eord-item').value.trim();
      const qty = parseFloat(document.getElementById('eord-qty').value);
      if (!item || !qty) { Toast.error('Campos obrigatórios', 'Informe a descrição e quantidade.'); return; }

      Store.update('orders', orderId, {
        item,
        sku: document.getElementById('eord-sku').value.trim() || null,
        supplier: document.getElementById('eord-supplier').value || null,
        unit: document.getElementById('eord-unit').value || 'un',
        quantity: qty,
        delivered: Math.min(qty, parseFloat(document.getElementById('eord-delivered').value) || 0),
        unitValue: parseFloat(document.getElementById('eord-unit-value').value) || 0,
        expectedDate: document.getElementById('eord-expected').value || null,
        notes: document.getElementById('eord-notes').value
      });
      close();
      Toast.success('Pedido atualizado!');
      openProjectDetail(projectId);
      showProjectTab('orders', projectId);
    });
  }, 50);
}

function deleteOrder(orderId, projectId) {
  confirmDialog({
    title: 'Excluir Pedido',
    message: 'Deseja excluir este pedido permanentemente?',
    confirmText: 'Excluir',
    type: 'danger',
    onConfirm: () => {
      Store.remove('orders', orderId);
      Toast.success('Pedido excluído!');
      openProjectDetail(projectId);
      showProjectTab('orders', projectId);
    }
  });
}

// === SERVIÇOS DA OBRA ===
function openNewProjectServiceModal(projectId) {
  const { close } = Modal.create({
    title: 'Novo Serviço',
    size: 'modal-sm',
    body: `
      <div class="form-group">
        <label class="form-label">Nome do Serviço *</label>
        <input class="form-control" id="ps-name" placeholder="Ex: Terraplanagem">
      </div>
      <div class="form-group">
        <label class="form-label">Valor Orçado (R$)</label>
        <input class="form-control" id="ps-value" type="number" placeholder="0">
      </div>
    `,
    footer: `
      <button class="btn btn-outline" id="modal-cancel">Cancelar</button>
      <button class="btn btn-primary" id="modal-save">Salvar</button>
    `
  });

  setTimeout(() => {
    document.getElementById('modal-cancel')?.addEventListener('click', close);
    document.getElementById('modal-save')?.addEventListener('click', () => {
      const name = document.getElementById('ps-name').value.trim();
      if (!name) { Toast.error('Campo obrigatório', 'Informe o nome do serviço.'); return; }
      Store.add('project_services', {
        projectId,
        name,
        budgetedValue: parseFloat(document.getElementById('ps-value').value) || 0
      });
      close();
      Toast.success('Serviço adicionado!');
      openProjectDetail(projectId);
      showProjectTab('services', projectId);
    });
  }, 50);
}

function deleteProjectService(serviceId, projectId) {
  confirmDialog({
    title: 'Excluir Serviço',
    message: 'Excluir este serviço? O histórico de medições vinculado a ele também será perdido.',
    confirmText: 'Excluir',
    type: 'danger',
    onConfirm: () => {
      Store.remove('project_services', serviceId);
      Toast.success('Serviço excluído!');
      openProjectDetail(projectId);
      showProjectTab('services', projectId);
    }
  });
}
