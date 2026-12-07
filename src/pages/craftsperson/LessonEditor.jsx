import { useEffect, useState } from "react";
import Button from "../../components/Button";
import Input from "../../components/Input";
import Tag from "../../components/Tag";
import CraftspersonLayout from "../../components/CraftspersonLayout";
import { api, ApiError, getToken } from "../../api/client";

// AI Assistance: ChatGPT helped implement the Lesson Editor,
// including React state, form validation, time slots,
// starter materials, and mock lesson management.
// Claude-assisted: connected the editor to Walaa's lessons API
// (GET /api/lessons/mine, POST /api/lessons, PATCH and DELETE /api/lessons/:id)
// and to GET /api/crafts, and converted the form fields to the Lesson model
// (duration text, maxLearners, slots as date + time range + seatsLeft,
// materials as the checklist).

const emptyForm = {
    craft: "",
    title: "",
    description: "",
    level: "Beginner",
    duration: "60",
    price: "",
    seats: "6",
    location: "",
};

// Same look as the Input boxes, for selects and plain inputs
const fieldClass =
    "w-full rounded-xl border border-gray-300 bg-white px-4 py-3.5 text-base text-ink outline-none focus:border-clay";

// "90" -> "90 minutes", "120" -> "2 hours", "60" -> "1 hour"
function toDurationText(minutes) {
    if (minutes % 60 === 0) {
        const hours = minutes / 60;
        return hours === 1 ? "1 hour" : `${hours} hours`;
    }
    return `${minutes} minutes`;
}

// "2 hours" -> 120, "1 hour 30 minutes" -> 90, "90 minutes" -> 90
function toMinutes(text) {
    const value = String(text ?? "");
    const hours = value.match(/(\d+(?:\.\d+)?)\s*(hours?|hrs?|h\b)/i);
    const minutes = value.match(/(\d+)\s*(minutes?|mins?|m\b)/i);
    const total = (hours ? Number(hours[1]) * 60 : 0) + (minutes ? Number(minutes[1]) : 0);
    if (total > 0) return Math.round(total);
    const plain = Number(value);
    return Number.isFinite(plain) && plain > 0 ? plain : 60;
}

// "16:00" + 120 minutes -> "4:00 - 6:00 PM" (the format the bookings API reads)
function toTimeRange(startTime, minutes) {
    const [hour, minute] = startTime.split(":").map(Number);
    const start = hour * 60 + minute;
    const end = start + minutes;

    function format(total) {
        const h24 = Math.floor(total / 60) % 24;
        const mm = String(total % 60).padStart(2, "0");
        const period = h24 >= 12 ? "PM" : "AM";
        const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
        return { text: `${h12}:${mm}`, period };
    }

    const from = format(start);
    const to = format(end);
    return from.period === to.period
        ? `${from.text} - ${to.text} ${to.period}`
        : `${from.text} ${from.period} - ${to.text} ${to.period}`;
}

// Same rule as the bookings API: "2027-01-10" + "4:00 - 6:00 PM" -> start Date
function slotStart(date, time) {
    const match = String(time).match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
    if (!match) return null;
    const periods = String(time).match(/AM|PM/gi) || [];
    const period = (match[3] || periods[periods.length - 1] || "").toUpperCase();
    let hour = Number(match[1]) % 12;
    if (period === "PM") hour += 12;
    const [year, month, day] = date.split("-").map(Number);
    return new Date(year, month - 1, day, hour, Number(match[2]));
}

const idOf = (item) => item?._id ?? item?.id;

