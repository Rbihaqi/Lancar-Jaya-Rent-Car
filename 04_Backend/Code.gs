/**
 * Lancar Jaya Rent Car — Group 7
 * Google Apps Script backend for the supplied team website.
 * Database: Google Sheets. Frontend: Index.html via HTMLService.
 * Project timezone: Asia/Jakarta.
 */

const LJ = {
  TZ: 'Asia/Jakarta',
  SHEETS: {
    Cars: ['car_id','model','type','seats','transmission','price_per_day','plate_no','driver_only','status','color'],
    Addons: ['code','name','price','unit','customer_selectable','charging_basis','is_active'],
    Drivers: ['driver_id','name','gender','is_active','notes'],
    Rentals: ['rental_id','created_at','car_id','pickup_date','return_date','pickup_time','days','with_driver','addons_json','delivery_address','customer_name','wa_number','car_price','addon_price','manual_addon_fee','discount','total_price','voucher_used','driver_pref','driver_pref_requested','driver_id','driver_wait','status','docs_checked','odometer_out','odometer_in','actual_return','late_fee','late_fee_review_required','pricing_review_required','notes'],
    Customers: ['wa_number','name','total_rentals','stamps','voucher_available','joined_date'],
    Reviews: ['review_id','rental_id','wa_number','car_id','rating','comment','date'],
    Settings: ['key','value']
  },
  CAR_SEED: [
    ['C01','Toyota Agya','City car',5,'Manual',250000,'B 1021 LJA',false,'Active','#c41e33'],
    ['C02','Honda Brio Satya','City car',5,'Automatic',275000,'B 1734 LJB',false,'Active','#e7e2d6'],
    ['C03','Daihatsu Xenia','MPV',7,'Manual',325000,'B 2210 LJC',false,'Active','#3a6ea5'],
    ['C04','Toyota Avanza Manual','MPV',7,'Manual',350000,'B 2468 LJD',false,'Active','#2b2d31'],
    ['C05','Toyota Avanza Automatic','MPV',7,'Automatic',375000,'B 2579 LJE',false,'Active','#9aa0a8'],
    ['C06','Mitsubishi Xpander','MPV',7,'Automatic',450000,'B 3112 LJF',false,'Active','#7a1f2b'],
    ['C07','Toyota Innova Reborn','Premium MPV',7,'Automatic',600000,'B 3388 LJG',false,'Active','#4a4f57'],
    ['C08','Toyota Hiace Commuter','Van',15,'Manual',1200000,'B 7015 LJH',true,'Active','#f1efe9']
  ],
  ADDON_SEED: [
    ['A01','Driver',200000,'per day',true,'Confirmed: per day',true],
    ['A02','Child car seat',50000,'basis pending',true,'TBD — final amount set by Admin before confirmation',true],
    ['A03','Cikarang delivery and pickup',75000,'basis pending',true,'TBD — final amount set by Admin before confirmation',true],
    ['A04','Extra driver hour',30000,'per hour',false,'Separate from late fee; not automatically applied',true]
  ],
  DRIVER_SEED: [
    ['D01','Mas Ujang','Male',true,'Seeded from the supplied team website; verify operational roster before live use.'],
    ['D02','Pak Darto','Male',true,'Seeded from the supplied team website; verify operational roster before live use.']
  ],
  SETTINGS_SEED: [
    ['OPEN_TIME','07:00'],['CLOSE_TIME','21:00'],['MAX_DAYS','14'],['BOOKING_WINDOW_DAYS','30'],
    ['MAX_OVERLAPPING_DRIVER_RENTALS','2'],['LONG_RENT_DAYS','7'],['LONG_RENT_DISCOUNT','10'],
    ['LOYALTY_TARGET','5'],['LOYALTY_DISCOUNT','15'],['LATE_FEE_PERCENT','10'],
    ['TIME_SLOT_MINUTES','30'],['LATE_FEE_PARTIAL_HOUR_POLICY','Count completed whole hours only'],
    ['LATE_FEE_OVER_FOUR_HOURS','One full daily vehicle rate once the delay exceeds four hours'],
    ['LATE_FEE_OVER_24_HOURS','Manual review flag; no repeated daily charge is invented']
  ]
};

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Lancar Jaya Rent Car')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Lancar Jaya')
    .addItem('Setup database tabs', 'setupDatabase')
    .addItem('Run backend rule checks', 'testBackendRules')
    .addToUi();
}

/** Run once from the bound spreadsheet. Existing records are never cleared. */
function setupDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Open the target Google Sheet and run setupDatabase from its bound Apps Script project.');
  ss.setSpreadsheetTimeZone(LJ.TZ);
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', ss.getId());
  Object.keys(LJ.SHEETS).forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    const headers = LJ.SHEETS[name];
    if (sh.getLastRow() === 0) sh.getRange(1,1,1,headers.length).setValues([headers]);
    else {
      const existing = sh.getRange(1,1,1,Math.max(sh.getLastColumn(),1)).getDisplayValues()[0];
      if (existing.filter(String).length === 0) sh.getRange(1,1,1,headers.length).setValues([headers]);
      else if (headers.some((h,i) => existing[i] !== h)) {
        throw new Error('Header mismatch on ' + name + '. No data was changed. Please do not delete or reorder existing columns.');
      }
    }
    sh.setFrozenRows(1);
    sh.getRange(1,1,1,headers.length).setFontWeight('bold');
  });
  seedIfEmpty_('Cars', LJ.CAR_SEED);
  seedIfEmpty_('Addons', LJ.ADDON_SEED);
  seedIfEmpty_('Drivers', LJ.DRIVER_SEED);
  seedIfEmpty_('Settings', LJ.SETTINGS_SEED);
  ['Rentals','Customers','Reviews'].forEach(n => {
    const sh = ss.getSheetByName(n);
    sh.getRange(1,1,Math.max(sh.getMaxRows(),2),1).setNumberFormat('@');
  });
  SpreadsheetApp.flush();
  Logger.log('Database ready: ' + ss.getUrl());
  Logger.log('Next: set Script Properties ADMIN_PIN and ADMIN_WA (optional) and deploy as a web app.');
  return 'Database tabs are ready. Existing records were preserved.';
}

