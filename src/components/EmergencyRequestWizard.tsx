import React, { useState, useEffect } from 'react';
import { 
  X, 
  MapPin, 
  Bike, 
  Car, 
  Truck, 
  Fuel, 
  Zap, 
  Clock, 
  Check, 
  ArrowRight, 
  ArrowLeft, 
  ShieldAlert, 
  Crosshair,
  AlertTriangle,
  CreditCard,
  Banknote,
  IndianRupee
} from 'lucide-react';
import { 
  FuelType, 
  VehicleCategory, 
  LocationData, 
  PetrolStation, 
  PaymentMethod,
  VehicleProfile 
} from '../types';
import { formatCoordinates, formatDistance } from '../utils/geo';
import { computeItemizedPricing, validateFuelRequestInput } from '../services/fuelRequestService';

interface EmergencyRequestWizardProps {
  isOpen: boolean;
  onClose: () => void;
  currentLocation: LocationData;
  nearestStation: PetrolStation | null;
  distanceToStation: number;
  savedVehicles: VehicleProfile[];
  onConfirmRequest: (requestData: {
    vehicleCategory: VehicleCategory;
    vehicleModel: string;
    licensePlate: string;
    fuelType: FuelType;
    quantityLiters: number;
    location: LocationData;
    paymentMethod: PaymentMethod;
    fuelCost: number;
    deliveryFee: number;
    serviceFee: number;
    totalAmount: number;
  }) => void;
  onLocateMe: () => void;
  isLocating: boolean;
}

