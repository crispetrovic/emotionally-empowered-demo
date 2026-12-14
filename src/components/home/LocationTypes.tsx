'use client';

import { FaHome, FaBriefcase, FaGraduationCap, FaTree, FaMapMarkerAlt } from 'react-icons/fa';
import { ComponentType } from 'react';

const HomeIcon = FaHome as ComponentType<{ className?: string }>;
const WorkIcon = FaBriefcase as ComponentType<{ className?: string }>;
const SchoolIcon = FaGraduationCap as ComponentType<{ className?: string }>;
const OutdoorsIcon = FaTree as ComponentType<{ className?: string }>;
const OtherIcon = FaMapMarkerAlt as ComponentType<{ className?: string }>;

const locations = [
  { id: 'home', icon: <HomeIcon className="w-6 h-6" />, label: 'Home', color: 'bg-blue-100 text-blue-800' },
  { id: 'work', icon: <WorkIcon className="w-6 h-6" />, label: 'Work', color: 'bg-purple-100 text-purple-800' },
  { id: 'school', icon: <SchoolIcon className="w-6 h-6" />, label: 'School', color: 'bg-green-100 text-green-800' },
  { id: 'outdoors', icon: <OutdoorsIcon className="w-6 h-6" />, label: 'Outdoors', color: 'bg-yellow-100 text-yellow-800' },
  { id: 'other', icon: <OtherIcon className="w-6 h-6" />, label: 'Other', color: 'bg-gray-100 text-gray-800' }
];

export default function LocationTypes() {
  return (
    <div className="bg-white rounded-lg p-6 shadow-sm">
      <h2 className="text-xl font-semibold mb-4">Where are you?</h2>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {locations.map((location) => (
          <button
            key={location.id}
            className={`${location.color} p-4 rounded-lg text-center transition-all
              hover:ring-2 hover:ring-offset-2 hover:ring-purple-200`}
          >
            <div className="flex flex-col items-center">
              {location.icon}
              <span className="mt-2 text-sm font-medium">{location.label}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
} 