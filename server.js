// BREW & BITES - Cafe QR Ordering + Retention System
// Zero-dependency Node.js server (Node 18+). Run: node server.js
// Data is stored in data/db.json (created automatically on first run).
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'data', 'db.json');
const PUBLIC = path.join(__dirname, 'public');

const SEED = {
  settings: {
    cafeName: 'BREW & BITES', tagline: 'Good Coffee. Great Food. Better Moments.',
    phone: '+91 98765 43210', whatsapp: '919876543210', email: 'hello@brewandbites.in',
    address: 'Shop 12, Ground Floor, MG Road, Vadodara, Gujarat',
    hours: '10:00 AM - 11:00 PM (All Days)', instagram: 'https://instagram.com/',
    googleReviewLink: 'https://g.page/r/review', tables: 8, stampGoal: 5, comeBackDays: 21,
    adminUser: 'admin',
    adminPassHash: crypto.createHash('sha256').update('admin123').digest('hex'),
    offerMessage: 'Hi {name}, we miss you at BREW & BITES! Come back this week and get 10% off on your favourite coffee. - Team BREW & BITES'
  },
  menu: [
    ['Classic Cappuccino','Coffee','Espresso, steamed milk, foam',1,1,[['Regular',120],['Large',160]]],
    ['Cafe Latte','Coffee','Espresso with smooth steamed milk',1,1,[['Regular',140],['Large',180]]],
    ['Classic Cold Coffee','Coffee','Blended cold coffee with ice cream',1,1,[['250ml',160],['350ml',180]]],
    ['Hazelnut Frappe','Coffee','Cold coffee, hazelnut, whipped cream',1,0,[['250ml',190],['350ml',220]]],
    ['Masala Tea','Tea','Indian spiced chai',1,0,[['Regular',60],['Large',80]]],
    ['Green Tea','Tea','Light refreshing green tea',1,0,[['Regular',70]]],
    ['Margherita Pizza','Pizza','Cheese, tomato sauce, basil',1,1,[['Regular',199],['Medium',299]]],
    ['Paneer Makhani Pizza','Pizza','Paneer, makhani sauce, cheese',1,1,[['Regular',250],['Medium',350]]],
    ['Farm House Pizza','Pizza','Loaded garden vegetables, cheese',1,0,[['Regular',210],['Medium',310]]],
    ['Veg Burger','Burgers','Crispy veg patty, house sauce',1,0,[['Single',170]]],
    ['Aloo Tikki Burger','Burgers','Spiced aloo tikki, mint mayo',1,1,[['Single',90]]],
    ['Paneer Tikka Sandwich','Sandwiches','Grilled paneer tikka sandwich',1,1,[['Regular',210]]],
    ['Peri Peri Paneer Sandwich','Sandwiches','Peri peri paneer, grilled bread',1,0,[['Regular',220]]],
    ['White Sauce Pasta','Pasta','Creamy alfredo sauce pasta',1,0,[['Regular',270]]],
    ['Cheese Alfredo Pasta','Pasta','Extra cheese alfredo pasta',1,0,[['Regular',250]]],
    ['Classic French Fries','Fries','Golden salted fries',1,0,[['Regular',130],['Large',180]]],
    ['Cheese Loaded Fries','Fries','Fries with cheese sauce',1,0,[['Regular',200]]],
    ['Chocolate Shake','Desserts','Thick chocolate milkshake',1,1,[['Regular',199]]],
    ['Kitkat Shake','Desserts','Kitkat blended shake',1,0,[['Regular',210]]],
    ['Oreo Shake','Desserts','Oreo cookie shake',1,0,[['Regular',210]]],
    ['Virgin Mojito','Beverages','Mint, lime, soda',1,1,[['Regular',149]]],
    ['Cold Drink','Beverages','Chilled soft drink 250ml',1,0,[['250ml',55]]]
  ].map((m,i)=>({ id:'m'+(i+1), name:m[0], category:m[1], desc:m[2], veg:!!m[3], featured:!!m[4], available:true,
                 variants:m[5].map(v=>({label:v[0], price:v[1]})) })),
  orders: [], customers: [], waiterCalls: []
};

