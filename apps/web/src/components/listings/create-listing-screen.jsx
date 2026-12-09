"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Loader2,
  MapPin,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeading } from "@/components/matching/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  FURNISHING_STATUSES,
  LISTING_TYPES,
  OCCUPANCY_TYPES,
  PREFERRED_TENANT_GENDERS,
  PROPERTY_TYPES,
} from "@/schemas/listings";
import {
  createListing,
  getAmenities,
  uploadListingImage,
} from "@/services/listings.service";
import { useResource } from "@/hooks/use-resource";
import { ROUTES, propertyRoute } from "@/lib/routes";
import { formatEnumLabel, formatINR } from "@/components/listings/listing-card";

const STEPS = [
  { id: 1, title: "Basic details", fields: ["title", "description", "listingType", "propertyType"] },
  { id: 2, title: "Location", fields: ["city", "locality", "address", "latitude", "longitude"] },
  { id: 3, title: "Pricing", fields: ["monthlyRent", "securityDeposit", "maintenanceCharges"] },
  {
    id: 4,
    title: "Property info",
    fields: [
      "totalBedrooms",
      "totalBathrooms",
      "furnishingStatus",
      "occupancyType",
      "preferredTenantGender",
      "availableFrom",
    ],
  },
  { id: 5, title: "Amenities", fields: ["amenityIds"] },
  { id: 6, title: "Photos", fields: [] },
  { id: 7, title: "Review & submit", fields: [] },
];

const MAX_IMAGES = 8;
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];

const createListingFormSchema = z.object({
  title: z.string().trim().min(5, "Title must be at least 5 characters").max(160),
  description: z.string().trim().min(20, "Description must be at least 20 characters").max(3000),
  listingType: z.enum(LISTING_TYPES),
  propertyType: z.enum(PROPERTY_TYPES),
  city: z.string().trim().min(2, "City is required").max(100),
  locality: z.string().trim().min(2, "Locality is required").max(120),
  address: z.string().trim().min(5, "Address is required").max(255),
  latitude: z
    .string()
    .optional()
    .refine(
      (v) => !v || (!Number.isNaN(Number(v)) && Number(v) >= -90 && Number(v) <= 90),
      "Latitude must be between -90 and 90",
    ),
  longitude: z
    .string()
    .optional()
    .refine(
      (v) => !v || (!Number.isNaN(Number(v)) && Number(v) >= -180 && Number(v) <= 180),
      "Longitude must be between -180 and 180",
    ),
  monthlyRent: z.coerce.number().int().min(500, "Monthly rent must be at least ₹500"),
  securityDeposit: z.coerce.number().int().min(0, "Security deposit cannot be negative"),
  maintenanceCharges: z.coerce.number().int().min(0, "Maintenance cannot be negative").default(0),
  totalBedrooms: z.coerce.number().int().min(1, "At least 1 bedroom").max(20),
  totalBathrooms: z.coerce.number().int().min(1, "At least 1 bathroom").max(20),
  furnishingStatus: z.enum(FURNISHING_STATUSES),
  occupancyType: z.enum(OCCUPANCY_TYPES),
  preferredTenantGender: z.enum(PREFERRED_TENANT_GENDERS),
  availableFrom: z.string().min(1, "Available date is required"),
  amenityIds: z.array(z.number().int()).default([]),
});

