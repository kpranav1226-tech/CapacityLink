import { createFileRoute } from "@tanstack/react-router";
import {
  adminModerateAction,
  createShipmentRecord,
  createSupportCase,
  createTripListing,
  generateServerOtp,
  getPublicMarketplaceSnapshot,
  requestBookingRecord,
  resetMarketplaceToSeed,
  searchMarketplaceCapacity,
  toggleSavedMatch,
  transitionBookingState,
  updateTripStatus,
  verifyServerOtp,
} from "@/lib/server/marketplace-store";
import type { UserRole } from "@/lib/marketplace-types";

type MarketplaceRequestBody = {
  action?: string;
  role?: string;
  query?: Parameters<typeof searchMarketplaceCapacity>[0];
  trip?: Parameters<typeof createTripListing>[0];
  listingId?: string;
  status?: Parameters<typeof updateTripStatus>[1];
  shipment?: Parameters<typeof createShipmentRecord>[0];
  booking?: Parameters<typeof requestBookingRecord>[0];
  bookingId?: string;
  targetState?: Parameters<typeof transitionBookingState>[1];
  note?: string;
  location?: string;
  stage?: string;
  code?: string;
  supportCase?: Parameters<typeof createSupportCase>[0];
  modAction?: Parameters<typeof adminModerateAction>[0];
  targetId?: string;
  resolutionNote?: string;
};

function parseRole(request: Request, bodyRole?: unknown): UserRole {
  const raw = (typeof bodyRole === "string" ? bodyRole : request.headers.get("x-capacitylink-role")) ?? "shipper";
  if (raw === "transporter" || raw === "business" || raw === "admin" || raw === "shipper") return raw;
  return "shipper";
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

export const Route = createFileRoute("/api/marketplace")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const role = parseRole(request, url.searchParams.get("role"));
        return json({ ok: true, ...getPublicMarketplaceSnapshot(role) });
      },
      POST: async ({ request }) => {
        let body: MarketplaceRequestBody;
        try {
          body = (await request.json()) as MarketplaceRequestBody;
        } catch {
          return json({ ok: false, error: "Invalid JSON payload." }, 400);
        }

        const action = typeof body.action === "string" ? body.action : "";
        const role = parseRole(request, body.role);

        switch (action) {
          case "search_capacity": {
            if (!body.query) return json({ ok: false, error: "Missing query." }, 400);
            const matches = searchMarketplaceCapacity(body.query);
            return json({ ok: true, matches, snapshot: getPublicMarketplaceSnapshot(role) });
          }
          case "create_trip": {
            if (!body.trip) return json({ ok: false, error: "Missing trip payload." }, 400);
            const res = createTripListing(body.trip, role);
            if (!res.ok) return json(res, 400);
            return json({ ok: true, listing: res.listing, snapshot: getPublicMarketplaceSnapshot(role) });
          }
          case "update_trip_status": {
            const res = updateTripStatus(String(body.listingId ?? ""), body.status as never, role);
            if (!res.ok) return json(res, 400);
            return json({ ok: true, listing: res.listing, snapshot: getPublicMarketplaceSnapshot(role) });
          }
          case "create_shipment": {
            if (!body.shipment) return json({ ok: false, error: "Missing shipment payload." }, 400);
            const res = createShipmentRecord(body.shipment, role);
            if (!res.ok) return json(res, 400);
            return json({ ok: true, shipment: res.shipment, snapshot: getPublicMarketplaceSnapshot(role) });
          }
          case "request_booking": {
            if (!body.booking) return json({ ok: false, error: "Missing booking payload." }, 400);
            const res = requestBookingRecord(body.booking, role);
            if (!res.ok) return json(res, 400);
            return json({ ok: true, booking: res.booking, snapshot: getPublicMarketplaceSnapshot(role) });
          }
          case "transition_booking": {
            const res = transitionBookingState(
              String(body.bookingId ?? ""),
              body.targetState as never,
              role,
              body.note,
              body.location,
            );
            if (!res.ok) return json(res, 400);
            return json({ ok: true, booking: res.booking, snapshot: getPublicMarketplaceSnapshot(role) });
          }
          case "generate_otp": {
            const stage = body.stage === "delivery" ? "delivery" : "pickup";
            const res = generateServerOtp(String(body.bookingId ?? ""), stage, role);
            if (!res.ok) return json(res, 400);
            return json({ ...res, snapshot: getPublicMarketplaceSnapshot(role) });
          }
          case "verify_otp": {
            const stage = body.stage === "delivery" ? "delivery" : "pickup";
            const res = verifyServerOtp(String(body.bookingId ?? ""), stage, String(body.code ?? ""), role);
            if (!res.ok) return json(res, 400);
            return json({ ok: true, booking: res.booking, snapshot: getPublicMarketplaceSnapshot(role) });
          }
          case "create_support_case": {
            if (!body.supportCase) return json({ ok: false, error: "Missing support case payload." }, 400);
            const res = createSupportCase(body.supportCase, role);
            if (!res.ok) return json(res, 400);
            return json({ ok: true, supportCase: res.supportCase, snapshot: getPublicMarketplaceSnapshot(role) });
          }
          case "admin_moderate": {
            const res = adminModerateAction(
              body.modAction as Parameters<typeof adminModerateAction>[0],
              String(body.targetId ?? ""),
              role,
              body.resolutionNote,
            );
            if (!res.ok) return json({ ok: false, error: res.error }, res.status);
            return json({ ok: true, snapshot: getPublicMarketplaceSnapshot(role) });
          }
          case "toggle_saved_match": {
            const savedMatchIds = toggleSavedMatch(String(body.listingId ?? ""));
            return json({ ok: true, savedMatchIds });
          }
          case "reset_demo": {
            return json({ ok: true, snapshot: resetMarketplaceToSeed(role) });
          }
          default:
            return json({ ok: false, error: `Unknown action: ${action}` }, 400);
        }
      },
    },
  },
});
