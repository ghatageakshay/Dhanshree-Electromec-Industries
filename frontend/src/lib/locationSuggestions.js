const MAHARASHTRA_PIN_DIRECTORY = [
  { pincode: '431601', city: 'Nanded', taluka: 'Nanded', district: 'Nanded', state: 'Maharashtra' },
  { pincode: '431602', city: 'Nanded MIDC', taluka: 'Nanded', district: 'Nanded', state: 'Maharashtra' },
  { pincode: '431605', city: 'Waghala', taluka: 'Nanded', district: 'Nanded', state: 'Maharashtra' },
  { pincode: '431708', city: 'Loha', taluka: 'Loha', district: 'Nanded', state: 'Maharashtra' },
  { pincode: '431804', city: 'Kinwat', taluka: 'Kinwat', district: 'Nanded', state: 'Maharashtra' },
  { pincode: '413512', city: 'Latur', taluka: 'Latur', district: 'Latur', state: 'Maharashtra' },
  { pincode: '431401', city: 'Parbhani', taluka: 'Parbhani', district: 'Parbhani', state: 'Maharashtra' },
  { pincode: '431001', city: 'Chhatrapati Sambhajinagar', taluka: 'Aurangabad', district: 'Chhatrapati Sambhajinagar', state: 'Maharashtra' },
  { pincode: '411001', city: 'Pune', taluka: 'Pune City', district: 'Pune', state: 'Maharashtra' },
  { pincode: '400053', city: 'Andheri West', taluka: 'Andheri', district: 'Mumbai Suburban', state: 'Maharashtra' },
  { pincode: '440001', city: 'Nagpur', taluka: 'Nagpur', district: 'Nagpur', state: 'Maharashtra' },
  { pincode: '422001', city: 'Nashik', taluka: 'Nashik', district: 'Nashik', state: 'Maharashtra' },
  { pincode: '416001', city: 'Kolhapur', taluka: 'Karvir', district: 'Kolhapur', state: 'Maharashtra' },
  { pincode: '413001', city: 'Solapur', taluka: 'Solapur North', district: 'Solapur', state: 'Maharashtra' },
];

export function searchLocationSuggestions(query, extraLocations = []) {
  const q = (query || '').trim().toLowerCase();
  if (!q) return [];

  const combined = [...MAHARASHTRA_PIN_DIRECTORY];
  for (const loc of extraLocations) {
    if (
      !combined.some(
        (c) =>
          c.district.toLowerCase() === (loc.district || '').toLowerCase() &&
          c.taluka.toLowerCase() === (loc.taluka || '').toLowerCase()
      )
    ) {
      combined.push({
        pincode: '',
        city: loc.city || loc.taluka || loc.district,
        taluka: loc.taluka || '',
        district: loc.district,
        state: loc.state || 'Maharashtra',
      });
    }
  }

  return combined
    .filter(
      (item) =>
        item.pincode.includes(q) ||
        item.city.toLowerCase().includes(q) ||
        item.taluka.toLowerCase().includes(q) ||
        item.district.toLowerCase().includes(q)
    )
    .slice(0, 6);
}

export async function lookupByPincode(pincode) {
  if (!/^[1-9]\d{5}$/.test(pincode)) return null;

  const localMatch = MAHARASHTRA_PIN_DIRECTORY.find((p) => p.pincode === pincode);
  if (localMatch) return localMatch;

  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${pincode}`);
    const data = await res.json();
    const postOffice = data?.[0]?.PostOffice?.[0];
    if (data?.[0]?.Status === 'Success' && postOffice) {
      return {
        pincode,
        city: postOffice.Name || postOffice.Block || postOffice.District,
        taluka: postOffice.Block || postOffice.Division || '',
        district: postOffice.District || '',
        state: postOffice.State || 'Maharashtra',
      };
    }
  } catch {
    // Ignore offline/network errors and allow manual entry
  }
  return null;
}

export function isAge18Plus(dobStr) {
  if (!dobStr) return false;
  const dob = new Date(dobStr);
  if (Number.isNaN(dob.getTime())) return false;
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const m = now.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age >= 18 && age <= 100;
}
