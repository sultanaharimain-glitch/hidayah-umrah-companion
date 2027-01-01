// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

export interface AdminListApplicationsOutput {
  applications: {
    id: string;
    fullName: string;
    phone: string;
    city: string;
    roleWanted: string;
    experience: string;
    status: string;
    createdAt: string;
  }[];
}
export function adminListApplications(): Promise<AdminListApplicationsOutput> {
  return api.get<AdminListApplicationsOutput>(`/api/public/admin/applications`);
}

export interface AdminListBookingsOutput {
  bookings: {
    id: string;
    packageId: string;
    packageName: string;
    departureDate: string;
    pax: number;
    contactName: string;
    contactPhone: string;
    note: string;
    status: string;
    createdAt: string;
  }[];
}
export function adminListBookings(): Promise<AdminListBookingsOutput> {
  return api.get<AdminListBookingsOutput>(`/api/public/admin/bookings`);
}

export interface AdminListPackageCommissionsOutput {
  packages: {
    id: string;
    name: string;
    tier: string;
    departureDate: string;
    commissionIdr: number;
  }[];
}
export function adminListPackageCommissions(): Promise<AdminListPackageCommissionsOutput> {
  return api.get<AdminListPackageCommissionsOutput>(`/api/public/admin/packages`);
}

export interface AdminReviewApplicationInput {
  id: string;
  decision: "approved" | "rejected";
}
export interface AdminReviewApplicationOutput {
  id: string;
  fullName: string;
  phone: string;
  city: string;
  roleWanted: string;
  experience: string;
  status: string;
  createdAt: string;
}
export function adminReviewApplication(input: AdminReviewApplicationInput): Promise<AdminReviewApplicationOutput> {
  const { id, ...rest } = input;
  return api.patch<AdminReviewApplicationOutput>(`/api/public/admin/applications/${encodeURIComponent(String(id))}`, rest);
}

export interface AdminSendAnnouncementInput {
  packageId: string;
  title: string;
  body: string;
}
export interface AdminSendAnnouncementOutput {
  recipients: number;
}
export function adminSendAnnouncement(input: AdminSendAnnouncementInput): Promise<AdminSendAnnouncementOutput> {
  return api.post<AdminSendAnnouncementOutput>(`/api/public/admin/announcements`, input);
}

export interface AdminSetPackageCommissionInput {
  id: string;
  commissionIdr: number;
}
export interface AdminSetPackageCommissionOutput {
  id: string;
  name: string;
  tier: string;
  departureDate: string;
  commissionIdr: number;
}
export function adminSetPackageCommission(input: AdminSetPackageCommissionInput): Promise<AdminSetPackageCommissionOutput> {
  const { id, ...rest } = input;
  return api.patch<AdminSetPackageCommissionOutput>(`/api/public/admin/packages/${encodeURIComponent(String(id))}`, rest);
}

export interface AdminUpdateBookingInput {
  id: string;
  status: "pending" | "confirmed" | "departed" | "completed" | "cancelled";
}
export interface AdminUpdateBookingOutput {
  id: string;
  packageId: string;
  packageName: string;
  departureDate: string;
  pax: number;
  contactName: string;
  contactPhone: string;
  note: string;
  status: string;
  createdAt: string;
}
export function adminUpdateBooking(input: AdminUpdateBookingInput): Promise<AdminUpdateBookingOutput> {
  const { id, ...rest } = input;
  return api.patch<AdminUpdateBookingOutput>(`/api/public/admin/bookings/${encodeURIComponent(String(id))}`, rest);
}

export interface AgentCreateBookingInput {
  packageId: string;
  pax: number;
  contactName: string;
  contactPhone: string;
  note?: string;
}
export interface AgentCreateBookingOutput {
  id: string;
  packageId: string;
  packageName: string;
  departureDate: string;
  pax: number;
  contactName: string;
  contactPhone: string;
  note: string;
  status: string;
  createdAt: string;
  commissionIdr: number;
  commissionEarned: boolean;
}
export function agentCreateBooking(input: AgentCreateBookingInput): Promise<AgentCreateBookingOutput> {
  return api.post<AgentCreateBookingOutput>(`/api/public/agent/bookings`, input);
}