function seedIfEmpty_(sheetName, rows) {
  const sh = dbSheet_(sheetName);
  if (sh.getLastRow() > 1) return;
  if (rows && rows.length) sh.getRange(2,1,rows.length,rows[0].length).setValues(rows);
}

function db_() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (id) return SpreadsheetApp.openById(id);
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) return active;
  throw new Error('Database not configured. Open your Google Sheet, run setupDatabase(), then reload the web app.');
}
function dbSheet_(name) {
  const sh = db_().getSheetByName(name);
  if (!sh) throw new Error('Database tab missing: ' + name + '. Run setupDatabase() first.');
  return sh;
}
function readRows_(name) {
  const sh = dbSheet_(name), values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  const heads = values[0].map(String);
  return values.slice(1).filter(row => row.some(v => v !== '' && v !== null)).map(row => {
    const o = {};
    heads.forEach((h,i) => o[h] = row[i]);
    return o;
  });
}
function appendRow_(name, object) {
  const headers = LJ.SHEETS[name];
  dbSheet_(name).appendRow(headers.map(h => cellValue_(object[h])));
}
function cellValue_(v) {
  if (v === undefined || v === null) return '';
  if (typeof v === 'boolean') return v ? true : false;
  return v;
}
function updateByKey_(name, key, keyValue, patch) {
  const sh = dbSheet_(name), data = sh.getDataRange().getValues();
  if (!data.length) throw new Error('No header in ' + name + '.');
  const heads = data[0].map(String), keyCol = heads.indexOf(key);
  if (keyCol < 0) throw new Error('Missing key ' + key + ' in ' + name + '.');
  for (let i=1;i<data.length;i++) {
    if (String(data[i][keyCol]) === String(keyValue)) {
      Object.keys(patch).forEach(k => {
        const c = heads.indexOf(k);
        if (c >= 0) sh.getRange(i+1,c+1).setValue(cellValue_(patch[k]));
      });
      return true;
    }
  }
  return false;
}
function lockRun_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) throw new Error('The system is busy processing another request. Please try again.');
  try { return fn(); } finally { lock.releaseLock(); }
}
function truth_(v) { return v === true || String(v).toLowerCase() === 'true' || v === 1; }
function num_(v) { const n = Number(v); return Number.isFinite(n) ? n : 0; }
function dateStr_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, LJ.TZ, 'yyyy-MM-dd');
  return String(v || '').slice(0,10);
}
function nowStr_() { return Utilities.formatDate(new Date(), LJ.TZ, "yyyy-MM-dd'T'HH:mm:ss"); }
function today_() { return Utilities.formatDate(new Date(), LJ.TZ, 'yyyy-MM-dd'); }
function addDays_(s,n) { const [y,m,d] = s.split('-').map(Number); const dt = new Date(Date.UTC(y,m-1,d+n)); return Utilities.formatDate(dt,'UTC','yyyy-MM-dd'); }
function dayDiff_(a,b) { const [ay,am,ad]=a.split('-').map(Number),[by,bm,bd]=b.split('-').map(Number); return Math.round((Date.UTC(by,bm-1,bd)-Date.UTC(ay,am-1,ad))/86400000); }
function overlap_(aS,aE,bS,bE) { return aS <= bE && bS <= aE; }
function activeStatus_(s) { return ['Pending','Confirmed','On Rent'].indexOf(s) >= 0; }
function normalizeWa_(raw) {
  let w = String(raw || '').replace(/[\s-]/g,'');
  if (!w) throw new Error('Enter a WhatsApp number.');
  if (!/^\d+$/.test(w)) throw new Error('The WhatsApp number must contain digits only.');
  if (w.startsWith('0')) w = '62' + w.slice(1);
  if (w.length < 10 || w.length > 14) throw new Error('The WhatsApp number must have 10–14 digits.');
  return w;
}
function settings_() {
  const out = {};
  readRows_('Settings').forEach(r => out[String(r.key)] = String(r.value));
  const n = k => num_(out[k]);
  return {
    open_time: out.OPEN_TIME || '07:00', close_time: out.CLOSE_TIME || '21:00',
    max_days: n('MAX_DAYS') || 14, booking_window_days: n('BOOKING_WINDOW_DAYS') || 30,
    drivers_count: n('MAX_OVERLAPPING_DRIVER_RENTALS') || 2,
    long_rent_days: n('LONG_RENT_DAYS') || 7, long_rent_discount: n('LONG_RENT_DISCOUNT') || 10,
    loyalty_target: n('LOYALTY_TARGET') || 5, loyalty_discount: n('LOYALTY_DISCOUNT') || 15,
    late_fee_percent: n('LATE_FEE_PERCENT') || 10, time_slot_minutes: n('TIME_SLOT_MINUTES') || 30,
    admin_wa: PropertiesService.getScriptProperties().getProperty('ADMIN_WA') || ''
  };
}
function cars_() {
  return readRows_('Cars').map(r => ({
    car_id:String(r.car_id), model:String(r.model), type:String(r.type), seats:num_(r.seats),
    transmission:String(r.transmission), price_per_day:num_(r.price_per_day), plate_no:String(r.plate_no),
    driver_only:truth_(r.driver_only), status:String(r.status), color:String(r.color || '#777777')
  }));
}
function drivers_() {
  return readRows_('Drivers').map(r => ({driver_id:String(r.driver_id),id:String(r.driver_id),name:String(r.name),gender:String(r.gender),is_active:truth_(r.is_active),notes:String(r.notes || '')})).filter(d => d.is_active);
}
function rentals_() {
  return readRows_('Rentals').map(r => ({
    ...r, rental_id:String(r.rental_id), car_id:String(r.car_id), pickup_date:dateStr_(r.pickup_date), return_date:dateStr_(r.return_date),
    days:num_(r.days), with_driver:truth_(r.with_driver), addons:parseJsonArray_(r.addons_json),
    car_price:num_(r.car_price), addon_price:num_(r.addon_price), manual_addon_fee:num_(r.manual_addon_fee),
    discount:num_(r.discount), total_price:num_(r.total_price), voucher_used:truth_(r.voucher_used),
    driver_wait:truth_(r.driver_wait), docs_checked:truth_(r.docs_checked), odometer_out:num_(r.odometer_out),
    odometer_in:num_(r.odometer_in), late_fee:num_(r.late_fee), late_fee_review_required:truth_(r.late_fee_review_required),
    pricing_review_required:truth_(r.pricing_review_required)
  }));
}
function parseJsonArray_(v) { try { const a=JSON.parse(String(v||'[]')); return Array.isArray(a)?a:[]; } catch(e) { return []; } }
function customers_() {
  return readRows_('Customers').map(r => ({wa_number:String(r.wa_number),name:String(r.name),total_rentals:num_(r.total_rentals),stamps:num_(r.stamps),voucher_available:truth_(r.voucher_available),joined_date:dateStr_(r.joined_date)}));
}
function carById_(id) { return cars_().find(c => c.car_id === String(id)); }
function customerByWa_(wa) { return customers_().find(c => c.wa_number === wa); }
function withCar_(r) {
  const c = carById_(r.car_id), dr = drivers_().find(d => d.driver_id === String(r.driver_id));
  return {...r, model:c ? c.model : '', plate_no:c ? c.plate_no : '', driver_name:dr ? dr.name : '', driver_gender:dr ? dr.gender : ''};
}
function validateDates_(p,r) {
  if (!p || !r || !/^\d{4}-\d{2}-\d{2}$/.test(p) || !/^\d{4}-\d{2}-\d{2}$/.test(r)) throw new Error('Choose valid pickup and return dates.');
  const s = settings_(), t = today_();
  if (p <= t) throw new Error('Pickup must be from tomorrow onwards.');
  if (dayDiff_(t,p) > s.booking_window_days) throw new Error('Pickup can be at most 30 days ahead.');
  const days = dayDiff_(p,r);
  if (days < 1) throw new Error('The return date must be after the pickup date.');
  if (days > s.max_days) throw new Error('A rental lasts at most 14 days.');
  return days;
}
function validatePickupTime_(t) {
  const s = settings_();
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(t||''))) throw new Error('Choose a valid pickup time.');
  const mins = Number(t.slice(0,2))*60 + Number(t.slice(3,5));
  const start = Number(s.open_time.slice(0,2))*60 + Number(s.open_time.slice(3,5));
  const end = Number(s.close_time.slice(0,2))*60 + Number(s.close_time.slice(3,5));
  if (mins < start || mins > end) throw new Error('Pickup time must be between 07:00 and 21:00.');
  if ((mins-start) % s.time_slot_minutes !== 0) throw new Error('Choose a supported pickup time slot.');
}
function carAvailableInList_(list,carId,p,r,carStatus,excludeId) {
  if (carStatus !== 'Active') return false;
  return !list.some(x => x.car_id === String(carId) && x.rental_id !== String(excludeId||'') && activeStatus_(x.status) && overlap_(p,r,x.pickup_date,x.return_date));
}
function carBusy_(carId,p,r,excludeId) {
  return !carAvailableInList_(rentals_(),carId,p,r,'Active',excludeId);
}
function driverBusy_(driverId,p,r,excludeId) {
  return rentals_().some(x => String(x.driver_id) === String(driverId) && x.rental_id !== String(excludeId||'') && activeStatus_(x.status) && overlap_(p,r,x.pickup_date,x.return_date));
}
function driverSlotsAvailableCore_(allRentals,p,r,max,excludeId) {
  const list = allRentals.filter(x => truth_(x.with_driver) && !truth_(x.driver_wait) && x.rental_id !== String(excludeId||'') && activeStatus_(x.status));
  for (let day=p; day<=r; day=addDays_(day,1)) {
    const count = list.filter(x => x.pickup_date <= day && day <= x.return_date).length;
    if (count >= max) return false;
  }
  return true;
}
function driverSlotsAvailable_(p,r,excludeId) {
  return driverSlotsAvailableCore_(rentals_(),p,r,settings_().drivers_count,excludeId);
}
function freeDrivers_(p,r,excludeId) { return drivers_().filter(d => !driverBusy_(d.driver_id,p,r,excludeId)); }
function resolveDriverPreferenceCore_(requested,freeDrivers,slotsAvailable) {
  const pref = ['Any','Female','Male'].includes(requested) ? requested : 'Any';
  const female = freeDrivers.filter(d => d.gender === 'Female');
  const male = freeDrivers.filter(d => d.gender === 'Male');
  if (!slotsAvailable) return {effective:pref,wait:true,fallback:false};
  if (pref === 'Female') {
    if (female.length) return {effective:'Female',wait:false,fallback:false};
    if (male.length) return {effective:'Male',wait:false,fallback:true};
    return {effective:'Female',wait:true,fallback:false};
  }
  if (pref === 'Male') return male.length ? {effective:'Male',wait:false,fallback:false} : {effective:'Male',wait:true,fallback:false};
  return freeDrivers.length ? {effective:'Any',wait:false,fallback:false} : {effective:'Any',wait:true,fallback:false};
}
function resolveDriverPref_(requested,p,r,excludeId) {
  const free = freeDrivers_(p,r,excludeId);
  return {...resolveDriverPreferenceCore_(requested,free,driverSlotsAvailable_(p,r,excludeId)),free};
}
function eligibleDriver_(driver,r) {
  if (!driver || !driver.is_active) return false;
  const pref = String(r.driver_pref || 'Any');
  if (pref === 'Female' && driver.gender !== 'Female') return false;
  if (pref === 'Male' && driver.gender !== 'Male') return false;
  return true;
}
function resolveAssignmentPreference_(r,p,rDate) {
  let pref = String(r.driver_pref || 'Any');
  const free = freeDrivers_(p,rDate,r.rental_id);
  if (pref === 'Female' && !free.some(d => d.gender === 'Female') && free.some(d => d.gender === 'Male')) return {pref:'Male',note:'No female driver is available for these dates. The preference was automatically switched to male under BR-10.'};
  return {pref,note:''};
}
function pricingCore_(dailyRate,days,withDriver,voucherAvailable,settings) {
  const cfg=settings||{long_rent_days:7,long_rent_discount:10,loyalty_discount:15};
  const carPrice=days*dailyRate, driverFee=withDriver?200000*days:0;
  const longDiscount=days>=cfg.long_rent_days?Math.round(carPrice*cfg.long_rent_discount/100):0;
  const voucherDiscount=voucherAvailable?Math.round(carPrice*cfg.loyalty_discount/100):0;
  const discount=Math.max(longDiscount,voucherDiscount);
  return {carPrice,driverFee,discount,total:carPrice+driverFee-discount,voucherUsed:voucherDiscount>longDiscount&&voucherDiscount>0};
}
function calcQuote_(car,days,withDriver,addons,wa) {
  const s = settings_(), core=pricingCore_(car.price_per_day,days,withDriver,false,s), carPrice = core.carPrice;
  const lines = [], pending = [];
  let addonPrice = 0;
  if (withDriver) { const v = core.driverFee; lines.push({name:'Driver ('+days+' day'+(days>1?'s':'')+')',amount:v}); addonPrice += v; }
  const selected = Array.isArray(addons) ? addons : [];
  if (selected.indexOf('A02') >= 0) pending.push('Child car seat');
  if (selected.indexOf('A03') >= 0) pending.push('Cikarang delivery and pickup');
  const cust = wa ? customerByWa_(wa) : null;
  const priced=pricingCore_(car.price_per_day,days,withDriver,!!(cust&&cust.voucher_available),s);
  const voucherUsed = priced.voucherUsed;
  const discount = priced.discount;
  return {
    days, car_price:carPrice, addon_price:addonPrice, addon_lines:lines, pending_addons:pending,
    pricing_review_required:pending.length>0, discount,
    discount_type:!discount?'':voucherUsed?'Loyalty voucher (15% of car price)':'7-day discount (10% of car price)',
    voucher_used:voucherUsed, total_price:carPrice+addonPrice-discount
  };
}
function lateFeeAmount_(dailyRate,wholeHours,percent) {
  if (!(wholeHours > 0)) return 0;
  return wholeHours > 4 ? dailyRate : Math.round(dailyRate * percent / 100 * wholeHours);
}
function lateFeeResult_(r,actual,car) {
  if (!actual || !r || !car) return {amount:0,whole_hours:0,review_required:false};
  const planned = new Date(r.return_date+'T'+r.pickup_time+':00+07:00');
  const actualDate = new Date(String(actual).replace(' ','T') + (String(actual).length===16 ? ':00+07:00' : ''));
  const diffMs = actualDate.getTime() - planned.getTime();
  if (!Number.isFinite(diffMs) || diffMs <= 0) return {amount:0,whole_hours:0,review_required:false};
  const wholeHours = Math.floor(diffMs / 3600000);
  if (wholeHours <= 0) return {amount:0,whole_hours:0,review_required:false};
  const amount = lateFeeAmount_(car.price_per_day,wholeHours,settings_().late_fee_percent);
  return {amount,whole_hours:wholeHours,review_required:wholeHours>24};
}
function nextRentalId_() {
  const d = today_(), prefix = 'RN-'+d.replace(/-/g,'')+'-';
  const ids = rentals_().map(r => String(r.rental_id)).filter(x => x.indexOf(prefix)===0);
  const max = ids.reduce((m,id)=>Math.max(m,Number(id.slice(prefix.length))||0),0);
  return prefix + String(max+1).padStart(3,'0');
}
function requirePin_(d) {
  const expected = PropertiesService.getScriptProperties().getProperty('ADMIN_PIN');
  if (!expected) throw new Error('Admin PIN is not configured. Add ADMIN_PIN in Apps Script Project Settings → Script properties.');
  if (String(d.pin||'') !== expected) throw new Error('Wrong PIN.');
}
function ok_(data) { return {ok:true,data:data,message:''}; }

