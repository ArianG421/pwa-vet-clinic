"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

// Whether this browser holds a Supabase session, for the public header's
// "Log in" / "My pages" link. Display only: it reads the local session
// cookie and is never used to grant access. The server checks the session
// (getClaims) on every protected page, and /login sends a signed-in visitor
// on to the portal anyway. Starts as false so the server-rendered HTML and
// the first client render agree.
export function useSignedIn(): boolean {
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const supabase = createClient();
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) setSignedIn(Boolean(data.session));
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session));
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  return signedIn;
}
