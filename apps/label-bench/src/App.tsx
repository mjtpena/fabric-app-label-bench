import { Route, Routes } from 'react-router-dom';

import { AboutPage } from './pages/AboutPage';
import { ContactMatrixPage } from './pages/ContactMatrixPage';
import { HomePage } from './pages/HomePage';
import { LabelPressPage } from './pages/LabelPressPage';
import { PantrySpecPage } from './pages/PantrySpecPage';
import { SignOffDeskPage } from './pages/SignOffDeskPage';
import { KitchenProvider } from './state/useKitchenState';

export function App() {
  return (
    <KitchenProvider>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/press" element={<LabelPressPage />} />
        <Route path="/pantry" element={<PantrySpecPage />} />
        <Route path="/signoff" element={<SignOffDeskPage />} />
        <Route path="/matrix" element={<ContactMatrixPage />} />
        <Route path="/about" element={<AboutPage />} />
      </Routes>
    </KitchenProvider>
  );
}
