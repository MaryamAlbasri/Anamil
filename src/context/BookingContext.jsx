
import {
    createContext,
    useContext,
    useState,
    useEffect,
} from "react";
import { bookings as initialBookings } from "../data/bookings";
import { api } from "../api/client";

// AI Assistance: ChatGPT helped implement shared booking state
// using React Context and localStorage for the frontend prototype.

const BookingContext = createContext(null);

const STORAGE_KEY = "anamil-shared-bookings";

function loadBookings() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);

        if (saved) {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed)) return parsed;
        }
    } catch {
        // If storage is unavailable, use the initial mock data.
    }

    return initialBookings.map((booking) => ({
        ...booking,
        declineReason: booking.declineReason || "",
    }));
}

export function BookingProvider({ children }) {
    const [bookings, setBookings] = useState(loadBookings);

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
        } catch {
            // Continue without persistence if storage is unavailable.
        }
    }, [bookings]);

    function updateBookingStatus(id, newStatus, declineReason = "") {
        // AI Assistance: ChatGPT helped validate booking status updates.
        const validStatuses = [
            "Pending",
            "Confirmed",
            "Declined",
            "Completed",
            "Cancelled"
        ];

        if (!validStatuses.includes(newStatus)) return false;

        const booking = bookings.find(
            (item) => item.id === Number(id)
        );

        if (!booking) return false;

        const allowedTransitions = {
            Pending: ["Confirmed", "Declined", "Cancelled"],
            Confirmed: ["Completed", "Cancelled"],
            Declined: [],
            Completed: [],
            Cancelled: []
        };

        if (!allowedTransitions[booking.status]?.includes(newStatus)) {
            return false;
        }

        setBookings((previous) =>
            previous.map((item) =>
                item.id === Number(id)
                    ? {
                        ...item,
                        status: newStatus,
                        declineReason:
                            newStatus === "Declined"
                                ? declineReason.trim()
                                : ""
                    }
                    : item
            )
        );

        return true;
    }

    // Phase 5: reloads bookings from the API (replaces the sample data).
    // Not called anywhere yet. Once the booking endpoints exist:
    //   learner pages:      await refreshBookings("/bookings/mine")
    //   craftsperson pages: await refreshBookings("/booking-requests")
    // Note: API ids are strings (e.g. "6750c1..."), so the Number(id)
    // comparisons in this file need to change when switching to the API.
    async function refreshBookings(path = "/bookings/mine") {
        const data = await api.get(path);
        if (Array.isArray(data)) setBookings(data);
        return data;
    }

    function getBookingById(id) {
        return bookings.find((booking) => booking.id === Number(id));
    }

    return (
        <BookingContext.Provider
            value={{
                bookings,
                updateBookingStatus,
                getBookingById,
                refreshBookings,
            }}
        >
            {children}
        </BookingContext.Provider>
    );
}

export function useBookings() {
    const context = useContext(BookingContext);

    if (!context) {
        throw new Error("useBookings must be used within BookingProvider");
    }

    return context;
}
