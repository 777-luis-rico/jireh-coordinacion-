import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const urlSupabase = "https://hbvpxresxjbhilbrstue.supabase.co";
const clavePublicaSupabase = "sb_publishable_zzX8LoXcm8_wnWBBhhBsRg_rgskjC6d";

export const clienteSupabase = createClient(urlSupabase, clavePublicaSupabase, {
    auth: {
        autoRefreshToken: true,
        persistSession: true
    }
});