export function CreateListingScreen() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [fileError, setFileError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);

  const amenitiesResource = useResource("listing-amenities", (signal) => getAmenities(signal));
  const amenities = amenitiesResource.data ?? [];

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const form = useForm({
    resolver: zodResolver(createListingFormSchema),
    mode: "onTouched",
    defaultValues: {
      title: "",
      description: "",
      listingType: "PRIVATE_ROOM",
      propertyType: "APARTMENT",
      city: "Mumbai",
      locality: "",
      address: "",
      latitude: "",
      longitude: "",
      monthlyRent: 15000,
      securityDeposit: 30000,
      maintenanceCharges: 0,
      totalBedrooms: 2,
      totalBathrooms: 2,
      furnishingStatus: "SEMI_FURNISHED",
      occupancyType: "SINGLE",
      preferredTenantGender: "ANY",
      availableFrom: todayIso,
      amenityIds: [],
    },
  });

  const {
    register,
    watch,
    setValue,
    trigger,
    handleSubmit,
    formState: { errors },
  } = form;

  const values = watch();

  const filePreviews = useMemo(
    () =>
      selectedFiles.map((file) => ({
        file,
        url: URL.createObjectURL(file),
      })),
    [selectedFiles],
  );

  useEffect(() => {
    return () => {
      for (const item of filePreviews) {
        URL.revokeObjectURL(item.url);
      }
    };
  }, [filePreviews]);

  function handleAddFiles(event) {
    setFileError(null);
    const incoming = Array.from(event.target.files ?? []);
    if (incoming.length === 0) return;

    const valid = [];
    for (const file of incoming) {
      if (!ALLOWED_MIME_TYPES.includes(file.type)) {
        setFileError(`${file.name}: Only JPEG, PNG, and WebP images are allowed.`);
        continue;
      }
      if (file.size > MAX_IMAGE_SIZE_BYTES) {
        setFileError(`${file.name}: File exceeds 5 MB limit.`);
        continue;
      }
      valid.push(file);
    }

    setSelectedFiles((prev) => {
      const combined = [...prev, ...valid];
      if (combined.length > MAX_IMAGES) {
        setFileError(`Maximum ${MAX_IMAGES} images allowed per listing.`);
        return combined.slice(0, MAX_IMAGES);
      }
      return combined;
    });
    event.target.value = "";
  }

  function removeFile(index) {
    setSelectedFiles((prev) => prev.filter((_, idx) => idx !== index));
  }

  function moveFile(index, direction) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= selectedFiles.length) return;
    setSelectedFiles((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(targetIndex, 0, item);
      return copy;
    });
  }

  function toggleAmenity(amenityId) {
    const current = values.amenityIds ?? [];
    if (current.includes(amenityId)) {
      setValue(
        "amenityIds",
        current.filter((id) => id !== amenityId),
        { shouldDirty: true },
      );
    } else {
      setValue("amenityIds", [...current, amenityId], { shouldDirty: true });
    }
  }

  async function goNext() {
    const currentStep = STEPS.find((s) => s.id === step);
    if (currentStep && currentStep.fields.length > 0) {
      const isValid = await trigger(currentStep.fields);
      if (!isValid) return;
    }
    setStep((s) => Math.min(STEPS.length, s + 1));
  }

  function goBack() {
    setStep((s) => Math.max(1, s - 1));
  }

  async function onSubmit(formData) {
    setSubmitting(true);
    setUploadProgress(null);
    try {
      const payload = {
        title: formData.title,
        description: formData.description,
        listingType: formData.listingType,
        propertyType: formData.propertyType,
        city: formData.city,
        locality: formData.locality,
        address: formData.address,
        monthlyRent: formData.monthlyRent,
        securityDeposit: formData.securityDeposit,
        maintenanceCharges: formData.maintenanceCharges || 0,
        availableFrom: formData.availableFrom,
        totalBedrooms: formData.totalBedrooms,
        totalBathrooms: formData.totalBathrooms,
        furnishingStatus: formData.furnishingStatus,
        occupancyType: formData.occupancyType,
        preferredTenantGender: formData.preferredTenantGender,
        amenityIds: formData.amenityIds,
      };
      if (formData.latitude) payload.latitude = Number(formData.latitude);
      if (formData.longitude) payload.longitude = Number(formData.longitude);

      const created = await createListing(payload);
      const createdId = created.listingId ?? created.id;
      let failedUploads = 0;

      for (let i = 0; i < selectedFiles.length; i++) {
        setUploadProgress({ current: i + 1, total: selectedFiles.length });
        try {
          await uploadListingImage(createdId, selectedFiles[i]);
        } catch {
          failedUploads += 1;
        }
      }

      if (failedUploads > 0) {
        toast.warning(
          `Listing created, but ${failedUploads} photo(s) failed to upload. You can retry from My Listings.`,
        );
        router.push(ROUTES.myListings);
      } else {
        toast.success("Listing submitted for moderation review!");
        router.push(propertyRoute(createdId));
      }
    } catch (err) {
      toast.error(err?.message ?? "Could not create listing");
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  }

  const selectedAmenityNames = amenities
    .filter((a) => (values.amenityIds ?? []).includes(a.id))
    .map((a) => formatEnumLabel(a.name));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <PageHeading
          eyebrow="List a room or flat"
          title="Create property listing"
          subtitle="Share clear details so compatible roommates can find your place."
        />
        <Button type="button" variant="ghost" onClick={() => router.push(ROUTES.myListings)}>
          Cancel
        </Button>
      </div>

      {/* Step indicator */}
      <nav aria-label="Listing creation steps" className="rounded-2xl border border-[#20243A]/10 bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          {STEPS.map((s) => {
            const active = s.id === step;
            const completed = s.id < step;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  if (s.id <= step) setStep(s.id);
                }}
                disabled={s.id > step}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-[#FF7058] text-white"
                    : completed
                      ? "bg-[#279B72]/15 text-[#279B72] hover:bg-[#279B72]/25"
                      : "bg-[#F5F0EA] text-[#73778A] opacity-75"
                }`}
              >
                {completed ? <Check className="h-3.5 w-3.5" /> : <span>{s.id}.</span>}
                <span>{s.title}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="rounded-3xl border border-[#20243A]/10 bg-white p-6 shadow-sm sm:p-8"
      >
        {step === 1 && (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold text-[#20243A]">Step 1: Basic details</h2>
            <div className="space-y-2">
              <Label htmlFor="listing-title">Listing title</Label>
              <Input
                id="listing-title"
                placeholder="e.g., Sunny private room in 2BHK near Andheri Station"
                {...register("title")}
              />
              {errors.title && <p className="text-xs text-red-600">{errors.title.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="listing-description">Description</Label>
              <Textarea
                id="listing-description"
                rows={5}
                placeholder="Describe the room, flatmates, house rules, and nearby landmarks..."
                {...register("description")}
              />
              {errors.description && (
                <p className="text-xs text-red-600">{errors.description.message}</p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="listing-type">Listing type</Label>
                <select
                  id="listing-type"
                  {...register("listingType")}
                  className="h-10 w-full rounded-xl border border-[#20243A]/15 bg-[#FFF9F4] px-3 text-sm text-[#20243A]"
                >
                  {LISTING_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {formatEnumLabel(t)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="property-type">Property type</Label>
                <select
                  id="property-type"
                  {...register("propertyType")}
                  className="h-10 w-full rounded-xl border border-[#20243A]/15 bg-[#FFF9F4] px-3 text-sm text-[#20243A]"
                >
                  {PROPERTY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {formatEnumLabel(t)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold text-[#20243A]">Step 2: Location</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="listing-city">City</Label>
                <Input id="listing-city" placeholder="Mumbai" {...register("city")} />
                {errors.city && <p className="text-xs text-red-600">{errors.city.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="listing-locality">Locality</Label>
                <Input id="listing-locality" placeholder="Andheri West" {...register("locality")} />
                {errors.locality && (
                  <p className="text-xs text-red-600">{errors.locality.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="listing-address">Address</Label>
              <Input
                id="listing-address"
                placeholder="Building / street / landmark"
                {...register("address")}
              />
              {errors.address && <p className="text-xs text-red-600">{errors.address.message}</p>}
            </div>

            <div className="rounded-2xl bg-[#FFF9F4] p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-medium text-[#73778A]">
                <MapPin className="h-4 w-4 text-[#FF7058]" />
                Optional map coordinates (used for OpenStreetMap link)
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="listing-lat">Latitude (optional)</Label>
                  <Input id="listing-lat" placeholder="19.1364" {...register("latitude")} />
                  {errors.latitude && (
                    <p className="text-xs text-red-600">{errors.latitude.message}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="listing-lng">Longitude (optional)</Label>
                  <Input id="listing-lng" placeholder="72.8296" {...register("longitude")} />
                  {errors.longitude && (
                    <p className="text-xs text-red-600">{errors.longitude.message}</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold text-[#20243A]">Step 3: Pricing (INR)</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="monthly-rent">Monthly rent (₹)</Label>
                <Input id="monthly-rent" type="number" min={500} {...register("monthlyRent")} />
                {errors.monthlyRent && (
                  <p className="text-xs text-red-600">{errors.monthlyRent.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="security-deposit">Security deposit (₹)</Label>
                <Input
                  id="security-deposit"
                  type="number"
                  min={0}
                  {...register("securityDeposit")}
                />
                {errors.securityDeposit && (
                  <p className="text-xs text-red-600">{errors.securityDeposit.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="maintenance-charges">Maintenance / mo (₹)</Label>
                <Input
                  id="maintenance-charges"
                  type="number"
                  min={0}
                  {...register("maintenanceCharges")}
                />
                {errors.maintenanceCharges && (
                  <p className="text-xs text-red-600">{errors.maintenanceCharges.message}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold text-[#20243A]">Step 4: Property information</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="total-bedrooms">Total bedrooms</Label>
                <Input
                  id="total-bedrooms"
                  type="number"
                  min={1}
                  max={20}
                  {...register("totalBedrooms")}
                />
                {errors.totalBedrooms && (
                  <p className="text-xs text-red-600">{errors.totalBedrooms.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="total-bathrooms">Total bathrooms</Label>
                <Input
                  id="total-bathrooms"
                  type="number"
                  min={1}
                  max={20}
                  {...register("totalBathrooms")}
                />
                {errors.totalBathrooms && (
                  <p className="text-xs text-red-600">{errors.totalBathrooms.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="furnishing-status">Furnishing status</Label>
                <select
                  id="furnishing-status"
                  {...register("furnishingStatus")}
                  className="h-10 w-full rounded-xl border border-[#20243A]/15 bg-[#FFF9F4] px-3 text-sm text-[#20243A]"
                >
                  {FURNISHING_STATUSES.map((f) => (
                    <option key={f} value={f}>
                      {formatEnumLabel(f)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="occupancy-type">Occupancy type</Label>
                <select
                  id="occupancy-type"
                  {...register("occupancyType")}
                  className="h-10 w-full rounded-xl border border-[#20243A]/15 bg-[#FFF9F4] px-3 text-sm text-[#20243A]"
                >
                  {OCCUPANCY_TYPES.map((o) => (
                    <option key={o} value={o}>
                      {formatEnumLabel(o)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="preferred-gender">Preferred tenant gender</Label>
                <select
                  id="preferred-gender"
                  {...register("preferredTenantGender")}
                  className="h-10 w-full rounded-xl border border-[#20243A]/15 bg-[#FFF9F4] px-3 text-sm text-[#20243A]"
                >
                  {PREFERRED_TENANT_GENDERS.map((g) => (
                    <option key={g} value={g}>
                      {formatEnumLabel(g)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="available-from">Available from</Label>
                <Input id="available-from" type="date" {...register("availableFrom")} />
                {errors.availableFrom && (
                  <p className="text-xs text-red-600">{errors.availableFrom.message}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold text-[#20243A]">Step 5: Amenities</h2>
            <p className="text-sm text-[#73778A]">
              Select all amenities available at this property.
            </p>
            {amenitiesResource.status === "loading" ? (
              <div className="flex items-center gap-2 text-sm text-[#73778A]">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading amenities...
              </div>
            ) : (
              <div className="flex flex-wrap gap-2.5">
                {amenities.map((amenity) => {
                  const selected = (values.amenityIds ?? []).includes(amenity.id);
                  return (
                    <button
                      key={amenity.id}
                      type="button"
                      onClick={() => toggleAmenity(amenity.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium transition ${
                        selected
                          ? "border-[#FF7058] bg-[#FF7058] text-white"
                          : "border-[#20243A]/15 bg-[#FFF9F4] text-[#20243A] hover:border-[#FF7058]/50"
                      }`}
                    >
                      {selected && <Check className="h-3.5 w-3.5" />}
                      {formatEnumLabel(amenity.name)}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {step === 6 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-[#20243A]">Step 6: Photos</h2>
                <p className="text-sm text-[#73778A]">
                  Upload up to {MAX_IMAGES} photos (JPEG, PNG, or WebP, max 5 MB each). The first
                  photo is your cover image.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#FF7058] px-4 py-2 text-sm font-medium text-white hover:bg-[#e55e47]">
                <ImagePlus className="h-4 w-4" />
                Add photos
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={handleAddFiles}
                  className="hidden"
                />
              </label>
            </div>

            {fileError && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">{fileError}</p>
            )}

            {filePreviews.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#20243A]/15 bg-[#FFF9F4] py-12 text-center">
                <Upload className="h-8 w-8 text-[#73778A]" />
                <p className="mt-2 text-sm font-medium text-[#20243A]">No photos selected yet</p>
                <p className="mt-1 text-xs text-[#73778A]">
                  You can add photos now or upload them later from My Listings.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                {filePreviews.map((item, idx) => (
                  <div
                    key={`${item.file.name}-${idx}`}
                    className="relative overflow-hidden rounded-2xl border border-[#20243A]/10 bg-[#FFF9F4]"
                  >
                    <img
                      src={item.url}
                      alt={item.file.name}
                      className="aspect-[4/3] w-full object-cover"
                    />
                    {idx === 0 && (
                      <Badge className="absolute left-2 top-2 bg-[#279B72] text-white">
                        Primary
                      </Badge>
                    )}
                    <div className="flex items-center justify-between gap-1 p-2">
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          disabled={idx === 0}
                          onClick={() => moveFile(idx, -1)}
                          aria-label="Move photo left"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          disabled={idx === filePreviews.length - 1}
                          onClick={() => moveFile(idx, 1)}
                          aria-label="Move photo right"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-red-600 hover:text-red-700"
                        onClick={() => removeFile(idx)}
                        aria-label="Remove photo"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {step === 7 && (
          <div className="space-y-5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#FF7058]" />
              <h2 className="text-lg font-semibold text-[#20243A]">Step 7: Review and submit</h2>
            </div>

            <div className="space-y-4 rounded-2xl bg-[#FFF9F4] p-5 text-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-[#73778A]">
                    Basic details
                  </p>
                  <p className="mt-1 text-base font-semibold text-[#20243A]">{values.title}</p>
                  <p className="mt-1 text-[#73778A]">
                    {formatEnumLabel(values.listingType)} · {formatEnumLabel(values.propertyType)}
                  </p>
                  <p className="mt-2 whitespace-pre-line text-[#20243A]">{values.description}</p>
                </div>
                <Button type="button" variant="ghost" size="sm" onClick={() => setStep(1)}>
                  Edit
                </Button>
              </div>

              <hr className="border-[#20243A]/10" />

              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-[#73778A]">
                    Location
                  </p>
                  <p className="mt-1 text-[#20243A]">
                    {values.address}, {values.locality}, {values.city}
                  </p>
                </div>
                <Button type="button" variant="ghost" size="sm" onClick={() => setStep(2)}>
                  Edit
                </Button>
              </div>

              <hr className="border-[#20243A]/10" />

              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-[#73778A]">
                    Pricing
                  </p>
                  <p className="mt-1 text-[#20243A]">
                    Rent: <strong>{formatINR(values.monthlyRent)}/mo</strong> · Deposit:{" "}
                    <strong>{formatINR(values.securityDeposit)}</strong> · Maintenance:{" "}
                    <strong>{formatINR(values.maintenanceCharges)}</strong>
                  </p>
                </div>
                <Button type="button" variant="ghost" size="sm" onClick={() => setStep(3)}>
                  Edit
                </Button>
              </div>

              <hr className="border-[#20243A]/10" />

              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-[#73778A]">
                    Property details
                  </p>
                  <p className="mt-1 text-[#20243A]">
                    {values.totalBedrooms} Bed · {values.totalBathrooms} Bath ·{" "}
                    {formatEnumLabel(values.furnishingStatus)} ·{" "}
                    {formatEnumLabel(values.occupancyType)} · Gender:{" "}
                    {formatEnumLabel(values.preferredTenantGender)} · Available{" "}
                    {values.availableFrom}
                  </p>
                </div>
                <Button type="button" variant="ghost" size="sm" onClick={() => setStep(4)}>
                  Edit
                </Button>
              </div>

              <hr className="border-[#20243A]/10" />

              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-[#73778A]">
                    Amenities &amp; Photos
                  </p>
                  <p className="mt-1 text-[#20243A]">
                    {selectedAmenityNames.length > 0
                      ? selectedAmenityNames.join(", ")
                      : "No amenities selected"}
                  </p>
                  <p className="mt-1 text-[#73778A]">{selectedFiles.length} photo(s) attached</p>
                </div>
                <Button type="button" variant="ghost" size="sm" onClick={() => setStep(5)}>
                  Edit
                </Button>
              </div>
            </div>

            {uploadProgress && (
              <div className="rounded-xl bg-[#B9A7F5]/15 px-4 py-3 text-sm text-[#20243A]">
                Uploading photo {uploadProgress.current} of {uploadProgress.total}...
              </div>
            )}
          </div>
        )}

        <div className="mt-8 flex items-center justify-between border-t border-[#20243A]/10 pt-5">
          <Button
            type="button"
            variant="outline"
            onClick={goBack}
            disabled={step === 1 || submitting}
          >
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Back
          </Button>

          {step < STEPS.length ? (
            <Button
              type="button"
              onClick={goNext}
              className="bg-[#FF7058] text-white hover:bg-[#e55e47]"
            >
              Next
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          ) : (
            <Button
              type="submit"
              disabled={submitting}
              className="bg-[#279B72] text-white hover:bg-[#1f805e]"
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                "Submit listing"
              )}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
