// Sample places with approximate coordinates. Replace with your own city's places,
// or swap for a map picker later.
export const PLACES = [
  { id: 'hazratganj', name: 'Hazratganj', lat: 26.8467, lng: 80.9462 },
  { id: 'charbagh', name: 'Charbagh', lat: 26.831, lng: 80.923 },
  { id: 'gomti-nagar', name: 'Gomti Nagar', lat: 26.8549, lng: 81.005 },
  { id: 'alambagh', name: 'Alambagh', lat: 26.811, lng: 80.9 },
  { id: 'aliganj', name: 'Aliganj', lat: 26.889, lng: 80.942 },
  { id: 'amausi', name: 'Amausi Airport', lat: 26.7606, lng: 80.8893 },
]

export const placeById = (id) => PLACES.find((p) => p.id === id)