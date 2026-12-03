import Decimal from 'decimal.js';
import { calculateProductCostAndProfit, splitRevenueLine } from './finance-math';

describe('Financial Decimal Arithmetic Engine', () => {
  it('computes exact production costs, profit, and margin without float drift', () => {
    const res = calculateProductCostAndProfit({
      materials: [
        { name: 'خيط قطن', unitCost: '85.10', qty: '1.5' }, // 127.65
        { name: 'بطانة', unitCost: '30.20', qty: '1' },      // 30.20
      ],
      laborHours: '2.5',
      laborRatePerHour: '25.00', // 62.50
      packagingCost: '15.00',
      additionalCost: '4.65',
      sellingPrice: '320.00',
      studentSharePct: '75.00',
      institutionSharePct: '20.00',
      platformSharePct: '5.00',
    });

    expect(res.rawMaterialCost.toFixed(2)).toBe('157.85');
    expect(res.laborCost.toFixed(2)).toBe('62.50');
    expect(res.totalProductionCost.toFixed(2)).toBe('240.00');
    expect(res.expectedProfit.toFixed(2)).toBe('80.00');
    expect(res.profitMarginPct.toFixed(2)).toBe('25.00');
    expect(res.studentRevenueEstimate.toFixed(2)).toBe('240.00');
    expect(res.institutionRevenueEstimate.toFixed(2)).toBe('64.00');
    expect(res.platformFeeEstimate.toFixed(2)).toBe('16.00');
  });

  it('rejects negative costs or zero selling price', () => {
    expect(() =>
      calculateProductCostAndProfit({
        materials: [{ name: 'خامة', unitCost: -10, qty: 1 }],
        laborHours: 1,
        laborRatePerHour: 10,
        packagingCost: 0,
        additionalCost: 0,
        sellingPrice: 100,
        studentSharePct: 75,
        institutionSharePct: 20,
        platformSharePct: 5,
      }),
    ).toThrow();
  });

  it('rejects revenue split percentages not totaling 100%', () => {
    expect(() =>
      calculateProductCostAndProfit({
        materials: [],
        laborHours: 1,
        laborRatePerHour: 10,
        packagingCost: 0,
        additionalCost: 0,
        sellingPrice: 100,
        studentSharePct: 80,
        institutionSharePct: 20,
        platformSharePct: 5,
      }),
    ).toThrow();
  });

  it('splits odd line totals so shares always sum exactly to lineTotal', () => {
    const lineTotal = new Decimal('100.01');
    const split = splitRevenueLine(lineTotal, new Decimal('75'), new Decimal('20'));
    const sum = split.studentEarning.plus(split.institutionEarning).plus(split.platformFee);
    expect(sum.toFixed(2)).toBe('100.01');
  });
});
