export const manifest = {
  screens: {
    scr_bcwcau: { name: "Landing", route: "/", position: { "x": 160, "y": 220 } },
    scr_z5r5sm: { name: "Log in", route: "/login", position: { "x": 1560, "y": 220 } },
    scr_aavhp2: { name: "Sign up", route: "/register", position: { "x": 2960, "y": 220 } },
    scr_ildeex: { name: "Dashboard", route: "/dashboard", position: { "x": 160, "y": 2200 } },
    scr_2ov6ql: { name: "Learn – Alphabet", route: "/learn", state: { "tab": "alphabet" }, position: { "x": 160, "y": 4180 } },
    scr_skkrlj: { name: "Learn – Vocabulary", route: "/learn", state: { "tab": "vocabulary" }, position: { "x": 1560, "y": 4180 } },
    scr_9sa8ol: { name: "Learn – Phrases", route: "/learn", state: { "tab": "phrases" }, position: { "x": 2960, "y": 4180 } },
    scr_8y3wmg: { name: "Letter detail", route: "/learn/A", position: { "x": 4360, "y": 4180 } },
    scr_wdkd66: { name: "Practice", route: "/practice", position: { "x": 160, "y": 6160 } },
    scr_joapti: { name: "Translate – Camera", route: "/translate", state: { "mode": "camera" }, position: { "x": 160, "y": 8140 } },
    scr_b948n7: { name: "Translate – Manual", route: "/translate", state: { "mode": "manual" }, position: { "x": 1560, "y": 8140 } },
    scr_40stv1: { name: "Communicate", route: "/communicate", position: { "x": 2960, "y": 8140 } },
    scr_opnz63: { name: "Dictionary", route: "/dictionary", position: { "x": 4360, "y": 8140 } },
    scr_yydfcn: { name: "Quiz", route: "/quiz", state: { "index": 0 }, position: { "x": 1560, "y": 6160 } },
    scr_zpyid8: { name: "Quiz results", route: "/quiz", state: { "index": 4, "score": 3 }, position: { "x": 2960, "y": 6160 } },
    scr_0prvnm: { name: "Progress", route: "/progress", position: { "x": 160, "y": 10120 } },
    scr_sodvq2: { name: "Settings – Profile", route: "/settings", state: { "section": "profile" }, position: { "x": 160, "y": 12100 } },
    scr_iah8wd: { name: "Settings – Password", route: "/settings", state: { "section": "password" }, position: { "x": 1560, "y": 12100 } },
    scr_bwp605: { name: "Settings – Notifications", route: "/settings", state: { "section": "notifications" }, position: { "x": 2960, "y": 12100 } },
    scr_tn2bbo: { name: "Settings – Accessibility", route: "/settings", state: { "section": "accessibility" }, position: { "x": 4360, "y": 12100 } }
  },
  sections: {
    sec_10gzvg: { name: "Onboarding & Authentication", x: 0, y: 0, width: 4320, height: 1180 },
    sec_630w7h: { name: "Main Dashboard", x: 0, y: 1980, width: 1520, height: 1180 },
    sec_wjlwxr: { name: "Learn", x: 0, y: 3960, width: 5720, height: 1180 },
    sec_xc5fii: { name: "Practice & Assessment", x: 0, y: 5940, width: 4320, height: 1180 },
    sec_z58tam: { name: "Translation & Tools", x: 0, y: 7920, width: 5720, height: 1180 },
    sec_peh88p: { name: "Progress Tracking", x: 0, y: 9900, width: 1520, height: 1180 },
    sec_15wabw: { name: "Settings", x: 0, y: 11880, width: 5720, height: 1180 }
  },
  layers: [
  { kind: "section", id: "sec_10gzvg", children: [
    { kind: "screen", id: "scr_bcwcau" },
    { kind: "screen", id: "scr_z5r5sm" },
    { kind: "screen", id: "scr_aavhp2" }]
  },
  { kind: "section", id: "sec_630w7h", children: [
    { kind: "screen", id: "scr_ildeex" }]
  },
  { kind: "section", id: "sec_wjlwxr", children: [
    { kind: "screen", id: "scr_2ov6ql" },
    { kind: "screen", id: "scr_skkrlj" },
    { kind: "screen", id: "scr_9sa8ol" },
    { kind: "screen", id: "scr_8y3wmg" }]
  },
  { kind: "section", id: "sec_xc5fii", children: [
    { kind: "screen", id: "scr_wdkd66" },
    { kind: "screen", id: "scr_yydfcn" },
    { kind: "screen", id: "scr_zpyid8" }]
  },
  { kind: "section", id: "sec_z58tam", children: [
    { kind: "screen", id: "scr_joapti" },
    { kind: "screen", id: "scr_b948n7" },
    { kind: "screen", id: "scr_40stv1" },
    { kind: "screen", id: "scr_opnz63" }]
  },
  { kind: "section", id: "sec_peh88p", children: [
    { kind: "screen", id: "scr_0prvnm" }]
  },
  { kind: "section", id: "sec_15wabw", children: [
    { kind: "screen", id: "scr_sodvq2" },
    { kind: "screen", id: "scr_iah8wd" },
    { kind: "screen", id: "scr_bwp605" },
    { kind: "screen", id: "scr_tn2bbo" }]
  }]

};