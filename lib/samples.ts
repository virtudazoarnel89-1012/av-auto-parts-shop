// Sample parts for the preview only (sample mode). The first three use Shon's own part numbers with suggested prices;
// their fitment is still to be checked. The rest are made up.
import type { Part } from "@/lib/parts";
type Row = [sku: string, part_no: string | null, name: string, category: string, type: Part["part_type"], price: number, stock: number, kg: number, fits: [string, number, number, string?][]];
const ROWS: Row[] = [
  ["AVP-1001", "282304A700", "Turbocharger assembly", "Engine", "Unconfirmed", 48000, 1, 8, [["Grand Starex", 2011, 2014, "2.5L diesel"]]],
  ["AVP-1002", "2J0224AU00A", "Short engine assembly", "Engine", "Unconfirmed", 95000, 1, 124.89, [["Grand Starex", 2016, 2021, "2.5L diesel"]]],
  ["AVP-1003", "992385A102", "Condenser motor assembly", "Cooling", "Unconfirmed", 10950, 1, 2, [["County", 2010, 2020]]],
  ["AVP-1004", null, "Front brake pads", "Brakes", "Genuine", 1450, 12, 1.5, [["Accent", 2011, 2018]]],
  ["AVP-1005", null, "Front brake rotor", "Brakes", "Replacement", 2350, 4, 6, [["Accent", 2011, 2018]]],
  ["AVP-1006", null, "Oil filter", "Filters", "Genuine", 380, 40, 0.4, [["Eon", 2012, 2019], ["Accent", 2011, 2018]]],
  ["AVP-1007", null, "Air filter", "Filters", "Genuine", 650, 18, 0.5, [["Tucson", 2016, 2020]]],
  ["AVP-1008", null, "Spark plugs, set of 4", "Engine", "Genuine", 1280, 15, 0.3, [["Reina", 2019, 2023]]],
  ["AVP-1009", null, "Front shock absorber", "Suspension", "Replacement", 2850, 6, 5, [["Grand Starex", 2008, 2020]]],
  ["AVP-1010", null, "Radiator", "Cooling", "Replacement", 5600, 0, 7, [["Santa Fe", 2010, 2012]]],
  ["AVP-1011", null, "Headlamp, left side", "Body and lights", "Replacement", 4750, 3, 3, [["Accent", 2011, 2018]]],
  ["AVP-1012", null, "Side mirror, right side", "Body and lights", "Genuine", 3300, 0, 1.5, [["Eon", 2012, 2019]]],
];
export const SAMPLE_PARTS: Part[] = ROWS.map(([sku, part_no, name, category, part_type, price, stock, weight_kg, f], i) => ({
  id: `00000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`, sku, part_no, name, category, part_type, price, stock, weight_kg,
  brand: null, side: null, description: null, warranty: null, universal: false, photos: [], preorderLeft: stock ? 0 : 10,
  fits: f.map(([model, year_from, year_to, engine]) => ({ model, year_from, year_to, engine: engine ?? null, notes: null })),
}));
