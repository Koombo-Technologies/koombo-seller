
import { NextRequest, NextResponse } from 'next/server';

const BACKEND_URL = (
  process.env.BACKEND_URL ||
  process.env.NEXT_PUBLIC_API_BASE ||
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  (process.env.NODE_ENV === 'development' ? 'http://localhost:5000' : 'https://koombo-back.onrender.com')
).replace(/\/+$/, '').replace(/\/api$/i, '');
const ADMIN_WEBHOOK_URL = String(process.env.ADMIN_WEBHOOK_URL || '').trim();

function normalizeString(value: any, fallback = '') {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number') return String(value);
  return fallback;
}

function normalizeNumber(value: any, fallback = 0) {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function normalizeArray(value: any) {
  if (Array.isArray(value)) return value;
  if (value == null) return [];
  return [value];
}

function formatAdminPayload(listingData: any, sellerData: any) {
  const tags = normalizeArray(listingData.tags);
  const imageUrls = normalizeArray(listingData.imageUrls);

  return {
    event: 'listing_submission',
    source: 'koombo-seller',
    submitted_at: new Date().toISOString(),
    seller: {
      name: normalizeString(sellerData.sellerName),
      email: normalizeString(sellerData.sellerEmail),
      phone: normalizeString(sellerData.sellerPhone),
      type: normalizeString(sellerData.userType, 'seller'),
      location: normalizeString(sellerData.location, 'Not specified'),
    },
    product: {
      title: normalizeString(listingData.title),
      description: normalizeString(listingData.description),
      category: normalizeString(listingData.category),
      brand: normalizeString(listingData.brand),
      condition: normalizeString(listingData.condition),
      price: normalizeNumber(listingData.price),
      discount: normalizeNumber(listingData.discount),
      edition: normalizeString(listingData.edition),
      deliveryType: normalizeString(listingData.deliveryType),
      paymentMethod: normalizeString(listingData.paymentMethod),
      tags,
      imageUrls,
      status: normalizeString(listingData.status || 'pending'),
    },
    metadata: {
      image_count: imageUrls.length,
      confidence_score: normalizeNumber(listingData.confidence, 0),
      listing_url: normalizeString(listingData.listingUrl),
      backend_saved: Boolean(listingData.id),
    },
  };
}

// Helper function to send webhook notification to admin
async function sendWebhookNotification(listingData: any, sellerData: any) {
  try {
    if (!ADMIN_WEBHOOK_URL) return { success: true, skipped: true };
    const payload = formatAdminPayload(listingData, sellerData);

    console.log('📤 Sending admin webhook payload...');

    // Fire and forget - don't await
    fetch(ADMIN_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    .then(async response => {
      const text = await response.text();
      if (!response.ok) {
        console.error(`❌ Admin webhook responded with ${response.status}:`, text);
      } else {
        console.log('✅ Admin webhook sent successfully:', text);
      }
    })
    .catch(error => console.error('❌ Admin webhook error (non-blocking):', error));

    return { success: true };
  } catch (error) {
    console.error('❌ Webhook setup error:', error);
    return { success: false, error };
  }
}

// Validate required fields for listing submission
function validateListingFields(body: any): string[] {
  const required = ['sellerName', 'sellerEmail', 'title', 'description', 'category', 'condition', 'price'];
  return required.filter(field => !body[field]);
}

// Handle POST requests (AI analysis + listing submission)
export async function POST(req: NextRequest) {
  const requestId = Math.random().toString(36).substring(7);
  console.log(`[${requestId}] 🚀 POST request received`);
  
  try {
    const contentType = req.headers.get('content-type') || '';
    console.log(`[${requestId}] Content-Type:`, contentType);
    
    // Case 1: AI Analysis - FormData with image
    if (contentType.includes('multipart/form-data')) {
      console.log(`[${requestId}] 📸 Processing image for AI analysis...`);
      
      try {
        const formData = await req.formData();
        const imageFiles = [...formData.getAll('images'), formData.get('image')]
          .filter((file): file is File => file instanceof File && file.size > 0);

        if (!imageFiles.length) {
          return NextResponse.json({
            success: false,
            error: 'Choose at least one product photo to scan.'
          }, { status: 400 });
        }

        if (imageFiles.length > 5) {
          return NextResponse.json({
            success: false,
            error: 'Scan up to five product photos at a time.',
            type: 'ai-analysis',
          }, { status: 400 });
        }

        if (imageFiles.some((file) => !file.type.startsWith('image/') || file.size > 15 * 1024 * 1024)) {
          return NextResponse.json({
            success: false,
            error: 'Use image files no larger than 15 MB each.',
            type: 'ai-analysis',
          }, { status: 400 });
        }

        const authorization = req.headers.get('authorization');
        if (!authorization) {
          return NextResponse.json({
            success: false,
            error: 'Please sign in again before using AI listing analysis.',
            code: 'SELLER_AUTH_REQUIRED',
          }, { status: 401 });
        }

        const forwarded = new FormData();
        imageFiles.forEach((file) => forwarded.append('images', file, file.name));
        const mediaType = formData.get('mediaType');
        if (typeof mediaType === 'string') forwarded.append('mediaType', mediaType);

        const aiResponse = await fetch(`${BACKEND_URL}/api/listings/ai-analyze`, {
          method: 'POST',
          headers: { Authorization: authorization },
          body: forwarded,
          cache: 'no-store',
          signal: AbortSignal.timeout(50_000),
        });
        const aiData = await aiResponse.json().catch(() => null);
        return NextResponse.json(
          aiData || { success: false, error: 'AI analysis service returned an invalid response.' },
          { status: aiResponse.status },
        );
        
        } catch (error) {
        console.error(`[${requestId}] ❌ AI analysis error:`, error);
          const timedOut = error instanceof Error && error.name === 'TimeoutError';
        return NextResponse.json({
          success: false,
            error: timedOut ? 'AI analysis took too long. Please try again.' : 'AI analysis service is temporarily unavailable.',
            type: 'ai-analysis',
            code: timedOut ? 'AI_ANALYSIS_TIMEOUT' : 'AI_ANALYSIS_UPSTREAM_ERROR',
          }, { status: timedOut ? 504 : 502 });
      }
    }
    
    // Case 2: Listing Submission - JSON data
    else if (contentType.includes('application/json')) {
      console.log(`[${requestId}] 📝 Submitting listing to backend...`);
      console.log(`[${requestId}] Backend URL:`, BACKEND_URL);
      
      try {
        const body = await req.json();
        console.log(`[${requestId}] Request body keys:`, Object.keys(body));
        
        // Validate required fields
        const missing = validateListingFields(body);
        
        if (missing.length > 0) {
          console.log(`[${requestId}] ❌ Missing fields:`, missing);
          return NextResponse.json({
            success: false,
            error: `Missing required fields: ${missing.join(', ')}`
          }, { status: 400 });
        }

        // Prepare data for backend
        const listingData = {
          ...body,
          status: 'pending',
          createdAt: new Date().toISOString(),
        };

        // Send to Express backend with timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => {
          console.log(`[${requestId}] ⏱️ Request timeout - aborting`);
          controller.abort();
        }, 15000); // 15 second timeout

        console.log(`[${requestId}] 📤 Sending to backend:`, `${BACKEND_URL}/api/listings`);

        const backendResponse = await fetch(`${BACKEND_URL}/api/listings`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(listingData),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        const data = await backendResponse.json();
        console.log(`[${requestId}] ✅ Backend response received`);

        if (!backendResponse.ok) {
          throw new Error(data.error || `Backend error: ${backendResponse.status}`);
        }

        // After successful save, trigger webhook notification (non-blocking)
        const sellerData = {
          sellerName: body.sellerName,
          sellerEmail: body.sellerEmail,
          sellerPhone: body.sellerPhone || 'Not provided',
          userType: body.userType || 'student',
          location: body.location || 'Not specified'
        };
        
        // Fire and forget webhook
        sendWebhookNotification(listingData, sellerData);

        return NextResponse.json({
          success: true,
          type: 'submission',
          data: data.data || data,
          message: 'Listing saved successfully',
          listingId: data.data?.id || data.id
        });
        
      } catch (error: any) {
        console.error(`[${requestId}] ❌ Submission error:`, error);
        
        if (error.name === 'AbortError') {
          return NextResponse.json({
            success: false,
            error: 'Backend request timed out. Please try again.',
            type: 'submission'
          }, { status: 504 });
        }
        
        return NextResponse.json({
          success: false,
          error: error.message || 'Failed to save listing',
          type: 'submission'
        }, { status: 500 });
      }
    }
    
    else {
      console.log(`[${requestId}] ❌ Unsupported content type:`, contentType);
      return NextResponse.json({
        success: false,
        error: 'Unsupported content type. Please use multipart/form-data or application/json'
      }, { status: 400 });
    }

  } catch (error) {
    console.error(`[${requestId}] ❌ Unhandled error:`, error);
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
        requestId
      },
      { status: 500 }
    );
  }
}

