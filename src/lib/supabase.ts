import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const isBrowser =
  typeof window !== "undefined" && typeof window.localStorage?.getItem === "function";

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: {
      getItem: (key: string) => (isBrowser ? window.localStorage.getItem(key) : null),
      setItem: (key: string, value: string) => {
        if (isBrowser) window.localStorage.setItem(key, value);
      },
      removeItem: (key: string) => {
        if (isBrowser) window.localStorage.removeItem(key);
      },
    },
  },
});
