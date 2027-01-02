// Seller App Router listing API: AI analysis and listing submission.
import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import { getServerBackendBaseUrl } from '@/lib/server-backend';

const ADMIN_WEBHOOK_URL = String(process.env.ADMIN_WEBHOOK_URL || '').trim();

export const runtime = 'nodejs';
export const maxDuration = 90;

async function readResponseData(response: Response): Promise<any> {
  const text = await response.text();
  if (!text.trim()) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { error: text.slice(0, 500) };
  }
}

function upstreamErrorMessage(data: any, fallback: string): string {
  return typeof data?.error === 'string'
    ? data.error
    : typeof data?.message === 'string'
      ? data.message
      : fallback;
}

function backendUnavailableResponse(reason: string) {
  console.error('[seller-api:listings] Backend configuration error:', reason);
  return NextResponse.json(
    { success: false, error: reason, code: 'BACKEND_NOT_CONFIGURED' },
    { status: 503 },
  );
}

function upstreamFailureStatus(error: any): number {
  const code = error?.cause?.code || error?.code;
  if (error?.name?.toLowerCase().includes('timeout') || error?.name === 'AbortError' || code === 'ETIMEDOUT') return 504;
  if (['ECONNREFUSED', 'ECONNRESET', 'ENOTFOUND', 'EHOSTUNREACH'].includes(code)) return 503;
  return 502;
}

const JUMIA_CATEGORIES = {
  electronics: {
    name: "Electronics",
    subcategories: ["Mobile Phones", "Computers", "TV & Audio", "Cameras", "Gaming"],
    fields: [
      { name: "brand", type: "text", placeholder: "e.g. Apple, Samsung, Dell" },
      { name: "model", type: "text", placeholder: "e.g. iPhone 13, Galaxy S22" },
      { name: "storage", type: "select", options: ["16GB", "32GB", "64GB", "128GB", "256GB", "512GB", "1TB"] },
      { name: "ram", type: "select", options: ["2GB", "4GB", "8GB", "16GB", "32GB"] },
      { name: "color", type: "text", placeholder: "e.g. Space Gray, Silver" },
      { name: "condition", type: "select", options: ["New", "Like New", "Good", "Fair"] }
    ]
  },
  fashion: {
    name: "Fashion",
    subcategories: ["Men's Clothing", "Women's Clothing", "Shoes", "Accessories"],
    fields: [
      { name: "brand", type: "text", placeholder: "e.g. Nike, Adidas, Zara" },
      { name: "size", type: "text", placeholder: "e.g. S, M, L, XL, 42" },
      { name: "color", type: "text", placeholder: "e.g. Black, Red, Blue" },
      { name: "material", type: "text", placeholder: "e.g. Cotton, Leather" },
      { name: "gender", type: "select", options: ["Men", "Women", "Unisex", "Kids"] },
      { name: "condition", type: "select", options: ["New with tags", "New without tags", "Like New", "Good"] }
    ]
  },
  books: {
    name: "Books",
    subcategories: ["Fiction", "Non-Fiction", "Textbooks", "Children's Books"],
    fields: [
      { name: "title", type: "text", placeholder: "Book title" },
      { name: "author", type: "text", placeholder: "Author name" },
      { name: "isbn", type: "text", placeholder: "ISBN number" },
      { name: "publisher", type: "text", placeholder: "Publisher" },
      { name: "edition", type: "text", placeholder: "e.g. 2nd Edition" },
      { name: "format", type: "select", options: ["Hardcover", "Paperback", "E-book"] },
      { name: "condition", type: "select", options: ["New", "Like New", "Good", "Fair"] }
    ]
  },
  home: {
    name: "Home & Furniture",
    subcategories: ["Furniture", "Kitchen", "Decor", "Bedding"],
    fields: [
      { name: "brand", type: "text", placeholder: "Brand name" },
      { name: "material", type: "text", placeholder: "e.g. Wood, Metal, Plastic" },
      { name: "color", type: "text", placeholder: "Color/finish" },
      { name: "dimensions", type: "text", placeholder: "e.g. 120x60x75 cm" },
      { name: "weight", type: "text", placeholder: "e.g. 15 kg" },
      { name: "condition", type: "select", options: ["New", "Like New", "Good", "Fair"] }
    ]
  },
  food: {
    name: "Food",
    subcategories: ["Prepared Food", "Snacks", "Drinks", "Fresh Produce", "Packaged Food", "Baked Goods"],
    fields: [
      { name: "brand", type: "text", placeholder: "Brand or producer" },
      { name: "ingredients", type: "text", placeholder: "Main ingredients" },
      { name: "weight", type: "text", placeholder: "e.g. 500 g" },
      { name: "expiryDate", type: "text", placeholder: "Expiry date, if packaged" },
    ]
  },
  beauty: {
    name: "Beauty",
    subcategories: ["Skincare", "Makeup", "Hair Care", "Fragrance", "Personal Care"],
    fields: [
      { name: "brand", type: "text", placeholder: "Brand" },
      { name: "productType", type: "text", placeholder: "e.g. Moisturizer" },
      { name: "size", type: "text", placeholder: "e.g. 50 ml" },
    ]
  },
  sports: {
    name: "Sports",
    subcategories: ["Fitness", "Outdoor", "Team Sports", "Sportswear", "Cycling"],
    fields: [
      { name: "brand", type: "text", placeholder: "Brand" },
      { name: "size", type: "text", placeholder: "Size" },
      { name: "material", type: "text", placeholder: "Material" },
    ]
  },
  other: {
    name: "Other",
    subcategories: ["General"],
    fields: [
      { name: "title", type: "text", placeholder: "Product title" },
      { name: "brand", type: "text", placeholder: "Brand name" },
      { name: "description", type: "textarea", placeholder: "Product description" },
      { name: "condition", type: "select", options: ["New", "Like New", "Good", "Fair"] }
    ]
  }
};

