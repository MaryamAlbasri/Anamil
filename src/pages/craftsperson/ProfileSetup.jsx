import { useEffect, useState } from "react";
import Input from "../../components/Input";
import Button from "../../components/Button";
import CraftspersonLayout from "../../components/CraftspersonLayout";
import { api, ApiError, getToken } from "../../api/client";

// AI Assistance: ChatGPT helped implement the Craftsperson
// Profile Setup page, including image validation,
// a simulated AI bio draft (now a real AI draft, see generateBio), and profile submission.
// Claude-assisted: the page now loads the saved profile with GET /api/auth/me,
// lists crafts from GET /api/crafts, resizes photos in the browser, and saves
// everything with PATCH /api/auth/me.

// Shared sidebar links for all craftsperson dashboard pages
export const craftspersonLinks = [
    { to: "/dashboard/profile", label: "My profile" },
    { to: "/dashboard/lessons", label: "Lessons" },
    { to: "/dashboard/bookings", label: "Bookings" },
    { to: "/dashboard/products", label: "Products" },
    { to: "/dashboard/orders", label: "Orders" },
];

const MAX_PHOTOS = 3;

// Same look as the City input, so the boxes line up
const fieldClass =
    "w-full rounded-xl border border-gray-300 bg-white px-4 py-3.5 text-base text-ink outline-none focus:border-clay";

const idOf = (item) => item?._id ?? item?.id;

// Shrinks a photo to at most 640 px and returns a JPEG data URL, so it fits in
// the API request (the server accepts up to about 150 KB per photo).
function resizePhoto(file, maxSize = 640) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const image = new Image();
        image.onload = () => {
            const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
            const canvas = document.createElement("canvas");
            canvas.width = Math.round(image.width * scale);
            canvas.height = Math.round(image.height * scale);
            canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
            URL.revokeObjectURL(url);
            let dataUrl = canvas.toDataURL("image/jpeg", 0.75);
            if (dataUrl.length > 200000) dataUrl = canvas.toDataURL("image/jpeg", 0.5);
            resolve(dataUrl);
        };
        image.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error("This image could not be read."));
        };
        image.src = url;
    });
}

const VERIFICATION_TEXT = {
    pending: "Pending verification: an admin will review your profile before it appears on Browse.",
    approved: "Verified: your profile is visible to learners.",
    rejected: "Your profile was not approved. Update it and save again to send it for review.",
};

