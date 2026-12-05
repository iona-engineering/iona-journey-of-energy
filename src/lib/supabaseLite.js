/* Ziyaretçi sayfaları için Supabase'in küçük bir alt kümesi.

   Neden var: @supabase/supabase-js (~184 KB, gzip ~45 KB) her sayfada
   yükleniyordu, ama ziyaretçi tarafı yalnızca dört basit işlem yapıyor:
   site_content okumak, page_views'e satır eklemek, iki formda
   contact_submissions'a satır eklemek. Bunların hepsi PostgREST'e tek bir
   fetch. Bu modül aynı zincir sözdizimini (from().select().in() ...) taklit
   eder, böylece çağıran kod değişmeden `{ data, error }` almaya devam eder.

   Yönetim paneli (src/components/Admin, adminCopilot, linkedinImport…) tam
   kütüphaneyi kullanmaya devam eder: oturum, depolama ve gerçek zamanlı
   özellikler orada gerekiyor. O yüzden supabaseClient.js yerinde duruyor.

   Sözleşme supabaseClient.js ile aynı: ortam değişkenleri yoksa
   getSupabaseLite() null döner ve çağıranlar yerel yedeğe düşer. */

const URL_BASE = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
const ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

function headers(extra) {
  return {
    apikey: ANON_KEY,
    Authorization: `Bearer ${ANON_KEY}`,
    ...extra
  };
}

/* PostgREST "in" listesinde değerler çift tırnakla sarılır; içteki tırnak
   ve ters bölüler kaçırılır. */
function quoteList(values) {
  return `(${values.map((v) => `"${String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`).join(',')})`;
}

async function request(url, init) {
  try {
    const res = await fetch(url, init);
    if (!res.ok) {
      let message = `HTTP ${res.status}`;
      try {
        const body = await res.json();
        message = body?.message || message;
      } catch (e) {
        /* gövde JSON değil */
      }
      return { data: null, error: { message, status: res.status } };
    }
    if (res.status === 204) return { data: null, error: null };
    const text = await res.text();
    return { data: text ? JSON.parse(text) : null, error: null };
  } catch (e) {
    return { data: null, error: { message: e?.message || 'network error' } };
  }
}

class SelectQuery {
  constructor(table, columns) {
    this.table = table;
    this.params = new URLSearchParams({ select: columns || '*' });
    this.single = false;
  }

  in(column, values) {
    this.params.append(column, `in.${quoteList(values)}`);
    return this;
  }

  eq(column, value) {
    this.params.append(column, `eq.${value}`);
    return this;
  }

  /* supabase-js'teki gibi: 0 satır → data null, hata değil. */
  maybeSingle() {
    this.single = true;
    return this;
  }

  async run() {
    const res = await request(`${URL_BASE}/rest/v1/${this.table}?${this.params}`, {
      headers: headers({ Accept: 'application/json' })
    });
    if (res.error || !this.single) return res;
    return { data: Array.isArray(res.data) ? res.data[0] ?? null : res.data, error: null };
  }

  then(resolve, reject) {
    return this.run().then(resolve, reject);
  }
}

class InsertQuery {
  constructor(table, rows) {
    this.table = table;
    this.rows = rows;
    this.returning = false;
    this.wantSingle = false;
  }

  /* .insert(...).select() — eklenen satırı geri iste. */
  select() {
    this.returning = true;
    return this;
  }

  single() {
    this.wantSingle = true;
    return this;
  }

  async run() {
    const res = await request(`${URL_BASE}/rest/v1/${this.table}`, {
      method: 'POST',
      headers: headers({
        'Content-Type': 'application/json',
        Prefer: this.returning ? 'return=representation' : 'return=minimal'
      }),
      body: JSON.stringify(this.rows)
    });
    if (res.error || !this.wantSingle) return res;
    return { data: Array.isArray(res.data) ? res.data[0] ?? null : res.data, error: null };
  }

  then(resolve, reject) {
    return this.run().then(resolve, reject);
  }
}

const client = {
  from(table) {
    return {
      select: (columns) => new SelectQuery(table, columns),
      insert: (rows) => new InsertQuery(table, Array.isArray(rows) ? rows : [rows])
    };
  }
};

export function getSupabaseLite() {
  if (!URL_BASE || !ANON_KEY) return null;
  try {
    new URL(URL_BASE);
  } catch (e) {
    console.warn('[IONA] VITE_SUPABASE_URL geçersiz, Supabase devre dışı:', e.message);
    return null;
  }
  return client;
}
