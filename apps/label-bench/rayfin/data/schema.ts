import { AppMarker } from './AppMarker.js';
import { Ingredient } from './Ingredient.js';
import { IngredientPart } from './IngredientPart.js';
import { Person } from './Person.js';
import { Product } from './Product.js';
import { ProductLine } from './ProductLine.js';
import { Run } from './Run.js';
import { Station } from './Station.js';

export type AppSchema = {
  Person: Person;
  AppMarker: AppMarker;
  Ingredient: Ingredient;
  IngredientPart: IngredientPart;
  Product: Product;
  ProductLine: ProductLine;
  Station: Station;
  Run: Run;
};

export const schema = [Person, AppMarker, Ingredient, IngredientPart, Product, ProductLine, Station, Run];