export const EmergencyRequestWizard: React.FC<EmergencyRequestWizardProps> = ({
  isOpen,
  onClose,
  currentLocation,
  nearestStation,
  distanceToStation,
  savedVehicles,
  onConfirmRequest,
  onLocateMe,
  isLocating,
}) => {
  // Wizard state: 1 to 5 (hooks must always run before any conditional return)
  const [step, setStep] = useState<number>(1);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  // Step 1: Location state
  const [addressInput, setAddressInput] = useState(currentLocation.address);
  const [landmarkInput, setLandmarkInput] = useState(currentLocation.landmark || '');

  // Step 2: Vehicle state
  const defaultVeh = savedVehicles[0];
  const [selectedCategory, setSelectedCategory] = useState<VehicleCategory>(defaultVeh?.category || 'Bike');
  const [vehicleModel, setVehicleModel] = useState<string>(defaultVeh?.model || 'Yamaha MT-07 ABS');
  const [licensePlate, setLicensePlate] = useState<string>(defaultVeh?.licensePlate || 'KA-04-MT-7742');

  // Step 3: Fuel type state
  const [fuelType, setFuelType] = useState<FuelType>(defaultVeh?.fuelType || 'Petrol 95');

  // Step 4: Quantity state
  const [quantityLiters, setQuantityLiters] = useState<number>(5);
  const [isCustomQty, setIsCustomQty] = useState<boolean>(false);
  const [customQtyValue, setCustomQtyValue] = useState<number>(6);

  // Step 5: Payment method
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card_on_delivery');

  // Synchronize address fields when GPS location is refined while the wizard is open
  useEffect(() => {
    setAddressInput(currentLocation.address);
    setLandmarkInput(currentLocation.landmark || '');
  }, [currentLocation.address, currentLocation.landmark]);

  if (!isOpen) return null;

  /**
   * Transparent Roadside Pricing Engine (Indian Rupees - ₹ INR):
   * Delegates calculation to `computeItemizedPricing` in `fuelRequestService` so UI previews
   * and backend/service records always compute identical fuel, delivery, and service fees.
   */
  const pricePerLiter = nearestStation?.fuelPrices[fuelType] || 106.50;
  const effectiveQty = isCustomQty ? customQtyValue : quantityLiters;
  const { fuelCost, deliveryFee, serviceFee, totalAmount } = computeItemizedPricing({
    liters: effectiveQty,
    pricePerLiter,
    distanceKm: distanceToStation,
  });

  const handleNext = () => {
    const stepErrors: string[] = [];
    if (step === 1 && !(addressInput.trim() || currentLocation.address.trim())) {
      stepErrors.push('Street address or highway section description is required');
    }
    if (step === 2) {
      if (!vehicleModel.trim()) stepErrors.push('Vehicle make & model is required');
      if (!licensePlate.trim()) stepErrors.push('License registration plate is required');
    }
    if (stepErrors.length > 0) {
      setValidationErrors(stepErrors);
      return;
    }
    setValidationErrors([]);
    if (step < 5) setStep(step + 1);
  };

  const handleBack = () => {
    setValidationErrors([]);
    if (step > 1) setStep(step - 1);
  };

  const handleSelectSavedVehicle = (veh: VehicleProfile) => {
    setSelectedCategory(veh.category);
    setVehicleModel(veh.model);
    setLicensePlate(veh.licensePlate);
    setFuelType(veh.fuelType);
    setValidationErrors([]);
  };

  const handleSubmit = () => {
    const updatedLocation: LocationData = {
      ...currentLocation,
      address: addressInput.trim() || currentLocation.address,
      landmark: landmarkInput.trim() || currentLocation.landmark,
    };

    const requestPayload = {
      vehicleCategory: selectedCategory,
      vehicleModel: vehicleModel.trim(),
      licensePlate: licensePlate.trim().toUpperCase(),
      fuelType,
      quantityLiters: effectiveQty,
      location: updatedLocation,
      paymentMethod,
    };

    const validation = validateFuelRequestInput(requestPayload);
    if (!validation.isValid) {
      setValidationErrors(validation.errors);
      return;
    }

    setValidationErrors([]);
    onConfirmRequest({
      ...requestPayload,
      fuelCost,
      deliveryFee,
      serviceFee,
      totalAmount,
    });
    onClose();
  };

  const vehicleCategories: { category: VehicleCategory; label: string; icon: typeof Bike }[] = [
    { category: 'Bike', label: 'Motorbike', icon: Bike },
    { category: 'Scooter', label: 'Scooter / Moped', icon: Bike },
    { category: 'Car', label: 'Car / Sedan / SUV', icon: Car },
    { category: 'Van', label: 'Van / MPV', icon: Truck },
    { category: 'Truck', label: 'Truck / Commercial', icon: Truck },
    { category: 'Other', label: 'Other Vehicle', icon: AlertTriangle },
  ];

  const fuelTypes: { type: FuelType; label: string; desc: string; icon: typeof Fuel }[] = [
    { type: 'Petrol 95', label: 'Petrol 95 (Premium)', desc: 'Recommended for modern bikes & cars', icon: Fuel },
    { type: 'Petrol 91', label: 'Petrol 91 (Regular)', desc: 'Standard unleaded fuel', icon: Fuel },
    { type: 'Premium Unleaded', label: 'High Octane 98', desc: 'Performance engines & sports cars', icon: Fuel },
    { type: 'Diesel', label: 'Ultra-low Sulfur Diesel', desc: 'Diesel cars, vans, and commercial trucks', icon: Fuel },
    { type: 'Electric EV', label: 'EV Emergency Rapid Boost', desc: 'Mobile battery charging booster unit', icon: Zap },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-neutral-800 bg-neutral-950">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/30 text-rose-400 flex items-center justify-center font-bold">
              <ShieldAlert className="w-5 h-5 text-rose-500 animate-pulse" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                Emergency Fuel Request
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-rose-950 text-rose-300 border border-rose-800">
                  Step {step} of 5
                </span>
              </h2>
              <p className="text-xs text-neutral-400">
                {step === 1 && 'Confirm your stranded GPS coordinates & roadside landmark'}
                {step === 2 && 'Identify stranded vehicle for runner lookup'}
                {step === 3 && 'Select precise fuel specification needed'}
                {step === 4 && 'Choose volume of emergency delivery can'}
                {step === 5 && 'Verify price breakdown and confirm dispatch'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-neutral-800 h-1.5 flex">
          {[1, 2, 3, 4, 5].map((s) => (
            <div
              key={s}
              className={`h-full flex-1 transition-all duration-300 ${
                s <= step ? 'bg-rose-500' : 'bg-neutral-800'
              }`}
            />
          ))}
        </div>

        {/* Wizard Body (Scrollable) */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5">
          {validationErrors.length > 0 && (
            <div role="alert" className="p-3 rounded-xl bg-amber-950/60 border border-amber-500/40 text-amber-200 text-xs space-y-1">
              <div className="font-bold flex items-center gap-1.5 text-amber-300">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>Please correct the following before continuing:</span>
              </div>
              <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                {validationErrors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {/* STEP 1: DETECT LOCATION */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4" />
                    Detected Roadside Location
                  </span>
                  <button
                    onClick={onLocateMe}
                    disabled={isLocating}
                    className="flex items-center gap-1 text-xs text-amber-400 hover:text-amber-300 bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20 font-medium transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Crosshair className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin' : ''}`} />
                    <span>{isLocating ? 'Refreshing GPS...' : 'Refine GPS'}</span>
                  </button>
                </div>

                <div className="space-y-1">
                  <div className="font-mono text-sm text-white font-semibold">
                    {formatCoordinates(currentLocation.latitude, currentLocation.longitude)}
                  </div>
                  <div className="text-xs text-neutral-400 flex items-center gap-2">
                    <span>Accuracy: ±{currentLocation.accuracy || 10}m</span>
                    <span>•</span>
                    <span>Road: {currentLocation.roadName || 'Highway Route'}</span>
                  </div>
                </div>
              </div>

              {/* Nearest Provider Indicator */}
              {nearestStation && (
                <div className="p-3 rounded-xl bg-neutral-950/70 border border-neutral-800 text-xs text-neutral-300 flex items-center justify-between">
                  <div>
                    <span className="text-neutral-400 block text-[11px]">Assigned Dispatch Station</span>
                    <span className="font-bold text-white">{nearestStation.name}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-amber-400 font-bold">{formatDistance(distanceToStation)}</span>
                    <span className="text-[11px] text-neutral-500 block">~{nearestStation.responseTimeAvgMin} mins ETA</span>
                  </div>
                </div>
              )}

              {/* Editable Address Details */}
              <div className="space-y-3 pt-1">
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Street Address / Highway Section
                  </label>
                  <input
                    type="text"
                    value={addressInput}
                    onChange={(e) => setAddressInput(e.target.value)}
                    placeholder="e.g. NH-48 Expressway Mile 84 Bypass"
                    className="w-full px-3 py-2 text-sm bg-neutral-950 border border-neutral-700 rounded-lg text-white placeholder-neutral-500 focus:outline-none focus:border-rose-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Visible Landmark / Mile Marker (helps the driver spot you)
                  </label>
                  <input
                    type="text"
                    value={landmarkInput}
                    onChange={(e) => setLandmarkInput(e.target.value)}
                    placeholder="e.g. Near Toll Plaza South Exit, behind blue barrier"
                    className="w-full px-3 py-2 text-sm bg-neutral-950 border border-neutral-700 rounded-lg text-white placeholder-neutral-500 focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: SELECT VEHICLE */}
          {step === 2 && (
            <div className="space-y-4">
              {/* Quick Select from Saved Vehicles */}
              {savedVehicles.length > 0 && (
                <div>
                  <span className="text-xs font-semibold text-neutral-400 uppercase tracking-wider block mb-2">
                    Saved Garage Vehicles
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {savedVehicles.map((veh) => {
                      const isSelected = vehicleModel === veh.model && licensePlate === veh.licensePlate;
                      return (
                        <button
                          key={veh.id}
                          onClick={() => handleSelectSavedVehicle(veh)}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-rose-500/10 border-rose-500 text-white'
                              : 'bg-neutral-950 border-neutral-800 text-neutral-300 hover:border-neutral-700'
                          }`}
                        >
                          <div className="font-bold text-xs truncate">{veh.model}</div>
                          <div className="text-[11px] text-neutral-400 font-mono">{veh.licensePlate}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Category selector */}
              <div>
                <span className="text-xs font-semibold text-neutral-400 uppercase tracking-wider block mb-2">
                  Vehicle Type
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {vehicleCategories.map(({ category, label, icon: Icon }) => {
                    const isSelected = selectedCategory === category;
                    return (
                      <button
                        key={category}
                        onClick={() => setSelectedCategory(category)}
                        className={`flex items-center gap-2 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-rose-500/20 border-rose-500 text-white shadow'
                            : 'bg-neutral-950 border-neutral-800 text-neutral-300 hover:border-neutral-700'
                        }`}
                      >
                        <Icon className={`w-4 h-4 ${isSelected ? 'text-rose-400' : 'text-neutral-400'}`} />
                        <span className="text-xs font-semibold truncate">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Model and Plate inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Vehicle Make & Model
                  </label>
                  <input
                    type="text"
                    value={vehicleModel}
                    onChange={(e) => setVehicleModel(e.target.value)}
                    placeholder="e.g. Yamaha MT-07 / Honda Civic"
                    className="w-full px-3 py-2 text-sm bg-neutral-950 border border-neutral-700 rounded-lg text-white placeholder-neutral-500 focus:outline-none focus:border-rose-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    License Registration Plate
                  </label>
                  <input
                    type="text"
                    value={licensePlate}
                    onChange={(e) => setLicensePlate(e.target.value.toUpperCase())}
                    placeholder="e.g. KA-04-MT-7742"
                    className="w-full px-3 py-2 text-sm bg-neutral-950 border border-neutral-700 rounded-lg text-white font-mono placeholder-neutral-500 focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: SELECT FUEL */}
          {step === 3 && (
            <div className="space-y-3">
              <span className="text-xs font-semibold text-neutral-400 uppercase tracking-wider block">
                Choose Required Fuel Specification
              </span>
              <div className="space-y-2">
                {fuelTypes.map(({ type, label, desc, icon: Icon }) => {
                  const isSelected = fuelType === type;
                  const price = nearestStation?.fuelPrices[type];
                  return (
                    <button
                      key={type}
                      onClick={() => setFuelType(type)}
                      className={`w-full flex items-center justify-between p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-rose-500/15 border-rose-500 text-white shadow-sm'
                          : 'bg-neutral-950 border-neutral-800 text-neutral-300 hover:border-neutral-700'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                          isSelected ? 'bg-rose-500/20 text-rose-400' : 'bg-neutral-800 text-neutral-400'
                        }`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-white">{label}</div>
                          <div className="text-[11px] text-neutral-400">{desc}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs font-bold text-amber-400 font-mono">
                          {price ? `₹${price.toFixed(2)}/L` : 'Available'}
                        </div>
                        <div className="text-[10px] text-neutral-500">certified safe can</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 4: SELECT QUANTITY */}
          {step === 4 && (
            <div className="space-y-4">
              <span className="text-xs font-semibold text-neutral-400 uppercase tracking-wider block">
                Select Volume of Emergency Can
              </span>
              
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[2, 3, 5, 10].map((liters) => {
                  const isSelected = !isCustomQty && quantityLiters === liters;
                  return (
                    <button
                      key={liters}
                      onClick={() => {
                        setIsCustomQty(false);
                        setQuantityLiters(liters);
                      }}
                      className={`p-4 rounded-xl border text-center transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-rose-500/20 border-rose-500 text-white shadow-lg'
                          : 'bg-neutral-950 border-neutral-800 text-neutral-300 hover:border-neutral-700'
                      }`}
                    >
                      <div className="text-xl font-black">{liters}L</div>
                      <div className="text-[11px] text-neutral-400 mt-1">
                        {liters <= 2 && 'Quick Restart'}
                        {liters === 3 && 'Small Tank'}
                        {liters === 5 && 'Recommended'}
                        {liters >= 10 && 'Car / Full Can'}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Custom Quantity Option */}
              <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-neutral-200">
                    Custom Dispenser Volume (1 to 20 Liters)
                  </span>
                  <button
                    onClick={() => setIsCustomQty(!isCustomQty)}
                    className={`text-xs px-2.5 py-1 rounded-lg border font-semibold transition-colors cursor-pointer ${
                      isCustomQty ? 'bg-rose-500 text-white border-rose-400' : 'bg-neutral-800 text-neutral-300 border-neutral-700'
                    }`}
                  >
                    {isCustomQty ? 'Custom Enabled' : 'Enable Custom'}
                  </button>
                </div>

                {isCustomQty && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between font-mono text-sm text-amber-400 font-bold">
                      <span>Volume:</span>
                      <span>{customQtyValue} Liters</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={20}
                      step={1}
                      value={customQtyValue}
                      onChange={(e) => setCustomQtyValue(Number(e.target.value))}
                      className="w-full accent-rose-500 cursor-pointer"
                    />
                  </div>
                )}
              </div>

              {/* Estimated Can Availability */}
              {nearestStation && (
                <div className="text-xs text-neutral-400 bg-neutral-950/60 p-3 rounded-lg border border-neutral-800">
                  Station stock at {nearestStation.name}:{' '}
                  <span className="text-neutral-200 font-medium">
                    2L: {nearestStation.availableCans['2L']} cans, 5L: {nearestStation.availableCans['5L']} cans, 10L: {nearestStation.availableCans['10L']} cans
                  </span>
                </div>
              )}
            </div>
          )}

          {/* STEP 5: SUMMARY & CONFIRM */}
          {step === 5 && (
            <div className="space-y-4">
              {/* Mission Summary Card */}
              <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-rose-400">
                  Roadside Mission Summary
                </h3>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-neutral-500 block">Vehicle:</span>
                    <span className="font-bold text-white">{vehicleModel} ({licensePlate})</span>
                  </div>
                  <div>
                    <span className="text-neutral-500 block">Fuel Requested:</span>
                    <span className="font-bold text-amber-400">{effectiveQty}L of {fuelType}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-neutral-500 block">Location:</span>
                    <span className="text-neutral-200 leading-relaxed font-mono text-[11px]">
                      {addressInput || currentLocation.address}
                    </span>
                  </div>
                  <div>
                    <span className="text-neutral-500 block">Assigned Provider:</span>
                    <span className="text-white font-semibold">{nearestStation?.name || 'Emergency Station'}</span>
                  </div>
                  <div>
                    <span className="text-neutral-500 block">Estimated Arrival:</span>
                    <span className="text-emerald-400 font-bold">~{nearestStation?.responseTimeAvgMin || 10} minutes</span>
                  </div>
                </div>
              </div>

              {/* Price Breakdown */}
              <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-2 text-xs">
                <h4 className="font-bold uppercase tracking-wider text-neutral-400 mb-2">
                  Pricing & Service Breakdown
                </h4>
                <div className="flex justify-between text-neutral-300">
                  <span>Fuel Cost ({effectiveQty}L @ ₹{pricePerLiter.toFixed(2)}/L)</span>
                  <span className="font-mono">₹{fuelCost.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-neutral-300">
                  <span>Emergency Roadside Delivery ({formatDistance(distanceToStation)})</span>
                  <span className="font-mono">₹{deliveryFee.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-neutral-300">
                  <span>24/7 Rapid Response Dispatch Fee</span>
                  <span className="font-mono">₹{serviceFee.toFixed(2)}</span>
                </div>
                <div className="border-t border-neutral-800 pt-2 flex justify-between font-bold text-sm text-white">
                  <span>Total Due Upon Delivery</span>
                  <span className="text-amber-400 font-mono text-base">₹{totalAmount.toFixed(2)}</span>
                </div>
              </div>

              {/* Payment Method Selector */}
              <div>
                <span className="text-xs font-semibold text-neutral-400 uppercase tracking-wider block mb-2">
                  Payment Method
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'card_on_delivery', label: 'Card / POS', icon: CreditCard },
                    { id: 'cash_on_delivery', label: 'Cash', icon: Banknote },
                    { id: 'upi_digital', label: 'UPI / Digital', icon: IndianRupee },
                  ].map(({ id, label, icon: Icon }) => {
                    const isSelected = paymentMethod === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setPaymentMethod(id as PaymentMethod)}
                        className={`flex items-center justify-center gap-1.5 p-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-rose-500/20 border-rose-500 text-white'
                            : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation Buttons */}
        <div className="p-4 sm:p-5 border-t border-neutral-800 bg-neutral-950 flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              onClick={handleBack}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-neutral-300 bg-neutral-800 hover:bg-neutral-700 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
          ) : (
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-neutral-400 hover:text-white bg-neutral-900 hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
          )}

          {step < 5 ? (
            <button
              onClick={handleNext}
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 shadow-md shadow-rose-900/30 transition-transform active:scale-95 cursor-pointer ml-auto"
            >
              <span>Next Step</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-black text-white bg-rose-600 hover:bg-rose-500 shadow-xl shadow-rose-900/40 transition-transform active:scale-95 cursor-pointer ml-auto animate-pulse"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>CONFIRM EMERGENCY REQUEST</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
