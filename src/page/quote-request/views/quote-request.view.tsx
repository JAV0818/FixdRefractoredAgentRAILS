// The quote-request wizard. Owns the multi-step UI state (step index, chosen
// photos) and the form (react-hook-form + Zod). Validates one step at a time
// with `trigger`, opens the image picker as a side effect, and on submit
// creates the order then attaches any photos before redirecting to Requests.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { HelperText, Text } from "react-native-paper";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocalSearchParams, useRouter } from "expo-router";

import { AppButton, BackHeader, DateTimeField, ImagePickerGrid, KeyboardSafeView } from "@/components";
import { colors, fontSize, fontWeight, radii, spacing } from "@/theme";
import { SERVICE_CATEGORIES } from "@/constants/service-categories";
import { formatDateTime } from "@/utils/format";
import { MAX_BOOKING_ADVANCE_MS } from "@/services/order-service";
import { useImagePicker } from "@/hooks/use-image-picker";
import { useCustomerVehicles } from "@/hooks/use-customer-vehicles";
import { useCustomerAddresses } from "@/hooks/use-customer-addresses";
import { vehicleSummary } from "@/utils/vehicle";
import type { SavedAddress, Vehicle } from "@/types/user.interface";
import { MAX_ADDRESSES } from "@/types/user.interface";

import { AddressPicker, CategoryChips, FormTextField, StepIndicator, VehiclePicker } from "../components";
import { useCreateOrder } from "../hooks/use-create-order";
import { useAddAddress } from "../hooks/use-add-address";
import { useUploadImages } from "../hooks/use-upload-images";
import { MAX_QUOTE_IMAGES, QUOTE_REQUEST_COPY } from "../quote-request.constants";
import {
  QUOTE_STEP_FIELDS,
  quoteRequestSchema,
  type QuoteRequestForm,
} from "../interfaces/quote-request.interface";

const LAST_STEP = QUOTE_REQUEST_COPY.steps.length - 1;

const labelForCategoryId = (id?: string) => SERVICE_CATEGORIES.find((c) => c.id === id)?.label;

