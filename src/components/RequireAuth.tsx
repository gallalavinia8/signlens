import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { auth } from "../lib/firebase";
import { useSettings } from "../store/settings";

/** Only signed-in users get past this. Others go to /login and come back afterwards. */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, authReady } = useSettings();
  const location = useLocation();

  // auth.currentUser is set the moment sign-in succeeds, a little before the
  // provider finishes pulling that user's data, so wait instead of bouncing to /login.
  const settling = !authReady || (!user && !!auth.currentUser);

  if (settling) {
    return (
      <div className="flex min-h-screen items-center justify-center" role="status" aria-label="Loading">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-lilac border-t-transparent" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}