function loadDB(){
  if(!fs.existsSync(DB_FILE)){ fs.mkdirSync(path.dirname(DB_FILE), { recursive: true }); fs.writeFileSync(DB_FILE, JSON.stringify(SEED,null,2)); return structuredClone(SEED); }
  try { return JSON.parse(fs.readFileSync(DB_FILE,'utf8')); } catch { return structuredClone(SEED); }
}
let db = loadDB();
const save = () => fs.writeFileSync(DB_FILE, JSON.stringify(db,null,2));
const id = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2,7);

function send(res, code, obj){
  const body = typeof obj === 'string' ? obj : JSON.stringify(obj);
  res.writeHead(code, {'Content-Type': typeof obj === 'string' ? 'text/html' : 'application/json'});
  res.end(body);
}
const sessions = new Map(); // token -> { exp }
const sha = v => crypto.createHash('sha256').update(String(v)).digest('hex');
function adminToken(req){ const h = req.headers.authorization || ''; return h.startsWith('Bearer ') ? h.slice(7) : ''; }
function isAdmin(req){ const t = adminToken(req); const s = sessions.get(t); return !!(s && s.exp > Date.now()); }
function needAdmin(req, res){ if(!isAdmin(req)){ send(res, 401, { error: 'Admin login required' }); return false; } return true; }
function body(req){ return new Promise(r=>{ let d=''; req.on('data',c=>d+=c); req.on('end',()=>{ try{r(JSON.parse(d||'{}'))}catch{r({})} }); }); }

