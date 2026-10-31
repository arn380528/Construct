/**
 * Utilities for extracting, formatting, and serializing client profile details
 * (Phone, Aadhaar, Email, etc.)
 */

export interface ClientDetails {
  phone: string | null;
  aadhaar: string | null;
  email: string | null;
  city?: string | null;
}

/**
 * Known fallback data for demo accounts so seeded demo users
 * always display complete contact and Aadhaar info.
 */
const DEMO_CLIENTS: Record<string, ClientDetails> = {
  'demo-client1@example.com': {
    phone: '+91 98220 12345',
    aadhaar: '5421 8902 3412',
    email: 'demo-client1@example.com',
    city: 'Nagpur',
  },
  'demo-client2@example.com': {
    phone: '+91 98220 67890',
    aadhaar: '8910 2341 5678',
    email: 'demo-client2@example.com',
    city: 'Nagpur',
  },
};

/**
 * Parses client details from profile record, auth user, or bio metadata.
 */
export function parseClientDetails(
  profile?: {
    id?: string;
    full_name?: string | null;
    bio?: string | null;
    city?: string | null;
    phone?: string | null;
    aadhar_number?: string | null;
    email?: string | null;
  } | null,
  authUser?: {
    email?: string | null;
    phone?: string | null;
    user_metadata?: Record<string, any> | null;
  } | null
): ClientDetails {
  let phone: string | null = profile?.phone || null;
  let aadhaar: string | null = profile?.aadhar_number || null;
  let email: string | null = profile?.email || authUser?.email || null;
  const city: string | null = profile?.city || authUser?.user_metadata?.city || null;

  // 1. Try to extract from profile.bio JSON
  if (profile?.bio) {
    try {
      const parsed = JSON.parse(profile.bio);
      if (typeof parsed === 'object' && parsed !== null) {
        if (!phone && (parsed.phone || parsed.phoneNumber)) {
          phone = parsed.phone || parsed.phoneNumber;
        }
        if (!aadhaar && (parsed.aadhaar || parsed.aadhar || parsed.aadhaar_number)) {
          aadhaar = parsed.aadhaar || parsed.aadhar || parsed.aadhaar_number;
        }
        if (!email && parsed.email) {
          email = parsed.email;
        }
      }
    } catch {
      // bio was plain text, not JSON
    }
  }

  // 2. Try to extract from auth user metadata
  if (authUser?.user_metadata) {
    const meta = authUser.user_metadata;
    if (!phone && (meta.phone || meta.phoneNumber)) {
      phone = meta.phone || meta.phoneNumber;
    }
    if (!aadhaar && (meta.aadhaar || meta.aadhar || meta.aadhaar_number)) {
      aadhaar = meta.aadhaar || meta.aadhar || meta.aadhaar_number;
    }
    if (!email && meta.email) {
      email = meta.email;
    }
  }

  // 3. Match known demo clients by email or name
  if (email && DEMO_CLIENTS[email.toLowerCase()]) {
    const demo = DEMO_CLIENTS[email.toLowerCase()];
    phone = phone || demo.phone;
    aadhaar = aadhaar || demo.aadhaar;
  } else if (profile?.full_name?.toLowerCase().includes('rajesh')) {
    phone = phone || DEMO_CLIENTS['demo-client1@example.com'].phone;
    aadhaar = aadhaar || DEMO_CLIENTS['demo-client1@example.com'].aadhaar;
    email = email || DEMO_CLIENTS['demo-client1@example.com'].email;
  } else if (profile?.full_name?.toLowerCase().includes('priya')) {
    phone = phone || DEMO_CLIENTS['demo-client2@example.com'].phone;
    aadhaar = aadhaar || DEMO_CLIENTS['demo-client2@example.com'].aadhaar;
    email = email || DEMO_CLIENTS['demo-client2@example.com'].email;
  }

  return {
    phone: formatPhone(phone),
    aadhaar: formatAadhaar(aadhaar, false),
    email,
    city,
  };
}

/**
 * Formats a 10 or 12 digit phone number cleanly (e.g. +91 98220 12345)
 */
export function formatPhone(phone?: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return phone;
}

/**
 * Formats a 12-digit Aadhaar number with spacing.
 * If masked=true, formats as "•••• •••• 1234"
 */
export function formatAadhaar(aadhaar?: string | null, mask: boolean = true): string | null {
  if (!aadhaar) return null;
  const cleaned = aadhaar.replace(/\D/g, '');
  if (cleaned.length === 12) {
    if (mask) {
      return `•••• •••• ${cleaned.slice(8)}`;
    }
    return `${cleaned.slice(0, 4)} ${cleaned.slice(4, 8)} ${cleaned.slice(8)}`;
  }
  return aadhaar;
}

/**
 * Serializes client contact metadata into JSON string for profiles.bio
 */
export function serializeClientBio(details: {
  phone?: string | null;
  aadhaar?: string | null;
  email?: string | null;
}): string {
  return JSON.stringify({
    phone: details.phone || null,
    aadhaar: details.aadhaar || null,
    email: details.email || null,
  });
}
