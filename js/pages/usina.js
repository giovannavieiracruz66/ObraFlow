// ==========================================
// USINA DE ASFALTO
// Entrada de insumos (com ticket de balança) → produção lançada pelo
// operador (consumo real de cada insumo) → estoque → expedição para as obras.
// O traço cadastrado gera o consumo esperado; a diferença para o real é a perda.
// ==========================================

let usinaTab = 'painel';

const USINA_UNITS = ['t', 'kg', 'L', 'm³'];
const USINA_SHIFTS = ['Manhã', 'Tarde', 'Noite'];

// ---------- helpers ----------
function _uEsc(v) { return typeof _gsEscape === 'function' ? _gsEscape(v) : String(v ?? ''); }
function _uNum(v, d = 2) { return (Number(v) || 0).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }); }
function _uToday() { return new Date().toISOString().slice(0, 10); }
function _uCanManage() { return ['admin', 'gestor'].includes(Store.getRole()); }
function _uCanLaunch() { return ['admin', 'gestor', 'usina'].includes(Store.getRole()); }

function _uInsumo(id) { return Store.getById('usina_insumos', id); }
function _uInsumoName(id) { return _uInsumo(id)?.name || 'Insumo removido'; }
function _uInsumoUnit(id) { return _uInsumo(id)?.unit || ''; }

// Estoque de insumo = entradas − consumo real das produções
function usinaEstoqueInsumo(id) {
  const ent = Store.getList('usina_entradas').filter(e => e.insumoId === id).reduce((s, e) => s + (Number(e.quantity) || 0), 0);
  const cons = Store.getList('usina_producoes').reduce((s, p) =>
    s + (p.consumo || []).filter(c => c.insumoId === id).reduce((a, c) => a + (Number(c.real) || 0), 0), 0);
  return ent - cons;
}

// Estoque de produto acabado = produzido − expedido
function usinaEstoqueProduto(name) {
  const prod = Store.getList('usina_producoes').filter(p => p.productName === name).reduce((s, p) => s + (Number(p.tons) || 0), 0);
  const exp = Store.getList('usina_expedicoes').filter(e => e.productName === name).reduce((s, e) => s + (Number(e.tons) || 0), 0);
  return prod - exp;
}

// Desvio de uma produção (ou de várias): (real − esperado) ÷ esperado
function usinaDesvio(producoes, insumoId = null) {
  let esp = 0, real = 0;
  producoes.forEach(p => (p.consumo || []).forEach(c => {
    if (insumoId && c.insumoId !== insumoId) return;
    esp += Number(c.esperado) || 0;
    real += Number(c.real) || 0;
  }));
  return { esperado: esp, real, diff: real - esp, pct: esp > 0 ? ((real - esp) / esp) * 100 : 0 };
}

function _uPctBadge(pct) {
  const abs = Math.abs(pct);
  const color = abs <= 2 ? 'var(--success)' : abs <= 5 ? 'var(--warning)' : 'var(--danger)';
  const sign = pct > 0 ? '+' : '';
  return `<span style="font-weight:700;color:${color};">${sign}${_uNum(pct, 1)}%</span>`;
}

function _uProductNames() {
  const set = new Set(Store.getList('usina_tracos').map(t => t.productName).filter(Boolean));
  Store.getList('usina_producoes').forEach(p => p.productName && set.add(p.productName));
  return [...set].sort();
}

// ==========================================
// PÁGINA
// ==========================================
function renderUsina() {
  const content = document.getElementById('page-content');
  const tabs = [
    ['painel', 'Painel'],
    ['producao', 'Produção'],
    ['entradas', 'Entrada de insumos'],
    ['expedicao', 'Expedição'],
    ...(_uCanManage() || Store.getRole() === 'diretoria' ? [['cadastros', 'Insumos e traços']] : [])
  ];
  if (!tabs.some(([k]) => k === usinaTab)) usinaTab = 'painel';

  content.innerHTML = `
    <div class="page-header">
      <div class="page-header-left">
        <h1>Usina de Asfalto</h1>
        <p>Insumos que chegam, asfalto produzido e o que saiu para cada obra, com o consumo real de cada produção</p>
      </div>
      <div class="page-header-actions">
        ${_uCanLaunch() ? `
        <button class="btn btn-outline" onclick="openUsinaEntradaModal()">+ Entrada de insumo</button>
        <button class="btn btn-primary" onclick="openUsinaProducaoModal()">+ Lançar produção</button>` : ''}
      </div>
    </div>
    <div class="tabs" id="usina-tabs" style="margin-bottom:20px;">
      ${tabs.map(([k, l]) => `<button class="tab ${usinaTab === k ? 'active' : ''}" onclick="usinaTab='${k}';renderUsina()">${l}</button>`).join('')}
    </div>
    <div id="usina-content"></div>
  `;
  const fn = { painel: _usinaPainel, producao: _usinaProducaoList, entradas: _usinaEntradasList, expedicao: _usinaExpedicaoList, cadastros: _usinaCadastros }[usinaTab];
  document.getElementById('usina-content').innerHTML = fn();
}

