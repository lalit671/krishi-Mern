/**
 * KRISHI 2.0 Intelligent Allocation Service
 * Ranks products based on a multi-factor scoring algorithm
 */

/**
 * Calculate distance between two points using Haversine formula
 */
function calculateDistance(lat1, lon1, lat2, lon2) {
  if (!lat1 || !lon1 || !lat2 || !lon2) return 1000; // Default large distance if unknown
  
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

/**
 * Rank listings based on user location and merchant reliability
 * @param {Array} listings - List of products/listings
 * @param {object} userLocation - { lat, lon }
 * @returns {Array} Ranked listings
 */
function rankListings(listings, userLocation = {}) {
  const { lat, lon } = userLocation;

  return listings.map(listing => {
    // 1. Price Score (Lower is better)
    // Assume max price in set to normalize
    const maxPrice = Math.max(...listings.map(l => parseFloat(l.price_per_kg || l.price || 0)), 1);
    const priceScore = 1 - ((parseFloat(listing.price_per_kg || listing.price || 0)) / maxPrice);

    // 2. Distance Score (Closer is better)
    let distanceKm = 1000;
    if (listing.location_lat && listing.location_lon && lat && lon) {
        distanceKm = calculateDistance(lat, lon, listing.location_lat, listing.location_lon);
    }
    // Normalize distance (within 500km)
    const distanceScore = Math.max(0, 1 - (distanceKm / 500));

    // 3. Reliability Score (Mocked for now, based on merchant_id presence)
    // In production, this would fetch merchant ratings from DB
    const reliabilityScore = listing.merchant_id ? 0.9 : 0.6; // Merchants are more reliable than random listings

    // Weighted Final Score
    // 40% Price, 30% Distance, 30% Reliability
    const finalScore = (priceScore * 0.4) + (distanceScore * 0.3) + (reliabilityScore * 0.3);

    return {
      ...listing,
      _score: finalScore,
      _distanceKm: distanceKm.toFixed(1)
    };
  }).sort((a, b) => b._score - a._score);
}

module.exports = {
  rankListings,
  calculateDistance
};
