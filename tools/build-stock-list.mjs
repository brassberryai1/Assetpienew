// Builds data/stock-list.json from the Upstox instrument master.
//   node tools/build-stock-list.mjs [path-to-complete.json.gz]
// No token is used: the master is a public file. The output carries, per company,
// the NSE symbol, the BSE scrip code, the ISIN and the company name - the fields the
// re-index fills and the search reads. Nothing else from the master is kept.
import fs from 'node:fs';
import zlib from 'node:zlib';

const SRC = 'https://assets.upstox.com/market-quote/instruments/exchange/complete.json.gz';
const OUT = new URL('../data/stock-list.json', import.meta.url).pathname;
// equity series only: NSE EQ/BE/BZ plus the SME boards, BSE equity groups.
// BSE 'F' and 'G' are debt (bonds, debentures) and are dropped.
const NSE_OK = new Set(['EQ', 'BE', 'BZ', 'SM', 'ST']);
const BSE_OK = new Set(['A', 'B', 'X', 'XT', 'T', 'Z', 'M', 'P', 'E', 'MT', 'TS', 'MS', 'R', 'IF', 'ZP']);

const local = process.argv[2];
const buf = local ? fs.readFileSync(local) : Buffer.from(await (await fetch(SRC)).arrayBuffer());
const rows = JSON.parse(zlib.gunzipSync(buf).toString('utf8'));

const byIsin = new Map();
const bump = (isin, sym, name, code) => {
  let o = byIsin.get(isin);
  if (!o) { o = { i: isin, n: '', b: '', s: '', c: '' }; byIsin.set(isin, o); }
  if (sym && !o.s) o.s = sym;
  if (name && (!o.n || name.length > o.n.length)) o.n = name;
  if (code && !o.c) o.c = code;
};
let nse = 0, bse = 0;
for (const r of rows) {
  const isin = String(r.isin || '').toUpperCase();
  if (!/^IN[A-Z0-9]{9}\d$/.test(isin)) continue;
  const nm = String(r.name || '').replace(/\s+/g, ' ').trim();
  if (!nm || nm.includes('%')) continue;               // a rate in the name means debt
  if (r.segment === 'NSE_EQ' && NSE_OK.has(r.instrument_type)) {
    nse++; bump(isin, String(r.trading_symbol || '').toUpperCase(), nm, '');
  } else if (r.segment === 'BSE_EQ' && BSE_OK.has(r.instrument_type)) {
    bse++; bump(isin, '', nm, String(r.exchange_token || ''));
  }
}
// a company with a BSE code keeps its BSE ticker too, so a BSE-only search still finds it
const bseTicker = new Map();
for (const r of rows) {
  if (r.segment !== 'BSE_EQ' || !BSE_OK.has(r.instrument_type)) continue;
  const isin = String(r.isin || '').toUpperCase();
  if (isin && !bseTicker.has(isin)) bseTicker.set(isin, String(r.trading_symbol || '').toUpperCase());
}
const out = [];
for (const o of byIsin.values()) {
  const bseSym = bseTicker.get(o.i) || '';
  if (!o.s && !bseSym && !o.c) continue;
  // column 0 is the NSE symbol and nothing else: a BSE-only company must never be priced as NSE.NS
  out.push([o.s, o.n, o.i, o.c, bseSym]);
}
out.sort((a, b) => { const x = a[0] || a[4] || '', y = b[0] || b[4] || ''; return x < y ? -1 : x > y ? 1 : 0; });
const doc = { v: 1, asOf: new Date().toISOString().slice(0, 10), src: 'upstox-instrument-master', nse: nse, bse: bse, rows: out };
const json = JSON.stringify(doc);
fs.writeFileSync(OUT, json);
const gz = zlib.gzipSync(Buffer.from(json), { level: 9 });
fs.writeFileSync('/tmp/stock-list.json.gz', gz);
console.log(JSON.stringify({ companies: out.length, nseRows: nse, bseRows: bse, rawBytes: json.length, gzipBytes: gz.length, nseListed: out.filter(r => r[0]).length, bseOnly: out.filter(r => !r[0]).length }));
