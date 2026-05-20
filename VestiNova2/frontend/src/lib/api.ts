// API configuration and helper functions

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  reply?: string;
  source?: string;
  user?: T;
  users?: T[];
  listing?: T;
  listings?: T[];
  order?: T;
  orders?: T[];
  review?: T;
  reviews?: T[];
  report?: T;
  reports?: T[];
  campaign?: T;
  campaigns?: T[];
  summary?: T;
  conversation?: T;
  conversations?: T[];
  messages?: T[];
  activity?: T;
  pagination?: any;
  data?: T;
  error?: string;
  errors?: Array<{ msg: string; param: string }>;
}

// Helper function to handle API requests
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
  suppress401 = false // Allow suppressing 401 errors for auth checks
): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };
  
  const defaultOptions: RequestInit = {
    credentials: 'include', // Important for cookies/sessions
    headers,
  };

  // Remove Content-Type for FormData (browser will set it with boundary)
  if (options.body instanceof FormData) {
    delete headers['Content-Type'];
  }

  try {
    const response = await fetch(url, {
      ...defaultOptions,
      ...options,
      headers: {
        ...defaultOptions.headers,
        ...options.headers,
      },
    });

    const data = await response.json();

    // Handle 401 errors gracefully (expected when not logged in)
    if (response.status === 401) {
      if (suppress401) {
        // Return a response indicating not authenticated without throwing
        return {
          success: false,
          message: 'Not authenticated',
        } as ApiResponse<T>;
      }
      // For 401 errors, include status code in error message
      const errorMessage = data.message || data.error || 'Not authenticated';
      const error = new Error(errorMessage);
      (error as any).status = 401;
      (error as any).errors = data.errors || [];
      (error as any).data = data;
      throw error;
    }

    if (!response.ok) {
      // For other errors, include status code in error message
      const errorMessage = data.message || data.error || 'Request failed';
      const error = new Error(errorMessage);
      (error as any).status = response.status;
      // Include validation errors from both top level and nested
      (error as any).errors = data.errors || [];
      (error as any).data = data; // Include full error response
      throw error;
    }

    return data;
  } catch (error: any) {
    // Don't log 401 errors (expected when not authenticated)
    // Don't log errors that were already handled (suppressed 401s)
    if (error.status !== 401 && !suppress401) {
      console.error('API request error:', error);
    }
    throw error;
  }
}