// Helper function to clean and parse JSON from AI response
function parseAIResponse(content: string): any {
  try {
    const jsonMatch = content.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[1]);
    }
    
    // Try to find JSON object in the text
    const objectMatch = content.match(/\{[\s\S]*\}/);
    if (objectMatch) {
      let jsonStr = objectMatch[0];
      
      // Fix trailing commas (common in AI responses)
      jsonStr = jsonStr.replace(/,(\s*[}\]])/g, '$1');
      
      // Fix missing quotes around property names
      jsonStr = jsonStr.replace(/(\{|,)\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*:/g, '$1"$2":');
      
      return JSON.parse(jsonStr);
    }
  } catch (e) {
    console.log('Failed to parse JSON:', e);
  }
  
  throw new Error('No valid JSON found in response');
}

function normalizeString(value: any, fallback = '') {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number') return String(value);
  return fallback;
}

function normalizeNumber(value: any, fallback = 0) {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function normalizeCategory(value: any) {
  const normalized = normalizeString(value, 'Other').toLowerCase();
  const categoryMap: Record<string, string> = {
    'textbooks & education': 'Books',
    'books': 'Books',
    'electronics': 'Electronics',
    'phones & tablets': 'Electronics',
    'computers & laptops': 'Electronics',
    'clothing & apparel': 'Fashion',
    'fashion': 'Fashion',
    'furniture & home': 'Home & Furniture',
    'home & furniture': 'Home & Furniture',
    'gaming': 'Other',
    'kitchen & dining': 'Other',
    'food': 'Food',
    'food & groceries': 'Food',
    'beauty & personal care': 'Beauty',
    'beauty': 'Beauty',
    'sports': 'Sports',
    'sports & outdoors': 'Sports',
    'home & kitchen': 'Home & Furniture',
    'services': 'Services',
    'events': 'Events',
    'second hand': 'Second Hand',
    'tech gadgets': 'Tech Gadgets',
    'campus life': 'Campus Life',
    'other': 'Other',
  };

  return categoryMap[normalized] || 'Other';
}

function normalizeArray(value: any) {
  if (Array.isArray(value)) return value;
  if (value == null) return [];
  return [value];
}

function getAssistantText(content: unknown): string {
  if (typeof content === 'string') return content.trim();
  if (!Array.isArray(content)) return '';

  // OpenRouter-compatible providers may return text as content blocks instead
  // of the plain string used by the OpenAI-compatible response format.
  return content
    .filter((part: any) => part && (part.type === 'text' || typeof part.text === 'string'))
    .map((part: any) => typeof part.text === 'string' ? part.text : '')
    .join('\n')
    .trim();
}

// Helper function to send webhook notification to Zapier
async function sendWebhookNotification(listingData: any, sellerData: any) {
  try {
    if (!ADMIN_WEBHOOK_URL) return { success: true, skipped: true };
    const payload = {
      seller_name: sellerData.sellerName,
      seller_email: sellerData.sellerEmail,
      seller_phone: sellerData.sellerPhone,
      user_type: sellerData.userType,
      location: sellerData.location,
      product_title: listingData.title,
      product_description: listingData.description,
      product_category: listingData.category,
      product_brand: listingData.brand,
      product_condition: listingData.condition,
      product_price: listingData.price,
      product_discount: listingData.discount,
      product_edition: listingData.edition,
      delivery_type: listingData.deliveryType,
      payment_method: listingData.paymentMethod,
      tags: listingData.tags,
      image_urls: Array.isArray(listingData.imageUrls) ? listingData.imageUrls : [],
      video_urls: Array.isArray(listingData.videoUrls) ? listingData.videoUrls : [],
      media: (Array.isArray(listingData.media) ? listingData.media : []).map((m: any) => ({
        type: m.resource_type || m.type || 'image',
        url: m.secure_url || m.url,
      })),
      image_count: listingData.imageUrls?.length || 0,
      video_count: Array.isArray(listingData.videoUrls) ? listingData.videoUrls.length : 0,
      confidence_score: listingData.confidence,
      submitted_at: new Date().toISOString(),
      email_subject: `Your Koombo listing "${listingData.title}" is awaiting review`,
      email_preview: `Your listing was submitted for admin approval. We will let you know when its status changes.`
    };

    console.log('📤 Sending admin webhook payload...');

    const response = await fetch(ADMIN_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const text = await response.text();
    if (!response.ok) {
      console.error(`❌ Admin webhook responded with ${response.status}:`, text);
      return { success: false, error: text };
    }

    console.log('✅ Admin webhook sent successfully:', text);
    return { success: true, data: text };

    return { success: true };
  } catch (error) {
    console.error('❌ Webhook setup error:', error);
    return { success: false, error };
  }
}

// Handle AI analysis (POST with image) and listing submission (POST with JSON)
export async function POST(req: NextRequest) {
  let isAiRequest = false;
  try {
    const contentType = req.headers.get('content-type') || '';
    
    // Case 1: AI Analysis - FormData with image or video
    if (contentType.includes('multipart/form-data')) {
      isAiRequest = true;
      console.info('[seller-api:listings] Received AI media analysis request.');

      const authorization = req.headers.get('authorization');
      if (!authorization || !/^Bearer\s+\S+/i.test(authorization)) {
        return NextResponse.json({
          success: false,
          error: 'Please sign in again before using AI listing analysis.',
          code: 'SELLER_AUTH_REQUIRED',
        }, { status: 401 });
      }

      const formData = await req.formData();
      const imageFiles = [...formData.getAll('images'), formData.get('image')]
        .filter((file): file is File => file instanceof File && file.size > 0);
      const rawVideo = formData.get('video');

      if (!imageFiles.length && rawVideo instanceof File) {
        return NextResponse.json({
          success: false,
          error: 'Video analysis needs sampled image frames. Please retry from the Create Listing page so it can prepare frames from the video.',
          code: 'VIDEO_FRAMES_REQUIRED',
        }, { status: 415 });
      }
      if (!imageFiles.length) {
        return NextResponse.json(
          { success: false, error: 'Upload at least one product photo or sampled video frame.', code: 'AI_IMAGES_REQUIRED' },
          { status: 400 }
        );
      }

      if (imageFiles.length > 5) {
        return NextResponse.json(
          { success: false, error: 'Analyze up to five product photos or video frames at a time.', code: 'AI_TOO_MANY_IMAGES' },
          { status: 413 }
        );
      }

      const totalBytes = imageFiles.reduce((total, file) => total + file.size, 0);
      if (imageFiles.some((file) => !file.type.startsWith('image/'))) {
        return NextResponse.json(
          { success: false, error: 'AI analysis accepts photos or sampled video frames only.', code: 'AI_IMAGE_FORMAT_REQUIRED' },
          { status: 415 }
        );
      }
      if (imageFiles.some((file) => file.size > 15 * 1024 * 1024) || totalBytes > 50 * 1024 * 1024) {
        return NextResponse.json(
          { success: false, error: 'Use images no larger than 15 MB each and 50 MB total.', code: 'AI_IMAGE_SIZE_LIMIT' },
          { status: 413 }
        );
      }

      console.info('[seller-api:listings] Validated AI images.', {
        imageCount: imageFiles.length,
        totalBytes,
        mediaType: formData.get('mediaType') === 'video' ? 'video-frames' : 'photos',
      });

      // Check API key for AI analysis
      const apiKey = String(process.env.OPENROUTER_API_KEY || '').trim();
      if (!apiKey) {
        const backend = getServerBackendBaseUrl(req.url);
        if (!backend.url) return backendUnavailableResponse(backend.error || 'Backend URL is unavailable.');

        console.info('[seller-api:listings] Forwarding seller-authenticated AI analysis to Express backend.');
        const backendResponse = await fetch(`${backend.url}/api/listings/ai-analyze`, {
          method: 'POST',
          headers: { Authorization: authorization },
          body: formData,
          cache: 'no-store',
          signal: AbortSignal.timeout(80_000),
        });
        const backendData = await readResponseData(backendResponse);
        if (!backendResponse.ok) {
          console.error('[seller-api:listings] Backend AI analysis failed:', {
            status: backendResponse.status,
            code: backendData?.code,
            error: backendData?.error || backendData?.message,
          });
        }
        return NextResponse.json(
          backendData || { success: false, error: 'AI analysis service returned an invalid response.' },
          { status: backendResponse.status },
        );
      }

      // When OpenRouter is configured in Next.js, validate the seller token with
      // Express before calling the provider directly.
      const backend = getServerBackendBaseUrl(req.url);
      if (!backend.url) return backendUnavailableResponse(backend.error || 'Backend URL is unavailable.');
      const authResponse = await fetch(`${backend.url}/api/sellers/auth/me`, {
        headers: { Authorization: authorization },
        cache: 'no-store',
        signal: AbortSignal.timeout(10_000),
      });
      if (!authResponse.ok) {
        const authData = await readResponseData(authResponse);
        return NextResponse.json(
          { success: false, error: upstreamErrorMessage(authData, 'Your seller session has expired. Sign in again.'), code: 'SELLER_AUTH_REQUIRED' },
          { status: authResponse.status === 403 ? 403 : 401 },
        );
      }

      // Initialize OpenAI client for AI analysis with timeout
      const client = new OpenAI({
        baseURL: "https://openrouter.ai/api/v1",
        apiKey: apiKey,
        timeout: 70000,
        maxRetries: 0,
        defaultHeaders: {
          "HTTP-Referer": process.env.APP_URL || "http://localhost:3000",
          "X-Title": "Koombo Seller",
        },
      });

      // AI analysis prompt
      const isVideoFrames = formData.get('mediaType') === 'video';
      const prompt = `You create accurate marketplace drafts from product media for sellers in Ghana. ${isVideoFrames ? 'These are sampled frames from one product video. Combine evidence across frames and ignore motion blur or background changes.' : 'Inspect every supplied product photo carefully and combine evidence across angles.'}

Do not invent a brand, model, capacity, material, condition, expiry date, ingredients, or other specifications. Use readable labels and visible evidence. If a detail is not confidently visible, return an empty string. Do not claim a price is printed unless it is visible. Suggest a realistic Ghana cedi resale price only when the product can be identified with reasonable confidence; otherwise set suggestedPrice to null. Describe only visible product characteristics and make clear when condition cannot be verified from photos.

Choose one detectedCategory exactly from: electronics, fashion, books, home, food, beauty, sports, other. Set subcategory to the most specific useful product type (examples: phones, laptop, rice, soft drink, tomatoes, shoes, face cream, textbook, chair). Extract text and measurable specifications when legible. Return ONLY valid JSON in this shape:
{
  "detectedCategory": "electronics|fashion|books|home|food|beauty|sports|other",
  "subcategory": "specific product type",
  "extractedFields": {
    "title": "concise accurate listing title",
    "productType": "specific product type suitable for the subcategory, or empty string if unclear",
    "brand": "visible brand or empty string",
    "model": "visible model or empty string",
    "description": "helpful factual seller description based on visible evidence only",
    "suggestedPrice": null,
    "condition": "New|Like New|Good|Fair|Poor or empty string if uncertain",
    "color": "visible color or empty string",
    "size": "visible size or empty string",
    "material": "visible material or empty string",
    "storage": "visible storage or empty string",
    "ram": "visible RAM or empty string",
    "author": "visible book author or empty string",
    "isbn": "visible ISBN or empty string",
    "ingredients": "visible ingredients or empty string",
    "weight": "visible net weight or empty string",
    "expiryDate": "visible expiry date or empty string"
  },
  "confidence": 0.0
}
Use confidence from 0 to 1 to express confidence in product identification. Do not use filename or assume details that are not shown.`;

      const visionModel = String(process.env.OPENROUTER_VISION_MODEL || 'qwen/qwen3.7-plus').trim();
      console.info('[seller-api:listings] Calling OpenRouter for listing analysis.', {
        model: visionModel,
        imageCount: imageFiles.length,
      });

      // Use retry logic for the API call
      const imageParts = await Promise.all(imageFiles.slice(0, 10).map(async (file) => {
        const bytes = await file.arrayBuffer();
        return { type: "image_url" as const, image_url: { url: `data:${file.type};base64,${Buffer.from(bytes).toString('base64')}` } };
      }));
      const requestListing = (maxTokens: number) => client.chat.completions.create({
        model: visionModel,
        messages: [
          {
            role: "user",
            content: [
              ...imageParts,
              {
                type: "text",
                text: prompt,
              },
            ],
          },
        ],
        response_format: { type: "json_object" },
        temperature: 0.1,
        max_tokens: maxTokens,
      });

      const completion = await requestListing(4000);

      console.info('[seller-api:listings] OpenRouter response received.', {
        model: visionModel,
        finishReason: completion.choices[0]?.finish_reason,
      });

      const content = getAssistantText(completion.choices[0]?.message?.content);
      if (!content) {
        const finishReason = completion.choices[0]?.finish_reason;
        console.error('OpenRouter returned an empty listing response', {
          model: visionModel,
          finishReason,
          hasChoice: completion.choices.length > 0,
        });
        return NextResponse.json({
          success: false,
          error: finishReason === 'length'
            ? 'The AI ran out of response space while analyzing the photos. Try fewer or smaller images.'
            : 'The AI could not read listing details from these photos. Try a clearer photo with the product label visible.',
        }, { status: 502 });
      }
      // Parse the extracted data
      let extractedData;
      try {
        extractedData = parseAIResponse(content);
        if (!extractedData || typeof extractedData.extractedFields !== 'object' || !extractedData.extractedFields) {
          throw new Error('AI response did not contain extracted product fields');
        }
        console.info('[seller-api:listings] Parsed AI fields.', {
          model: visionModel,
          category: extractedData.detectedCategory,
          titlePresent: Boolean(extractedData.extractedFields.title),
          suggestedPricePresent: extractedData.extractedFields.suggestedPrice != null,
        });
      } catch (parseError) {
        console.error('[seller-api:listings] Failed to parse OpenRouter response:', parseError);
        return NextResponse.json({
          success: false,
          error: 'The AI provider returned incomplete product details. Please try again with a clearer image.',
          code: 'AI_INVALID_RESPONSE',
        }, { status: 502 });
      }

      // Get category template
      const category = String(extractedData.detectedCategory || 'other').toLowerCase();
      const categoryTemplate = JUMIA_CATEGORIES[category as keyof typeof JUMIA_CATEGORIES] || JUMIA_CATEGORIES.other;

      // Prepare response for Lister component
      const response = {
        success: true,
        type: 'ai-analysis',
        listing: {
          ...extractedData.extractedFields,
          category: categoryTemplate.name,
          subcategory: normalizeString(extractedData.subcategory),
          confidence: Number.isFinite(Number(extractedData.confidence)) ? Number(extractedData.confidence) : 0,
          productType: category,
        },
        formTemplate: {
          category: category,
          fields: categoryTemplate.fields,
          subcategories: categoryTemplate.subcategories
        }
      };

      return NextResponse.json(response);
    }
    
    // Case 2: Listing Submission - JSON data
    else if (contentType.includes('application/json')) {
      console.log('📝 Submitting listing to backend...');
      
      const body = await req.json();
      const authorization = req.headers.get('authorization');
      if (!authorization || !/^Bearer\s+\S+/i.test(authorization)) {
        return NextResponse.json(
          { success: false, error: 'Please sign in again before submitting a listing.', code: 'SELLER_AUTH_REQUIRED' },
          { status: 401 },
        );
      }
      if (!normalizeString(body.sellerId)) {
        return NextResponse.json(
          { success: false, error: 'Seller identity is missing. Please sign in again.', code: 'SELLER_ID_REQUIRED' },
          { status: 400 },
        );
      }
      
      // Validate required fields
      const required = ['sellerName', 'sellerEmail', 'title', 'description', 'category', 'condition', 'price'];
      const missing = required.filter(field => !body[field]);
      if (body.listingSource === 'riri-ai' && (!Array.isArray(body.videoUrls) || body.videoUrls.length === 0)) {
        missing.push('videoUrls');
      }
      if (body.listingSource === 'riri-ai' && (!Array.isArray(body.imageUrls) || body.imageUrls.length === 0)) {
        missing.push('imageUrls');
      }
      if (body.listingSource === 'riri-ai' && !normalizeString(body.subcategory)) {
        missing.push('subcategory');
      }
      
      if (missing.length > 0) {
        return NextResponse.json({
          success: false,
          error: `Missing required fields: ${missing.join(', ')}`
        }, { status: 400 });
      }

      const backendPayload = {
        ...body,
        sellerEmail: normalizeString(body.sellerEmail, '').toLowerCase(),
        category: normalizeCategory(body.category),
        imageUrls: Array.isArray(body.imageUrls) ? body.imageUrls : [],
        // All seller uploads, including photo and video submissions, must go directly to the admin review queue.
        status: 'pending',
        isActive: false,
      };

      const backend = getServerBackendBaseUrl(req.url);
      if (!backend.url) return backendUnavailableResponse(backend.error || 'Backend URL is unavailable.');

      console.info('[seller-api:listings] Forwarding listing submission to Express backend.');

      // Send to Express backend
      const backendResponse = await fetch(`${backend.url}/api/listings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authorization ? { Authorization: authorization } : {}),
        },
        body: JSON.stringify(backendPayload),
        cache: 'no-store',
        signal: AbortSignal.timeout(30_000),
      });

      const data = await readResponseData(backendResponse);

      if (!backendResponse.ok) {
        const message = upstreamErrorMessage(data, 'The backend rejected the listing submission.');
        console.error('[seller-api:listings] Backend rejected listing submission:', backendResponse.status, message);
        return NextResponse.json({
          ...(data && typeof data === 'object' ? data : {}),
          success: false,
          error: message,
        }, { status: backendResponse.status });
      }

      if (!data || typeof data !== 'object') {
        console.error('[seller-api:listings] Backend returned an invalid listing response.');
        return NextResponse.json(
          { success: false, error: 'The backend returned an invalid listing response.' },
          { status: 502 },
        );
      }

      console.log('✅ Listing saved to backend');

      // 🔔 Send webhook notification (fire and forget)
      const sellerData = {
        sellerName: backendPayload.sellerName,
        sellerEmail: backendPayload.sellerEmail,
        sellerPhone: backendPayload.sellerPhone,
        userType: backendPayload.userType || 'student',
        location: backendPayload.location
      };
      
      // Don't await - let it run in background
      sendWebhookNotification(backendPayload, sellerData);

      return NextResponse.json({
        success: true,
        type: 'submission',
        data: data.data || data,
        message: 'Listing saved successfully. A confirmation email will be sent shortly.'
      }, { status: backendResponse.status });
    }
    
    else {
      return NextResponse.json(
        { success: false, error: 'Unsupported content type' },
        { status: 400 }
      );
    }

  } catch (error: any) {
    console.error('[seller-api:listings] Request failed:', {
      name: error.name,
      message: error.message,
      code: error.code,
      status: error.status,
      cause: error.cause?.message || error.cause?.code,
      stack: error.stack,
    });

    const openRouterStatus = Number(error.status || error.response?.status);
    if (isAiRequest && openRouterStatus) {
      const status = openRouterStatus === 429 ? 503 : openRouterStatus === 408 ? 504 : 502;
      return NextResponse.json({
        success: false,
        error: openRouterStatus === 401
          ? 'AI authentication failed. Please contact support.'
          : openRouterStatus === 402
            ? 'The AI service needs billing or credits. Please try again later.'
            : openRouterStatus === 429
              ? 'AI requests are temporarily rate-limited. Please try again shortly.'
              : openRouterStatus === 404
                ? 'The configured AI model is unavailable. Please contact support.'
                : 'The AI provider could not analyze this media. Please try again.',
        code: openRouterStatus === 401 ? 'AI_AUTH_FAILED'
          : openRouterStatus === 402 ? 'AI_BILLING_REQUIRED'
            : openRouterStatus === 429 ? 'AI_RATE_LIMITED'
              : openRouterStatus === 404 ? 'AI_MODEL_UNAVAILABLE'
                : 'AI_PROVIDER_ERROR',
      }, { status });
    }

    const errorCode = error?.cause?.code || error?.code;
    if (isAiRequest && (errorCode === 'ENOTFOUND' || errorCode === 'ECONNREFUSED' || errorCode === 'ECONNRESET')) {
      return NextResponse.json({
        success: false,
        error: 'Could not connect to the AI service. Check the server network and try again.',
        code: 'AI_PROVIDER_UNAVAILABLE',
      }, { status: 503 });
    }
    
    const status = upstreamFailureStatus(error);
    const clientMessage = isAiRequest
      ? status === 504
        ? 'AI analysis took too long. Please try again with fewer or smaller images.'
        : 'AI analysis could not reach its service. Please try again shortly.'
      : status === 504
        ? 'The backend took too long to respond. Please try again.'
        : status === 503
          ? 'The Koombo backend is unavailable. Please try again shortly.'
          : 'The listing request could not be completed. Please try again.';
    return NextResponse.json(
      { 
        success: false, 
        error: clientMessage,
        code: isAiRequest
          ? status === 504 ? 'AI_ANALYSIS_TIMEOUT' : 'AI_ANALYSIS_UNAVAILABLE'
          : status === 503 ? 'BACKEND_UNAVAILABLE' : status === 504 ? 'BACKEND_TIMEOUT' : 'LISTING_REQUEST_FAILED',
      },
      { status }
    );
  }
}

// Get listings (for testing or admin)
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const authorization = req.headers.get('authorization');
    const sellerId = searchParams.get('sellerId');
    if (!authorization || !/^Bearer\s+\S+/i.test(authorization)) {
      return NextResponse.json(
        { success: false, error: 'Please sign in again to view your listings.', code: 'SELLER_AUTH_REQUIRED' },
        { status: 401 },
      );
    }
    if (!sellerId) {
      return NextResponse.json(
        { success: false, error: 'A sellerId is required to retrieve seller listings.', code: 'SELLER_ID_REQUIRED' },
        { status: 400 },
      );
    }
    const status = searchParams.get('status');
    const category = searchParams.get('category');
    const sellerEmail = searchParams.get('sellerEmail');
    const limit = searchParams.get('limit') || '50';
    const page = searchParams.get('page') || '1';
    
    const backend = getServerBackendBaseUrl(req.url);
    if (!backend.url) return backendUnavailableResponse(backend.error || 'Backend URL is unavailable.');

    const url = new URL(`${backend.url}/api/listings`);
    const params = new URLSearchParams();
    
    if (status) params.append('status', status);
    if (category) params.append('category', category);
    if (sellerId) params.append('sellerId', sellerId);
    if (sellerEmail) params.append('sellerEmail', sellerEmail);
    if (limit) params.append('limit', limit);
    if (page) params.append('page', page);
    
    url.search = params.toString();

    console.info('[seller-api:listings] Fetching listings from Express backend.');

    const response = await fetch(url, {
      headers: { Authorization: authorization },
      cache: 'no-store',
      signal: AbortSignal.timeout(20_000),
    });
    const data = await readResponseData(response);

    if (!response.ok) {
      const message = upstreamErrorMessage(data, 'The backend could not retrieve listings.');
      console.error('[seller-api:listings] Backend listing retrieval failed:', response.status, message);
      return NextResponse.json({
        ...(data && typeof data === 'object' ? data : {}),
        success: false,
        error: message,
      }, { status: response.status });
    }

    return NextResponse.json({
      success: data?.success !== false,
      data: data.data || data,
      total: Number(data?.total) || 0,
      page: Number(data?.page) || Number(page),
      pages: Number(data?.pages) || 1,
      type: 'listings'
    }, { status: response.status });
  } catch (error) {
    const status = upstreamFailureStatus(error);
    console.error('[seller-api:listings] Listing retrieval failed:', error);
    return NextResponse.json(
      {
        success: false,
        error: status === 504
          ? 'The backend took too long to respond. Please try again.'
          : status === 503
            ? 'The Koombo backend is unavailable. Please try again shortly.'
            : 'Could not retrieve listings from the backend.',
        code: status === 503 ? 'BACKEND_UNAVAILABLE' : status === 504 ? 'BACKEND_TIMEOUT' : 'LISTINGS_REQUEST_FAILED',
      },
      { status }
    );
  }
}
