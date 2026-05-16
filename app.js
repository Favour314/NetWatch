/* ── NetWatch app.js ── */

// ── Data ───────────────────────────────────────────────────────────────────
const DEVICES = [
  { name:'RTR-01', ip:'10.0.0.1',   type:'Router',       status:'online',  lat:4,  cpu:12, uptime:'47d 3h' },
  { name:'WEB-02', ip:'10.0.1.20',  type:'Web server',   status:'online',  lat:8,  cpu:34, uptime:'12d 7h' },
  { name:'DB-03',  ip:'10.0.2.15',  type:'Database',     status:'warn',    lat:22, cpu:87, uptime:'12d 7h' },
  { name:'SW-07',  ip:'10.0.3.7',   type:'Switch',       status:'offline', lat:0,  cpu:0,  uptime:'—'      },
  { name:'WS-14',  ip:'10.0.4.88',  type:'Workstation',  status:'online',  lat:11, cpu:22, uptime:'3d 1h'  },
  { name:'FW-01',  ip:'10.0.0.2',   type:'Firewall',     status:'online',  lat:3,  cpu:18, uptime:'47d 3h' },
  { name:'AP-03',  ip:'10.0.5.3',   type:'Access point', status:'online',  lat:14, cpu:9,  uptime:'5d 22h' },
  { name:'NAS-01', ip:'10.0.6.10',  type:'Storage',      status:'online',  lat:9,  cpu:41, uptime:'30d 0h' },
  { name:'SW-02',  ip:'10.0.3.2',   type:'Switch',       status:'online',  lat:2,  cpu:5,  uptime:'47d 3h' },
  { name:'VM-07',  ip:'10.0.7.7',   type:'VM host',      status:'offline', lat:0,  cpu:0,  uptime:'—'      },
];

const ALERTS_DATA = [
  { sev:'crit', title:'SW-07 unreachable', detail:'SNMP timeout after 3 retries. Last seen 2 minutes ago.', time:'2 min ago' },
  { sev:'warn', title:'DB-03 CPU spike',   detail:'CPU sustained above 85% for 10 consecutive minutes. Current: 87%.', time:'9 min ago' },
  { sev:'info', title:'DB replication bandwidth nearing cap', detail:'Current usage at 91% — threshold is 95%.', time:'14 min ago' },
  { sev:'info', title:'Scheduled maintenance window', detail:'RTR-01 firmware update planned for 02:00–03:00.', time:'1 hr ago' },
  { sev:'warn', title:'Packet loss spike on WAN', detail:'Momentary 1.2% packet loss detected on uplink for ~30s.', time:'2 hr ago' },
  { sev:'crit', title:'VM-07 host unreachable', detail:'Ping and SNMP both failing. 6 VMs may be impacted.', time:'4 hr ago' },
];

const PROTOCOLS = [
  { label:'HTTPS', value:42, color:'#3b9aff' },
  { label:'DNS',   value:18, color:'#22c97b' },
  { label:'SSH',   value:12, color:'#1af3d8' },
  { label:'SMTP',  value:10, color:'#f5a623' },
  { label:'Other', value:18, color:'#4f5f80' },
];

const TALKERS = [
  { name:'WEB-02', ip:'10.0.1.20', bw:'1.2 Gbps' },
  { name:'DB-03',  ip:'10.0.2.15', bw:'820 Mbps' },
  { name:'NAS-01', ip:'10.0.6.10', bw:'540 Mbps' },
  { name:'RTR-01', ip:'10.0.0.1',  bw:'310 Mbps' },
  { name:'VM-07',  ip:'10.0.7.7',  bw:'0 Mbps'   },
];

const CONNECTIONS = [
  { src:'10.0.1.20', dst:'10.0.2.15', proto:'TCP',  port:5432, bytes:'14.2 MB', state:'ESTABLISHED' },
  { src:'10.0.0.1',  dst:'8.8.8.8',   proto:'UDP',  port:53,   bytes:'420 KB',  state:'ACTIVE'       },
  { src:'10.0.4.88', dst:'10.0.1.20', proto:'TCP',  port:443,  bytes:'2.1 MB',  state:'ESTABLISHED' },
  { src:'10.0.6.10', dst:'10.0.2.15', proto:'TCP',  port:5432, bytes:'7.8 MB',  state:'ESTABLISHED' },
  { src:'10.0.0.2',  dst:'10.0.1.20', proto:'TCP',  port:80,   bytes:'980 KB',  state:'TIME_WAIT'   },
];