/** Single client-server bridge. All write actions are validated server-side. */
function apiBridge(action,data) {
  try {
    const d = data || {};
    const handlers = {
      getSettings: () => settings_(),
      getCars: () => getCars_(),
      getAddons: () => readRows_('Addons').map(r=>({code:String(r.code),name:String(r.name),price:num_(r.price),unit:String(r.unit),customer_selectable:truth_(r.customer_selectable),charging_basis:String(r.charging_basis),is_active:truth_(r.is_active)})),
      getAvailability: () => getAvailability_(d),
      getQuote: () => getQuote_(d),
      createRental: () => lockRun_(()=>createRental_(d)),
      getLoyalty: () => getLoyalty_(d),
      createReview: () => lockRun_(()=>createReview_(d)),
      getLatestReviews: () => getLatestReviews_(),
      adminLogin: () => { requirePin_(d); return true; },
      getAdminRentals: () => { requirePin_(d); return rentals_().map(withCar_).sort((a,b)=>a.pickup_date<b.pickup_date?1:-1); },
      getAllCars: () => { requirePin_(d); return cars_(); },
      getDrivers: () => { requirePin_(d); return drivers_(); },
      setCarStatus: () => lockRun_(()=>setCarStatus_(d)),
      updateStatus: () => lockRun_(()=>updateStatus_(d)),
      assignDriver: () => lockRun_(()=>assignDriver_(d)),
      setFinalAddonPrice: () => lockRun_(()=>setFinalAddonPrice_(d)),
      runAcceptanceChecks: () => runAcceptanceChecks_(),
      getReport: () => { requirePin_(d); return getReport_(d); },
      resetDemo: () => { requirePin_(d); throw new Error('Demo reset is disabled for the shared database. No customer or rental records can be reset from this application.'); }
    };
    if (!handlers[action]) throw new Error('Unknown action: '+action);
    return ok_(handlers[action]());
  } catch (err) {
    return {ok:false,data:null,message:err && err.message ? err.message : String(err)};
  }
}

