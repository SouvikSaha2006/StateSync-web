import { BrowserRouter, Routes, Route } from "react-router-dom";
import LandingPage from "@/pages/LandingPage";
import WorkspacePage from "@/pages/WorkspacePage";
import HandoffPage from "@/pages/HandoffPage";
import DocsPage from "@/pages/DocsPage";
import AnalyticsPage from "@/pages/AnalyticsPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/workspace" element={<WorkspacePage />} />
        <Route path="/handoff" element={<HandoffPage />} />
        <Route path="/handoff/:token" element={<HandoffPage />} />
        <Route path="/docs" element={<DocsPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
      </Routes>
    </BrowserRouter>
  );
}
