import './index.css';

import { CheckSquare, Grid, Info, Map, Package, Tag } from 'lucide-react';

import { mountApp } from '@x10/shared/runtime';

import { App } from './App';
import { config } from './app.config';

const ICONS = [
  <Map key="map" size={16} />,
  <Tag key="press" size={16} />,
  <Package key="pantry" size={16} />,
  <CheckSquare key="signoff" size={16} />,
  <Grid key="matrix" size={16} />,
  <Info key="about" size={16} />,
];

mountApp(
  {
    ...config,
    nav: config.nav.map((item, idx) => ({ ...item, icon: ICONS[idx] })),
  },
  <App />,
);