function getCars_() {
  const cars = cars_().filter(c=>c.status==='Active');
  const rev = readRows_('Reviews');
  return cars.map(c=>{
    const list=rev.filter(x=>String(x.car_id)===c.car_id), avg=list.length?list.reduce((s,x)=>s+num_(x.rating),0)/list.length:0;
    return {...c,rating:avg,reviews:list.length};
  });
}
function getAvailability_(d) {
  validateDates_(d.pickup_date,d.return_date);
  const wd = truth_(d.with_driver), pref = String(d.driver_pref||'Any');
  const resolved = wd ? resolveDriverPref_(pref,d.pickup_date,d.return_date) : {effective:'Any',wait:false,fallback:false};
  return {
    days:dayDiff_(d.pickup_date,d.return_date),
    driver_full:wd && resolved.wait,
    effective_driver_pref:resolved.effective,
    preference_fallback:!!resolved.fallback,
    driver_message:resolved.fallback?'No female driver is available for these dates; the preference has automatically switched to male.':(wd&&resolved.wait?'No suitable driver is currently available. The request can remain Pending until the company confirms availability.':''),
    cars:getCars_().filter(c=>(wd||!c.driver_only)&&!carBusy_(c.car_id,d.pickup_date,d.return_date))
  };
}
function getQuote_(d) {
  const days=validateDates_(d.pickup_date,d.return_date), car=carById_(d.car_id);
  if (!car || car.status!=='Active') throw new Error('This car cannot be booked right now.');
  const wd=truth_(d.with_driver);
  if (car.driver_only && !wd) throw new Error('The Hiace (C08) can only be rented with a driver.');
  if (carBusy_(car.car_id,d.pickup_date,d.return_date)) throw new Error('This car is no longer available for those dates.');
  const wa=d.wa_number?normalizeWa_(d.wa_number):null;
  return calcQuote_(car,days,wd,d.addons||[],wa);
}
function createRental_(d) {
  if (!String(d.customer_name||'').trim()) throw new Error('Enter your name.');
  const wa=normalizeWa_(d.wa_number), days=validateDates_(d.pickup_date,d.return_date), car=carById_(d.car_id), wd=truth_(d.with_driver);
  if (!car || car.status!=='Active') throw new Error('This car cannot be booked right now.');
  if (car.driver_only && !wd) throw new Error('The Hiace (C08) can only be rented with a driver.');
  validatePickupTime_(d.pickup_time);
  if (!wd && !truth_(d.docs_ack)) throw new Error('Self-drive needs your KTP and SIM A at pickup: tick the box.');
  if (carBusy_(car.car_id,d.pickup_date,d.return_date)) throw new Error('Sorry, someone just booked this car for those dates.');
  const selected = Array.isArray(d.addons) ? d.addons.map(String).filter(x=>['A02','A03'].includes(x)) : [];
  if (selected.indexOf('A03')>=0 && !String(d.delivery_address||'').trim()) throw new Error('Enter the delivery address.');
  const requestedPref = wd && ['Any','Female','Male'].includes(d.driver_pref) ? d.driver_pref : 'Any';
  const driverResolution = wd ? resolveDriverPref_(requestedPref,d.pickup_date,d.return_date) : {effective:'',wait:false,fallback:false};
  let customer=customerByWa_(wa);
  if (!customer) {
    customer={wa_number:wa,name:String(d.customer_name).trim(),total_rentals:0,stamps:0,voucher_available:false,joined_date:today_()};
    appendRow_('Customers',customer);
  } else if (String(customer.name)!==String(d.customer_name).trim()) {
    updateByKey_('Customers','wa_number',wa,{name:String(d.customer_name).trim()});
  }
  const q=calcQuote_(car,days,wd,selected,wa);
  const voucherUsed=q.voucher_used;
  const id=nextRentalId_();
  const record={
    rental_id:id,created_at:nowStr_(),car_id:car.car_id,pickup_date:d.pickup_date,return_date:d.return_date,
    pickup_time:d.pickup_time,days,with_driver:wd,addons_json:JSON.stringify(selected),delivery_address:String(d.delivery_address||'').trim(),
    customer_name:String(d.customer_name).trim(),wa_number:wa,car_price:q.car_price,addon_price:q.addon_price,manual_addon_fee:0,
    discount:q.discount,total_price:q.total_price,voucher_used:voucherUsed,driver_pref:wd?driverResolution.effective:'',
    driver_pref_requested:wd?requestedPref:'',driver_id:'',driver_wait:wd?driverResolution.wait:false,status:'Pending',
    docs_checked:false,odometer_out:'',odometer_in:'',actual_return:'',late_fee:0,late_fee_review_required:false,
    pricing_review_required:q.pricing_review_required,notes:''
  };
  appendRow_('Rentals',record);
  if (voucherUsed) updateByKey_('Customers','wa_number',wa,{voucher_available:false,stamps:0});
  return {...withCar_({...record,addons:selected}),preference_fallback:!!driverResolution.fallback,driver_message:driverResolution.fallback?'Female preference was automatically switched to Male because no female driver is available for these dates.':(record.driver_wait?'No driver is free for this date range; the company must confirm availability before the rental can be Confirmed.':''),quote:q};
}
function getLoyalty_(d) {
  const wa=normalizeWa_(d.wa_number),customer=customerByWa_(wa);
  if (!customer) return {found:false,wa_number:wa};
  const cars=Object.fromEntries(cars_().map(c=>[c.car_id,c]));
  const reviews=readRows_('Reviews');
  const history=rentals_().filter(r=>r.wa_number===wa).sort((a,b)=>a.pickup_date<b.pickup_date?1:-1).map(r=>({
    rental_id:r.rental_id,car_id:r.car_id,model:cars[r.car_id]?cars[r.car_id].model:'',pickup_date:r.pickup_date,
    return_date:r.return_date,days:r.days,total_price:r.total_price,late_fee:r.late_fee,status:r.status,
    has_review:reviews.some(v=>String(v.rental_id)===r.rental_id)
  }));
  return {...customer,found:true,history};
}
function reviewEligible_(status,alreadyReviewed) { return status==='Completed' && !alreadyReviewed; }
function createReview_(d) {
  const wa=normalizeWa_(d.wa_number),r=rentals_().find(x=>x.rental_id===String(d.rental_id));
  if (!r) throw new Error('Rental not found.');
  if (r.wa_number!==wa) throw new Error('This rental belongs to another number.');
  const alreadyReviewed=readRows_('Reviews').some(v=>String(v.rental_id)===r.rental_id);
  if (!reviewEligible_(r.status,alreadyReviewed)) throw new Error(r.status!=='Completed'?'Reviews are only for completed rentals.':'This rental already has a review.');
  const rating=num_(d.rating),comment=String(d.comment||'').trim();
  if (!(rating>=1&&rating<=5&&Number.isInteger(rating))) throw new Error('Choose 1 to 5 stars.');
  if (comment.length>200) throw new Error('Keep the comment under 200 characters.');
  const id='RV-'+String(readRows_('Reviews').length+1).padStart(3,'0');
  const row={review_id:id,rental_id:r.rental_id,wa_number:wa,car_id:r.car_id,rating,comment,date:today_()};
  appendRow_('Reviews',row); return row;
}
function getLatestReviews_() {
  const reviews=readRows_('Reviews'), cars=Object.fromEntries(cars_().map(c=>[c.car_id,c])), rentals=rentals_();
  const avg=reviews.length?reviews.reduce((s,r)=>s+num_(r.rating),0)/reviews.length:0;
  const latest=reviews.sort((a,b)=>String(a.date)<String(b.date)?1:-1).slice(0,3).map(v=>{
    const fullName=(rentals.find(r=>r.rental_id===String(v.rental_id))||{}).customer_name||'Customer';
    return {rating:num_(v.rating),comment:String(v.comment||''),date:dateStr_(v.date),name:String(fullName).trim().split(/\s+/)[0]||'Customer',model:cars[v.car_id]?cars[v.car_id].model:''};
  });
  return {avg,count:reviews.length,latest};
}
function setCarStatus_(d) {
  requirePin_(d); const status=d.status==='Maintenance'?'Maintenance':'Active';
  if (!cars_().some(c=>c.car_id===String(d.car_id))) throw new Error('Car not found.');
  updateByKey_('Cars','car_id',d.car_id,{status}); return {car_id:d.car_id,status};
}
function isAllowedTransition_(from,to) {
  const allowed={Pending:['Confirmed','Cancelled'],Confirmed:['On Rent','Cancelled'],'On Rent':['Completed']};
  return (allowed[from]||[]).includes(to);
}
function updateStatus_(d) {
  requirePin_(d);
  const r=rentals_().find(x=>x.rental_id===String(d.rental_id));
  if (!r) throw new Error('Rental not found.');
  if (!isAllowedTransition_(r.status,d.status)) throw new Error('Cannot change '+r.status+' to '+d.status+'.');
  if (d.status==='Confirmed') {
    if (r.pricing_review_required) throw new Error('Review and save the final add-on amount before confirming this rental.');
    if (r.with_driver && (!r.driver_id || r.driver_wait)) throw new Error('Assign an available driver before confirming a with-driver rental.');
  }
  let reward=false,patch={status:d.status};
  const cust=customerByWa_(r.wa_number),s=settings_();
  if (d.status==='On Rent') {
    if (!truth_(d.docs_checked)) throw new Error('Tick the document check first.');
    const o=num_(d.odometer_out); if (!(o>0)) throw new Error('Enter the odometer reading at pickup.');
    patch.docs_checked=true; patch.odometer_out=o;
  }
  if (d.status==='Completed') {
    const o=num_(d.odometer_in); if (!(o>r.odometer_out)) throw new Error('Odometer at return must be higher than at pickup ('+r.odometer_out+').');
    if (!d.actual_return) throw new Error('Enter the actual return date and time.');
    const car=carById_(r.car_id),fee=lateFeeResult_(r,d.actual_return,car);
    patch.odometer_in=o; patch.actual_return=d.actual_return; patch.late_fee=fee.amount; patch.late_fee_review_required=fee.review_required;
    if (cust) {
      const nextTotal=cust.total_rentals+1, nextStamps=Math.min(cust.stamps+1,s.loyalty_target);
      const hasVoucher=cust.voucher_available || nextStamps>=s.loyalty_target;
      patch._customer={total_rentals:nextTotal,stamps:nextStamps,voucher_available:hasVoucher};
      reward=!cust.voucher_available && nextStamps>=s.loyalty_target;
    }
  }
  if (d.status==='Cancelled' && r.voucher_used && cust) updateByKey_('Customers','wa_number',r.wa_number,{voucher_available:true,stamps:s.loyalty_target});
  const customerPatch=patch._customer; delete patch._customer;
  updateByKey_('Rentals','rental_id',r.rental_id,patch);
  if (customerPatch) updateByKey_('Customers','wa_number',r.wa_number,customerPatch);
  const updated=rentals_().find(x=>x.rental_id===r.rental_id);
  return {rental:withCar_(updated),reward,late_fee_review_required:!!updated.late_fee_review_required};
}
function assignDriver_(d) {
  requirePin_(d);
  const r=rentals_().find(x=>x.rental_id===String(d.rental_id));
  if (!r) throw new Error('Rental not found.');
  if (!r.with_driver) throw new Error('This is a self-drive rental.');
  if (!activeStatus_(r.status)) throw new Error('Drivers can only be assigned to Pending, Confirmed or On Rent rentals.');
  const driver=drivers_().find(x=>x.driver_id===String(d.driver_id));
  if (!driver) throw new Error('Choose an active driver.');
  if (!driverSlotsAvailable_(r.pickup_date,r.return_date,r.rental_id)) throw new Error('The maximum of two overlapping with-driver rentals is already reserved for these dates.');
  const prefResolution=resolveAssignmentPreference_(r,r.pickup_date,r.return_date);
  const pref=prefResolution.pref;
  if (pref==='Female' && driver.gender!=='Female') throw new Error('This rental still requires a female driver.');
  if (pref==='Male' && driver.gender!=='Male') throw new Error('This rental requires a male driver.');
  if (driverBusy_(driver.driver_id,r.pickup_date,r.return_date,r.rental_id)) throw new Error(driver.name+' already drives another rental on these dates.');
  if (pref==='Female' && !drivers_().some(x=>x.gender==='Female' && !driverBusy_(x.driver_id,r.pickup_date,r.return_date,r.rental_id)) && driver.gender==='Male') throw new Error('BR-10 fallback can only be applied after confirming no female driver is free. Refresh and retry.');
  updateByKey_('Rentals','rental_id',r.rental_id,{driver_id:driver.driver_id,driver_wait:false,driver_pref:pref});
  const updated=rentals_().find(x=>x.rental_id===r.rental_id);
  const note=prefResolution.note || (r.driver_pref_requested==='Female' && pref==='Male' ? 'No female driver is available; driver preference automatically switched to male under BR-10.' : '');
  return {rental:withCar_(updated),note};
}
function setFinalAddonPrice_(d) {
  requirePin_(d);
  const r=rentals_().find(x=>x.rental_id===String(d.rental_id));
  if (!r) throw new Error('Rental not found.');
  if (!r.pricing_review_required) throw new Error('This rental does not require add-on price review.');
  if (!['Pending','Confirmed'].includes(r.status)) throw new Error('Final add-on pricing can only be reviewed before pickup.');
  if (d.amount===undefined || d.amount===null || String(d.amount).trim()==='') throw new Error('Enter the final add-on amount.');
  const amount=num_(d.amount);
  if (amount<0 || !Number.isFinite(amount) || !Number.isInteger(amount)) throw new Error('Enter a valid non-negative whole-rupiah amount.')
  const addonPrice=(r.with_driver?200000*r.days:0)+amount;
  const total=r.car_price+addonPrice-r.discount;
  updateByKey_('Rentals','rental_id',r.rental_id,{manual_addon_fee:amount,addon_price:addonPrice,total_price:total,pricing_review_required:false,notes:(r.notes? r.notes+' | ':'')+'Admin confirmed pending add-on amount: Rp'+amount});
  return withCar_(rentals_().find(x=>x.rental_id===r.rental_id));
}
function getReport_(d) {
  if (!/^\d{4}-\d{2}$/.test(String(d.month||''))) throw new Error('Choose a valid report month.');
  const [y,m]=d.month.split('-').map(Number),dim=new Date(y,m,0).getDate(),first=d.month+'-01',last=d.month+'-'+String(dim).padStart(2,'0');
  const all=rentals_(),inMonth=all.filter(r=>r.pickup_date>=first&&r.pickup_date<=last),done=inMonth.filter(r=>r.status==='Completed');
  const daily=Array(dim).fill(0); done.forEach(r=>daily[Number(r.pickup_date.slice(8))-1]+=r.total_price+r.late_fee);
  const cars=cars_().map(c=>{
    let days=0;
    all.filter(r=>r.car_id===c.car_id&&['Completed','On Rent','Confirmed'].includes(r.status)).forEach(r=>{
      for(let day=r.pickup_date;day<r.return_date;day=addDays_(day,1)) if(day>=first&&day<=last) days++;
    });
    const mine=inMonth.filter(r=>r.car_id===c.car_id&&r.status!=='Cancelled');
    const km=mine.filter(r=>r.status==='Completed').reduce((s,r)=>s+(r.odometer_in-r.odometer_out||0),0);
    const review=readRows_('Reviews').filter(v=>String(v.car_id)===c.car_id);
    return {car_id:c.car_id,model:c.model,km,rentals:mine.length,days,utilization:Math.min(1,days/dim),income:mine.filter(r=>r.status==='Completed').reduce((s,r)=>s+r.total_price+r.late_fee,0),rating:review.length?review.reduce((s,r)=>s+num_(r.rating),0)/review.length:0};
  });
  return {month:d.month,dim,daily,total_income:daily.reduce((a,b)=>a+b,0),completed:done.length,avg_days:done.length?done.reduce((s,r)=>s+r.days,0)/done.length:0,cancel_rate:inMonth.length?inMonth.filter(r=>r.status==='Cancelled').length/inMonth.length:0,utilization:cars.length?cars.reduce((s,c)=>s+c.utilization,0)/cars.length:0,km:cars.reduce((s,c)=>s+c.km,0),cars,rows:inMonth.map(withCar_)};
}

