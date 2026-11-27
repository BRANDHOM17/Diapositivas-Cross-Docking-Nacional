const workbookCases = [
  {
    id:'PQ310800', timestamp:'19/11/2026 11:38:22', today:'2026-11-19', estimate:'2026-11-23',
    commitment:'2026-11-20', cityFrom:'BOGOTÁ - CUNDINAMARCA', cityTo:'BARRANQUILLA - ATLÁNTICO', cargo:[15,15,15],
    sourceNote:'BOD_TENJO · fila 319. La PQ aún no tiene bodega de despacho registrada. Barranquilla se usa como bodega de enlace para esta práctica.',
    legs:[
      {sheet:'BOD_TENJO', pq:'PQ310800', row:319, from:'BOD_TENJO', kind:'RECEPCIÓN EN BODEGA', status:'PENDIENTE RECEPCIÓN', record:{}, exerciseType:'PAQUETEO'},
      {sheet:'BOD_BARRANQUILLA', pq:'PQ310800-1', row:null, from:'BOD_TENJO', kind:'RECEPCIÓN EN BODEGA', record:null, exerciseType:'TURBO'}
    ]
  },
  {
    id:'PQ310799', timestamp:'18/11/2026 12:46:50', today:'2026-11-18', estimate:'2026-11-24',
    commitment:'2026-11-19', cityFrom:'BOGOTÁ - CUNDINAMARCA', cityTo:'VILLAVICENCIO - META', cargo:[10,10,10],
    sourceNote:'Ruta registrada en Tenjo, Neiva y Cali. En el libro hay un cruce entre la salida de Neiva y la llegada en Cali. Registro muestra esas fechas tal cual; Práctica ajusta la secuencia.',
    legs:[
      {sheet:'BOD_TENJO', pq:'PQ310799', row:318, from:'BOD_TENJO', kind:'RECOLECCIÓN', status:'ENTREGADO BODEGA ENLACE', record:{AJ:'2026-11-18', AK:15, AL:15, AM:1000, AP:1, AQ:'2026-11-20', AR:'BOD_NEIVA', AS:'TERMINAL TERMINAL', AT:'NACIONAL', AX:'CUENTA DE COBRO', BA:true}},
      {sheet:'BOD_NEIVA', pq:'PQ310799-1', row:216, from:'BOD_TENJO', kind:'RECOLECCIÓN', status:'ENTREGADO BODEGA DESTINO', record:{AJ:'2026-11-21', AK:52, AL:45, AM:46, AP:2, AQ:'2026-11-23', AR:'BOD_CALI', AS:'CONSOLIDACION DE MERCANCIA', AT:'NACIONAL', AX:'FACTURA CONTADO', BA:true}},
      {sheet:'BOD_CALI', pq:'PQ310799-2', row:433, from:'BOD_NEIVA', kind:'RECEPCIÓN EN BODEGA', status:'ENTREGADO', record:{AJ:'2026-11-22', AK:45, AL:50, AM:100, AP:0, AQ:'2026-11-22', AR:'ENTREGA_DIRECTA', AS:'TURBO', AT:'URBANO', AX:'FACTURA CREDITO', AZ:'2026-11-22', BA:true, BD:0}}
    ]
  }
];