// ── Topology nodes ─────────────────────────────────────────────────────────
const TOPO_NODES = [
  { id:0, label:'Internet', x:.5,  y:.06, color:'#4f5f80', icon:'🌐' },
  { id:1, label:'RTR-01',   x:.5,  y:.22, color:'#3b9aff', icon:'⬡' },
  { id:2, label:'FW-01',    x:.5,  y:.38, color:'#22c97b', icon:'🛡' },
  { id:3, label:'SW-02',    x:.25, y:.55, color:'#3b9aff', icon:'⬡' },
  { id:4, label:'SW-07',    x:.75, y:.55, color:'#f05252', icon:'⬡' },
  { id:5, label:'WEB-02',   x:.12, y:.75, color:'#22c97b', icon:'⬡' },
  { id:6, label:'DB-03',    x:.38, y:.75, color:'#f5a623', icon:'⬡' },
  { id:7, label:'NAS-01',   x:.62, y:.75, color:'#f05252', icon:'⬡' },
  { id:8, label:'WS-14',    x:.88, y:.75, color:'#f05252', icon:'⬡' },
];
const TOPO_EDGES = [[0,1],[1,2],[2,3],[2,4],[3,5],[3,6],[4,7],[4,8]];

// ── Helpers ────────────────────────────────────────────────────────────────
function rand(a,b){ return Math.round(a+(Math.random()*(b-a))); }
function genSeries(n,base,amp){
  return Array.from({length:n},(_,i)=>Math.round(base+amp*Math.sin(i/5)+rand(-amp*.25,amp*.25)));
}
function statusTag(s){
  if(s==='online')  return '<span class="tag tag-online">Online</span>';
  if(s==='offline') return '<span class="tag tag-offline">Offline</span>';
  if(s==='warn')    return '<span class="tag tag-warn">High CPU</span>';
  return '<span class="tag tag-info">Unknown</span>';
}
function cpuBar(v){
  const color=v>80?'#f5a623':v>60?'#3b9aff':'#22c97b';
  return `<div class="mini-bar-wrap">
    <div class="mini-bar-track"><div class="mini-bar-fill" style="width:${v}%;background:${color};"></div></div>
    <span>${v}%</span>
  </div>`;
}

// ── Page routing ───────────────────────────────────────────────────────────
document.querySelectorAll('.nav-item[data-page]').forEach(link=>{
  link.addEventListener('click', e=>{
    e.preventDefault();
    const page=link.dataset.page;
    document.querySelectorAll('.nav-item').forEach(l=>l.classList.remove('active'));
    document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
    link.classList.add('active');
    document.getElementById('page-'+page).classList.add('active');
    if(page==='topology') drawTopology();
  });
});

// ── Throughput chart ───────────────────────────────────────────────────────
let tpChart=null;
function buildTPChart(n,base,amp){
  if(tpChart) tpChart.destroy();
  const labels=Array.from({length:n},(_,i)=>{
    if(n===60) return i%10===0?fmtTime(Date.now()-((n-1-i)*60000)):'';
    if(n===72) return i%12===0?fmtHour(Date.now()-((n-1-i)*300000)):'';
    return i%16===0?fmtHour(Date.now()-((n-1-i)*900000)):'';
  });
  tpChart=new Chart(document.getElementById('tpChart'),{
    type:'line',
    data:{
      labels,
      datasets:[
        {label:'Inbound',data:genSeries(n,base,amp),borderColor:'#3b9aff',backgroundColor:'rgba(59,154,255,.07)',tension:.4,pointRadius:0,fill:true,borderWidth:1.5},
        {label:'Outbound',data:genSeries(n,base*.65,amp*.8),borderColor:'#22c97b',backgroundColor:'rgba(34,201,123,.05)',tension:.4,pointRadius:0,fill:true,borderWidth:1.5,borderDash:[4,3]}
      ]
    },
    options:{
      responsive:true,maintainAspectRatio:false,
      interaction:{intersect:false,mode:'index'},
      plugins:{legend:{display:false},tooltip:{callbacks:{label:ctx=>`${ctx.dataset.label}: ${ctx.parsed.y} Mbps`}}},
      scales:{
        x:{grid:{color:'rgba(99,120,180,.08)',},ticks:{color:'#4f5f80',font:{size:10,family:"'JetBrains Mono'"},autoSkip:false,maxRotation:0}},
        y:{grid:{color:'rgba(99,120,180,.08)'},ticks:{color:'#4f5f80',font:{size:10,family:"'JetBrains Mono'"},callback:v=>v+' M'},border:{color:'transparent'}}
      }
    }
  });
}
function fmtTime(ts){ const d=new Date(ts); return `${d.getHours().toString().padStart(2,'0')}:${d.getMinutes().toString().padStart(2,'0')}`; }
function fmtHour(ts){ const d=new Date(ts); return `${d.getHours().toString().padStart(2,'0')}:00`; }
buildTPChart(60,1400,380);

