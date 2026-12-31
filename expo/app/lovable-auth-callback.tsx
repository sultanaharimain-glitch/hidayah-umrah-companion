// lovable-skill: lovable-auth-expo@4. A newer skill release replaces this file; extend behavior in app code.
//
// Where Quick view's sign-in popup lands; importing lovable-auth-phone finishes the sign-in.
import { router } from "expo-router";
import { useEffect } from "react";

import { completeSignInPopup } from "../lib/lovable-auth-phone";

export default function LovableAuthCallback() {
  useEffect(() => {
    // The preview closes its popup once it has the result; a page with no preview waiting for it goes home.
    if (!completeSignInPopup()) router.replace("/");
  }, []);
  return null;
}
