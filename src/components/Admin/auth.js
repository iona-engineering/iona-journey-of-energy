import { getSupabase } from '../../lib/supabaseClient.js';

/* Panel girişi: Supabase Auth (2026-12-23).

   Asıl koruma burada DEĞİL, veritabanında: site_content, contact_submissions,
   site_content_revisions, page_views ve site_assets üzerindeki yazma/okuma
   izinleri public.is_site_admin() ile sınırlı (bkz. supabase/schema.sql).
   Buradaki kontroller yalnızca doğru ekranı göstermek için.

   Hesap yetki vermez: kullanıcının ayrıca public.site_admins tablosunda
   olması gerekir. Bu dosyaya asla sabit kullanıcı adı/şifre yazmayın —
   buradaki her şey herkese açık JS paketine girer. */

/* Supabase ayarı olmayan yerel geliştirmede panel localStorage'a yazar;
   korunacak bir şey yok, giriş de yok. Üretimde bu dal kapalı. */
const LOCAL_ONLY = import.meta.env.DEV;

async function hasAdminRole(supabase) {
  const { data, error } = await supabase.rpc('is_site_admin');
  if (error) throw error;
  return data === true;
}

export async function restoreSession() {
  const supabase = getSupabase();
  if (!supabase) return LOCAL_ONLY;
  try {
    const { data } = await supabase.auth.getSession();
    if (!data?.session) return false;
    return await hasAdminRole(supabase);
  } catch (e) {
    return false;
  }
}

export async function signIn(email, password) {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: 'Supabase yapılandırılmamış, giriş yapılamıyor.' };
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    const wrong = error.code === 'invalid_credentials' || error.status === 400;
    return { ok: false, error: wrong ? 'E-posta veya şifre hatalı.' : 'Giriş yapılamadı, lütfen tekrar deneyin.' };
  }
  try {
    if (await hasAdminRole(supabase)) return { ok: true };
  } catch (e) {
    await supabase.auth.signOut();
    return { ok: false, error: 'Yetki kontrol edilemedi, lütfen tekrar deneyin.' };
  }
  await supabase.auth.signOut();
  return { ok: false, error: 'Bu hesabın panele giriş yetkisi yok.' };
}

export async function signOut() {
  await getSupabase()?.auth.signOut();
}

/* Oturum başka sekmede kapanır ya da süresi yenilenemezse panel giriş
   ekranına dönsün; yoksa her kaydetme sessizce reddedilirdi. */
export function onSignedOut(callback) {
  const supabase = getSupabase();
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') callback();
  });
  return () => data.subscription.unsubscribe();
}