document.querySelectorAll('.tgl').forEach(btn=>{
  btn.addEventListener('click',()=>{
    document.querySelectorAll('.tgl').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    const r=btn.dataset.range;
    if(r==='1h') buildTPChart(60,1400,380);
    else if(r==='6h') buildTPChart(72,1300,500);
    else buildTPChart(96,1100,700);
  });
});

// ── Protocol chart ─────────────────────────────────────────────────────────
function buildProtoChart(){
  const ctx=document.getElementById('protoChart');
  if(!ctx) return;
  new Chart(ctx,{
    type:'doughnut',
    data:{
      labels:PROTOCOLS.map(p=>p.label),
      datasets:[{data:PROTOCOLS.map(p=>p.value),backgroundColor:PROTOCOLS.map(p=>p.color),borderWidth:0,hoverOffset:4}]
    },
    options:{
      responsive:true,maintainAspectRatio:false,
      plugins:{legend:{display:false},tooltip:{callbacks:{label:ctx=>`${ctx.label}: ${ctx.parsed}%`}}}
    }
  });
  const leg=document.getElementById('protoLegend');
  if(leg) leg.innerHTML=PROTOCOLS.map(p=>`<span><span class="proto-swatch" style="background:${p.color}"></span>${p.label} ${p.value}%</span>`).join('');
}

// ── Device table (dashboard) ───────────────────────────────────────────────
function renderDeviceTable(tbodyId, withActions=false){
  const tbody=document.getElementById(tbodyId);
  if(!tbody) return;
  tbody.innerHTML=DEVICES.map(d=>`<tr>
    <td>${d.name}</td>
    <td>${d.ip}</td>
    <td>${d.type}</td>
    <td>${statusTag(d.status)}</td>
    <td>${d.lat?d.lat+' ms':'—'}</td>
    <td>${d.status==='offline'?'—':cpuBar(d.cpu)}</td>
    <td>${d.uptime}</td>
    ${withActions?`<td><button class="btn-refresh" style="font-size:11px;padding:3px 8px">Ping</button></td>`:''}
  </tr>`).join('');
}
renderDeviceTable('deviceTableBody');
renderDeviceTable('devicesPageBody', true);

// ── Top talkers ────────────────────────────────────────────────────────────
function renderTalkers(){
  const el=document.getElementById('talkerList');
  if(!el) return;
  el.innerHTML=TALKERS.map((t,i)=>`<div class="talker-row">
    <div class="talker-rank">${i+1}</div>
    <div class="talker-info">
      <div class="talker-name">${t.name}</div>
      <div class="talker-ip">${t.ip}</div>
    </div>
    <div class="talker-bw">${t.bw}</div>
  </div>`).join('');
}

// ── Connection table ───────────────────────────────────────────────────────
function renderConnTable(){
  const el=document.getElementById('connTable');
  if(!el) return;
  el.innerHTML=CONNECTIONS.map(c=>`<tr>
    <td>${c.src}</td>
    <td>${c.dst}</td>
    <td>${c.proto}</td>
    <td>${c.port}</td>
    <td>${c.bytes}</td>
    <td><span class="tag ${c.state==='ESTABLISHED'?'tag-online':c.state==='ACTIVE'?'tag-info':'tag-warn'}">${c.state}</span></td>
  </tr>`).join('');
}