// Handle GET requests - fetch listings with filters
export async function GET(req: NextRequest) {
  const requestId = Math.random().toString(36).substring(7);
  console.log(`[${requestId}] 🔍 GET request received`);
  
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const category = searchParams.get('category');
    const search = searchParams.get('search');
    const sellerEmail = searchParams.get('sellerEmail');
    const limit = searchParams.get('limit') || '50';
    const page = searchParams.get('page') || '1';
    
    // Build URL with query parameters
    let url = `${BACKEND_URL}/api/listings`;
    const params = new URLSearchParams();
    
    if (status) params.append('status', status);
    if (category) params.append('category', category);
    if (search) params.append('search', search);
    if (sellerEmail) params.append('sellerEmail', sellerEmail);
    if (limit) params.append('limit', limit);
    if (page) params.append('page', page);
    
    if (params.toString()) {
      url += `?${params.toString()}`;
    }

    console.log(`[${requestId}] 📡 Fetching from:`, url);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Backend responded with ${response.status}`);
    }
    
    const data = await response.json();
    console.log(`[${requestId}] ✅ Successfully fetched ${data.data?.length || 0} listings`);

    return NextResponse.json({
      success: true,
      data: data.data || data,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: data.total || data.data?.length || 0
      }
    });
    
  } catch (error: any) {
    console.error(`[${requestId}] ❌ Error fetching listings:`, error);
    
    if (error.name === 'AbortError') {
      return NextResponse.json(
        { success: false, error: 'Request timed out' },
        { status: 504 }
      );
    }
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch listings',
        details: error.message,
        requestId
      },
      { status: 500 }
    );
  }
}

// Handle PATCH requests - update listing status
export async function PATCH(req: NextRequest) {
  const requestId = Math.random().toString(36).substring(7);
  console.log(`[${requestId}] ✏️ PATCH request received`);
  
  try {
    const body = await req.json();
    const { id, status } = body;
    
    if (!id) {
      return NextResponse.json({
        success: false,
        error: 'Listing ID is required'
      }, { status: 400 });
    }
    
    if (!status) {
      return NextResponse.json({
        success: false,
        error: 'Status is required'
      }, { status: 400 });
    }
    
    console.log(`[${requestId}] Updating listing ${id} to status: ${status}`);
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    
    const response = await fetch(`${BACKEND_URL}/api/listings/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || `Failed to update listing: ${response.status}`);
    }

    console.log(`[${requestId}] ✅ Listing ${id} updated successfully`);
    
    return NextResponse.json({ 
      success: true, 
      data: data.data || data,
      message: `Listing status updated to ${status}`
    });
    
  } catch (error: any) {
    console.error(`[${requestId}] ❌ Error updating listing:`, error);
    
    if (error.name === 'AbortError') {
      return NextResponse.json(
        { success: false, error: 'Request timed out' },
        { status: 504 }
      );
    }
    
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error',
        requestId
      },
      { status: 500 }
    );
  }
}

// Handle DELETE requests - remove listing
export async function DELETE(req: NextRequest) {
  const requestId = Math.random().toString(36).substring(7);
  console.log(`[${requestId}] 🗑️ DELETE request received`);
  
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json({
        success: false,
        error: 'Listing ID is required'
      }, { status: 400 });
    }
    
    console.log(`[${requestId}] Deleting listing:`, id);
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    
    const response = await fetch(`${BACKEND_URL}/api/listings/${id}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Failed to delete listing: ${response.status}`);
    }

    console.log(`[${requestId}] ✅ Listing ${id} deleted successfully`);
    
    return NextResponse.json({ 
      success: true, 
      message: 'Listing deleted successfully'
    });
    
  } catch (error: any) {
    console.error(`[${requestId}] ❌ Error deleting listing:`, error);
    
    if (error.name === 'AbortError') {
      return NextResponse.json(
        { success: false, error: 'Request timed out' },
        { status: 504 }
      );
    }
    
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error',
        requestId
      },
      { status: 500 }
    );
  }
}
