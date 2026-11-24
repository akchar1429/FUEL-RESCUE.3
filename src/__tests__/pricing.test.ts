import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeItemizedPricing } from '../services/fuelRequestService';

/**
 * Pure calculation logic matching the pricing engine in EmergencyRequestWizard and App.tsx
 */
export function calculateEmergencyFuelBill(params: {
  liters: number;
  pricePerLiter: number;
  deliveryFee?: number;
  serviceFee?: number;
}) {
  const { liters, pricePerLiter, deliveryFee = 150.0, serviceFee = 50.0 } = params;

  if (liters <= 0 || isNaN(liters)) {
    throw new Error('Fuel quantity must be a positive number greater than 0');
  }
  if (pricePerLiter <= 0 || isNaN(pricePerLiter)) {
    throw new Error('Price per liter must be a positive number greater than 0');
  }

  const fuelCost = Number((liters * pricePerLiter).toFixed(2));
  const totalAmount = Number((fuelCost + deliveryFee + serviceFee).toFixed(2));

  return {
    liters,
    pricePerLiter,
    fuelCost,
    deliveryFee,
    serviceFee,
    totalAmount,
    currency: 'INR',
    symbol: '₹',
  };
}

describe('Emergency Pricing Engine Unit Tests', () => {
  it('accurately calculates itemized bill for standard 5L of Petrol 95', () => {
    const bill = calculateEmergencyFuelBill({
      liters: 5,
      pricePerLiter: 106.8, // ₹106.80 / L
      deliveryFee: 150.0,
      serviceFee: 50.0,
    });

    // 5 * 106.80 = 534.00 fuel cost
    assert.strictEqual(bill.fuelCost, 534.0);
    assert.strictEqual(bill.deliveryFee, 150.0);
    assert.strictEqual(bill.serviceFee, 50.0);
    // 534.00 + 150.00 + 50.00 = 734.00
    assert.strictEqual(bill.totalAmount, 734.0);
    assert.strictEqual(bill.currency, 'INR');
  });

  it('accurately calculates bill for 2L emergency jerry can of Petrol 91', () => {
    const bill = calculateEmergencyFuelBill({
      liters: 2,
      pricePerLiter: 102.5,
      deliveryFee: 150.0,
      serviceFee: 50.0,
    });

    // 2 * 102.50 = 205.00
    // 205.00 + 150.00 + 50.00 = 405.00
    assert.strictEqual(bill.fuelCost, 205.0);
    assert.strictEqual(bill.totalAmount, 405.0);
  });

  it('accurately calculates custom decimal quantity (e.g. 3.5 liters)', () => {
    const bill = calculateEmergencyFuelBill({
      liters: 3.5,
      pricePerLiter: 106.8,
    });

    // 3.5 * 106.80 = 373.80
    assert.strictEqual(bill.fuelCost, 373.8);
    // 373.80 + 150.00 + 50.00 = 573.80
    assert.strictEqual(bill.totalAmount, 573.8);
  });

  it('throws an error when requested fuel quantity is zero or negative', () => {
    assert.throws(
      () => calculateEmergencyFuelBill({ liters: 0, pricePerLiter: 106.8 }),
      /Fuel quantity must be a positive number/
    );

    assert.throws(
      () => calculateEmergencyFuelBill({ liters: -5, pricePerLiter: 106.8 }),
      /Fuel quantity must be a positive number/
    );
  });

  it('throws an error when price per liter is invalid or non-positive', () => {
    assert.throws(
      () => calculateEmergencyFuelBill({ liters: 5, pricePerLiter: 0 }),
      /Price per liter must be a positive number/
    );

    assert.throws(
      () => calculateEmergencyFuelBill({ liters: 5, pricePerLiter: NaN }),
      /Price per liter must be a positive number/
    );
  });

  it('formats currency correctly in Indian Rupee locale notation', () => {
    const bill = calculateEmergencyFuelBill({
      liters: 10,
      pricePerLiter: 114.5,
    });

    // 10 * 114.50 = 1145.00 + 200 = 1345.00
    assert.strictEqual(bill.totalAmount, 1345.0);
    const formatted = `₹${bill.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
    assert.strictEqual(formatted, '₹1,345.00');
  });

  it('validates production computeItemizedPricing() with minimum ₹150 base delivery fee', () => {
    const pricing = computeItemizedPricing({ liters: 5, pricePerLiter: 106.8, distanceKm: 2.5 });
    assert.strictEqual(pricing.fuelCost, 534.0);
    assert.strictEqual(pricing.deliveryFee, 150.0);
    assert.strictEqual(pricing.serviceFee, 50.0);
    assert.strictEqual(pricing.totalAmount, 734.0);
    assert.strictEqual(pricing.currency, 'INR');
  });

  it('scales deliveryFee dynamically at ₹25/km when distance exceeds 6 km', () => {
    const pricing = computeItemizedPricing({ liters: 5, pricePerLiter: 106.8, distanceKm: 10.0 });
    assert.strictEqual(pricing.deliveryFee, 250.0);
    assert.strictEqual(pricing.totalAmount, 834.0);
  });
});