// ---------- Painel ----------
function _usinaPainel() {
  // Janela móvel de 30 dias: no começo do mês o painel não fica vazio
  const since = new Date(); since.setDate(since.getDate() - 30);
  const from = since.toISOString().slice(0, 10);
  const prods = Store.getList('usina_producoes');
  const prodMes = prods.filter(p => String(p.date) >= from);
  const tonsMes = prodMes.reduce((s, p) => s + (Number(p.tons) || 0), 0);
  const expMes = Store.getList('usina_expedicoes').filter(e => String(e.date) >= from).reduce((s, e) => s + (Number(e.tons) || 0), 0);
  const desvMes = usinaDesvio(prodMes);
  const insumos = Store.getList('usina_insumos');

  if (!insumos.length && !prods.length) {
    return `
      <div class="empty-state">
        <h3>Usina ainda não configurada</h3>
        <p>Cadastre os insumos (CAP, brita, pedrisco…) e o traço de cada produto. Depois disso o operador já consegue lançar a produção.</p>
        ${_uCanManage() ? `<button class="btn btn-primary" onclick="usinaTab='cadastros';renderUsina()">Cadastrar insumos e traços</button>` : ''}
      </div>`;
  }

  const kpi = (label, value, sub, color) => `
    <div class="card" style="padding:18px 20px;border-top:3px solid ${color};">
      <div style="font-size:12px;color:var(--text-muted);text-transform:uppercase;letter-spacing:.05em;font-weight:600;">${label}</div>
      <div style="font-size:26px;font-weight:800;margin:6px 0 2px;color:var(--text);white-space:nowrap;">${value}</div>
      <div style="font-size:12px;color:var(--text-muted);">${sub}</div>
    </div>`;

  const perInsumo = insumos.map(i => ({ i, d: usinaDesvio(prodMes, i.id), est: usinaEstoqueInsumo(i.id) }));
  const worst = perInsumo.filter(x => x.d.esperado > 0).sort((a, b) => b.d.pct - a.d.pct)[0];

  return `
    <div class="usina-kpis" style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:20px;">
      ${kpi('Produzido em 30 dias', `${_uNum(tonsMes, 1)} t`, `${prodMes.length} produç${prodMes.length === 1 ? 'ão' : 'ões'} lançada${prodMes.length === 1 ? '' : 's'}`, 'var(--primary-600)')}
      ${kpi('Expedido em 30 dias', `${_uNum(expMes, 1)} t`, 'saiu para as obras', 'var(--accent)')}
      ${kpi('Desvio de consumo', desvMes.esperado ? `${desvMes.pct > 0 ? '+' : ''}${_uNum(desvMes.pct, 1)}%` : '—', 'real comparado ao traço', Math.abs(desvMes.pct) <= 2 ? 'var(--success)' : Math.abs(desvMes.pct) <= 5 ? 'var(--warning)' : 'var(--danger)')}
      ${kpi('Maior perda', worst && worst.d.pct > 0 ? _uEsc(worst.i.name) : '—', worst && worst.d.pct > 0 ? `+${_uNum(worst.d.diff, 2)} ${_uEsc(worst.i.unit)} acima do traço` : 'nenhum insumo acima do traço', 'var(--danger)')}
    </div>

    <div class="usina-row" style="display:grid;grid-template-columns:1.3fr 1fr;gap:20px;">
      <div class="card">
        <div class="card-header"><div class="card-title">Consumo real × traço (30 dias)</div></div>
        <div class="table-wrapper">
          <table>
            <thead><tr><th>INSUMO</th><th style="text-align:right;">ESPERADO</th><th style="text-align:right;">REAL</th><th style="text-align:right;">DIFERENÇA</th><th style="text-align:right;">DESVIO</th></tr></thead>
            <tbody>
              ${perInsumo.filter(x => x.d.esperado > 0).map(x => `
                <tr>
                  <td class="td-main">${_uEsc(x.i.name)}</td>
                  <td style="text-align:right;">${_uNum(x.d.esperado)} ${_uEsc(x.i.unit)}</td>
                  <td style="text-align:right;">${_uNum(x.d.real)} ${_uEsc(x.i.unit)}</td>
                  <td style="text-align:right;">${x.d.diff > 0 ? '+' : ''}${_uNum(x.d.diff)} ${_uEsc(x.i.unit)}</td>
                  <td style="text-align:right;">${_uPctBadge(x.d.pct)}</td>
                </tr>`).join('') || `<tr><td colspan="5" class="td-muted" style="text-align:center;padding:24px;">Nenhuma produção nos últimos 30 dias.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><div class="card-title">Estoque agora</div></div>
        <div style="padding:4px 20px 16px;">
          ${perInsumo.map(x => {
            const low = x.i.minStock && x.est <= Number(x.i.minStock);
            return `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid var(--border);">
              <div><div style="font-weight:600;font-size:14px;">${_uEsc(x.i.name)}</div>
              ${low ? `<div style="font-size:12px;color:var(--danger);font-weight:600;">Abaixo do mínimo (${_uNum(x.i.minStock, 1)} ${_uEsc(x.i.unit)})</div>` : ''}</div>
              <div style="font-weight:800;font-size:15px;color:${x.est < 0 || low ? 'var(--danger)' : 'var(--text)'};white-space:nowrap;">${_uNum(x.est, 2)} ${_uEsc(x.i.unit)}</div>
            </div>`;
          }).join('')}
          ${_uProductNames().map(n => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid var(--border);">
              <div style="font-weight:600;font-size:14px;">${_uEsc(n)} <span class="badge badge-blue" style="margin-left:6px;">produto</span></div>
              <div style="font-weight:800;font-size:15px;white-space:nowrap;">${_uNum(usinaEstoqueProduto(n), 1)} t</div>
            </div>`).join('')}
        </div>
      </div>
    </div>
  `;
}

// ---------- Produção ----------
function _usinaProducaoList() {
  const list = [...Store.getList('usina_producoes')].sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  if (!list.length) return `<div class="empty-state"><h3>Nenhuma produção lançada</h3><p>Cada produção registra quanto asfalto saiu e quanto de cada insumo foi usado.</p>${_uCanLaunch() ? `<button class="btn btn-primary" onclick="openUsinaProducaoModal()">Lançar produção</button>` : ''}</div>`;
  return `
    <div class="card"><div class="table-wrapper"><table>
      <thead><tr><th>DATA</th><th>PRODUTO</th><th style="text-align:right;">PRODUZIDO</th><th>CONSUMO REAL</th><th style="text-align:right;">DESVIO</th><th>OPERADOR</th>${_uCanManage() ? '<th></th>' : ''}</tr></thead>
      <tbody>
        ${list.map(p => {
          const d = usinaDesvio([p]);
          return `<tr>
            <td><div class="td-main">${fmt.date(p.date)}</div><div class="td-muted">${_uEsc(p.shift || '')}</div></td>
            <td class="td-main">${_uEsc(p.productName)}</td>
            <td style="text-align:right;font-weight:700;white-space:nowrap;">${_uNum(p.tons, 1)} t</td>
            <td style="font-size:12px;line-height:1.5;">${(p.consumo || []).map(c => `${_uEsc(_uInsumoName(c.insumoId))}: <b>${_uNum(c.real)}</b> ${_uEsc(_uInsumoUnit(c.insumoId))}`).join('<br>')}</td>
            <td style="text-align:right;">${_uPctBadge(d.pct)}</td>
            <td>${_uEsc(p.operatorName || '—')}</td>
            ${_uCanManage() ? `<td><button class="btn btn-sm btn-ghost" style="color:var(--danger);" title="Excluir" onclick="deleteUsinaRegistro('usina_producoes','${p.id}')">✕</button></td>` : ''}
          </tr>`;
        }).join('')}
      </tbody>
    </table></div></div>`;
}

function openUsinaProducaoModal() {
  const tracos = Store.getList('usina_tracos').filter(t => t.active !== false);
  if (!tracos.length) {
    Toast.warning('Cadastre um traço primeiro', 'Sem traço o sistema não sabe quais insumos o produto usa.');
    if (_uCanManage()) { usinaTab = 'cadastros'; renderUsina(); }
    return;
  }
  const meta = Store.getRoleMeta();
  const { close } = Modal.create({
    title: 'Lançar produção',
    size: 'modal-lg',
    body: `
      <div class="form-grid">
        <div class="form-group"><label class="form-label">Data *</label><input class="form-control" type="date" id="up-date" value="${_uToday()}"></div>
        <div class="form-group"><label class="form-label">Turno</label><select class="form-control" id="up-shift">${USINA_SHIFTS.map(s => `<option>${s}</option>`).join('')}</select></div>
        <div class="form-group"><label class="form-label">Produto *</label><select class="form-control" id="up-traco">${tracos.map(t => `<option value="${t.id}">${_uEsc(t.productName)}</option>`).join('')}</select></div>
        <div class="form-group"><label class="form-label">Asfalto produzido (t) *</label><input class="form-control" type="number" step="0.01" min="0" id="up-tons" placeholder="Ex: 120"></div>
      </div>
      <div style="margin:18px 0 8px;font-weight:700;font-size:14px;">Quanto foi usado de cada insumo</div>
      <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">O esperado vem do traço. Informe o que realmente foi usado.</div>
      <div class="table-wrapper"><table>
        <thead><tr><th>INSUMO</th><th style="text-align:right;">ESPERADO</th><th style="width:160px;min-width:110px;">USADO *</th><th style="text-align:right;">DESVIO</th></tr></thead>
        <tbody id="up-rows"></tbody>
      </table></div>
      <div class="form-group" style="margin-top:14px;"><label class="form-label">Operador</label><input class="form-control" id="up-operator" value="${_uEsc(meta.name || '')}"></div>
      <div class="form-group"><label class="form-label">Observações</label><textarea class="form-control" id="up-notes" rows="2" placeholder="Parada de máquina, troca de silo, chuva…"></textarea></div>
    `,
    footer: `<button class="btn btn-outline" id="modal-cancel">Cancelar</button><button class="btn btn-primary" id="modal-save">Salvar produção</button>`
  });

  const renderRows = () => {
    const t = Store.getById('usina_tracos', document.getElementById('up-traco').value);
    const tons = Number(document.getElementById('up-tons').value) || 0;
    const prev = {};
    document.querySelectorAll('#up-rows [data-ins]').forEach(i => prev[i.dataset.ins] = i.value);
    document.getElementById('up-rows').innerHTML = (t?.items || []).map(it => {
      const esp = (Number(it.perTon) || 0) * tons;
      return `<tr>
        <td class="td-main">${_uEsc(_uInsumoName(it.insumoId))}</td>
        <td style="text-align:right;white-space:nowrap;" data-esp="${it.insumoId}" data-val="${esp}">${_uNum(esp)} ${_uEsc(_uInsumoUnit(it.insumoId))}</td>
        <td><input class="form-control" style="min-width:96px;" type="number" step="0.001" min="0" inputmode="decimal" data-ins="${it.insumoId}" value="${prev[it.insumoId] ?? ''}" placeholder="${_uNum(esp)}"></td>
        <td style="text-align:right;" data-dev="${it.insumoId}">—</td>
      </tr>`;
    }).join('');
    document.querySelectorAll('#up-rows [data-ins]').forEach(i => i.addEventListener('input', updateDev));
    updateDev();
  };
  const updateDev = () => {
    document.querySelectorAll('#up-rows [data-ins]').forEach(i => {
      const esp = Number(document.querySelector(`[data-esp="${i.dataset.ins}"]`).dataset.val) || 0;
      const cell = document.querySelector(`[data-dev="${i.dataset.ins}"]`);
      cell.innerHTML = i.value !== '' && esp > 0 ? _uPctBadge(((Number(i.value) - esp) / esp) * 100) : '—';
    });
  };

  setTimeout(() => {
    document.getElementById('up-traco').addEventListener('change', renderRows);
    document.getElementById('up-tons').addEventListener('input', renderRows);
    renderRows();
    document.getElementById('up-tons').focus();
    document.getElementById('modal-cancel').addEventListener('click', close);
    document.getElementById('modal-save').addEventListener('click', () => {
      const t = Store.getById('usina_tracos', document.getElementById('up-traco').value);
      const tons = Number(document.getElementById('up-tons').value);
      if (!tons || tons <= 0) { Toast.error('Informe a produção', 'Quantas toneladas de asfalto foram produzidas?'); return; }
      const consumo = [];
      let missing = false;
      document.querySelectorAll('#up-rows [data-ins]').forEach(i => {
        if (i.value === '') missing = true;
        consumo.push({ insumoId: i.dataset.ins, esperado: Number(document.querySelector(`[data-esp="${i.dataset.ins}"]`).dataset.val) || 0, real: Number(i.value) || 0 });
      });
      if (missing) { Toast.error('Falta informar o consumo', 'Preencha quanto foi usado de cada insumo, mesmo que seja igual ao esperado.'); return; }
      Store.add('usina_producoes', {
        date: document.getElementById('up-date').value || _uToday(),
        shift: document.getElementById('up-shift').value,
        tracoId: t.id,
        productName: t.productName,
        tons,
        consumo,
        operatorName: document.getElementById('up-operator').value.trim(),
        notes: document.getElementById('up-notes').value.trim()
      });
      close();
      const d = usinaDesvio([{ consumo }]);
      if (d.pct > 5) Toast.warning('Produção salva com consumo acima do traço', `Desvio de +${_uNum(d.pct, 1)}%. Vale conferir com a equipe da usina.`);
      else Toast.success('Produção salva!', `${_uNum(tons, 1)} t de ${t.productName}. Estoque atualizado.`);
      const low = Store.getList('usina_insumos').filter(i => usinaEstoqueInsumo(i.id) < 0);
      if (low.length) Toast.warning('Estoque negativo', `${low.map(i => i.name).join(', ')}: falta lançar alguma entrada de insumo.`);
      usinaTab = 'producao';
      renderUsina();
    });
  }, 0);
}

// ---------- Entradas ----------
function _usinaEntradasList() {
  const list = [...Store.getList('usina_entradas')].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  if (!list.length) return `<div class="empty-state"><h3>Nenhuma entrada de insumo</h3><p>Registre cada carga que chega na usina, com o ticket da balança.</p>${_uCanLaunch() ? `<button class="btn btn-primary" onclick="openUsinaEntradaModal()">Registrar entrada</button>` : ''}</div>`;
  return `
    <div class="card"><div class="table-wrapper"><table>
      <thead><tr><th>DATA</th><th>INSUMO</th><th style="text-align:right;">QUANTIDADE</th><th>FORNECEDOR</th><th>NF / TICKET</th>${_uCanManage() ? '<th></th>' : ''}</tr></thead>
      <tbody>${list.map(e => `<tr>
        <td>${fmt.date(e.date)}</td>
        <td class="td-main">${_uEsc(_uInsumoName(e.insumoId))}</td>
        <td style="text-align:right;font-weight:700;white-space:nowrap;">${_uNum(e.quantity)} ${_uEsc(_uInsumoUnit(e.insumoId))}</td>
        <td>${_uEsc(e.supplierName || '—')}</td>
        <td class="td-muted">${[e.invoice ? 'NF ' + _uEsc(e.invoice) : '', e.ticket ? 'Ticket ' + _uEsc(e.ticket) : ''].filter(Boolean).join(' · ') || '—'}</td>
        ${_uCanManage() ? `<td><button class="btn btn-sm btn-ghost" style="color:var(--danger);" title="Excluir" onclick="deleteUsinaRegistro('usina_entradas','${e.id}')">✕</button></td>` : ''}
      </tr>`).join('')}</tbody>
    </table></div></div>`;
}

function openUsinaEntradaModal() {
  const insumos = Store.getList('usina_insumos');
  if (!insumos.length) { Toast.warning('Cadastre os insumos primeiro', 'Ex: CAP 50/70, Brita 1, Pedrisco.'); if (_uCanManage()) { usinaTab = 'cadastros'; renderUsina(); } return; }
  const { close } = Modal.create({
    title: 'Entrada de insumo na usina',
    body: `
      <div class="form-grid">
        <div class="form-group"><label class="form-label">Data *</label><input class="form-control" type="date" id="ue-date" value="${_uToday()}"></div>
        <div class="form-group"><label class="form-label">Insumo *</label><select class="form-control" id="ue-insumo">${insumos.map(i => `<option value="${i.id}">${_uEsc(i.name)} (${_uEsc(i.unit)})</option>`).join('')}</select></div>
        <div class="form-group"><label class="form-label">Quantidade (peso da balança) *</label><input class="form-control" type="number" step="0.001" min="0" id="ue-qty"></div>
        <div class="form-group"><label class="form-label">Fornecedor</label><input class="form-control" id="ue-supplier" list="ue-suppliers"><datalist id="ue-suppliers">${Store.getList('suppliers').map(s => `<option value="${_uEsc(s.name)}">`).join('')}</datalist></div>
        <div class="form-group"><label class="form-label">Nota fiscal</label><input class="form-control" id="ue-invoice"></div>
        <div class="form-group"><label class="form-label">Ticket da balança</label><input class="form-control" id="ue-ticket"></div>
      </div>
      <div class="form-group"><label class="form-label">Observações</label><input class="form-control" id="ue-notes" placeholder="Placa do caminhão, motorista…"></div>
    `,
    footer: `<button class="btn btn-outline" id="modal-cancel">Cancelar</button><button class="btn btn-primary" id="modal-save">Dar entrada</button>`
  });
  setTimeout(() => {
    document.getElementById('ue-qty').focus();
    document.getElementById('modal-cancel').addEventListener('click', close);
    document.getElementById('modal-save').addEventListener('click', () => {
      const qty = Number(document.getElementById('ue-qty').value);
      if (!qty || qty <= 0) { Toast.error('Informe a quantidade'); return; }
      const insumoId = document.getElementById('ue-insumo').value;
      Store.add('usina_entradas', {
        date: document.getElementById('ue-date').value || _uToday(),
        insumoId, quantity: qty,
        supplierName: document.getElementById('ue-supplier').value.trim(),
        invoice: document.getElementById('ue-invoice').value.trim(),
        ticket: document.getElementById('ue-ticket').value.trim(),
        notes: document.getElementById('ue-notes').value.trim()
      });
      close();
      Toast.success('Entrada registrada!', `${_uInsumoName(insumoId)}: estoque agora ${_uNum(usinaEstoqueInsumo(insumoId))} ${_uInsumoUnit(insumoId)}.`);
      usinaTab = 'entradas';
      renderUsina();
    });
  }, 0);
}

// ---------- Expedição ----------
function _usinaExpedicaoList() {
  const list = [...Store.getList('usina_expedicoes')].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const projName = id => Store.getById('projects', id)?.name || '—';
  const btn = _uCanLaunch() ? `<button class="btn btn-primary" onclick="openUsinaExpedicaoModal()">+ Registrar carga</button>` : '';
  if (!list.length) return `<div class="empty-state"><h3>Nenhuma carga expedida</h3><p>Registre cada caminhão que sai da usina e para qual obra vai.</p>${btn}</div>`;
  const porObra = {};
  list.forEach(e => { porObra[e.projectId] = (porObra[e.projectId] || 0) + (Number(e.tons) || 0); });
  return `
    <div style="display:flex;justify-content:flex-end;margin-bottom:12px;">${btn}</div>
    <div class="card" style="margin-bottom:20px;"><div class="card-header"><div class="card-title">Total enviado por obra</div></div>
      <div style="padding:4px 20px 14px;">${Object.entries(porObra).sort((a, b) => b[1] - a[1]).map(([pid, t]) => `
        <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border);"><span style="font-weight:600;">${_uEsc(projName(pid))}</span><b style="white-space:nowrap;">${_uNum(t, 1)} t</b></div>`).join('')}</div>
    </div>
    <div class="card"><div class="table-wrapper"><table>
      <thead><tr><th>DATA</th><th>PRODUTO</th><th>OBRA</th><th style="text-align:right;">PESO</th><th>TICKET / PLACA</th>${_uCanManage() ? '<th></th>' : ''}</tr></thead>
      <tbody>${list.map(e => `<tr>
        <td>${fmt.date(e.date)}</td>
        <td class="td-main">${_uEsc(e.productName)}</td>
        <td>${_uEsc(projName(e.projectId))}</td>
        <td style="text-align:right;font-weight:700;white-space:nowrap;">${_uNum(e.tons, 2)} t</td>
        <td class="td-muted">${[e.ticket ? 'Ticket ' + _uEsc(e.ticket) : '', _uEsc(e.plate || '')].filter(Boolean).join(' · ') || '—'}</td>
        ${_uCanManage() ? `<td><button class="btn btn-sm btn-ghost" style="color:var(--danger);" title="Excluir" onclick="deleteUsinaRegistro('usina_expedicoes','${e.id}')">✕</button></td>` : ''}
      </tr>`).join('')}</tbody>
    </table></div></div>`;
}

function openUsinaExpedicaoModal() {
  // Produto com mais estoque vem primeiro (é o que normalmente está saindo)
  const products = _uProductNames().sort((a, b) => usinaEstoqueProduto(b) - usinaEstoqueProduto(a));
  if (!products.length) { Toast.warning('Nenhum produto cadastrado', 'Cadastre um traço primeiro.'); return; }
  const projects = Store.getList('projects').filter(p => !['concluida', 'cancelada'].includes(p.status));
  const { close } = Modal.create({
    title: 'Registrar carga expedida',
    body: `
      <div class="form-grid">
        <div class="form-group"><label class="form-label">Data *</label><input class="form-control" type="date" id="ux-date" value="${_uToday()}"></div>
        <div class="form-group"><label class="form-label">Produto *</label><select class="form-control" id="ux-product">${products.map(n => `<option>${_uEsc(n)}</option>`).join('')}</select></div>
        <div class="form-group"><label class="form-label">Obra de destino *</label><select class="form-control" id="ux-project"><option value="">Selecione…</option>${projects.map(p => `<option value="${p.id}">${_uEsc(p.name)}</option>`).join('')}</select></div>
        <div class="form-group"><label class="form-label">Peso líquido (t) *</label><input class="form-control" type="number" step="0.01" min="0" id="ux-tons"></div>
        <div class="form-group"><label class="form-label">Ticket da balança</label><input class="form-control" id="ux-ticket"></div>
        <div class="form-group"><label class="form-label">Placa</label><input class="form-control" id="ux-plate" placeholder="ABC1D23"></div>
      </div>
      <div id="ux-stock" style="font-size:13px;color:var(--text-muted);"></div>
    `,
    footer: `<button class="btn btn-outline" id="modal-cancel">Cancelar</button><button class="btn btn-primary" id="modal-save">Registrar saída</button>`
  });
  const showStock = () => { const n = document.getElementById('ux-product').value; document.getElementById('ux-stock').innerHTML = `Em estoque: <b>${_uNum(usinaEstoqueProduto(n), 1)} t</b> de ${_uEsc(n)}`; };
  setTimeout(() => {
    showStock();
    document.getElementById('ux-product').addEventListener('change', showStock);
    document.getElementById('modal-cancel').addEventListener('click', close);
    document.getElementById('modal-save').addEventListener('click', () => {
      const tons = Number(document.getElementById('ux-tons').value);
      const projectId = document.getElementById('ux-project').value;
      if (!projectId) { Toast.error('Escolha a obra de destino'); return; }
      if (!tons || tons <= 0) { Toast.error('Informe o peso da carga'); return; }
      const productName = document.getElementById('ux-product').value;
      Store.add('usina_expedicoes', {
        date: document.getElementById('ux-date').value || _uToday(),
        productName, projectId, tons,
        ticket: document.getElementById('ux-ticket').value.trim(),
        plate: document.getElementById('ux-plate').value.trim().toUpperCase()
      });
      close();
      const est = usinaEstoqueProduto(productName);
      if (est < 0) Toast.warning('Carga registrada, mas o estoque ficou negativo', 'Falta lançar alguma produção.');
      else Toast.success('Carga registrada!', `Restam ${_uNum(est, 1)} t de ${productName} na usina.`);
      usinaTab = 'expedicao';
      renderUsina();
    });
  }, 0);
}

// ---------- Cadastros ----------
function _usinaCadastros() {
  const insumos = Store.getList('usina_insumos');
  const tracos = Store.getList('usina_tracos');
  const m = _uCanManage();
  return `
    <div class="usina-row" style="display:grid;grid-template-columns:1fr 1fr;gap:20px;">
      <div class="card">
        <div class="card-header" style="display:flex;justify-content:space-between;align-items:center;"><div class="card-title">Insumos</div>${m ? `<button class="btn btn-sm btn-primary" onclick="openUsinaInsumoModal()">+ Insumo</button>` : ''}</div>
        <div class="table-wrapper"><table>
          <thead><tr><th>INSUMO</th><th>UNIDADE</th><th style="text-align:right;">ESTOQUE MÍNIMO</th>${m ? '<th></th>' : ''}</tr></thead>
          <tbody>${insumos.map(i => `<tr>
            <td class="td-main">${_uEsc(i.name)}</td><td>${_uEsc(i.unit)}</td>
            <td style="text-align:right;">${i.minStock ? _uNum(i.minStock, 1) + ' ' + _uEsc(i.unit) : '—'}</td>
            ${m ? `<td style="white-space:nowrap;"><button class="btn btn-sm btn-outline" onclick="openUsinaInsumoModal('${i.id}')">Editar</button> <button class="btn btn-sm btn-ghost" style="color:var(--danger);" onclick="deleteUsinaRegistro('usina_insumos','${i.id}')">✕</button></td>` : ''}
          </tr>`).join('') || `<tr><td colspan="4" class="td-muted" style="text-align:center;padding:20px;">Nenhum insumo cadastrado.</td></tr>`}</tbody>
        </table></div>
      </div>
      <div class="card">
        <div class="card-header" style="display:flex;justify-content:space-between;align-items:center;"><div class="card-title">Traços (consumo por tonelada)</div>${m ? `<button class="btn btn-sm btn-primary" onclick="openUsinaTracoModal()">+ Traço</button>` : ''}</div>
        <div style="padding:4px 20px 16px;">
          ${tracos.map(t => `
            <div style="padding:12px 0;border-bottom:1px solid var(--border);">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <div style="font-weight:700;">${_uEsc(t.productName)} ${t.active === false ? '<span class="badge badge-gray">inativo</span>' : ''}</div>
                ${m ? `<div style="white-space:nowrap;"><button class="btn btn-sm btn-outline" onclick="openUsinaTracoModal('${t.id}')">Editar</button> <button class="btn btn-sm btn-ghost" style="color:var(--danger);" onclick="deleteUsinaRegistro('usina_tracos','${t.id}')">✕</button></div>` : ''}
              </div>
              <div style="font-size:13px;color:var(--text-muted);margin-top:4px;">${(t.items || []).map(it => `${_uEsc(_uInsumoName(it.insumoId))}: ${_uNum(it.perTon, 4)} ${_uEsc(_uInsumoUnit(it.insumoId))}/t`).join(' · ')}</div>
            </div>`).join('') || `<p class="td-muted" style="padding:16px 0;">Nenhum traço cadastrado.</p>`}
        </div>
      </div>
    </div>`;
}

function openUsinaInsumoModal(id = null) {
  const i = id ? Store.getById('usina_insumos', id) : {};
  const { close } = Modal.create({
    title: id ? 'Editar insumo' : 'Novo insumo',
    body: `
      <div class="form-group"><label class="form-label">Nome *</label><input class="form-control" id="ui-name" value="${_uEsc(i.name || '')}" placeholder="Ex: CAP 50/70"></div>
      <div class="form-grid">
        <div class="form-group"><label class="form-label">Unidade</label><select class="form-control" id="ui-unit">${USINA_UNITS.map(u => `<option ${i.unit === u ? 'selected' : ''}>${u}</option>`).join('')}</select></div>
        <div class="form-group"><label class="form-label">Estoque mínimo (alerta)</label><input class="form-control" type="number" step="0.01" min="0" id="ui-min" value="${i.minStock ?? ''}"></div>
      </div>`,
    footer: `<button class="btn btn-outline" id="modal-cancel">Cancelar</button><button class="btn btn-primary" id="modal-save">Salvar</button>`
  });
  setTimeout(() => {
    document.getElementById('ui-name').focus();
    document.getElementById('modal-cancel').addEventListener('click', close);
    document.getElementById('modal-save').addEventListener('click', () => {
      const data = { name: document.getElementById('ui-name').value.trim(), unit: document.getElementById('ui-unit').value, minStock: Number(document.getElementById('ui-min').value) || 0 };
      if (!data.name) { Toast.error('Informe o nome do insumo'); return; }
      id ? Store.update('usina_insumos', id, data) : Store.add('usina_insumos', data);
      close(); Toast.success('Insumo salvo!'); renderUsina();
    });
  }, 0);
}

function openUsinaTracoModal(id = null) {
  const insumos = Store.getList('usina_insumos');
  if (!insumos.length) { Toast.warning('Cadastre os insumos primeiro'); return; }
  const t = id ? Store.getById('usina_tracos', id) : { items: [], active: true };
  const per = {}; (t.items || []).forEach(it => per[it.insumoId] = it.perTon);
  const { close } = Modal.create({
    title: id ? 'Editar traço' : 'Novo traço',
    body: `
      <div class="form-grid">
        <div class="form-group"><label class="form-label">Produto *</label><input class="form-control" id="ut-name" value="${_uEsc(t.productName || '')}" placeholder="Ex: CBUQ Faixa C"></div>
        <div class="form-group"><label class="form-label">Situação</label><select class="form-control" id="ut-active"><option value="1" ${t.active !== false ? 'selected' : ''}>Ativo</option><option value="0" ${t.active === false ? 'selected' : ''}>Inativo</option></select></div>
      </div>
      <div style="font-weight:700;margin:12px 0 4px;">Consumo de cada insumo por tonelada de asfalto</div>
      <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">Deixe em branco o que esse produto não usa. Ex: 5,5% de CAP = 0,055 t por tonelada.</div>
      ${insumos.map(i => `
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;">
          <div style="flex:1;font-weight:600;">${_uEsc(i.name)}</div>
          <input class="form-control" style="width:140px;" type="number" step="0.0001" min="0" data-tr="${i.id}" value="${per[i.id] ?? ''}">
          <div style="width:44px;color:var(--text-muted);font-size:13px;">${_uEsc(i.unit)}/t</div>
        </div>`).join('')}
    `,
    footer: `<button class="btn btn-outline" id="modal-cancel">Cancelar</button><button class="btn btn-primary" id="modal-save">Salvar traço</button>`
  });
  setTimeout(() => {
    document.getElementById('modal-cancel').addEventListener('click', close);
    document.getElementById('modal-save').addEventListener('click', () => {
      const productName = document.getElementById('ut-name').value.trim();
      const items = [...document.querySelectorAll('[data-tr]')].filter(i => Number(i.value) > 0).map(i => ({ insumoId: i.dataset.tr, perTon: Number(i.value) }));
      if (!productName) { Toast.error('Informe o nome do produto'); return; }
      if (!items.length) { Toast.error('Informe o consumo de pelo menos um insumo'); return; }
      const data = { productName, items, active: document.getElementById('ut-active').value === '1' };
      id ? Store.update('usina_tracos', id, data) : Store.add('usina_tracos', data);
      close(); Toast.success('Traço salvo!'); renderUsina();
    });
  }, 0);
}

function deleteUsinaRegistro(table, id) {
  const labels = { usina_producoes: 'esta produção', usina_entradas: 'esta entrada', usina_expedicoes: 'esta carga', usina_insumos: 'este insumo', usina_tracos: 'este traço' };
  if (table === 'usina_insumos' && (Store.getList('usina_entradas').some(e => e.insumoId === id) || Store.getList('usina_tracos').some(t => (t.items || []).some(i => i.insumoId === id)))) {
    Toast.warning('Insumo em uso', 'Ele aparece em entradas ou traços. Remova dos traços antes de excluir.');
    return;
  }
  confirmDialog({
    title: 'Excluir registro',
    message: `Excluir ${labels[table] || 'este registro'}? O estoque é recalculado na hora.`,
    confirmText: 'Excluir', type: 'danger',
    onConfirm: () => { Store.remove(table, id); Toast.success('Excluído'); renderUsina(); }
  });
}