export interface AskAssistantInput {
  /**
   * @minItems 1
   * @maxItems 40
   */
  messages: {
    role: "user" | "assistant";
    content: string;
  }[];
}
export interface AskAssistantOutput {
  reply: string;
}
export function askAssistant(input: AskAssistantInput): Promise<AskAssistantOutput> {
  return api.post<AskAssistantOutput>(`/api/public/assistant`, input);
}

export interface CreateBookingInput {
  packageId: string;
  pax: number;
  contactName: string;
  contactPhone: string;
  note?: string;
}
export interface CreateBookingOutput {
  id: string;
  packageId: string;
  packageName: string;
  departureDate: string;
  pax: number;
  contactName: string;
  contactPhone: string;
  note: string;
  status: string;
  createdAt: string;
}
export function createBooking(input: CreateBookingInput): Promise<CreateBookingOutput> {
  return api.post<CreateBookingOutput>(`/api/public/bookings`, input);
}

export interface DeleteMyAccountOutput {
  deleted: boolean;
}
export function deleteMyAccount(): Promise<DeleteMyAccountOutput> {
  return api.delete<DeleteMyAccountOutput>(`/api/public/me`);
}

export interface GetAgentDashboardOutput {
  commissionEarnedIdr: number;
  commissionPendingIdr: number;
  jamaahTotal: number;
  jamaahThisMonth: number;
  jamaahWaiting: number;
  jamaahConfirmed: number;
  jamaahDeparted: number;
  jamaahCancelled: number;
}
export function getAgentDashboard(): Promise<GetAgentDashboardOutput> {
  return api.get<GetAgentDashboardOutput>(`/api/public/agent/dashboard`);
}

export interface GetMeOutput {
  status: string;
  roles: string[];
  applicationStatus: string | null;
  applicationRole: string | null;
  unreadNotifications: number;
}
export function getMe(): Promise<GetMeOutput> {
  return api.get<GetMeOutput>(`/api/public/me`);
}

export interface GetOperationalSnapshotOutput {
  trips: unknown[];
  passengers: unknown[];
  luggage: unknown[];
  flights: unknown[];
  boarding: unknown[];
  checklist: unknown[];
  locations: unknown[];
  shares: unknown[];
}
export function getOperationalSnapshot(): Promise<GetOperationalSnapshotOutput> {
  return api.get<GetOperationalSnapshotOutput>(`/api/public/ops`);
}