export default function ProfileSetup() {
    const [form, setForm] = useState({
        craft: "",
        city: "",
        experience: "",
        style: "",
        teaching: "",
        bio: "",
    });

    const [crafts, setCrafts] = useState([]);
    const [photos, setPhotos] = useState([]); // { key, src, name }
    const [verification, setVerification] = useState({ status: "none", reason: "" });
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [pageLoading, setPageLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");

    // Load the saved profile and the craft list.
    useEffect(() => {
        let ignore = false;

        async function load() {
            try {
                if (!getToken()) {
                    throw new Error("Please log in as a craftsperson to edit your profile.");
                }
                const [me, craftList] = await Promise.all([api.get("/auth/me"), api.get("/crafts")]);
                if (ignore) return;

                setCrafts(Array.isArray(craftList) ? craftList : []);
                const profile = me.craftspersonProfile ?? {};
                setForm({
                    craft: profile.craft ?? "",
                    city: me.city ?? "",
                    experience: profile.experience ?? "",
                    style: profile.style ?? "",
                    teaching: profile.teaching ?? "",
                    bio: profile.bio ?? "",
                });
                setPhotos((profile.photos ?? []).map((src, index) => ({ key: `saved-${index}`, src, name: `Saved photo ${index + 1}` })));
                setVerification(profile.verification ?? { status: "none", reason: "" });
            } catch (error) {
                if (!ignore) {
                    setLoadError(error instanceof ApiError ? "Unable to load your profile." : error.message);
                }
            } finally {
                if (!ignore) setPageLoading(false);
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
        setMessage("");
    }

    async function handlePhotos(event) {
        const selectedFiles = Array.from(event.target.files || []);
        event.target.value = "";

        if (photos.length + selectedFiles.length > MAX_PHOTOS) {
            setErrors((previous) => ({ ...previous, photos: `You can upload a maximum of ${MAX_PHOTOS} photos.` }));
            return;
        }

        const invalidFile = selectedFiles.some(
            (file) => !["image/jpeg", "image/png"].includes(file.type) || file.size > 5 * 1024 * 1024
        );

        if (invalidFile) {
            setErrors((previous) => ({ ...previous, photos: "Only JPG or PNG images up to 5 MB are allowed." }));
            return;
        }

        try {
            const resized = await Promise.all(selectedFiles.map((file) => resizePhoto(file)));
            setPhotos((previous) => [
                ...previous,
                ...resized.map((src, index) => ({ key: `${Date.now()}-${index}`, src, name: selectedFiles[index].name })),
            ]);
            setErrors((previous) => ({ ...previous, photos: "" }));
            setMessage("");
        } catch (error) {
            setErrors((previous) => ({ ...previous, photos: error.message }));
        }
    }

    function removePhoto(key) {
        setPhotos((previous) => previous.filter((photo) => photo.key !== key));
        setMessage("");
    }

    // AI bio draft (Maryam, Phase 5): POST /api/ai/profile-draft asks Gemini to write a
    // short first-person bio from the craftsperson's notes. They can still edit it before saving.
    async function generateBio() {
        if (!form.craft || !form.experience.trim() || !form.style.trim() || !form.teaching.trim()) {
            setErrors((previous) => ({ ...previous, bio: "Complete your craft and notes before drafting a bio." }));
            return;
        }

        setLoading(true);
        setErrors((previous) => ({ ...previous, bio: "" }));

        try {
            const craftName = crafts.find((craft) => idOf(craft) === form.craft)?.name ?? "";
            const { bio } = await api.post("/ai/profile-draft", {
                craft: craftName,
                city: form.city.trim(),
                experience: form.experience.trim(),
                style: form.style.trim(),
                teaching: form.teaching.trim(),
            });
            setForm((previous) => ({ ...previous, bio }));
        } catch (err) {
            const message =
                err.status === 401 || err.status === 403
                    ? "Log in as a craftsperson to use the AI draft."
                    : err.message;
            setErrors((previous) => ({ ...previous, bio: message }));
        } finally {
            setLoading(false);
        }
    }

    async function handleSubmit(event) {
        event.preventDefault();
        if (saving) return;

        const newErrors = {};

        if (!form.craft) newErrors.craft = "Please select your craft.";
        if (!form.city.trim()) newErrors.city = "City is required.";
        if (photos.length === 0) newErrors.photos = "Upload at least one work photo.";
        if (!form.bio.trim()) newErrors.bio = "Please write or generate your bio.";

        setErrors(newErrors);
        if (Object.keys(newErrors).length > 0) return;

        setSaving(true);
        setMessage("");

        try {
            const me = await api.patch("/auth/me", {
                city: form.city.trim(),
                craft: form.craft,
                experience: form.experience.trim(),
                style: form.style.trim(),
                teaching: form.teaching.trim(),
                bio: form.bio.trim(),
                photos: photos.map((photo) => photo.src),
            });
            setVerification(me.craftspersonProfile?.verification ?? verification);
            setMessage("Profile saved successfully.");
        } catch (error) {
            setMessage(
                error instanceof ApiError && error.status !== 0
                    ? error.message
                    : "Cannot connect to the server. Please try again."
            );
        } finally {
            setSaving(false);
        }
    }

    return (
        <CraftspersonLayout>

            <main className="min-h-screen flex-1 bg-cream px-4 py-12 text-ink">
                <div className="mx-auto max-w-3xl rounded-2xl bg-white p-6 shadow-sm sm:p-8">
                    <h1 className="mb-2 font-serif text-4xl text-clay">Set up your profile</h1>
                    <p className="mb-6 text-sm text-muted">Tell learners about your craft, experience, and work.</p>

                    {pageLoading && <p role="status" className="text-muted">Loading your profile...</p>}
                    {loadError && <p role="alert" className="text-red-600">{loadError}</p>}

                    {!pageLoading && !loadError && (
                        <>
                            {VERIFICATION_TEXT[verification.status] && (
                                <p role="status" className="mb-5 rounded-lg bg-cream p-3 text-sm">
                                    {VERIFICATION_TEXT[verification.status]}
                                    {verification.status === "rejected" && verification.reason && ` Reason: ${verification.reason}`}
                                </p>
                            )}

                            {message && <p role="status" className="mb-5 rounded-lg bg-blush p-3 text-sm">{message}</p>}

                            <form onSubmit={handleSubmit} noValidate className="space-y-6">
                                <div className="grid items-start gap-5 sm:grid-cols-2">
                                    <div className="space-y-2">
                                        <label htmlFor="craft" className="anamil-input-label">Craft *</label>
                                        <select id="craft" name="craft" value={form.craft} onChange={handleChange} className={fieldClass}>
                                            <option value="">Select your craft</option>
                                            {crafts.map((craft) => (
                                                <option key={idOf(craft)} value={idOf(craft)}>{craft.name}</option>
                                            ))}
                                        </select>
                                        {errors.craft && <p className="anamil-error-message">{errors.craft}</p>}
                                    </div>

                                    <Input
                                        label="City"
                                        name="city"
                                        value={form.city}
                                        onChange={handleChange}
                                        placeholder="e.g. Dammam"
                                        error={errors.city}
                                        required
                                    />
                                </div>

                                <div className="space-y-3">
                                    <label htmlFor="photos" className="anamil-input-label">Upload your work photos *</label>
                                    <input
                                        id="photos"
                                        type="file"
                                        accept=".jpg,.jpeg,.png"
                                        multiple
                                        onChange={handlePhotos}
                                        className={`${fieldClass} text-sm file:mr-4 file:rounded-full file:border-0 file:bg-blush file:px-4 file:py-2 file:text-clay`}
                                    />
                                    <p className="text-xs text-muted">
                                        JPG or PNG only, maximum {MAX_PHOTOS} photos, 5 MB each. The first photo is your profile picture.
                                    </p>

                                    {errors.photos && <p className="anamil-error-message" role="alert">{errors.photos}</p>}

                                    {photos.length > 0 && (
                                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                            {photos.map((photo, index) => (
                                                <div key={photo.key} className="space-y-2 rounded-lg bg-cream p-2 text-sm">
                                                    <img
                                                        src={photo.src}
                                                        alt={index === 0 ? "Profile picture" : `Work photo ${index + 1}`}
                                                        className="aspect-square w-full rounded-md object-cover"
                                                    />
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="min-w-0 truncate text-xs">{index === 0 ? "Profile picture" : photo.name}</span>
                                                        <button type="button" onClick={() => removePhoto(photo.key)} className="shrink-0 text-xs text-red-600 underline">
                                                            Remove
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className="space-y-5">
                                    <h2 className="text-xl font-semibold">Tell us about yourself</h2>
                                    <Input label="Years of experience" name="experience" value={form.experience} onChange={handleChange} placeholder="e.g. 5 years of pottery experience" />
                                    <Input label="Your style" name="style" value={form.style} onChange={handleChange} placeholder="e.g. Traditional handmade designs" />
                                    <Input label="What do you teach?" name="teaching" value={form.teaching} onChange={handleChange} placeholder="e.g. Beginner pottery workshops" />
                                </div>

                                <div className="space-y-3">
                                    <h2 className="text-xl font-semibold">Your profile bio</h2>
                                    <p className="text-sm text-muted">Let AI draft a bio from your notes, then edit it, or write your own.</p>
                                    <Button type="button" variant="secondary" onClick={generateBio} disabled={loading}>
                                        {loading ? "Drafting..." : "✦ Draft my bio with AI"}
                                    </Button>
                                    <textarea
                                        name="bio"
                                        value={form.bio}
                                        onChange={handleChange}
                                        rows={5}
                                        maxLength={2000}
                                        placeholder="Write your profile description..."
                                        className="anamil-input resize-y"
                                    />
                                    {errors.bio && <p className="anamil-error-message" role="alert">{errors.bio}</p>}
                                </div>

                                <Button type="submit" className="w-full" disabled={saving}>
                                    {saving ? "Saving..." : "Save Profile"}
                                </Button>
                            </form>
                        </>
                    )}
                </div>
            </main>
        </CraftspersonLayout>
    );
}