export const QuoteRequestView = () => {
  const router = useRouter();
  const { category } = useLocalSearchParams<{ category?: string }>();
  const presetCategory = labelForCategoryId(category);

  const [step, setStep] = useState(0);
  const [images, setImages] = useState<string[]>([]);

  const createOrder = useCreateOrder();
  const uploadImages = useUploadImages();
  // Kept across retries: if photo upload fails after the order exists, tapping
  // submit again re-uploads to the same order instead of creating a duplicate.
  const createdOrderId = useRef<string | null>(null);
  const isSubmitting = createOrder.isPending || uploadImages.isPending;
  const submitFailed = createOrder.isError || uploadImages.isError;

  const {
    control,
    handleSubmit,
    trigger,
    watch,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<QuoteRequestForm>({
    resolver: zodResolver(quoteRequestSchema),
    mode: "onTouched",
    defaultValues: {
      description: "",
      categories: presetCategory ? [presetCategory] : [],
      vehicleInfo: "",
      address: "",
      city: "",
      state: "",
      zip: "",
    },
  });

  const selectedCategories = watch("categories");

  // The picker fills `vehicleInfo` (a plain string — the order schema is
  // unchanged). Selection is derived from it, so it can't drift from the form.
  const { vehicles, isLoading: vehiclesLoading } = useCustomerVehicles();
  const vehicleInfo = watch("vehicleInfo");
  const selectedVehicleId = useMemo(
    () => vehicles.find((v) => vehicleSummary(v) === vehicleInfo)?.id ?? null,
    [vehicles, vehicleInfo],
  );

  const selectVehicle = useCallback(
    (v: Vehicle) => setValue("vehicleInfo", vehicleSummary(v), { shouldValidate: true }),
    [setValue],
  );

  // Pre-select the only vehicle, and the newest one right after the customer
  // adds it from the modal (so they land back on step 2 with it chosen).
  const prevVehicleCount = useRef<number | null>(null);
  useEffect(() => {
    if (vehiclesLoading) return;
    const prev = prevVehicleCount.current;
    prevVehicleCount.current = vehicles.length;
    const added = prev !== null && vehicles.length > prev;
    const onlyOne = prev === null && vehicles.length === 1;
    if (added || onlyOne) selectVehicle(vehicles[vehicles.length - 1]);
  }, [vehicles, vehiclesLoading, selectVehicle]);

  // ---- Saved addresses ----
  const { addresses } = useCustomerAddresses();
  const addAddress = useAddAddress();
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [wantsSaveAddress, setWantsSaveAddress] = useState(false);

  const selectAddress = useCallback(
    (a: SavedAddress) => {
      setSelectedAddressId(a.id);
      setValue("address", a.address, { shouldValidate: true });
      setValue("city", a.city ?? "", { shouldValidate: true });
      setValue("state", a.state ?? "", { shouldValidate: true });
      setValue("zip", a.zip ?? "", { shouldValidate: true });
      setWantsSaveAddress(false);
    },
    [setValue],
  );

  const clearAddressSelection = useCallback(() => {
    setSelectedAddressId(null);
    setValue("address", "", { shouldValidate: false });
    setValue("city", "", { shouldValidate: false });
    setValue("state", "", { shouldValidate: false });
    setValue("zip", "", { shouldValidate: false });
  }, [setValue]);

  const toggleCategory = useCallback(
    (label: string) => {
      const current = getValues("categories");
      const next = current.includes(label)
        ? current.filter((c) => c !== label)
        : [...current, label];
      setValue("categories", next, { shouldValidate: true });
    },
    [getValues, setValue],
  );

  const pickFromLibrary = useImagePicker();
  const pickImages = useCallback(async () => {
    const picked = await pickFromLibrary(MAX_QUOTE_IMAGES - images.length);
    if (picked.length) {
      setImages((prev) => [...prev, ...picked].slice(0, MAX_QUOTE_IMAGES));
    }
  }, [pickFromLibrary, images.length]);

  const removeImage = useCallback((uri: string) => {
    setImages((prev) => prev.filter((u) => u !== uri));
  }, []);

  const onValid = useCallback(
    async (values: QuoteRequestForm) => {
      try {
        // Save address if the user checked "save for next time"
        if (wantsSaveAddress && !selectedAddressId) {
          const { addressPicker } = QUOTE_REQUEST_COPY;
          await new Promise<void>((resolve) => {
            Alert.prompt(
              addressPicker.labelPromptTitle,
              addressPicker.labelPromptMessage,
              [
                { text: "Skip", style: "cancel", onPress: () => resolve() },
                {
                  text: "Save",
                  onPress: (label?: string) => {
                    addAddress.mutate({
                      label: (label ?? "").trim() || values.address,
                      address: values.address,
                      city: values.city || undefined,
                      state: values.state || undefined,
                      zip: values.zip || undefined,
                    });
                    resolve();
                  },
                },
              ],
              "plain-text",
              addressPicker.labelPlaceholder,
            );
          });
        }

        const orderId = createdOrderId.current ?? (await createOrder.mutateAsync(values));
        createdOrderId.current = orderId;
        if (images.length > 0) {
          await uploadImages.mutateAsync({ orderId, uris: images });
        }
        // Leave the wizard: pop the services stack back to its root first, then
        // switch to the Requests tab so the new order is visible. Replacing from
        // deep in the stack alone doesn't reliably switch tabs (leaves the user
        // stuck on the last step).
        if (router.canDismiss()) router.dismissAll();
        router.replace("/(customer-tabs)/requests");
      } catch {
        // Surfaced via submitFailed below; nothing else to do here.
      }
    },
    [createOrder, uploadImages, images, router, wantsSaveAddress, selectedAddressId, addAddress],
  );

  const goNext = useCallback(async () => {
    const fields = QUOTE_STEP_FIELDS[step];
    const ok = fields.length ? await trigger(fields) : true;
    if (!ok) return;
    if (step < LAST_STEP) setStep((s) => s + 1);
    else handleSubmit(onValid)();
  }, [step, trigger, handleSubmit, onValid]);

  const goBack = useCallback(() => {
    if (step === 0) router.back();
    else setStep((s) => s - 1);
  }, [step, router]);

  const heading = QUOTE_REQUEST_COPY.steps[step];

  return (
    <>
    <BackHeader onBack={goBack} />
    <KeyboardSafeView contentContainerStyle={styles.content}>
      <StepIndicator current={step} total={QUOTE_REQUEST_COPY.steps.length} />

      <View style={styles.header}>
        <Text style={styles.title}>{heading.title}</Text>
        <Text style={styles.subtitle}>{heading.subtitle}</Text>
      </View>

      <View style={styles.body}>
        {step === 0 && (
          <>
            <FormTextField
              control={control}
              name="description"
              label="Describe the issue"
              placeholder="e.g. Grinding noise when braking"
              multiline
            />
            <CategoryChips selected={selectedCategories} onToggle={toggleCategory} />
          </>
        )}

        {step === 1 && (
          <>
            <VehiclePicker
              vehicles={vehicles}
              selected={selectedVehicleId}
              onSelect={selectVehicle}
              onAddNew={() => router.push("/(customer-tabs)/services/add-vehicle")}
            />
            {errors.vehicleInfo && (
              <HelperText type="error" visible>
                {errors.vehicleInfo.message}
              </HelperText>
            )}
          </>
        )}

        {step === 2 && (
          <>
            <AddressPicker
              addresses={addresses}
              selected={selectedAddressId}
              onSelect={selectAddress}
              onClearSelection={clearAddressSelection}
              saveChecked={wantsSaveAddress}
              onToggleSave={() => setWantsSaveAddress((p) => !p)}
              showSaveOption={addresses.length < MAX_ADDRESSES}
            />
            {!selectedAddressId ? (
              <>
                <FormTextField
                  control={control}
                  name="address"
                  label="Street address"
                  autoCapitalize="words"
                />
                <FormTextField
                  control={control}
                  name="city"
                  label="City"
                  autoCapitalize="words"
                />
                <FormTextField
                  control={control}
                  name="state"
                  label="State"
                  autoCapitalize="characters"
                />
                <FormTextField
                  control={control}
                  name="zip"
                  label="ZIP code"
                  keyboardType="numeric"
                />
              </>
            ) : null}
            <DateTimeField
              label="Preferred date & time"
              value={watch("scheduledAt") ?? null}
              onChange={(ts) => setValue("scheduledAt", ts, { shouldValidate: true })}
              minimumDate={new Date()}
              maximumDate={new Date(Date.now() + MAX_BOOKING_ADVANCE_MS)}
            />
            {errors.scheduledAt && (
              <HelperText type="error" visible>
                {errors.scheduledAt.message}
              </HelperText>
            )}
          </>
        )}

        {step === 3 && (
          <>
            <ImagePickerGrid
              uris={images}
              max={MAX_QUOTE_IMAGES}
              onAdd={pickImages}
              onRemove={removeImage}
            />
            <Text style={styles.hint}>{QUOTE_REQUEST_COPY.photosHint}</Text>
          </>
        )}

        {step === 4 && <ReviewSummary values={getValues()} photoCount={images.length} />}
      </View>

      {submitFailed && (
        <HelperText type="error" visible style={styles.submitError}>
          {QUOTE_REQUEST_COPY.submitError}
          {"\n"}
          {createOrder.error?.message || uploadImages.error?.message || ""}
        </HelperText>
      )}

      <View style={styles.footer}>
        <AppButton variant="tertiary" onPress={goBack} disabled={isSubmitting}>
          {QUOTE_REQUEST_COPY.back}
        </AppButton>
        <AppButton
          onPress={goNext}
          loading={isSubmitting}
          disabled={isSubmitting}
          style={styles.primaryButton}
        >
          {step < LAST_STEP
            ? QUOTE_REQUEST_COPY.next
            : isSubmitting
              ? uploadImages.progress
                ? QUOTE_REQUEST_COPY.uploading(uploadImages.progress.done, uploadImages.progress.total)
                : QUOTE_REQUEST_COPY.submitting
              : QUOTE_REQUEST_COPY.submit}
        </AppButton>
      </View>
    </KeyboardSafeView>
    </>
  );
};

// Inline review — a sub-state of the final step, not its own data screen.
type ReviewSummaryProps = {
  values: QuoteRequestForm;
  photoCount: number;
};

const ReviewSummary = ({ values, photoCount }: ReviewSummaryProps) => {
  const { review } = QUOTE_REQUEST_COPY;
  const location = [values.address, values.city, values.state, values.zip]
    .filter(Boolean)
    .join(", ");

  const rows: { label: string; value: string }[] = [
    { label: review.description, value: values.description || review.none },
    { label: review.categories, value: values.categories.join(", ") || review.none },
    { label: review.vehicle, value: values.vehicleInfo || review.none },
    { label: review.location, value: location || review.none },
    { label: review.when, value: values.scheduledAt ? formatDateTime(values.scheduledAt) : review.none },
    { label: review.photos, value: photoCount > 0 ? `${photoCount} attached` : review.none },
  ];

  return (
    <View style={styles.reviewCard}>
      {rows.map((row) => (
        <View key={row.label} style={styles.reviewRow}>
          <Text style={styles.reviewLabel}>{row.label}</Text>
          <Text style={styles.reviewValue}>{row.value}</Text>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  header: {
    gap: spacing.xs,
  },
  title: {
    fontSize: fontSize["2.5xl"],
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  body: {
    gap: spacing.md,
  },
  hint: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
  },
  submitError: {
    textAlign: "center",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  primaryButton: {
    flex: 1,
    borderRadius: radii.lg,
  },
  reviewCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  reviewRow: {
    gap: spacing.xxs,
  },
  reviewLabel: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  reviewValue: {
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
});
