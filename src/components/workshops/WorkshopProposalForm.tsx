import { Loader2, Lock, Send } from "lucide-react";
import { useEffect, useState } from "react";
import {
  AUDIENCE_PRESETS,
  type WorkshopMode,
} from "../../constants/workshops";
import {
  createWorkshopProposal,
  uploadNewsEventImage,
  type WorkshopRecord,
} from "../../lib/supabaseApi";

interface WorkshopProposalFormProps {
  defaultHospital?: string;
  defaultSpeaker?: string;
  asAdmin?: boolean;
  onSuccess: (created: WorkshopRecord & { notifiedCount?: number }) => void;
  onError: (message: string) => void;
  onCancel?: () => void;
}

export function WorkshopProposalForm({
  defaultHospital = "",
  defaultSpeaker = "",
  asAdmin = false,
  onSuccess,
  onError,
  onCancel,
}: WorkshopProposalFormProps) {
  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [hospitalName, setHospitalName] = useState(defaultHospital);
  const [hostSpeaker, setHostSpeaker] = useState(defaultSpeaker);
  const [eventDate, setEventDate] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [maxParticipants, setMaxParticipants] = useState("50");
  const [mode, setMode] = useState<WorkshopMode>("Online");
  const [venue, setVenue] = useState("");
  const [meetingLink, setMeetingLink] = useState("");
  const [hostNotes, setHostNotes] = useState("");
  const [audienceId, setAudienceId] = useState("all");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (defaultHospital && !hospitalName) setHospitalName(defaultHospital);
  }, [defaultHospital, hospitalName]);

  useEffect(() => {
    if (defaultSpeaker && !hostSpeaker) setHostSpeaker(defaultSpeaker);
  }, [defaultSpeaker, hostSpeaker]);

  const selectedAudience = AUDIENCE_PRESETS.find((preset) => preset.id === audienceId) ?? AUDIENCE_PRESETS[5];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !tagline.trim() || !description.trim() || !eventDate) {
      onError("Please fill in title, tagline, purpose/description, and session date & time.");
      return;
    }
    if (!hospitalName.trim() || !hostSpeaker.trim()) {
      onError("Please enter the hosting hospital/organization and speaker name.");
      return;
    }
    if ((mode === "In-person" || mode === "Hybrid") && !venue.trim()) {
      onError("Please specify a venue for in-person or hybrid sessions.");
      return;
    }
    const parsedCap = maxParticipants.trim() ? Number(maxParticipants) : null;
    if (parsedCap !== null && (!Number.isInteger(parsedCap) || parsedCap <= 0)) {
      onError("Max participants must be a positive whole number.");
      return;
    }

    setSaving(true);
    try {
      let imageUrl = "";
      if (imageFile) {
        imageUrl = await uploadNewsEventImage(imageFile);
      }

      const created = await createWorkshopProposal(
        {
          title,
          tagline,
          description,
          hospitalName,
          hostSpeaker,
          eventDate,
          durationMinutes: Number(durationMinutes) || 60,
          maxParticipants: parsedCap,
          mode,
          venue: mode === "Online" ? "" : venue,
          meetingLink: mode === "In-person" ? "" : meetingLink,
          hostNotes,
          allowedRoles: selectedAudience.roles,
          imageUrl,
        },
        { asAdmin },
      );

      setTitle("");
      setTagline("");
      setDescription("");
      setEventDate("");
      setVenue("");
      setMeetingLink("");
      setHostNotes("");
      setImageFile(null);
      onSuccess(created);
    } catch (err: any) {
      onError(err?.message || "Could not submit workshop.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block sm:col-span-2">
          <span className="form-label">Workshop / Session Title *</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="form-field h-11"
            placeholder="e.g. Navigating Immunotherapy Clinical Trials"
            required
          />
        </label>

        <label className="block sm:col-span-2">
          <span className="form-label">Short Tagline *</span>
          <input
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            className="form-field h-11"
            placeholder="One-line summary shown on the public event card"
            required
          />
        </label>

        <label className="block">
          <span className="form-label">Hosting Hospital / Institution *</span>
          <input
            value={hospitalName}
            onChange={(e) => setHospitalName(e.target.value)}
            className="form-field h-11"
            placeholder="e.g. Tata Memorial Centre"
            required
          />
        </label>

        <label className="block">
          <span className="form-label">Conducted By (Speaker / Lead) *</span>
          <input
            value={hostSpeaker}
            onChange={(e) => setHostSpeaker(e.target.value)}
            className="form-field h-11"
            placeholder="e.g. Dr. A. Verma, Medical Oncology"
            required
          />
        </label>

        <label className="block sm:col-span-2">
          <span className="form-label">Who Can Join? (Target Audience) *</span>
          <select
            value={audienceId}
            onChange={(e) => setAudienceId(e.target.value)}
            className="form-field h-11 bg-white"
          >
            {AUDIENCE_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
          </select>
          <span className="mt-1 block text-[11px] text-[#5B7083]">
            Only selected member groups can register — and they will be notified automatically once approved.
          </span>
        </label>

        <label className="block">
          <span className="form-label">Date &amp; Time *</span>
          <input
            type="datetime-local"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            className="form-field h-11"
            required
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="form-label">Duration (mins)</span>
            <input
              type="number"
              min={15}
              max={480}
              step={15}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
              className="form-field h-11"
            />
          </label>
          <label className="block">
            <span className="form-label">Seat Limit</span>
            <input
              type="number"
              min={1}
              value={maxParticipants}
              onChange={(e) => setMaxParticipants(e.target.value)}
              className="form-field h-11"
              placeholder="e.g. 50"
            />
          </label>
        </div>

        <label className="block">
          <span className="form-label">Session Mode *</span>
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as WorkshopMode)}
            className="form-field h-11 bg-white"
          >
            <option value="Online">Online</option>
            <option value="In-person">In-person</option>
            <option value="Hybrid">Hybrid</option>
          </select>
        </label>

        {(mode === "In-person" || mode === "Hybrid") && (
          <label className="block">
            <span className="form-label">Venue / Room *</span>
            <input
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="form-field h-11"
              placeholder="Auditorium / Block / City"
            />
          </label>
        )}

        {(mode === "Online" || mode === "Hybrid") && (
          <label className="block sm:col-span-2">
            <span className="form-label flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-[#008F8A]" aria-hidden="true" />
              Meeting Link (Private — Zoom / Google Meet / Teams)
            </span>
            <input
              type="url"
              value={meetingLink}
              onChange={(e) => setMeetingLink(e.target.value)}
              className="form-field h-11"
              placeholder="https://meet.google.com/..."
            />
            <span className="mt-1 block text-[11px] text-[#5B7083]">
              Stored privately and never shown publicly. Visible only to you and Admin.
            </span>
          </label>
        )}

        <label className="block sm:col-span-2">
          <span className="form-label">What Is This Workshop For? (Agenda &amp; Objectives) *</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            className="form-field resize-y"
            placeholder="Describe key topics, takeaways, and what participants should prepare..."
            required
          />
        </label>

        {!asAdmin && (
          <label className="block sm:col-span-2">
            <span className="form-label">Note for Admin Reviewer (Optional, Private)</span>
            <input
              value={hostNotes}
              onChange={(e) => setHostNotes(e.target.value)}
              className="form-field h-11"
              placeholder="Any scheduling flexibility, co-hosts, or technical requirements"
            />
          </label>
        )}

        <label className="block sm:col-span-2">
          <span className="form-label">Poster / Banner Image (Optional, max 5 MB)</span>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setImageFile(e.target.files?.[0] || null)}
            className="mt-1 block w-full text-xs text-[#42576A]"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={saving}
          className="focus-ring inline-flex items-center gap-2 rounded-xl bg-[#0B2E59] px-5 py-2.5 text-xs font-bold text-white shadow-subtle transition-colors hover:bg-[#173B5D] disabled:opacity-60"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>{asAdmin ? "Publishing..." : "Submitting proposal..."}</span>
            </>
          ) : (
            <>
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>{asAdmin ? "Publish Workshop Now" : "Submit Proposal for Admin Approval"}</span>
            </>
          )}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="focus-ring rounded-xl border border-[#D7E3EC] bg-white px-4 py-2.5 text-xs font-semibold text-[#42576A] hover:bg-[#EEF4F8]"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