// ── Alerts page ────────────────────────────────────────────────────────────
function renderAlertFull(){
  const el=document.getElementById('alertFull');
  if(!el) return;
  el.innerHTML=ALERTS_DATA.map(a=>`<div class="afr ${a.sev}">
    <i class="fa-solid ${a.sev==='crit'?'fa-circle-xmark':a.sev==='warn'?'fa-triangle-exclamation':'fa-circle-info'} afr-icon"></i>
    <div class="afr-body">
      <div class="afr-title">${a.title}</div>
      <div class="afr-detail">${a.detail}</div>
      <div class="afr-time">${a.time}</div>
    </div>
    <div class="afr-sev"><span class="tag ${a.sev==='crit'?'tag-offline':a.sev==='warn'?'tag-warn':'tag-info'}">${a.sev.toUpperCase()}</span></div>
  </div>`).join('');
}

// ── Topology canvas ────────────────────────────────────────────────────────
function drawTopology(){
  const canvas=document.getElementById('topoCanvas');
  if(!canvas) return;
  const ctx=canvas.getContext('2d');
  const W=canvas.offsetWidth; const H=canvas.offsetHeight;
  canvas.width=W; canvas.height=H;

  ctx.fillStyle='#111828';
  ctx.fillRect(0,0,W,H);

  const pos=TOPO_NODES.map(n=>({x:n.x*W, y:n.y*H}));

  // edges
  TOPO_EDGES.forEach(([a,b])=>{
    const na=TOPO_NODES[a], nb=TOPO_NODES[b];
    const offline=na.color==='#f05252'||nb.color==='#f05252';
    ctx.beginPath();
    ctx.moveTo(pos[a].x,pos[a].y);
    ctx.lineTo(pos[b].x,pos[b].y);
    ctx.strokeStyle=offline?'rgba(240,82,82,.35)':'rgba(59,154,255,.3)';
    ctx.lineWidth=1.5;
    if(offline){ctx.setLineDash([4,4]);}else{ctx.setLineDash([]);}
    ctx.stroke();
    ctx.setLineDash([]);
  });

  // nodes
  TOPO_NODES.forEach((n,i)=>{
    const {x,y}=pos[i];
    const r=22;
    ctx.beginPath();
    ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fillStyle=n.color+'22';
    ctx.fill();
    ctx.strokeStyle=n.color;
    ctx.lineWidth=1.5;
    ctx.stroke();

    ctx.fillStyle=n.color;
    ctx.font=`500 11px 'JetBrains Mono'`;
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillText(n.label,x,y);

    ctx.fillStyle='rgba(139,154,191,.7)';
    ctx.font=`10px 'DM Sans'`;
    ctx.fillText(n.label,x,y+r+12);
  });
}

// ── Live jitter ────────────────────────────────────────────────────────────
function jitter(){
  const bars=[['b1','bf1',78,15],['b2','bf2',45,20],['b3','bf3',62,18],['b4','bf4',91,5],['b5','bf5',33,22]];
  bars.forEach(([id,fid,base,range])=>{
    const v=Math.min(99,Math.max(1,base+rand(-range*.3,range*.3)));
    const el=document.getElementById(id); if(el) el.textContent=Math.round(v)+'%';
    const fe=document.getElementById(fid); if(fe) fe.style.width=Math.round(v)+'%';
  });
  const tp=(2.1+Math.random()*.6).toFixed(1);
  const tv=document.getElementById('tp-val'); if(tv) tv.textContent=tp+' Gbps';
  const lv=document.getElementById('lat-val'); if(lv) lv.textContent=rand(10,18)+' ms';
}
setInterval(jitter,5000);

// ── Device search (devices page) ───────────────────────────────────────────
const searchEl=document.getElementById('deviceSearch');
if(searchEl){
  searchEl.addEventListener('input',()=>{
    const q=searchEl.value.toLowerCase();
    document.querySelectorAll('#devicesPageBody tr').forEach(tr=>{
      tr.style.display=tr.textContent.toLowerCase().includes(q)?'':'none';
    });
  });
}

// ── Refresh button ─────────────────────────────────────────────────────────
document.getElementById('refreshBtn')?.addEventListener('click',()=>{
  jitter();
  buildTPChart(60,1400,380);
});

// ── Init all secondary sections ────────────────────────────────────────────
renderTalkers();
renderConnTable();
renderAlertFull();
buildProtoChart();