const server = http.createServer(async (req,res)=>{
  const u = new URL(req.url, 'http://localhost');
  const p = u.pathname;

  // ---------- API ----------
  if(p === '/api/bootstrap' && req.method==='GET'){
    return send(res,200,{ settings: db.settings, menu: db.menu });
  }
  if(p === '/api/orders' && req.method==='POST'){
    const b = await body(req);
    if(!b.items || !b.items.length) return send(res,400,{error:'Cart is empty'});
    if(!b.name || !b.mobile) return send(res,400,{error:'Name and mobile are required'});
    // Server-side price check: never trust frontend prices
    let total = 0;
    const items = b.items.map(it=>{
      const m = db.menu.find(x=>x.id===it.id); if(!m) throw new Error('Bad item');
      const v = m.variants.find(x=>x.label===it.variant) || m.variants[0];
      total += v.price * it.qty;
      return { id:m.id, name:m.name, variant:v.label, price:v.price, qty:it.qty };
    });
    const order = { id:id('o'), items, total, name:b.name, mobile:String(b.mobile),
      instructions:b.instructions||'', guests:b.guests||1, table:Number(b.table)||1,
      status:'Pending', createdAt:new Date().toISOString() };
    db.orders.unshift(order);
    // Save / update customer (retention)
    let c = db.customers.find(x=>x.mobile===order.mobile);
    if(!c){ c = { id:id('c'), name:order.name, mobile:order.mobile, visits:0, totalSpent:0, stamps:0, lastVisit:null }; db.customers.push(c); }
    c.name = order.name; c.visits += 1; c.totalSpent += total; c.stamps += 1; c.lastVisit = order.createdAt;
    if(c.stamps >= (db.settings.stampGoal||5)) c.rewardReady = true;
    save();
    return send(res,201,{ order, customer:{ stamps:c.stamps, rewardReady:!!c.rewardReady } });
  }
  if(p === '/api/orders/track' && req.method==='GET'){
    const mobile = u.searchParams.get('mobile')||'';
    return send(res,200,{ orders: db.orders.filter(o=>o.mobile===mobile).slice(0,10) });
  }
  if(p === '/api/waiter' && req.method==='POST'){
    const b = await body(req);
    const call = { id:id('w'), table:Number(b.table)||1, createdAt:new Date().toISOString(), done:false };
    db.waiterCalls.unshift(call); save();
    return send(res,201,{ call });
  }
  if(p === '/api/admin/login' && req.method==='POST'){
    const b = await body(req);
    if(b.username === db.settings.adminUser && sha(b.password) === db.settings.adminPassHash){
      const token = crypto.randomBytes(24).toString('hex');
      sessions.set(token, { exp: Date.now() + 8*3600*1000 });
      return send(res,200,{ token });
    }
    return send(res,401,{ error: 'Wrong username or password' });
  }
  if(p === '/api/admin/change-password' && req.method==='POST'){
    if(!needAdmin(req,res)) return;
    const b = await body(req);
    if(sha(b.current) !== db.settings.adminPassHash) return send(res,401,{ error: 'Current password is wrong' });
    if(!b.next || String(b.next).length < 6) return send(res,400,{ error: 'New password must be at least 6 characters' });
    db.settings.adminPassHash = sha(b.next); save();
    return send(res,200,{ ok:true });
  }
  if(p === '/api/admin' && req.method==='GET'){
    if(!needAdmin(req,res)) return;
    const today = new Date().toDateString();
    const todays = db.orders.filter(o=>new Date(o.createdAt).toDateString()===today && o.status!=='Cancelled');
    const top = {};
    db.orders.forEach(o=>o.items.forEach(i=>{ top[i.name]=(top[i.name]||0)+i.qty; }));
    const days = db.settings.comeBackDays||21, cutoff = Date.now() - days*864e5;
    return send(res,200,{
      orders: db.orders, customers: db.customers, waiterCalls: db.waiterCalls, settings: db.settings, menu: db.menu,
      stats: { todayOrders: todays.length, todayRevenue: todays.reduce((s,o)=>s+o.total,0),
        totalCustomers: db.customers.length,
        repeatRate: db.customers.length ? Math.round(db.customers.filter(c=>c.visits>1).length/db.customers.length*100) : 0,
        topItems: Object.entries(top).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([name,qty])=>({name,qty})) },
      comeBack: db.customers.filter(c=>c.lastVisit && new Date(c.lastVisit).getTime() < cutoff)
    });
  }
  const orderMatch = p.match(/^\/api\/orders\/(\w+)\/status$/);
  if(orderMatch && req.method==='PATCH'){
    if(!needAdmin(req,res)) return;
    const b = await body(req); const o = db.orders.find(x=>x.id===orderMatch[1]);
    if(!o) return send(res,404,{error:'Order not found'});
    o.status = b.status; save(); return send(res,200,{order:o});
  }
  if(p === '/api/menu' && req.method==='POST'){
    if(!needAdmin(req,res)) return;
    const b = await body(req);
    const item = { id:id('m'), name:b.name, category:b.category||'Coffee', desc:b.desc||'', veg:!!b.veg,
      featured:!!b.featured, available:true, variants:(b.variants&&b.variants.length)?b.variants:[{label:'Regular',price:Number(b.price)||0}] };
    db.menu.push(item); save(); return send(res,201,{item});
  }
  const menuMatch = p.match(/^\/api\/menu\/(\w+)$/);
  if(menuMatch && req.method==='PATCH'){
    if(!needAdmin(req,res)) return;
    const b = await body(req); const m = db.menu.find(x=>x.id===menuMatch[1]);
    if(!m) return send(res,404,{error:'Item not found'});
    Object.assign(m, b); save(); return send(res,200,{item:m});
  }
  if(menuMatch && req.method==='DELETE'){
    if(!needAdmin(req,res)) return;
    db.menu = db.menu.filter(x=>x.id!==menuMatch[1]); save(); return send(res,200,{ok:true});
  }
  if(p === '/api/settings' && req.method==='PATCH'){
    if(!needAdmin(req,res)) return;
    const b = await body(req); Object.assign(db.settings, b); save(); return send(res,200,{settings:db.settings});
  }
  if(p === '/api/waiter/done' && req.method==='POST'){
    if(!needAdmin(req,res)) return;
    const b = await body(req); const w = db.waiterCalls.find(x=>x.id===b.id); if(w) w.done = true; save();
    return send(res,200,{ok:true});
  }
  if(p.startsWith('/api/')) return send(res,404,{error:'Not found'});

  // ---------- Static files ----------
  let file = p === '/' ? '/index.html' : p;
  const fp = path.join(PUBLIC, file);
  if(!fp.startsWith(PUBLIC) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory())
    return send(res,200, fs.readFileSync(path.join(PUBLIC,'index.html'),'utf8')); // SPA fallback (handles /order?table=5)
  const types = {'.html':'text/html','.css':'text/css','.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'};
  res.writeHead(200, {'Content-Type': types[path.extname(fp)]||'text/plain'});
  res.end(fs.readFileSync(fp));
});
server.listen(PORT, ()=> console.log(`BREW & BITES running at http://localhost:${PORT}`));