const columnNames = {
  B:'ESTADO SEGUIMIENTO', C:'# SOLICITUD', D:'FECHA DE SOLICITUD', J:'BODEGA CONSOLIDACIÓN (ORIGEN) O RECEPCIÓN', K:'TIPO DE SOLICITUD',
  W:'FECHA COMPROMISO DE ENTREGA', Y:'CIUDAD ORIGEN', Z:'CIUDAD DESTINO', AA:'CANTIDAD DE UNIDADES', AB:'PESO KG TOTAL', AC:'KG/VOLUMEN TOTAL',
  AF:'PLACA DE RECOLECCIÓN', AG:'MANIFIESTO-CXC-SOLPER', AH:'COSTO DE RECOLECCIÓN', AI:'NOVEDAD DE RECOLECCIÓN', AJ:'FECHA LLEGA A BODEGA CROSS DOCKING',
  AK:'UNIDADES VERIFICADAS', AL:'PESO KG (VERIFICADO)', AM:'KG/VOLUMEN (VERIFICADO)', AN:'METRO CÚBICO', AO:'CAUSALES AFECTACIÓN SALIDA A DESPACHO', AP:'DÍAS EN BODEGA',
  AQ:'FECHA SALIDA DE MERCANCÍA', AR:'BODEGA DESTINO O ENTREGA DIRECTA', AS:'TIPO DE DESPACHO', AT:'MODALIDAD', AU:'ALIADO', AV:'PLACA / GUÍA',
  AW:'MANIFIESTO-CXC', AX:'FORMA DE PAGO', AY:'COSTO DE DESPACHO', AZ:'FECHA REAL DE ENTREGA', BA:'ENVIAR',
  BB:'FECHA ESTIMADA DE ENTREGA', BC:'NOVEDAD EN LA ENTREGA SI APLICA', BD:'SEMÁFORO DE RETRASO DE ENTREGA'
};
const bookViews = {
  ingreso:{label:'Ingreso',columns:'D J K W Y Z AA AB AC'},
  recepcion:{label:'Recepción y verificación',columns:'AF AG AH AI AJ AK AL AM AN AO AP'},
  despacho:{label:'Despacho',columns:'AQ AR AS AT AU AV AW AX AY AZ BA'},
  entrega:{label:'Entrega',columns:'AZ BA BB BC BD'}
};
const calendarCols = new Set(['AJ','AQ','AZ']);
const numericCols = new Set(['AH','AK','AL','AM','AY']);
const fixedCols = new Set('B C D J K W Y Z AA AB AC AN AP BB BD'.split(' '));
const dayLength = 86400000;
const dayDiff = (a,b) => Math.round((Date.parse(b)-Date.parse(a))/dayLength);
const goDays = (date,days) => new Date(Date.parse(date)+dayLength*days).toISOString().slice(0,10);
const dateLabel = v => /^\d{4}-\d{2}-\d{2}$/.test(v??'')?v.split('-').reverse().join('/'):String(v??'');
const htmlSafe = value => String(value??'').replace(/[&<>"']/g, ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
const later = (left,right) => left>right?left:right;
const emptyLeg = () => ({cells:{}, sent:false, invalid:[]});

function newBook(caseId=workbookCases[0].id) {
  const ref=workbookCases.find(c=>c.id===caseId);
  return {ref, view:'practice', active:0, section:'despacho', today:ref.today, rows:ref.legs.map(emptyLeg), focus:'C', notice:''};
}
let book=newBook();
const practiceByCase=new Map([[book.ref.id,book]]);

function openInPractice(i) { return i===0||book.rows[i-1].sent; }
function finalLeg(i) { return i===book.ref.legs.length-1; }
function recordedOrOpen(i) { return book.view==='record'?Boolean(book.ref.legs[i].record):openInPractice(i); }

function arrived(i) {
  const cells=book.rows[i].cells;
  if(!cells.AJ)return false;
  return book.ref.legs[i].kind!=='RECOLECCIÓN'||['AF','AG','AH'].every(col=>String(cells[col]??'').trim());
}

function statusFor(i) {
  const ref=book.ref.legs[i];
  if(book.view==='record')return ref.status??'';
  const {cells,sent}=book.rows[i];
  if(!openInPractice(i))return '';
  if(cells.AZ)return 'ENTREGADO';
  if(sent){
    if(finalLeg(i))return 'EN TRÁNSITO A ENTREGA FINAL';
    const next=book.rows[i+1].cells;
    if(next.AR==='ENTREGA_DIRECTA')return 'ENTREGADO BODEGA DESTINO';
    return arrived(i+1)?'ENTREGADO BODEGA ENLACE':'EN TRÁNSITO A BODEGA ENLACE';
  }
  if(arrived(i))return i===0?'EN BODEGA ORIGEN':'BODEGA ENLACE';
  return ref.kind==='RECOLECCIÓN'?'PENDIENTE RECOLECCIÓN':'PENDIENTE RECEPCIÓN';
}

function availableDates(i) {
  return {arrival:i>0?book.rows[i-1].cells.AQ:book.ref.today, departure:book.rows[i].cells.AJ||book.ref.today};
}

function sampleLeg(i) {
  const s=book.ref.legs[i], rec=s.record??{}, dates=availableDates(i);
  const lowerArrival=i>0?goDays(dates.arrival,1):dates.arrival;
  const arrival=later(book.rows[i].cells.AJ||rec.AJ||lowerArrival,dates.arrival);
  const departure=later(rec.AQ||arrival,arrival);
  return {
    AF:'PLACA-DEMO',AG:'MAN-REC-DEMO',AH:45000,AJ:arrival,
    AK:rec.AK??book.ref.cargo[0],AL:rec.AL??book.ref.cargo[1],AM:rec.AM??book.ref.cargo[2],
    AQ:departure,AR:finalLeg(i)?'ENTREGA_DIRECTA':book.ref.legs[i+1].sheet,
    AS:rec.AS||s.exerciseType,AT:rec.AT||(finalLeg(i)?'URBANO':'NACIONAL'),AU:'ALIADO DE PRÁCTICA',AV:'GUÍA-DEMO',
    AW:'MAN-DESP-DEMO',AX:rec.AX||'FACTURA CREDITO',AY:65000
  };
}

function cellValue(i,col) {
  const c=book.ref, item=c.legs[i];
  const cells=book.view==='record'?item.record??{}:book.rows[i].cells;
  if(col==='BA')return book.view==='record'?Boolean(cells.BA):book.rows[i].sent;
  const shared={B:statusFor(i),C:item.pq,D:c.timestamp,J:item.from,K:item.kind,W:c.commitment,Y:c.cityFrom,Z:c.cityTo,AA:c.cargo[0],AB:c.cargo[1],AC:c.cargo[2],BB:c.estimate};
  if(col in shared)return shared[col];
  if(col==='BD'&&book.view==='practice')return cells.AZ?Math.max(0,dayDiff(c.estimate,cells.AZ)):'';
  if(col==='AN')return cells.AM!==undefined&&cells.AM!==''?(Number(cells.AM)/400).toLocaleString('es-CO',{maximumFractionDigits:4}):'';
  if(col==='AP'&&book.view==='practice')return cells.AJ?Math.max(0,dayDiff(cells.AJ,later(cells.AJ,cells.AQ||book.today))-(i===0?1:0)):'';
  return cells[col]??'';
}

function lightFor(i) {
  if(!recordedOrOpen(i)||cellValue(i,'AZ'))return {level:'',label:'Sin color'};
  const n=dayDiff(book.today,book.ref.estimate);
  const suffix=n>1?`faltan ${n} días`:n===1?'falta 1 día':n===0?'vence hoy':`venció hace ${-n} ${n===-1?'día':'días'}`;
  return n>4?{level:'green',label:'Verde · '+suffix}:n>=3?{level:'yellow',label:'Amarillo · '+suffix}:{level:'red',label:'Rojo · '+suffix};
}

function headerColor(col) {
  if(['B','AO','AP','BD'].includes(col))return 'green';
  if(['AF','AG','AH','AI','AJ'].includes(col))return 'maroon';
  if(['AK','AL','AM','AN'].includes(col))return 'sky';
  if(col==='C'||'AQ AR AS AT AU AV AW AX AY AZ BA BB BC'.split(' ').includes(col))return 'red';
  return '';
}

function canEdit(i,col) {
  if(book.view!=='practice'||!openInPractice(i)||fixedCols.has(col))return false;
  if(col==='AZ')return finalLeg(i)&&book.rows[i].sent;
  return !book.rows[i].sent;
}

function cellEditor(i,col,value) {
  const id=`book-cell-${col}`;
  const names={AR:[sampleLeg(i).AR],AS:[...new Set([sampleLeg(i).AS,'PAQUETEO','CONSOLIDACION DE MERCANCIA',...(finalLeg(i)?['TURBO']:[])])],
    AT:['NACIONAL','URBANO','REEXPEDICION'],AX:['FACTURA CREDITO','FACTURA CONTADO','CUENTA DE COBRO','MANIFIESTO']};
  const props=`id="${id}" aria-label="${htmlSafe(columnNames[col])}" data-book-cell="${col}" class="book-cell-input"`;
  if(col in names)return `<select ${props}><option value="">Seleccionar</option>${names[col].map(option=>`<option${option===value?' selected':''}>${htmlSafe(option)}</option>`).join('')}</select>`;
  const type=calendarCols.has(col)?'date':numericCols.has(col)?'number':'text';
  const dates=availableDates(i);
  const min=col==='AJ'?dates.arrival:col==='AQ'?dates.departure:col==='AZ'?book.rows[i].cells.AQ:'';
  return `<input ${props} type="${type}" value="${htmlSafe(value)}"${min?` min="${min}"`:''}${type==='number'?' min="0" step="any"':''}>`;
}

function renderGrid(i) {
  const leg=book.ref.legs[i], cols=['B','C',...bookViews[book.section].columns.split(' ')];
  const available=recordedOrOpen(i);
  const index=leg.row??'2';
  const heads=(labels)=>`<tr class="${labels?'labels':'letters'}"><th scope="col" class="row-index">${labels?'1':''}</th>${cols.map(col=>`<th scope="col" data-col="${col}" class="${headerColor(col)} ${col==='AF'?'split-col':''}">${labels?columnNames[col]:col}</th>`).join('')}</tr>`;
  const cells=cols.map(col=>{
    const value=available?cellValue(i,col):'';
    const editable=available&&canEdit(i,col);
    const invalid=book.view==='practice'&&book.rows[i].invalid.includes(col);
    const content=col==='BA'&&available
      ?`<input id="book-cell-BA" data-book-cell="BA" type="checkbox" aria-label="ENVIAR" class="book-checkbox"${value?' checked':''}${editable?'':' disabled'}>`
      :editable?cellEditor(i,col,value):htmlSafe(dateLabel(value));
    return `<td data-col="${col}" class="${editable?'editable ':''}${invalid?'invalid ':''}${col===book.focus?'selected':''}"${editable?'':' tabindex="0"'}>${content}</td>`;
  }).join('');
  return `<div class="book-scroller" role="region" aria-label="Cuadrícula ${leg.sheet}" tabindex="0"><table class="book-grid" aria-label="Fila de ${leg.pq}"><thead>${heads(false)}${heads(true)}</thead>
    <tbody><tr data-book-row data-color="${lightFor(i).level}"><th scope="row" class="row-index">${available?index:'–'}</th>${cells}</tr>
    <tr class="empty" aria-hidden="true"><th class="row-index"></th>${cols.map(()=>'<td></td>').join('')}</tr>
    <tr class="empty" aria-hidden="true"><th class="row-index"></th>${cols.map(()=>'<td></td>').join('')}</tr></tbody></table></div>`;
}

function renderTrace() {
  const rows=book.ref.legs.flatMap((l,i)=>recordedOrOpen(i)?[`<tr><td><strong>${l.pq}</strong></td><td>${l.sheet}</td><td>${l.row??'Práctica'}</td><td>${statusFor(i)}</td><td>${dateLabel(cellValue(i,'AQ'))}</td><td>${dateLabel(cellValue(i,'AZ'))}</td><td>${cellValue(i,'BD')}</td></tr>`]:[]);
  return `<div class="book-scroller" role="region" aria-label="Cuadrícula de trazabilidad" tabindex="0"><table class="book-grid book-trace" aria-label="Trazabilidad del caso"><thead><tr><th>PQ</th><th>BODEGA</th><th>FILA</th><th>ESTADO SEGUIMIENTO</th><th>SALIDA</th><th>ENTREGA REAL</th><th>RETRASO</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}

function refreshBookCell(col, scroll=false) {
  if(book.active==='trace')return;
  const leg=book.ref.legs[book.active];
  book.focus=col;
  const root=document.querySelector('#simulator');
  root.querySelectorAll('.selected').forEach(cell=>cell.classList.remove('selected'));
  const td=root.querySelector(`td[data-col="${col}"]`);
  td?.classList.add('selected');
  root.querySelector('#book-ref').textContent=recordedOrOpen(book.active)?col+(leg.row??'2'):col;
  const value=recordedOrOpen(book.active)?cellValue(book.active,col):'';
  root.querySelector('#book-value').textContent=typeof value==='boolean'?(value?'VERDADERO':'FALSO'):dateLabel(value);
  if(scroll){
    const control=td?.querySelector('[data-book-cell]');
    (control&&!control.disabled?control:td)?.focus({preventScroll:true});
    td?.scrollIntoView({block:'nearest',inline:'nearest'});
  }
}

function renderSimulation({scroll=false}={}) {
  const root=document.querySelector('#simulator');
  if(!root)return;
  const trace=book.active==='trace', leg=trace?null:book.ref.legs[book.active];
  const open=!trace&&recordedOrOpen(book.active);
  const practice=book.view==='practice';
  const editable=practice&&open&&!book.rows[book.active].sent;
  const delivered=practice&&open&&finalLeg(book.active)&&book.rows[book.active].sent;
  const hint=trace?'El índice reúne la PQ base y las huellas debajo.':
    !open?(practice?'Envía la fila desde la pestaña anterior para abrir esta bodega.':'Esta bodega es parte del trayecto de práctica. La PQ aún no tenía ese tramo registrado.'):
    `${leg.sheet} · ${leg.row?`fila ${leg.row}`:'fila simulada'}`;
  root.innerHTML=`<section class="book" aria-label="Simulador del libro Cross Docking">
    <header class="book-top"><div class="book-title"><span class="book-icon" aria-hidden="true">▤</span>Cross Docking Nacional</div>
      <label class="book-case" for="book-case">PQ reciente <select id="book-case">${workbookCases.map(c=>`<option value="${c.id}"${c.id===book.ref.id?' selected':''}>${c.id} · ${c.timestamp.slice(0,10)} · ${c.legs[0].sheet}${c.legs[0].record.BA?' · ruta con entrega':' · pendiente'}</option>`).join('')}</select></label></header>
    <div class="book-toolbar"><div>
      <button type="button" data-book-mode="practice" aria-pressed="${practice}">Práctica</button>
      <button type="button" data-book-mode="record" aria-pressed="${!practice}">Registro de la copia</button>
    </div><span>${book.ref.timestamp} · ${practice?'Edición local':'Solo lectura'}</span></div>
    <p class="book-context">${htmlSafe(hint)}${open?` · <span id="book-status">${statusFor(book.active)}</span> · <strong id="book-light">${lightFor(book.active).label}</strong>`:''}</p>
    ${trace?'':`<div class="book-views" aria-label="Grupos de columnas"><div>${Object.entries(bookViews).map(([key,v])=>`<button type="button" data-book-group="${key}" aria-pressed="${book.section===key}">${v.label}</button>`).join('')}</div>${editable?`<button type="button" data-book-focus="BA">Ir a BA · ENVIAR</button>`:''}</div>
    <div class="book-formula" aria-label="Barra de fórmulas"><span class="ref" id="book-ref"></span><span class="fx" aria-hidden="true">fx</span><span id="book-value"></span></div>`}
    ${trace?renderTrace():renderGrid(book.active)}
    <nav class="book-tabs" aria-label="Pestañas del libro">
      ${book.ref.legs.map((l,i)=>`<button type="button" data-book-tab="${i}" aria-pressed="${book.active===i}">${l.sheet}</button>`).join('')}
      <button type="button" data-book-tab="trace" aria-pressed="${trace}">TRAZABILIDAD</button>
    </nav>
    <div class="book-actions">
      ${editable?'<button class="primary" type="button" data-book-action="fill">Completar datos de práctica</button>':''}
      ${practice&&open&&!editable&&!finalLeg(book.active)?'<button class="primary" type="button" data-book-action="next">Abrir bodega siguiente →</button>':''}
      ${delivered?`<button class="primary" type="button" data-book-focus="AZ">Ir a AZ · Fecha real</button><button type="button" data-book-action="ontime">Ejemplo a tiempo</button><button type="button" data-book-action="late">Ejemplo con atraso</button>`:''}
      ${practice?'<button type="button" data-book-action="reset">Reiniciar práctica</button>':''}
      <label for="book-date">Hoy de referencia <input id="book-date" type="date" value="${book.today}"></label>
    </div>
    <p class="book-flash" role="status">${htmlSafe(book.notice)}</p>
    <p class="book-note">${htmlSafe(book.ref.sourceNote)} Se omiten datos de contacto, aliados, guías, manifiestos y costos del registro. La práctica usa ejemplos para los campos operativos omitidos.</p>
  </section>`;
  if(!trace)refreshBookCell(book.focus,scroll);
}

function jumpToBookCell(col) {
  if(col==='BA'||col==='AZ')book.section='entrega';
  else if(!bookViews[book.section].columns.split(' ').includes(col)) {
    book.section=Object.keys(bookViews).find(key=>bookViews[key].columns.split(' ').includes(col))||'ingreso';
  }
  book.focus=col;
  renderSimulation({scroll:true});
}

function sendBookRow(checkbox) {
  const i=book.active, row=book.rows[i], required='AJ AK AL AM AQ AR AS AU AV AX AY'.split(' ');
  if(book.ref.legs[i].kind==='RECOLECCIÓN')required.push('AF','AG','AH');
  if((row.cells.AS??'').startsWith('CONSOLIDACION'))required.push('AW');
  const dateBounds=availableDates(i);
  row.invalid=required.filter(col=>{
    const value=String(row.cells[col]??'').trim();
    if(!value)return true;
    if(col==='AJ')return value<dateBounds.arrival;
    if(col==='AQ')return value<dateBounds.departure;
    return numericCols.has(col)&&(!Number.isFinite(Number(value))||Number(value)<0||(col==='AK'&&Number(value)<1));
  });
  if(row.invalid.length){
    checkbox.checked=false;
    book.notice='ENVIAR se desmarcó. Completa o corrige las celdas señaladas.';
    renderSimulation({scroll:true});
    document.querySelector('#sim-missing-list').innerHTML=row.invalid.map(col=>
      `<li><button class="utility" data-book-fix="${col}" type="button"><b>${col}</b>${columnNames[col]}<span>Ir ↗</span></button></li>`).join('');
    document.querySelector('#sim-alert').showModal();
    return;
  }
  row.sent=true;
  book.today=later(book.today,row.cells.AQ);
  book.notice=finalLeg(i)?'La fila quedó EN TRÁNSITO A ENTREGA FINAL. Escribe la fecha real en AZ.':`La huella ${book.ref.legs[i+1].pq} está disponible en ${book.ref.legs[i+1].sheet}.`;
  book.focus='BA';
  renderSimulation({scroll:true});
}

function applyBookDate(value) {
  const row=book.rows[book.active];
  if(value&&value<row.cells.AQ){
    book.notice='La fecha real debe ser igual o posterior a la salida.';
    jumpToBookCell('AZ');
    return;
  }
  row.cells.AZ=value;
  if(value)book.today=later(book.today,value);
  book.notice=value?`ENTREGADO. La fila vuelve a blanco y BD registra ${Math.max(0,dayDiff(book.ref.estimate,value))} días de atraso.`:'Fecha real borrada en la práctica. La fila vuelve a estar en tránsito.';
  jumpToBookCell('AZ');
}

document.addEventListener('click', event=>{
  const button=event.target.closest('button');
  if(!button)return;
  const d=button.dataset;
  if(d.bookFix){document.querySelector('#sim-alert').close();jumpToBookCell(d.bookFix);return;}
  if(d.bookMode){
    book.view=d.bookMode;
    book.notice='';
    renderSimulation();
    document.querySelector(`[data-book-mode="${d.bookMode}"]`).focus({preventScroll:true});
  }
  if(d.bookTab){
    book.active=d.bookTab==='trace'?'trace':Number(d.bookTab);
    book.focus='C';
    renderSimulation();
    document.querySelector(`[data-book-tab="${d.bookTab}"]`).focus({preventScroll:true});
  }
  if(d.bookGroup){book.section=d.bookGroup;book.focus='C';renderSimulation();document.querySelector(`[data-book-group="${d.bookGroup}"]`).focus({preventScroll:true});}
  if(d.bookFocus)jumpToBookCell(d.bookFocus);
  if(d.bookAction==='reset'){
    book=newBook(book.ref.id);
    practiceByCase.set(book.ref.id,book);
    renderSimulation();
    document.querySelector('#book-case').focus({preventScroll:true});
  }
  if(d.bookAction==='fill'){
    const i=book.active, row=book.rows[i], example=sampleLeg(i);
    for(const [col,value] of Object.entries(example))if(!String(row.cells[col]??'').trim()||row.invalid.includes(col))row.cells[col]=String(value);
    row.invalid=[];
    book.notice='Datos de práctica cargados. Marca ENVIAR en BA.';
    jumpToBookCell('BA');
  }
  if(d.bookAction==='next'){
    book.active+=1;
    book.section='recepcion';
    book.notice='';
    jumpToBookCell('AJ');
  }
  if(d.bookAction==='ontime'||d.bookAction==='late'){
    const departure=book.rows[book.active].cells.AQ;
    if(d.bookAction==='ontime'&&departure>book.ref.estimate){
      book.notice='La salida ya es posterior a la fecha estimada. Elige una fecha real válida.';
      jumpToBookCell('AZ');
    }else applyBookDate(d.bookAction==='ontime'?book.ref.estimate:later(departure,goDays(book.ref.estimate,2)));
  }
});

document.addEventListener('focusin', event=>{
  const cell=event.target.closest('#simulator td[data-col]');
  if(cell)refreshBookCell(cell.dataset.col);
});
document.addEventListener('input', event=>{
  const field=event.target, col=field.dataset.bookCell;
  if(!col||col==='BA'||col==='AZ')return;
  const row=book.rows[book.active];
  row.cells[col]=field.value;
  if(field.value&&field.validity.valid){
    row.invalid=row.invalid.filter(x=>x!==col);
    field.closest('td').classList.remove('invalid');
  }
  if(['AF','AG','AH','AJ'].includes(col)){
    const status=statusFor(book.active);
    document.querySelector('[data-book-row] [data-col=B]').textContent=status;
    document.querySelector('#book-status').textContent=status;
  }
  if(col==='AJ'){
    const departure=document.querySelector('#book-cell-AQ');
    if(departure)departure.min=field.value||book.ref.today;
  }
  if(['AJ','AQ','AM'].includes(col)){
    for(const computed of ['AN','AP']){
      const output=document.querySelector(`td[data-col="${computed}"]`);
      if(output)output.textContent=cellValue(book.active,computed);
    }
  }
  refreshBookCell(col);
});
document.addEventListener('change', event=>{
  const field=event.target;
  if(field.id==='book-case'){
    const mode=book.view;
    book=practiceByCase.get(field.value)??newBook(field.value);
    practiceByCase.set(book.ref.id,book);
    book.view=mode;
    renderSimulation();
    document.querySelector('#book-case').focus({preventScroll:true});
  }
  if(field.id==='book-date'){
    if(!field.value){field.value=book.today;return;}
    book.today=field.value;
    if(book.active!=='trace'&&recordedOrOpen(book.active)){
      const light=lightFor(book.active);
      document.querySelector('[data-book-row]').dataset.color=light.level;
      document.querySelector('#book-light').textContent=light.label;
      const days=document.querySelector('td[data-col="AP"]');
      if(days&&book.view==='practice')days.textContent=cellValue(book.active,'AP');
    }
  }
  if(field.dataset.bookCell==='BA'&&field.checked)sendBookRow(field);
  if(field.dataset.bookCell==='AZ')applyBookDate(field.value);
});
