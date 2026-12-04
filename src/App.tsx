import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/AppLayout";
import { RequireAuth } from "./components/RequireAuth";
import { SettingsProvider } from "./store/settings";
import { ProgressProvider } from "./store/progress";
import { Landing } from "./pages/Landing";
import { Intro } from "./pages/Intro";
import { Login } from "./pages/Login";
import { Register } from "./pages/Register";
import { Dashboard } from "./pages/Dashboard";
import { Learn } from "./pages/Learn";
import { LetterDetail } from "./pages/LetterDetail";
import { Practice } from "./pages/Practice";
import { Translate } from "./pages/Translate";
import { Communicate } from "./pages/Communicate";
import { Dictionary } from "./pages/Dictionary";
import { Quiz } from "./pages/Quiz";
import { Progress } from "./pages/Progress";
import { Settings } from "./pages/Settings";

export function App() {
  return (
    <SettingsProvider>
      <ProgressProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Intro />} />
            <Route path="/home" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route
              element={
                <RequireAuth>
                  <AppLayout />
                </RequireAuth>
              }>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/learn" element={<Learn />} />
              <Route path="/learn/:letter" element={<LetterDetail />} />
              <Route path="/practice" element={<Practice />} />
              <Route path="/translate" element={<Translate />} />
              <Route path="/communicate" element={<Communicate />} />
              <Route path="/dictionary" element={<Dictionary />} />
              <Route path="/quiz" element={<Quiz />} />
              <Route path="/progress" element={<Progress />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ProgressProvider>
    </SettingsProvider>
  );
}