/** QA rule suite: synthetic records only; it never writes to the linked Sheet. */
function runAcceptanceChecks_() {
  const m1Cases = [
    ['Same dates as Confirmed rental',[['2026-12-20','2026-12-24','Confirmed','C01']], '2026-12-20','2026-12-24','C01',false],
    ['Inside an existing rental',[['2026-12-20','2026-12-24','Confirmed','C01']], '2026-12-21','2026-12-23','C01',false],
    ['Overlaps the start',[['2026-12-20','2026-12-24','Confirmed','C01']], '2026-12-18','2026-12-21','C01',false],
    ['Overlaps the end',[['2026-12-20','2026-12-24','Confirmed','C01']], '2026-12-23','2026-12-26','C01',false],
    ['Covers the whole existing rental',[['2026-12-20','2026-12-24','Confirmed','C01']], '2026-12-19','2026-12-25','C01',false],
    ['Returns on existing pickup day',[['2026-12-20','2026-12-24','Confirmed','C01']], '2026-12-17','2026-12-20','C01',false],
    ['Picks up on existing return day',[['2026-12-20','2026-12-24','Confirmed','C01']], '2026-12-24','2026-12-26','C01',false],
    ['Ends day before existing pickup',[['2026-12-20','2026-12-24','Confirmed','C01']], '2026-12-17','2026-12-19','C01',true],
    ['Starts day after existing return',[['2026-12-20','2026-12-24','Confirmed','C01']], '2026-12-25','2026-12-27','C01',true],
    ['Existing Pending rental blocks',[['2026-12-20','2026-12-24','Pending','C01']], '2026-12-22','2026-12-23','C01',false],
    ['Existing On Rent rental blocks',[['2026-12-20','2026-12-24','On Rent','C01']], '2026-12-22','2026-12-23','C01',false],
    ['Existing Completed rental does not block',[['2026-12-20','2026-12-24','Completed','C01']], '2026-12-22','2026-12-23','C01',true],
    ['Existing Cancelled rental does not block',[['2026-12-20','2026-12-24','Cancelled','C01']], '2026-12-22','2026-12-23','C01',true],
    ['Fits between two rentals',[['2026-12-20','2026-12-21','Confirmed','C01'],['2026-12-25','2026-12-27','Confirmed','C01']], '2026-12-22','2026-12-24','C01',true],
    ['One day too long for gap',[['2026-12-20','2026-12-21','Confirmed','C01'],['2026-12-25','2026-12-27','Confirmed','C01']], '2026-12-22','2026-12-25','C01',false],
    ['Different car does not block',[['2026-12-20','2026-12-24','Confirmed','C01']], '2026-12-22','2026-12-23','C02',true],
    ['One-day rental on free dates',[['2026-12-20','2026-12-24','Confirmed','C01']], '2026-12-25','2026-12-26','C01',true],
    ['Two active rentals overlap, third is unavailable',[['2026-12-20','2026-12-24','Pending','C01'],['2026-12-21','2026-12-23','Confirmed','C01']], '2026-12-22','2026-12-23','C01',false],
    ['Maintenance car cannot be booked',[], '2026-12-20','2026-12-22','C01',false,'Maintenance'],
    ['Duplicate simultaneous submission: first succeeds, second blocks',[], '2026-12-20','2026-12-22','C01','race']
  ];
  const m1 = m1Cases.map((x,i)=>{
    const [name,existing,p,r,car,expected,status]=x;
    if (expected==='race') {
      const list=existing.map(e=>({pickup_date:e[0],return_date:e[1],status:e[2],car_id:e[3]}));
      const first=carAvailableInList_(list,car,p,r,'Active');
      if (first) list.push({pickup_date:p,return_date:r,status:'Pending',car_id:car});
      const second=carAvailableInList_(list,car,p,r,'Active');
      return {name,exp:'First accepted; duplicate blocked',got:first&&!second?'First accepted; duplicate blocked':'Unexpected result',ok:first&&!second};
    }
    const accepted=carAvailableInList_(existing.map(e=>({pickup_date:e[0],return_date:e[1],status:e[2],car_id:e[3]})),car,p,r,status||'Active');
    return {name,exp:expected?'Accepted':'Rejected',got:accepted?'Accepted':'Rejected',ok:accepted===expected};
  });
  const M2=[];
  const priceCase=(name,rate,days,driver,voucher,expected)=>{const v=pricingCore_(rate,days,driver,voucher);M2.push({name,exp:'Rp'+expected.toLocaleString('id-ID'),got:'Rp'+v.total.toLocaleString('id-ID'),ok:v.total===expected});};
  priceCase('Agya · 1 day',250000,1,false,false,250000);
  priceCase('Agya · 3 days',250000,3,false,false,750000);
  priceCase('Brio · 6 days',275000,6,false,false,1650000);
  priceCase('Brio · 7 days with 10% discount',275000,7,false,false,1732500);
  priceCase('Xenia · 7 days, vehicle discount',325000,7,false,false,2047500);
  priceCase('Xenia · 7 days with driver, vehicle discount',325000,7,true,false,3447500);
  priceCase('Xenia · 7 days with driver, 15% voucher wins',325000,7,true,true,3333750);
  priceCase('Avanza Manual · 14 days',350000,14,false,false,4410000);
  priceCase('Avanza Automatic · 2 days with driver',375000,2,true,false,1150000);
  priceCase('Xpander · 7 days',450000,7,false,false,2835000);
  priceCase('Innova · 5 days with 15% voucher',600000,5,false,true,2550000);
  priceCase('Innova · 8 days with 15% voucher wins',600000,8,false,true,4080000);
  priceCase('Hiace · 2 days, driver required',1200000,2,true,false,2800000);
  priceCase('Hiace · 7 days with driver and 10% discount',1200000,7,true,false,8960000);
  const late=(name,rate,hours,expected)=>{const actual=lateFeeAmount_(rate,hours,10);M2.push({name,exp:'Rp'+expected.toLocaleString('id-ID'),got:'Rp'+actual.toLocaleString('id-ID'),ok:actual===expected});};
  late('Xenia late 2 whole hours',325000,2,65000);
  late('Xenia late exactly 4 whole hours',325000,4,130000);
  late('Xenia late 5 whole hours',325000,5,325000);
  late('Agya late 1 whole hour',250000,1,25000);
  late('Innova late 3 whole hours',600000,3,180000);
  late('Avanza AT late exactly 4 hours',375000,4,150000);
  late('Xpander late 30 minutes: no completed hour',450000,0,0);
  late('Avanza MT late 24 completed hours: daily threshold applies',350000,24,350000);
  const M3=[];
  const guard=(name,actual,expected)=>M3.push({name,exp:String(expected),got:String(actual),ok:actual===expected});
  guard('BR-10 female preference uses available female driver',resolveDriverPreferenceCore_('Female',[{gender:'Female'},{gender:'Male'}],true).effective,'Female');
  const fallback=resolveDriverPreferenceCore_('Female',[{gender:'Male'}],true);
  guard('BR-10 female unavailable automatically falls back to male',fallback.effective,'Male');
  guard('BR-10 fallback is explicitly flagged',fallback.fallback,true);
  guard('BR-10 no suitable driver remains waiting',resolveDriverPreferenceCore_('Female',[],true).wait,true);
  const driverBookings=[{rental_id:'D-R1',with_driver:true,driver_wait:false,status:'Pending',pickup_date:'2026-12-20',return_date:'2026-12-23'},{rental_id:'D-R2',with_driver:true,driver_wait:false,status:'Confirmed',pickup_date:'2026-12-21',return_date:'2026-12-22'}];
  guard('BR-03 two overlapping active driver reservations block a third slot',driverSlotsAvailableCore_(driverBookings,'2026-12-21','2026-12-22',2),false);
  guard('BR-09 Pending can become Confirmed',isAllowedTransition_('Pending','Confirmed'),true);
  guard('BR-09 On Rent cannot be cancelled',isAllowedTransition_('On Rent','Cancelled'),false);
  guard('BR-09 On Rent can become Completed',isAllowedTransition_('On Rent','Completed'),true);
  guard('BR-08 review is allowed only after Completed',reviewEligible_('Completed',false),true);
  guard('BR-08 review is not allowed before Completed',reviewEligible_('On Rent',false),false);
  guard('BR-08 one review per rental',reviewEligible_('Completed',true),false);
  guard('Extra driver hour remains not customer selectable',LJ.ADDON_SEED.find(x=>x[0]==='A04')[4],false);
  const passedM1=m1.filter(x=>x.ok).length,passedM2=M2.filter(x=>x.ok).length,passedM3=M3.filter(x=>x.ok).length;
  return {M1:m1,M2,M3,summary:{M1:passedM1+'/'+m1.length,M2:passedM2+'/'+M2.length,M3:passedM3+'/'+M3.length,passed:passedM1+passedM2+passedM3,total:m1.length+M2.length+M3.length}};
}
function testBackendRules() {
  const r=runAcceptanceChecks_();
  Logger.log(JSON.stringify(r.summary,null,2));
  Logger.log(JSON.stringify({M1:r.M1,M2:r.M2},null,2));
  return r;
}
