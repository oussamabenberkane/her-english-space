/** Shared wire-level vocabulary. Backend owns persistence; frontend consumes these shapes. */
export type Role = "student" | "teacher" | "admin";
export type OfferingType = "course" | "workshop" | "club";
export type OfferingStatus = "draft" | "submitted" | "changes_requested" | "published" | "archived";
export type BookingStatus = "awaiting_payment" | "confirmed" | "expired" | "cancelled";
export type PaymentStatus = "pending" | "confirmed" | "rejected";

export interface Profile {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  role: Role;
}

export interface OfferingSummary {
  id: string;
  type: OfferingType;
  title: string;
  description: string;
  teacher: Profile;
  status: OfferingStatus;
  imageUrl: string | null;
}

export interface Session {
  id: string;
  offeringId: string;
  startsAt: string; // ISO 8601 UTC
  endsAt: string; // ISO 8601 UTC
  timezone: string; // IANA timezone for display
  capacity: number;
  availableSeats: number;
  locationOrMethod: string | null;
}

export interface Booking {
  id: string;
  studentId: string;
  sessionId: string;
  status: BookingStatus;
  reservedAt: string;
  expiresAt: string | null;
  confirmedAt: string | null;
}

export interface PaymentRecord {
  id: string;
  bookingId: string;
  status: PaymentStatus;
  amountMinor: number | null;
  currency: string | null;
  reference: string | null;
  verifiedAt: string | null;
}

export interface ApiError {
  code: "UNAUTHENTICATED" | "FORBIDDEN" | "VALIDATION" | "NOT_FOUND" | "CAPACITY_FULL" | "CONFLICT" | "INTERNAL";
  message: string;
}

export type ApiResult<T> = { data: T; error: null } | { data: null; error: ApiError };
