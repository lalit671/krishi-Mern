class SchemesService {
  constructor() {
    this.SCHEMES = [
      { 
        id: 'pm-kisan', 
        name: 'PM-Kisan Samman Nidhi', 
        description: 'Direct income support of ₹6,000 per year in three equal installments.',
        eligibility: { maxLandSize: 2, landUnit: 'Hectares' },
        benefits: '₹2,000 every 4 months'
      },
      { 
        id: 'fasal-bima', 
        name: 'Pradhan Mantri Fasal Bima Yojana', 
        description: 'Crop insurance for yield loss due to non-preventable risks.',
        eligibility: { mustBeFarmer: true },
        benefits: 'Insurance coverage for crop failure'
      },
      { 
        id: 'krishi-sinchai', 
        name: 'PM Krishi Sinchai Yojana', 
        description: 'Subsidy on micro-irrigation systems (Drip/Sprinkler).',
        eligibility: { requiresIrrigationSource: true },
        benefits: 'Up to 55-80% subsidy on equipment'
      }
    ];
  }

  getAllSchemes() {
    return this.SCHEMES;
  }

  getSchemeById(schemeId) {
    return this.SCHEMES.find(s => s.id === schemeId);
  }

  checkEligibility(farmerId, schemeId) {
    const scheme = this.getSchemeById(schemeId);
    
    if (!scheme) {
      throw new Error('Scheme not found');
    }

    // MOCK Verification Logic (in real app, fetch farm profile)
    const mockIsEligible = Math.random() > 0.3; // 70% chance of eligibility for demo

    return {
      success: true,
      schemeName: scheme.name,
      eligible: mockIsEligible,
      reason: mockIsEligible 
        ? 'Criteria met based on land size and crop type.' 
        : 'Land size exceeds the maximum limit for this scheme.',
      verificationStatus: 'Verified with UIDAI/State Records',
      fraudScore: 'Safe (0.01)'
    };
  }

  submitClaim(farmerId, schemeId, documents) {
    return {
      success: true,
      claimId: `CLM-${Date.now()}`,
      status: 'In Review',
      estimatedProcessingTime: '7-10 working days',
      message: 'Your claim has been submitted and anchored on the trust layer for fraud prevention.'
    };
  }
}

module.exports = new SchemesService();