export interface GetPackageInput {
  id: string;
}
export interface GetPackageOutput {
  id: string;
  name: string;
  tier: string;
  summary: string;
  priceIdr: number;
  durationDays: number;
  departureDate: string;
  airline: string;
  hotelMakkah: string;
  hotelMadinah: string;
  seatsLeft: number;
  highlights: string[];
}
export function getPackage(input: GetPackageInput): Promise<GetPackageOutput> {
  const { id, ...rest } = input;
  return api.get<GetPackageOutput>(`/api/public/packages/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface ListAgentBookingsOutput {
  bookings: {
    id: string;
    packageId: string;
    packageName: string;
    departureDate: string;
    pax: number;
    contactName: string;
    contactPhone: string;
    note: string;
    status: string;
    createdAt: string;
    commissionIdr: number;
    commissionEarned: boolean;
  }[];
}
export function listAgentBookings(): Promise<ListAgentBookingsOutput> {
  return api.get<ListAgentBookingsOutput>(`/api/public/agent/bookings`);
}

export interface ListAgentPackagesOutput {
  packages: {
    id: string;
    name: string;
    tier: string;
    summary: string;
    priceIdr: number;
    durationDays: number;
    departureDate: string;
    airline: string;
    hotelMakkah: string;
    hotelMadinah: string;
    seatsLeft: number;
    highlights: string[];
    commissionIdr: number;
  }[];
}
export function listAgentPackages(): Promise<ListAgentPackagesOutput> {
  return api.get<ListAgentPackagesOutput>(`/api/public/agent/packages`);
}

export interface ListMyBookingsOutput {
  bookings: {
    id: string;
    packageId: string;
    packageName: string;
    departureDate: string;
    pax: number;
    contactName: string;
    contactPhone: string;
    note: string;
    status: string;
    createdAt: string;
  }[];
}
export function listMyBookings(): Promise<ListMyBookingsOutput> {
  return api.get<ListMyBookingsOutput>(`/api/public/bookings`);
}

export interface ListNotificationsOutput {
  notifications: {
    id: string;
    title: string;
    body: string;
    read: boolean;
    createdAt: string;
  }[];
}
export function listNotifications(): Promise<ListNotificationsOutput> {
  return api.get<ListNotificationsOutput>(`/api/public/notifications`);
}

export interface ListPackagesOutput {
  packages: {
    id: string;
    name: string;
    tier: string;
    summary: string;
    priceIdr: number;
    durationDays: number;
    departureDate: string;
    airline: string;
    hotelMakkah: string;
    hotelMadinah: string;
    seatsLeft: number;
    highlights: string[];
  }[];
}
export function listPackages(): Promise<ListPackagesOutput> {
  return api.get<ListPackagesOutput>(`/api/public/packages`);
}

export interface MarkNotificationsReadOutput {
  ok: boolean;
}
export function markNotificationsRead(): Promise<MarkNotificationsReadOutput> {
  return api.post<MarkNotificationsReadOutput>(`/api/public/notifications`);
}

export interface SubmitAgentApplicationInput {
  fullName: string;
  phone: string;
  city: string;
  roleWanted: "agent" | "tour_leader" | "muthowif";
  experience?: string;
}
export interface SubmitAgentApplicationOutput {
  id: string;
  fullName: string;
  phone: string;
  city: string;
  roleWanted: string;
  experience: string;
  status: string;
  createdAt: string;
}
export function submitAgentApplication(input: SubmitAgentApplicationInput): Promise<SubmitAgentApplicationOutput> {
  return api.post<SubmitAgentApplicationOutput>(`/api/public/agent-application`, input);
}

export type UpdateOperationalDataInput =
  | {
      action: "create_trip";
      name: string;
      departure_date: string;
      return_date?: string | null;
    }
  | {
      action: "create_passenger";
      trip_id: string;
      full_name: string;
      phone?: string;
      group_code?: string;
      user_id?: string | null;
    }
  | {
      action: "create_luggage";
      trip_id: string;
      passenger_id: string;
      tag_code: string;
      description?: string;
    }
  | {
      action: "luggage_status";
      id: string;
      status: "pending" | "checked" | "loaded" | "received" | "lost" | "damaged";
      notes?: string;
    }
  | {
      action: "boarding_status";
      id: string;
      checkin_status?: "pending" | "checked_in" | "issue";
      boarding_status?: "pending" | "boarded" | "no_show";
      seat_no?: string;
    }
  | {
      action: "checklist_status";
      id: string;
      status: "pending" | "done" | "waived";
      notes?: string;
    }
  | {
      action: "create_meeting_point";
      trip_id: string;
      name: string;
      latitude: number;
      longitude: number;
      description?: string;
    }
  | {
      action: "create_flight";
      trip_id: string;
      direction: "outbound" | "return" | "transit";
      airline?: string;
      flight_number?: string;
      origin: string;
      destination: string;
      departure_at: string;
      arrival_at?: string | null;
    }
  | {
      action: "revoke_location";
      id: string;
    };
export interface UpdateOperationalDataOutput {
  ok: boolean;
  record?: unknown;
}
export function updateOperationalData(input: UpdateOperationalDataInput): Promise<UpdateOperationalDataOutput> {
  return api.post<UpdateOperationalDataOutput>(`/api/public/ops`, input);
}