// Auth API
export const authAPI = {
  googleAuthUrl: () => `${API_BASE_URL}/auth/google`,

  googleLogin: async (credential: string) => {
    return apiRequest('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential }),
    });
  },

  register: async (formData: FormData) => {
    return apiRequest('/auth/register', {
      method: 'POST',
      body: formData,
    });
  },

  login: async (email: string, password: string) => {
    return apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  logout: async () => {
    return apiRequest('/auth/logout', {
      method: 'POST',
    });
  },

  getCurrentUser: async () => {
    // Suppress 401 errors for auth check (expected when not logged in)
    return apiRequest('/auth/me', {}, true);
  },

  verifyEmail: async (token: string, email: string) => {
    return apiRequest(`/auth/verify-email?token=${token}&email=${encodeURIComponent(email)}`);
  },

  resendVerification: async (email?: string) => {
    return apiRequest('/auth/resend-verification', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  forgotPassword: async (email: string) => {
    return apiRequest('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  resetPassword: async (token: string, email: string, password: string, confirmPassword: string) => {
    return apiRequest('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, email, password, confirmPassword }),
    });
  },
};

// Chatbot API
export const chatbotAPI = {
  ask: async (message: string) => {
    return apiRequest<{ reply: string }>('/chatbot/ask', {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
  },
};

// User API
export const userAPI = {
  getProfile: async () => {
    return apiRequest('/users/profile');
  },

  updateProfile: async (formData: FormData) => {
    return apiRequest('/users/profile', {
      method: 'PUT',
      body: formData,
    });
  },

  changePassword: async (currentPassword: string, newPassword: string, confirmPassword: string) => {
    return apiRequest('/users/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
    });
  },

  updateSettings: async (settings: {
    notificationPreferences: {
      email: boolean;
      messages: boolean;
      marketing: boolean;
    };
    privacySettings: {
      profileVisibility: 'public' | 'private';
      showOnlineStatus: boolean;
    };
  }) => {
    return apiRequest('/users/settings', {
      method: 'PATCH',
      body: JSON.stringify(settings),
    });
  },

  deleteAccount: async () => {
    return apiRequest('/users/account', {
      method: 'DELETE',
    });
  },

  requestPasswordChange: async () => {
    return apiRequest('/users/request-password-change', {
      method: 'POST',
    });
  },

  getActivity: async () => {
    return apiRequest('/users/activity');
  },
};

// Listing API
export const listingAPI = {
  getListings: async (params?: {
    search?: string;
    category?: string;
    brand?: string;
    city?: string;
    condition?: string;
    minPrice?: number;
    maxPrice?: number;
    sort?: 'newest' | 'oldest' | 'price-asc' | 'price-desc';
    page?: number;
    limit?: number;
  }) => {
    const queryParams = new URLSearchParams();
    if (params?.search) queryParams.append('search', params.search);
    if (params?.category) queryParams.append('category', params.category);
    if (params?.brand) queryParams.append('brand', params.brand);
    if (params?.city) queryParams.append('city', params.city);
    if (params?.condition) queryParams.append('condition', params.condition);
    if (params?.minPrice !== undefined) queryParams.append('minPrice', String(params.minPrice));
    if (params?.maxPrice !== undefined) queryParams.append('maxPrice', String(params.maxPrice));
    if (params?.sort) queryParams.append('sort', params.sort);
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());

    const query = queryParams.toString();
    return apiRequest(`/listings${query ? `?${query}` : ''}`);
  },

  getMyListings: async () => {
    return apiRequest('/listings/my/listings');
  },

  getListingById: async (id: string) => {
    return apiRequest(`/listings/${id}`);
  },

  createListing: async (formData: FormData) => {
    return apiRequest('/listings', {
      method: 'POST',
      body: formData,
    });
  },

  updateListing: async (id: string, payload: Record<string, any>) => {
    return apiRequest(`/listings/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  updateListingStatus: async (id: string, status: 'active' | 'paused' | 'sold') => {
    return apiRequest(`/listings/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  deleteListing: async (id: string) => {
    return apiRequest(`/listings/${id}`, {
      method: 'DELETE',
    });
  },
};

// Order API
export const orderAPI = {
  createOrder: async (payload: { listingId: string; quantity?: number; deliveryAddress?: string; notes?: string }) => {
    return apiRequest('/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getMyPurchases: async () => {
    return apiRequest('/orders/my/purchases');
  },

  getMySales: async () => {
    return apiRequest('/orders/my/sales');
  },

  updateOrderStatus: async (id: string, status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled') => {
    return apiRequest(`/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },
};

export const savedItemAPI = {
  getMySavedListings: async () => {
    return apiRequest('/listings/my/saved');
  },

  toggleSavedListing: async (listingId: string) => {
    return apiRequest(`/listings/${listingId}/save`, {
      method: 'PATCH',
    });
  },
};

// Conversation API
export const conversationAPI = {
  getConversations: async () => {
    return apiRequest('/conversations');
  },

  startConversation: async (payload: { listingId?: string; recipientId?: string; initialMessage?: string }) => {
    return apiRequest('/conversations/start', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getMessages: async (conversationId: string) => {
    return apiRequest(`/conversations/${conversationId}/messages`);
  },

  sendMessage: async (conversationId: string, text: string) => {
    return apiRequest(`/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
  },

  markAsRead: async (conversationId: string) => {
    return apiRequest(`/conversations/${conversationId}/read`, {
      method: 'PATCH',
    });
  },
};

// Review API
export const reviewAPI = {
  getUserReviews: async (userId: string, limit = 10) => {
    return apiRequest(`/reviews/user/${userId}?limit=${limit}`);
  },

  getMyReceivedReviews: async () => {
    return apiRequest('/reviews/my/received');
  },

  getMyGivenReviews: async () => {
    return apiRequest('/reviews/my/given');
  },

  createReview: async (payload: { orderId: string; rating: number; comment?: string }) => {
    return apiRequest('/reviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};

// Report API
export const reportAPI = {
  createReport: async (payload: {
    targetType: 'listing' | 'user' | 'message';
    targetId: string;
    reason: 'fraud' | 'counterfeit' | 'abuse' | 'spam' | 'other';
    details?: string;
  }) => {
    return apiRequest('/reports', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getMyReports: async () => {
    return apiRequest('/reports/my');
  },
};

// Campaign API
export const campaignAPI = {
  getActiveCampaigns: async () => {
    return apiRequest('/campaigns/active');
  },

  getCampaignBySlug: async (slug: string) => {
    return apiRequest(`/campaigns/${slug}`);
  },
};

// Admin API
export const adminAPI = {
  getUsers: async (params?: { search?: string; status?: string; role?: string; page?: number; limit?: number }) => {
    const queryParams = new URLSearchParams();
    if (params?.search) queryParams.append('search', params.search);
    if (params?.status) queryParams.append('status', params.status);
    if (params?.role) queryParams.append('role', params.role);
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    
    const query = queryParams.toString();
    return apiRequest(`/admin/users${query ? `?${query}` : ''}`);
  },

  getUser: async (id: string) => {
    return apiRequest(`/admin/users/${id}`);
  },

  deleteUser: async (id: string) => {
    return apiRequest(`/admin/users/${id}`, {
      method: 'DELETE',
    });
  },

  updateUserStatus: async (id: string, status: 'active' | 'inactive' | 'blocked') => {
    return apiRequest(`/admin/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  getStats: async () => {
    return apiRequest('/admin/stats');
  },

  getListingsForReview: async (params?: {
    moderationStatus?: 'pending' | 'approved' | 'rejected' | 'all';
    page?: number;
    limit?: number;
  }) => {
    const queryParams = new URLSearchParams();
    if (params?.moderationStatus) queryParams.append('moderationStatus', params.moderationStatus);
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());

    const query = queryParams.toString();
    return apiRequest(`/admin/listings/review${query ? `?${query}` : ''}`);
  },

  reviewListing: async (id: string, payload: { decision: 'approved' | 'rejected'; note?: string }) => {
    return apiRequest(`/admin/listings/${id}/review`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  getReports: async (params?: {
    status?: 'open' | 'in-review' | 'resolved' | 'dismissed' | 'all';
    targetType?: 'listing' | 'user' | 'message' | 'all';
    page?: number;
    limit?: number;
  }) => {
    const queryParams = new URLSearchParams();
    if (params?.status) queryParams.append('status', params.status);
    if (params?.targetType) queryParams.append('targetType', params.targetType);
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());

    const query = queryParams.toString();
    return apiRequest(`/admin/reports${query ? `?${query}` : ''}`);
  },

  updateReportStatus: async (
    id: string,
    status: 'open' | 'in-review' | 'resolved' | 'dismissed',
    adminNote?: string
  ) => {
    return apiRequest(`/admin/reports/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, adminNote }),
    });
  },

  getCampaigns: async (params?: { status?: 'draft' | 'active' | 'scheduled' | 'ended' | 'all' }) => {
    const queryParams = new URLSearchParams();
    if (params?.status) queryParams.append('status', params.status);

    const query = queryParams.toString();
    return apiRequest(`/admin/campaigns${query ? `?${query}` : ''}`);
  },

  createCampaign: async (payload: FormData | Record<string, any>) => {
    const body = payload instanceof FormData ? payload : JSON.stringify(payload);
    return apiRequest('/admin/campaigns', {
      method: 'POST',
      body,
    });
  },

  updateCampaign: async (id: string, payload: FormData | Record<string, any>) => {
    const body = payload instanceof FormData ? payload : JSON.stringify(payload);
    return apiRequest(`/admin/campaigns/${id}`, {
      method: 'PATCH',
      body,
    });
  },

  deleteCampaign: async (id: string) => {
    return apiRequest(`/admin/campaigns/${id}`, {
      method: 'DELETE',
    });
  },
};

// Payments API (simple commission endpoints)
export const paymentAPI = {
  estimateCommission: async (price: number, priorityLabel: string) => {
    return apiRequest('/payments/estimate-commission', {
      method: 'POST',
      body: JSON.stringify({ price, priorityLabel }),
    });
  },

  createCommission: async (price: number, priorityLabel: string, purposeMeta?: any) => {
    return apiRequest('/payments/create-commission', {
      method: 'POST',
      body: JSON.stringify({ price, priorityLabel, purposeMeta }),
    });
  },

  confirm: async (paymentId: string) => {
    return apiRequest(`/payments/confirm/${paymentId}`, {
      method: 'POST',
    });
  },
};

// Promotions API
export const promotionAPI = {
  getTiers: async () => {
    return apiRequest('/promotions/tiers');
  },

  purchasePromotion: async (listingId: string, tier: string) => {
    return apiRequest('/promotions/purchase', {
      method: 'POST',
      body: JSON.stringify({ listingId, tier }),
    });
  },

  confirmPromotion: async (paymentId: string) => {
    return apiRequest(`/promotions/confirm/${paymentId}`, {
      method: 'POST',
    });
  },

  getMyPromotions: async () => {
    return apiRequest('/promotions/my');
  },

  getListingPromotion: async (listingId: string) => {
    return apiRequest(`/promotions/listing/${listingId}`);
  },

  cancelPromotion: async (promotionId: string) => {
    return apiRequest(`/promotions/cancel/${promotionId}`, {
      method: 'POST',
    });
  },

  createPromotionWithReceipt: async (formData: FormData) => {
    return apiRequest('/promotions/create-with-receipt', {
      method: 'POST',
      body: formData,
    });
  },
};

export default { authAPI, userAPI, listingAPI, orderAPI, savedItemAPI, conversationAPI, reviewAPI, reportAPI, campaignAPI, adminAPI };