export default function LessonEditor() {
    const [form, setForm] = useState({ ...emptyForm });
    const [slots, setSlots] = useState([]);
    const [slotDate, setSlotDate] = useState("");
    const [slotTime, setSlotTime] = useState("");
    const [materials, setMaterials] = useState([]);
    const [materialName, setMaterialName] = useState("");
    const [materialPrice, setMaterialPrice] = useState("");
    const [lessons, setLessons] = useState([]);
    const [crafts, setCrafts] = useState([]);
    const [editingId, setEditingId] = useState(null);
    const [errors, setErrors] = useState({});
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [saving, setSaving] = useState(false);
    const [busyId, setBusyId] = useState(null);

    // Load the craftsperson's lessons and the list of crafts.
    useEffect(() => {
        let ignore = false;

        async function load() {
            try {
                if (!getToken()) {
                    throw new Error("Please log in as a craftsperson to manage your lessons.");
                }
                const [mine, craftList] = await Promise.all([
                    api.get("/lessons/mine"),
                    api.get("/crafts"),
                ]);
                if (ignore) return;
                setLessons(mine.lessons ?? []);
                const list = Array.isArray(craftList) ? craftList : [];
                setCrafts(list);
                setForm((previous) => ({ ...previous, craft: previous.craft || idOf(list[0]) || "" }));
            } catch (error) {
                if (!ignore) {
                    setLoadError(error instanceof ApiError ? "Unable to load your lessons." : error.message);
                }
            } finally {
                if (!ignore) setLoading(false);
            }
        }

        load();
        return () => {
            ignore = true;
        };
    }, []);

    function handleChange(event) {
        const { name, value } = event.target;
        setForm((previous) => ({ ...previous, [name]: value }));
        setErrors((previous) => ({ ...previous, [name]: "" }));
    }

    function addSlot() {
        if (!slotDate || !slotTime) {
            setErrors((previous) => ({ ...previous, slots: "Select a date and time." }));
            return;
        }

        const duration = Number(form.duration);
        if (!Number.isFinite(duration) || duration <= 0) {
            setErrors((previous) => ({ ...previous, slots: "Enter a valid duration first." }));
            return;
        }

        const time = toTimeRange(slotTime, duration);
        const start = slotStart(slotDate, time);

        if (!start || start <= new Date()) {
            setErrors((previous) => ({ ...previous, slots: "Time slots must be in the future." }));
            return;
        }

        const end = start.getTime() + duration * 60000;
        const overlapping = slots.some((slot) => {
            const existingStart = slotStart(slot.date, slot.time)?.getTime() ?? 0;
            const existingEnd = existingStart + duration * 60000;
            return start.getTime() < existingEnd && end > existingStart;
        });

        if (overlapping) {
            setErrors((previous) => ({ ...previous, slots: "This time slot overlaps with another slot." }));
            return;
        }

        const seats = Number(form.seats) || 1;
        setSlots((previous) =>
            [...previous, { key: `${slotDate}-${time}`, date: slotDate, time, seatsLeft: seats, booked: false }].sort(
                (a, b) => (slotStart(a.date, a.time) ?? 0) - (slotStart(b.date, b.time) ?? 0)
            )
        );

        setSlotDate("");
        setSlotTime("");
        setErrors((previous) => ({ ...previous, slots: "" }));
    }

    function removeSlot(key) {
        const slot = slots.find((item) => item.key === key);
        if (slot?.booked) {
            setErrors((previous) => ({ ...previous, slots: "Slots with bookings cannot be deleted." }));
            return;
        }
        setSlots((previous) => previous.filter((item) => item.key !== key));
    }

    function addMaterial() {
        const price = Number(materialPrice);

        if (!materialName.trim() || materialPrice.trim() === "" || !Number.isFinite(price) || price < 0) {
            setErrors((previous) => ({ ...previous, materials: "Enter a material name and valid price." }));
            return;
        }

        setMaterials((previous) => [
            ...previous,
            { key: `${Date.now()}-${Math.random()}`, name: materialName.trim(), price, description: "", provided: false },
        ]);
        setMaterialName("");
        setMaterialPrice("");
        setErrors((previous) => ({ ...previous, materials: "" }));
    }

    function resetForm() {
        setForm({ ...emptyForm, craft: idOf(crafts[0]) || "" });
        setSlots([]);
        setMaterials([]);
        setSlotDate("");
        setSlotTime("");
        setMaterialName("");
        setMaterialPrice("");
        setEditingId(null);
        setErrors({});
    }

    async function handleSubmit(event) {
        event.preventDefault();
        if (saving) return;

        const newErrors = {};
        const price = Number(form.price);
        const seats = Number(form.seats);
        const duration = Number(form.duration);

        if (!form.craft) newErrors.craft = "Choose a craft.";
        if (!form.title.trim()) newErrors.title = "Lesson title is required.";
        if (!form.description.trim()) newErrors.description = "Description is required.";
        if (form.price.trim() === "" || !Number.isFinite(price) || price < 1) newErrors.price = "Price must be at least 1 SAR.";
        if (!Number.isInteger(seats) || seats < 1 || seats > 20) newErrors.seats = "Seats must be between 1 and 20.";
        if (!Number.isFinite(duration) || duration <= 0) newErrors.duration = "Enter a valid duration.";
        if (!form.location.trim()) newErrors.location = "Location is required.";

        if (slots.length === 0) {
            newErrors.slots = "Add at least one time slot.";
        } else if (slots.some((slot) => !slot.fromServer && (slotStart(slot.date, slot.time) ?? 0) <= new Date())) {
            newErrors.slots = "New time slots must be in the future.";
        }

        setErrors(newErrors);
        if (Object.keys(newErrors).length > 0) return;

        const payload = {
            craft: form.craft,
            title: form.title.trim(),
            description: form.description.trim(),
            level: form.level,
            duration: toDurationText(duration),
            price,
            maxLearners: seats,
            location: form.location.trim(),
            slots: slots.map(({ date, time, seatsLeft }) => ({ date, time, seatsLeft })),
            checklist: materials.map(({ name, description, price: itemPrice, provided, product }) => ({
                name,
                description: description ?? "",
                price: itemPrice ?? 0,
                provided: Boolean(provided),
                ...(product ? { product } : {}),
            })),
        };

        setSaving(true);
        setMessage("");

        try {
            if (editingId !== null) {
                const data = await api.patch(`/lessons/${editingId}`, payload);
                setLessons((previous) => previous.map((item) => (idOf(item) === editingId ? data.lesson : item)));
                setMessage("Lesson updated successfully!");
            } else {
                const data = await api.post("/lessons", payload);
                setLessons((previous) => [data.lesson, ...previous]);
                setMessage("Lesson published successfully!");
            }
            resetForm();
        } catch (error) {
            setMessage(error instanceof ApiError && error.status !== 0
                ? error.message
                : "Cannot connect to the server. Please try again.");
        } finally {
            setSaving(false);
        }
    }

    function editLesson(lesson) {
        const maxLearners = lesson.maxLearners ?? 6;
        setForm({
            craft: typeof lesson.craft === "object" ? idOf(lesson.craft) : lesson.craft,
            title: lesson.title ?? "",
            description: lesson.description ?? "",
            level: lesson.level ?? "Beginner",
            duration: String(toMinutes(lesson.duration)),
            price: String(lesson.price ?? ""),
            seats: String(maxLearners),
            location: lesson.location ?? "",
        });
        setSlots(
            (lesson.slots ?? []).map((slot) => ({
                key: `${slot.date}-${slot.time}`,
                date: slot.date,
                time: slot.time,
                seatsLeft: slot.seatsLeft,
                booked: slot.seatsLeft < maxLearners,
                fromServer: true,
            }))
        );
        setMaterials(
            (lesson.checklist ?? []).map((item) => ({ ...item, key: idOf(item) ?? `${item.name}-${Math.random()}` }))
        );
        setEditingId(idOf(lesson));
        setErrors({});
        setMessage("");
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    // Hide = soft delete (DELETE /api/lessons/:id); Show = PATCH isActive back to true.
    async function toggleVisibility(lesson) {
        const id = idOf(lesson);
        if (busyId) return;
        setBusyId(id);
        setMessage("");

        try {
            if (lesson.isActive) {
                await api.delete(`/lessons/${id}`);
                setLessons((previous) => previous.map((item) => (idOf(item) === id ? { ...item, isActive: false } : item)));
                setMessage("Lesson hidden from learners.");
            } else {
                const data = await api.patch(`/lessons/${id}`, { isActive: true });
                setLessons((previous) => previous.map((item) => (idOf(item) === id ? data.lesson : item)));
                setMessage("Lesson is visible to learners again.");
            }
        } catch (error) {
            setMessage(error instanceof ApiError && error.status !== 0
                ? error.message
                : "Cannot connect to the server. Please try again.");
        } finally {
            setBusyId(null);
        }
    }

    return (
        <CraftspersonLayout>

            <main className="min-h-screen flex-1 bg-cream px-4 py-10 text-ink">
                <div className="mx-auto max-w-4xl space-y-8">
                    <div className="rounded-2xl bg-white p-6 shadow-sm sm:p-8">
                        <h1 className="font-serif text-4xl text-clay">
                            {editingId !== null ? "Edit lesson" : "Add a lesson"}
                        </h1>
                        <p className="mb-8 mt-2 text-sm text-muted">Create workshops and manage your available sessions.</p>

                        {message && <p role="status" className="mb-5 rounded-lg bg-blush p-3">{message}</p>}

                        <form onSubmit={handleSubmit} noValidate className="space-y-6">
                            <div className="space-y-2">
                                <label htmlFor="craft" className="anamil-input-label">Craft *</label>
                                <select id="craft" name="craft" value={form.craft} onChange={handleChange} className={fieldClass}>
                                    {crafts.length === 0 && <option value="">Loading crafts...</option>}
                                    {crafts.map((craft) => (
                                        <option key={idOf(craft)} value={idOf(craft)}>{craft.name}</option>
                                    ))}
                                </select>
                                {errors.craft && <p className="anamil-error-message">{errors.craft}</p>}
                            </div>

                            <Input label="Lesson title" name="title" value={form.title} onChange={handleChange} placeholder="e.g. Pottery for beginners" error={errors.title} required />

                            <div className="space-y-2">
                                <label htmlFor="description" className="anamil-input-label">Description *</label>
                                <textarea
                                    id="description"
                                    name="description"
                                    value={form.description}
                                    onChange={handleChange}
                                    rows={4}
                                    className="anamil-input"
                                    placeholder="Describe what learners will do..."
                                />
                                {errors.description && <p className="anamil-error-message">{errors.description}</p>}
                            </div>

                            <div className="grid items-start gap-5 sm:grid-cols-2">
                                <div className="space-y-2">
                                    <label htmlFor="level" className="anamil-input-label">Skill level</label>
                                    <select id="level" name="level" value={form.level} onChange={handleChange} className={fieldClass}>
                                        <option>Beginner</option>
                                        <option>Intermediate</option>
                                        <option>Advanced</option>
                                    </select>
                                </div>

                                <Input label="Duration (minutes)" name="duration" type="number" value={form.duration} onChange={handleChange} error={errors.duration} required />
                                <Input label="Price (SAR)" name="price" type="number" value={form.price} onChange={handleChange} placeholder="e.g. 150" error={errors.price} required />
                                <Input label="Number of seats" name="seats" type="number" value={form.seats} onChange={handleChange} error={errors.seats} required />
                            </div>

                            <Input label="Location" name="location" value={form.location} onChange={handleChange} placeholder="e.g. Qatif, Saudi Arabia" error={errors.location} required />

                            {/* Time slots */}
                            <section className="space-y-4 border-t border-gray-200 pt-6">
                                <h2 className="text-xl font-semibold">Time slots</h2>
                                <p className="text-sm text-muted">Add available dates and start times. The end time uses the lesson duration.</p>

                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div className="space-y-2">
                                        <label htmlFor="slotDate" className="anamil-input-label">Date</label>
                                        <input id="slotDate" type="date" value={slotDate} onChange={(e) => setSlotDate(e.target.value)} className={fieldClass} />
                                    </div>
                                    <div className="space-y-2">
                                        <label htmlFor="slotTime" className="anamil-input-label">Start time</label>
                                        <input id="slotTime" type="time" value={slotTime} onChange={(e) => setSlotTime(e.target.value)} className={fieldClass} />
                                    </div>
                                </div>

                                <Button type="button" variant="secondary" onClick={addSlot}>+ Add slot</Button>

                                {errors.slots && <p role="alert" className="anamil-error-message">{errors.slots}</p>}

                                {slots.map((slot) => (
                                    <div key={slot.key} className="flex items-center justify-between gap-3 rounded-lg bg-cream p-3">
                    <span className="text-sm">
                      {slot.date} · {slot.time} · {slot.seatsLeft} seats left
                        {slot.booked && " (Booked)"}
                    </span>
                                        <button
                                            type="button"
                                            onClick={() => removeSlot(slot.key)}
                                            disabled={slot.booked}
                                            className="text-sm text-red-600 underline disabled:opacity-40"
                                        >
                                            Remove
                                        </button>
                                    </div>
                                ))}
                            </section>

                            {/* What to bring */}
                            <section className="space-y-4 border-t border-gray-200 pt-6">
                                <h2 className="text-xl font-semibold">What to bring</h2>
                                <p className="text-sm text-muted">Add tools and materials learners need before the lesson.</p>

                                <div className="grid gap-3 sm:grid-cols-2">
                                    <input value={materialName} onChange={(e) => setMaterialName(e.target.value)} placeholder="Material name" aria-label="Material name" className={fieldClass} />
                                    <input type="number" value={materialPrice} onChange={(e) => setMaterialPrice(e.target.value)} placeholder="Approximate price (SAR)" aria-label="Approximate material price" className={fieldClass} />
                                </div>

                                <Button type="button" variant="secondary" onClick={addMaterial}>+ Add material</Button>

                                {errors.materials && <p className="anamil-error-message">{errors.materials}</p>}

                                {materials.map((item) => (
                                    <div key={item.key} className="flex items-center justify-between rounded-lg bg-cream p-3">
                                        <span>{item.name} — {item.price} SAR</span>
                                        <button
                                            type="button"
                                            className="text-sm text-red-600 underline"
                                            onClick={() => setMaterials((previous) => previous.filter((m) => m.key !== item.key))}
                                        >
                                            Remove
                                        </button>
                                    </div>
                                ))}
                            </section>

                            <div className="flex flex-wrap gap-3">
                                <Button type="submit" disabled={saving}>
                                    {saving ? "Saving..." : editingId !== null ? "Save Changes" : "Publish Lesson"}
                                </Button>
                                <Button type="button" variant="secondary" onClick={resetForm}>Cancel</Button>
                            </div>
                        </form>
                    </div>

                    {/* My lessons */}
                    <section className="rounded-2xl bg-white p-6 shadow-sm sm:p-8">
                        <h2 className="mb-5 text-2xl font-semibold">My Lessons</h2>
                        {loading && <p role="status" className="text-muted">Loading your lessons...</p>}
                        {loadError && <p role="alert" className="text-red-600">{loadError}</p>}
                        {!loading && !loadError && lessons.length === 0 && <p className="text-muted">No lessons created yet.</p>}

                        <div className="space-y-4">
                            {lessons.map((lesson) => (
                                <div key={idOf(lesson)} className="rounded-xl border border-gray-200 p-4">
                                    <div className="mb-3 flex flex-wrap items-center gap-3">
                                        <h3 className="font-semibold">{lesson.title}</h3>
                                        <Tag variant={lesson.isActive ? "success" : "default"}>{lesson.isActive ? "Published" : "Hidden"}</Tag>
                                    </div>
                                    <p className="mb-3 text-sm text-muted">
                                        {lesson.price} SAR · {lesson.maxLearners ?? 6} seats · {lesson.duration} · {(lesson.slots ?? []).length} time slots
                                    </p>
                                    <div className="flex flex-wrap gap-3">
                                        <Button type="button" variant="secondary" onClick={() => editLesson(lesson)}>Edit</Button>
                                        <Button
                                            type="button"
                                            variant="secondary"
                                            disabled={busyId !== null}
                                            onClick={() => toggleVisibility(lesson)}
                                        >
                                            {busyId === idOf(lesson) ? "Saving..." : lesson.isActive ? "Hide" : "Show"}
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                </div>
            </main>
        </CraftspersonLayout>
    );
}
