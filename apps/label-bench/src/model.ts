import type { EntityDefs } from '@x10/shared/data';
import { AppMarkerDef, PersonDef, type AppMarker, type Person } from '@x10/shared/identity';

export type ProductStatus = 'draft' | 'labelled' | 'approved';
export type StationKind = 'mixer' | 'bench' | 'oven' | 'rack' | 'packing';
export type CleaningKind = 'wet' | 'dry-only';

export const limits = {
  ingredientName: { min: 1, max: 80 },
  productName: { min: 3, max: 80 },
  claims: { max: 120 },
  stationName: { min: 1, max: 40 },
} as const;

export interface Ingredient {
  id: string;
  name: string;
  allergens: string;
  compound: boolean;
  supplierSpec: string | null;
  verifiedAt: string | null;
  verifiedBy: string | null;
}

export interface IngredientPart {
  id: string;
  ingredientId: string;
  partName: string;
  allergens: string;
  pct: number;
}

export interface Product {
  id: string;
  name: string;
  ownerSub: string;
  ownerName: string;
  claims: string;
  status: ProductStatus;
  approvedBy: string | null;
  approvedAt: string | null;
  labelText: string | null;
  labelHash: string | null;
  producerName: string | null;
  producerAddress: string | null;
  bestBefore: string | null;
  approvalCleared: boolean | null;
}

export interface ProductLine {
  id: string;
  productId: string;
  ownerSub: string;
  ingredientId: string;
  grams: number;
}

export interface Station {
  id: string;
  name: string;
  kind: StationKind;
  x: number;
  y: number;
  cleaning: CleaningKind;
}

export interface Run {
  id: string;
  productId: string;
  ownerSub: string;
  stationId: string;
  day: string;
  seq: number;
  cleanedAfter: boolean;
}

export type Schema = {
  Person: Person;
  AppMarker: AppMarker;
  Ingredient: Ingredient;
  IngredientPart: IngredientPart;
  Product: Product;
  ProductLine: ProductLine;
  Station: Station;
  Run: Run;
};

export const defs: EntityDefs<Schema> = {
  Person: PersonDef,
  AppMarker: AppMarkerDef,
  Ingredient: {
    name: 'Ingredient',
    fields: {
      id: 'uuid',
      name: 'text',
      allergens: 'text',
      compound: 'bool',
      supplierSpec: 'text',
      verifiedAt: 'date',
      verifiedBy: 'text',
    },
  },
  IngredientPart: {
    name: 'IngredientPart',
    fields: {
      id: 'uuid',
      ingredientId: 'uuid',
      partName: 'text',
      allergens: 'text',
      pct: 'decimal',
    },
  },
  Product: {
    name: 'Product',
    fields: {
      id: 'uuid',
      name: 'text',
      ownerSub: 'text',
      ownerName: 'text',
      claims: 'text',
      status: 'text',
      approvedBy: 'text',
      approvedAt: 'date',
      labelText: 'text',
      labelHash: 'text',
      producerName: 'text',
      producerAddress: 'text',
      bestBefore: 'date',
      approvalCleared: 'bool',
    },
  },
  ProductLine: {
    name: 'ProductLine',
    fields: {
      id: 'uuid',
      productId: 'uuid',
      ownerSub: 'text',
      ingredientId: 'uuid',
      grams: 'decimal',
    },
  },
  Station: {
    name: 'Station',
    fields: {
      id: 'uuid',
      name: 'text',
      kind: 'text',
      x: 'int',
      y: 'int',
      cleaning: 'text',
    },
  },
  Run: {
    name: 'Run',
    fields: {
      id: 'uuid',
      productId: 'uuid',
      ownerSub: 'text',
      stationId: 'uuid',
      day: 'date',
      seq: 'int',
      cleanedAfter: 'bool',
    },
  },
};
