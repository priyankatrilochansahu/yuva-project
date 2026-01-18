/**
 * ML Service - Multi-Model Voting System for Trust Score Calculation
 * Connects to YuvaCred ML Backend (FastAPI)
 */

// ML Backend Configuration
const ML_BACKEND_URL = process.env.REACT_APP_ML_BACKEND_URL || 'http://localhost:8000';

class MLService {
  /**
   * Calculate Trust Score using Multi-Model Voting System
   * Models: LGBM (35%), XGBoost (30%), Random Forest (20%), Logistic Regression (15%)
   * 
   * @param {Object} studentData - Student application data
   * @returns {Promise<Object>} Trust score response with model scores and explanations
   */
  async calculateTrustScore(studentData) {
    try {
      // Prepare payload for ML backend
      const payload = {
        student_id: studentData.studentId ? parseInt(studentData.studentId.replace(/\D/g, '') || '0') || null : null,
        cgpa: parseFloat(studentData.cgpa) || 0,
        college_tier: parseInt(studentData.collegeTier) || this._getCollegeTier(studentData.collegeName),
        course: studentData.course || null,
        family_income: parseFloat(studentData.familyIncome) || 0,
        part_time_job: studentData.partTimeJobStatus === 'Yes',
        previous_defaults: parseInt(studentData.previousDefaults) || 0,
        age: parseInt(studentData.age) || this._calculateAge(studentData.dateOfBirth) || 20,
        enrollment_status: 'active',
        requested_amount: parseFloat(studentData.loanAmount) || 0
      };

      console.log('Sending data to ML backend:', payload);

      // Call ML backend API
      const response = await fetch(`${ML_BACKEND_URL}/risk/score`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`ML Backend error: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();
      console.log('ML Backend response:', result);

      return {
        success: true,
        ...result
      };

    } catch (error) {
      console.error('Error calculating trust score:', error);
      
      // Fallback to rule-based calculation if ML backend is unavailable
      return this._fallbackTrustScore(studentData);
    }
  }

  /**
   * Get college tier based on college name
   * Tier 1: IIT, NIT, IIIT, Top institutions
   * Tier 2: State universities, good colleges
   * Tier 3: Others
   */
  _getCollegeTier(collegeName) {
    if (!collegeName) return 3;
    
    const name = collegeName.toUpperCase();
    
    if (name.includes('IIT') || name.includes('IIIT') || name.includes('NIT') || 
        name.includes('BITS') || name.includes('IIM')) {
      return 1;
    } else if (name.includes('UNIVERSITY') || name.includes('STATE') || 
               name.includes('COLLEGE OF ENGINEERING')) {
      return 2;
    }
    return 3;
  }

  /**
   * Calculate age from date of birth
   */
  _calculateAge(dateOfBirth) {
    if (!dateOfBirth) return null;
    
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    
    return age;
  }

  /**
   * Fallback trust score calculation (rule-based)
   * Used when ML backend is unavailable
   */
  _fallbackTrustScore(studentData) {
    console.log('Using fallback trust score calculation');
    
    const cgpa = parseFloat(studentData.cgpa) || 0;
    const tier = parseInt(studentData.collegeTier) || this._getCollegeTier(studentData.collegeName);
    const familyIncome = parseFloat(studentData.familyIncome) || 0;
    const hasPartTimeJob = studentData.partTimeJobStatus === 'Yes';

    // Rule-based scoring
    let score = 500; // Base score

    // CGPA contribution (0-250 points)
    if (cgpa >= 9.0) score += 250;
    else if (cgpa >= 8.0) score += 200;
    else if (cgpa >= 7.0) score += 150;
    else if (cgpa >= 6.5) score += 100;
    else if (cgpa >= 6.0) score += 50;

    // College tier contribution (0-150 points)
    if (tier === 1) score += 150;
    else if (tier === 2) score += 100;
    else score += 50;

    // Part-time job bonus (50 points)
    if (hasPartTimeJob) score += 50;

    // Family income consideration (50 points)
    if (familyIncome > 500000) score += 50;
    else if (familyIncome > 300000) score += 30;

    // Normalize to 0-100
    const trustScore = Math.min(Math.round((score / 950) * 100), 100);

    return {
      success: true,
      eligible: cgpa >= 6.0,
      rule_message: cgpa >= 6.0 ? 'Passed rule checks (fallback)' : 'CGPA below threshold',
      model_scores: {
        fallback: trustScore / 100
      },
      trustscore: trustScore,
      top_features: [
        { feature: 'cgpa', impact: 0.35 },
        { feature: 'college_tier', impact: 0.25 },
        { feature: 'part_time_job', impact: 0.15 },
        { feature: 'family_income', impact: 0.15 }
      ],
      using_fallback: true
    };
  }

  /**
   * Check ML backend health
   */
  async checkBackendHealth() {
    try {
      const response = await fetch(`${ML_BACKEND_URL}/health`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (response.ok) {
        const data = await response.json();
        return { healthy: true, ...data };
      }
      return { healthy: false, error: 'Backend not responding' };
    } catch (error) {
      console.error('ML Backend health check failed:', error);
      return { healthy: false, error: error.message };
    }
  }

  /**
   * Format trust score for display with rating
   */
  getTrustScoreRating(score) {
    if (score >= 800) return { rating: 'Excellent', color: '#10b981', emoji: '🌟' };
    if (score >= 750) return { rating: 'Very Good', color: '#3b82f6', emoji: '⭐' };
    if (score >= 700) return { rating: 'Good', color: '#6366f1', emoji: '✨' };
    if (score >= 650) return { rating: 'Fair', color: '#f59e0b', emoji: '⚡' };
    if (score >= 600) return { rating: 'Average', color: '#f97316', emoji: '📊' };
    return { rating: 'Below Average', color: '#ef4444', emoji: '⚠️' };
  }

  /**
   * Get model weight information
   */
  getModelWeights() {
    return {
      lgbm: { weight: 0.35, name: 'LightGBM' },
      xgb: { weight: 0.30, name: 'XGBoost' },
      rf: { weight: 0.20, name: 'Random Forest' },
      logreg: { weight: 0.15, name: 'Logistic Regression' }
    };
  }
}

// Create and export singleton instance
const mlService = new MLService();
export default mlService;
