import Decimal from 'decimal.js';

Decimal.set({ precision: 20, rounding: Decimal.ROUND_HALF_UP });

export interface MaterialCostLineInput {
  name: string;
  unitCost: string | number;
  qty: string | number;
}

export interface ProductCostCalculationInput {
  materials: MaterialCostLineInput[];
  laborHours: string | number;
  laborRatePerHour: string | number;
  packagingCost: string | number;
  additionalCost: string | number;
  sellingPrice: string | number;
  studentSharePct: string | number;
  institutionSharePct: string | number;
  platformSharePct: string | number;
}

export interface ProductCostCalculationResult {
  materialsBreakdown: Array<{
    name: string;
    unitCost: string;
    qty: string;
    total: string;
  }>;
  rawMaterialCost: Decimal;
  laborHours: Decimal;
  laborRatePerHour: Decimal;
  laborCost: Decimal;
  packagingCost: Decimal;
  additionalCost: Decimal;
  totalProductionCost: Decimal;
  sellingPrice: Decimal;
  expectedProfit: Decimal;
  profitMarginPct: Decimal;
  studentRevenueEstimate: Decimal;
  institutionRevenueEstimate: Decimal;
  platformFeeEstimate: Decimal;
}

export function toMoneyDecimal(val: string | number | Decimal): Decimal {
  return new Decimal(val).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
}

export function calculateProductCostAndProfit(
  input: ProductCostCalculationInput,
): ProductCostCalculationResult {
  const materialsBreakdown = input.materials.map((item) => {
    const unitCost = new Decimal(item.unitCost || 0).toDecimalPlaces(2);
    const qty = new Decimal(item.qty || 0).toDecimalPlaces(2);
    if (unitCost.lt(0) || qty.lt(0)) {
      throw new Error('لا يمكن أن تكون تكلفة الخامات أو الكمية قيمة سالبة');
    }
    const total = unitCost.mul(qty).toDecimalPlaces(2);
    return {
      name: item.name,
      unitCost: unitCost.toFixed(2),
      qty: qty.toFixed(2),
      total: total.toFixed(2),
    };
  });

  const rawMaterialCost = materialsBreakdown
    .reduce((acc, m) => acc.plus(m.total), new Decimal(0))
    .toDecimalPlaces(2);

  const laborHours = new Decimal(input.laborHours || 0).toDecimalPlaces(2);
  const laborRatePerHour = new Decimal(input.laborRatePerHour || 0).toDecimalPlaces(2);
  const packagingCost = new Decimal(input.packagingCost || 0).toDecimalPlaces(2);
  const additionalCost = new Decimal(input.additionalCost || 0).toDecimalPlaces(2);
  const sellingPrice = new Decimal(input.sellingPrice || 0).toDecimalPlaces(2);

  if (
    laborHours.lt(0) ||
    laborRatePerHour.lt(0) ||
    packagingCost.lt(0) ||
    additionalCost.lt(0) ||
    sellingPrice.lte(0)
  ) {
    throw new Error('القيم المالية يجب أن تكون موجبة وسعر البيع أكبر من صفر');
  }

  const laborCost = laborHours.mul(laborRatePerHour).toDecimalPlaces(2);
  const totalProductionCost = rawMaterialCost
    .plus(laborCost)
    .plus(packagingCost)
    .plus(additionalCost)
    .toDecimalPlaces(2);

  const expectedProfit = sellingPrice.minus(totalProductionCost).toDecimalPlaces(2);
  const profitMarginPct = sellingPrice.gt(0)
    ? expectedProfit.div(sellingPrice).mul(100).toDecimalPlaces(2)
    : new Decimal(0);

  const studentPct = new Decimal(input.studentSharePct);
  const instPct = new Decimal(input.institutionSharePct);
  const platPct = new Decimal(input.platformSharePct);

  const pctSum = studentPct.plus(instPct).plus(platPct);
  if (!pctSum.equals(100)) {
    throw new Error('مجموع نسب توزيع العائد يجب أن يساوي 100%');
  }

  const studentRevenueEstimate = sellingPrice.mul(studentPct).div(100).toDecimalPlaces(2);
  const institutionRevenueEstimate = sellingPrice.mul(instPct).div(100).toDecimalPlaces(2);
  // Remainder assigned to platform to guarantee exact penny-sum = sellingPrice
  const platformFeeEstimate = sellingPrice
    .minus(studentRevenueEstimate)
    .minus(institutionRevenueEstimate)
    .toDecimalPlaces(2);

  return {
    materialsBreakdown,
    rawMaterialCost,
    laborHours,
    laborRatePerHour,
    laborCost,
    packagingCost,
    additionalCost,
    totalProductionCost,
    sellingPrice,
    expectedProfit,
    profitMarginPct,
    studentRevenueEstimate,
    institutionRevenueEstimate,
    platformFeeEstimate,
  };
}

export function splitRevenueLine(
  lineTotal: Decimal,
  studentSharePct: Decimal,
  institutionSharePct: Decimal,
) {
  const studentEarning = lineTotal.mul(studentSharePct).div(100).toDecimalPlaces(2);
  const institutionEarning = lineTotal.mul(institutionSharePct).div(100).toDecimalPlaces(2);
  const platformFee = lineTotal.minus(studentEarning).minus(institutionEarning).toDecimalPlaces(2);
  return { studentEarning, institutionEarning, platformFee };
}
