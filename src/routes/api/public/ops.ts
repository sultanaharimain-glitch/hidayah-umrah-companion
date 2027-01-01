import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";

const Trip = z.object({
  id: z.uuid(), name: z.string(), departure_date: z.string(), return_date: z.string().nullable(),
  status: z.string(), created_by: z.uuid(), created_at: z.string(),
});
const Snapshot = z.object({
  trips: z.array(z.unknown()), passengers: z.array(z.unknown()), luggage: z.array(z.unknown()),
  flights: z.array(z.unknown()), boarding: z.array(z.unknown()), checklist: z.array(z.unknown()),
  locations: z.array(z.unknown()), shares: z.array(z.unknown()),
});
const Action = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create_trip"), name: z.string().min(3).max(120), departure_date: z.iso.date(), return_date: z.iso.date().nullable().optional() }),
  z.object({ action: z.literal("create_passenger"), trip_id: z.uuid(), full_name: z.string().min(2).max(120), phone: z.string().max(40).optional(), group_code: z.string().max(12).default("A"), user_id: z.uuid().nullable().optional() }),
  z.object({ action: z.literal("create_luggage"), trip_id: z.uuid(), passenger_id: z.uuid(), tag_code: z.string().min(2).max(40), description: z.string().max(160).optional() }),
  z.object({ action: z.literal("luggage_status"), id: z.uuid(), status: z.enum(["pending","checked","loaded","received","lost","damaged"]), notes: z.string().max(500).optional() }),
  z.object({ action: z.literal("boarding_status"), id: z.uuid(), checkin_status: z.enum(["pending","checked_in","issue"]).optional(), boarding_status: z.enum(["pending","boarded","no_show"]).optional(), seat_no: z.string().max(12).optional() }),
  z.object({ action: z.literal("checklist_status"), id: z.uuid(), status: z.enum(["pending","done","waived"]), notes: z.string().max(500).optional() }),
  z.object({ action: z.literal("create_meeting_point"), trip_id: z.uuid(), name: z.string().min(2).max(100), latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180), description: z.string().max(500).optional() }),
  z.object({ action: z.literal("create_flight"), trip_id: z.uuid(), direction: z.enum(["outbound","return","transit"]), airline: z.string().max(80).optional(), flight_number: z.string().max(20).optional(), origin: z.string().min(2).max(100), destination: z.string().min(2).max(100), departure_at: z.iso.datetime(), arrival_at: z.iso.datetime().nullable().optional() }),
  z.object({ action: z.literal("revoke_location"), id: z.uuid() }),
]);

