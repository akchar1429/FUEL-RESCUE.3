import React, { useState } from 'react';
import { 
  X, 
  User, 
  Phone, 
  Mail, 
  Bike, 
  Car, 
  MapPin, 
  Plus, 
  Trash2, 
  Save, 
  ShieldCheck 
} from 'lucide-react';
import { UserProfile, VehicleProfile, VehicleCategory, FuelType } from '../types';
import { validateUserProfile, validateVehicleProfile } from '../services/authService';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile;
  onSaveProfile: (updated: UserProfile) => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  onClose,
  userProfile,
  onSaveProfile,
}) => {
  const [name, setName] = useState(userProfile.name);
  const [phone, setPhone] = useState(userProfile.phone);
  const [email, setEmail] = useState(userProfile.email);
  const [emergencyContactName, setEmergencyContactName] = useState(userProfile.emergencyContactName);
  const [emergencyContactPhone, setEmergencyContactPhone] = useState(userProfile.emergencyContactPhone);
  const [emergencyContactRelation, setEmergencyContactRelation] = useState(userProfile.emergencyContactRelation);
  const [vehicles, setVehicles] = useState<VehicleProfile[]>(userProfile.savedVehicles);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  // New vehicle form toggle
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [newMake, setNewMake] = useState('');
  const [newModel, setNewModel] = useState('');
  const [newPlate, setNewPlate] = useState('');
  const [newCategory, setNewCategory] = useState<VehicleCategory>('Car');
  const [newFuelType, setNewFuelType] = useState<FuelType>('Petrol 95');

  if (!isOpen) return null;

  const handleAddVehicle = (e: React.FormEvent) => {
    e.preventDefault();

    const newVeh: VehicleProfile = {
      id: `veh-${Date.now()}`,
      category: newCategory,
      make: newMake.trim() || newModel.trim().split(' ')[0] || 'Vehicle',
      model: newModel.trim(),
      licensePlate: newPlate.trim().toUpperCase(),
      fuelType: newFuelType,
      tankCapacityLiters: newCategory === 'Bike' ? 14 : newCategory === 'Car' ? 50 : 25,
      isDefault: false,
    };

    const vehicleCheck = validateVehicleProfile(newVeh);
    if (!vehicleCheck.isValid) {
      setValidationErrors(vehicleCheck.errors);
      return;
    }

    setValidationErrors([]);
    setVehicles([...vehicles, newVeh]);
    setNewMake('');
    setNewModel('');
    setNewPlate('');
    setShowAddVehicle(false);
  };

  const handleDeleteVehicle = (id: string) => {
    if (vehicles.length <= 1) return;
    setVehicles(vehicles.filter((v) => v.id !== id));
  };

  const handleSave = () => {
    const candidateProfile: UserProfile = {
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      emergencyContactName: emergencyContactName.trim(),
      emergencyContactPhone: emergencyContactPhone.trim(),
      emergencyContactRelation: emergencyContactRelation.trim(),
      savedVehicles: vehicles,
      savedAddresses: userProfile.savedAddresses,
    };

    const profileCheck = validateUserProfile(candidateProfile);
    if (!profileCheck.isValid) {
      setValidationErrors(profileCheck.errors);
      return;
    }

    setValidationErrors([]);
    onSaveProfile(candidateProfile);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-neutral-800 bg-neutral-950">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Rider & Motorist Profile</h3>
              <p className="text-xs text-neutral-400">Manage credentials, emergency contacts, and saved garage fleet</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 text-xs flex-1">
          {validationErrors.length > 0 && (
            <div role="alert" className="p-3 rounded-xl bg-amber-950/60 border border-amber-500/40 text-amber-200 space-y-1">
              <div className="font-bold text-amber-300">Please resolve the following validation errors:</div>
              <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                {validationErrors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Personal Info */}
          <div className="space-y-3">
            <span className="font-bold uppercase tracking-wider text-amber-400 block text-[11px]">
              Personal Contact Details
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-neutral-400 block mb-1">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="text-neutral-400 block mb-1">Mobile Phone (for runner SMS & calls)</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-amber-400 font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-neutral-400 block mb-1">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>
          </div>

          {/* Emergency Safety Contact */}
          <div className="space-y-3 pt-2 border-t border-neutral-800/80">
            <span className="font-bold uppercase tracking-wider text-rose-400 block text-[11px]">
              Designated Emergency Contact (Alerted on Severe Distress)
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-neutral-400 block mb-1">Contact Name</label>
                <input
                  type="text"
                  value={emergencyContactName}
                  onChange={(e) => setEmergencyContactName(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="text-neutral-400 block mb-1">Phone Number</label>
                <input
                  type="text"
                  value={emergencyContactPhone}
                  onChange={(e) => setEmergencyContactPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white font-mono focus:outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="text-neutral-400 block mb-1">Relationship</label>
                <input
                  type="text"
                  value={emergencyContactRelation}
                  onChange={(e) => setEmergencyContactRelation(e.target.value)}
                  placeholder="e.g. Spouse / Parent"
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-rose-500"
                />
              </div>
            </div>
          </div>

          {/* Saved Vehicles Section */}
          <div className="space-y-3 pt-2 border-t border-neutral-800/80">
            <div className="flex items-center justify-between">
              <span className="font-bold uppercase tracking-wider text-neutral-400 block text-[11px]">
                Saved Vehicles ({vehicles.length})
              </span>
              <button
                type="button"
                onClick={() => setShowAddVehicle(!showAddVehicle)}
                className="flex items-center gap-1 text-xs text-amber-400 hover:text-amber-300 font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Vehicle</span>
              </button>
            </div>

            {/* Add Vehicle Form */}
            {showAddVehicle && (
              <form onSubmit={handleAddVehicle} className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-neutral-400 block mb-0.5">Category</label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as VehicleCategory)}
                      className="w-full px-2 py-1.5 bg-neutral-900 border border-neutral-700 rounded-lg text-white text-xs"
                    >
                      <option value="Bike">Bike</option>
                      <option value="Scooter">Scooter</option>
                      <option value="Car">Car</option>
                      <option value="Van">Van</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-neutral-400 block mb-0.5">Fuel Type</label>
                    <select
                      value={newFuelType}
                      onChange={(e) => setNewFuelType(e.target.value as FuelType)}
                      className="w-full px-2 py-1.5 bg-neutral-900 border border-neutral-700 rounded-lg text-white text-xs"
                    >
                      <option value="Petrol 95">Petrol 95</option>
                      <option value="Petrol 91">Petrol 91</option>
                      <option value="Premium Unleaded">Premium Unleaded</option>
                      <option value="Diesel">Diesel</option>
                      <option value="Electric EV">Electric EV</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-neutral-400 block mb-0.5">Vehicle Model</label>
                    <input
                      type="text"
                      value={newModel}
                      onChange={(e) => setNewModel(e.target.value)}
                      placeholder="e.g. Kawasaki Ninja / VW Golf"
                      className="w-full px-2 py-1.5 bg-neutral-900 border border-neutral-700 rounded-lg text-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-neutral-400 block mb-0.5">License Plate</label>
                    <input
                      type="text"
                      value={newPlate}
                      onChange={(e) => setNewPlate(e.target.value.toUpperCase())}
                      placeholder="e.g. MH-12-AB-1234"
                      className="w-full px-2 py-1.5 bg-neutral-900 border border-neutral-700 rounded-lg text-white text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAddVehicle(false)}
                    className="px-2.5 py-1 rounded-lg bg-neutral-800 text-neutral-300 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1 rounded-lg bg-amber-500 text-neutral-950 font-bold text-xs"
                  >
                    Save Vehicle
                  </button>
                </div>
              </form>
            )}

            {/* Vehicles List */}
            <div className="space-y-2">
              {vehicles.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between p-3 bg-neutral-950 rounded-xl border border-neutral-800"
                >
                  <div className="flex items-center gap-2.5">
                    {v.category === 'Car' ? <Car className="w-4 h-4 text-blue-400" /> : <Bike className="w-4 h-4 text-amber-400" />}
                    <div>
                      <div className="font-bold text-white">{v.model}</div>
                      <div className="text-[10px] text-neutral-400 font-mono">
                        {v.licensePlate} • {v.fuelType}
                      </div>
                    </div>
                  </div>

                  {vehicles.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteVehicle(v.id)}
                      className="p-1.5 text-neutral-500 hover:text-rose-400 transition-colors cursor-pointer"
                      title="Remove vehicle"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-neutral-800 bg-neutral-950 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-neutral-800 text-neutral-300 hover:bg-neutral-700 cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-neutral-950 shadow-md transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Profile</span>
          </button>
        </div>
      </div>
    </div>
  );
};