export const Route = createFileRoute("/api/public/ops")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getOperationalSnapshot",
        output: Snapshot,
        handler: async ({ supabase }) => {
          const [trips, passengers, luggage, flights, boarding, checklist, locations, shares] = await Promise.all([
            supabase.from("trips").select("*").order("departure_date").limit(100),
            supabase.from("trip_passengers").select("*").order("full_name").limit(500),
            supabase.from("luggage_items").select("*").order("created_at", { ascending: false }).limit(500),
            supabase.from("flight_segments").select("*").order("departure_at").limit(100),
            supabase.from("boarding_records").select("*").order("updated_at", { ascending: false }).limit(500),
            supabase.from("passenger_checklist_items").select("*").order("category").limit(1000),
            supabase.from("location_updates").select("*").order("updated_at", { ascending: false }).limit(500),
            supabase.from("location_shares").select("*").is("revoked_at", null).limit(500),
          ]);
          for (const result of [trips, passengers, luggage, flights, boarding, checklist, locations, shares]) if (result.error) throw result.error;
          return { trips: trips.data ?? [], passengers: passengers.data ?? [], luggage: luggage.data ?? [], flights: flights.data ?? [], boarding: boarding.data ?? [], checklist: checklist.data ?? [], locations: locations.data ?? [], shares: shares.data ?? [] };
        },
      }),
      apiPost({
        name: "updateOperationalData",
        input: Action,
        output: z.object({ ok: z.boolean(), record: z.unknown().optional() }),
        handler: async ({ input, supabase, userId }) => {
          const fail = (error: { message: string } | null) => { if (error) throw error; };
          if (input.action === "create_trip") {
            const { data, error } = await supabase.from("trips").insert({
              name: input.name, departure_date: input.departure_date, return_date: input.return_date ?? null, created_by: userId,
            }).select("*").single();
            fail(error); return { ok: true, record: data };
          }
          if (input.action === "create_passenger") {
            const { data, error } = await supabase.from("trip_passengers").insert({
              trip_id: input.trip_id, full_name: input.full_name, phone: input.phone ?? null,
              group_code: input.group_code, user_id: input.user_id ?? null,
            }).select("*").single();
            fail(error);
            if (!data) throw apiError(500, "Jamaah tidak berhasil dibuat");
            const checklistDefaults = [
              { category: "documents", item_key: "passport", label: "Paspor asli" },
              { category: "documents", item_key: "visa", label: "Visa umrah" },
              { category: "baggage", item_key: "luggage_tag", label: "Label bagasi" },
              { category: "health", item_key: "health_check", label: "Pemeriksaan kesehatan" },
              { category: "boarding", item_key: "boarding_pass", label: "Boarding pass" },
            ].map(item => ({ trip_id: input.trip_id, passenger_id: data.id, ...item }));
            const seeded = await supabase.from("passenger_checklist_items").insert(checklistDefaults);
            fail(seeded.error);
            return { ok: true, record: data };
          }
          if (input.action === "create_luggage") {
            const { data, error } = await supabase.from("luggage_items").insert({ trip_id: input.trip_id, passenger_id: input.passenger_id, tag_code: input.tag_code, description: input.description ?? "" }).select("*").single();
            fail(error); return { ok: true, record: data };
          }
          if (input.action === "luggage_status") {
            const { data, error } = await supabase.from("luggage_items").update({
              status: input.status, ...(input.notes !== undefined ? { notes: input.notes } : {}), scanned_by: userId,
              ...(input.status === "loaded" ? { loaded_at: new Date().toISOString() } : {}),
              ...(input.status === "received" ? { received_at: new Date().toISOString() } : {}),
            }).eq("id", input.id).select("*").single();
            fail(error); return { ok: true, record: data };
          }
          if (input.action === "boarding_status") {
            const { data, error } = await supabase.from("boarding_records").update({
              ...(input.checkin_status ? { checkin_status: input.checkin_status, checked_in_at: input.checkin_status === "checked_in" ? new Date().toISOString() : null } : {}),
              ...(input.boarding_status ? { boarding_status: input.boarding_status, boarded_at: input.boarding_status === "boarded" ? new Date().toISOString() : null } : {}),
              ...(input.seat_no !== undefined ? { seat_no: input.seat_no } : {}),
              updated_by: userId, updated_at: new Date().toISOString(),
            }).eq("id", input.id).select("*").single();
            fail(error); return { ok: true, record: data };
          }
          if (input.action === "checklist_status") {
            const { data, error } = await supabase.from("passenger_checklist_items").update({
              status: input.status, ...(input.notes !== undefined ? { notes: input.notes } : {}), checked_by: userId,
              checked_at: input.status === "done" ? new Date().toISOString() : null,
            }).eq("id", input.id).select("*").single();
            fail(error); return { ok: true, record: data };
          }
          if (input.action === "create_meeting_point") {
            const { data, error } = await supabase.from("meeting_points").insert({
              trip_id: input.trip_id, name: input.name, latitude: input.latitude, longitude: input.longitude,
              description: input.description ?? "", created_by: userId,
            }).select("*").single();
            fail(error); return { ok: true, record: data };
          }
          if (input.action === "create_flight") {
            const { data, error } = await supabase.from("flight_segments").insert({
              trip_id: input.trip_id, direction: input.direction, airline: input.airline ?? "",
              flight_number: input.flight_number ?? "", origin: input.origin, destination: input.destination,
              departure_at: input.departure_at, arrival_at: input.arrival_at ?? null,
            }).select("*").single();
            fail(error);
            if (!data) throw apiError(500, "Segmen penerbangan tidak berhasil dibuat");
            const { data: passengers, error: passengerError } = await supabase.from("trip_passengers").select("id").eq("trip_id", input.trip_id);
            fail(passengerError);
            const passengerRows = passengers ?? [];
            if (passengerRows.length) {
              const records = passengerRows.map(passenger => ({ trip_id: input.trip_id, flight_segment_id: data.id, passenger_id: passenger.id }));
              const seeded = await supabase.from("boarding_records").insert(records);
              fail(seeded.error);
            }
            return { ok: true, record: data };
          }
          const { data, error } = await supabase.from("location_shares").update({ revoked_at: new Date().toISOString() }).eq("id", input.id).eq("user_id", userId).select("*").single();
          fail(error); return { ok: true, record: data };
        },
      }),
    ),
  },
});
